#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { check, encodeWav, loudness, renderAll } from "vapor-music";
import { ease, editClock } from "../src/engine/edit.ts";
import { planStrikes, playStrikes } from "../src/engine/strikes.ts";
import { planShore, renderShore } from "../src/engine/shore.ts";
import { component, frameRms, musicGain, planTones, toneLevel } from "../src/engine/sound.ts";

const { values: { episode } } = parseArgs({ options: { episode: { type: "string" } } });
if (!/^[a-z0-9][a-z0-9-]*$/.test(episode ?? "")) throw new Error("Supply --episode=<id>.");
const root = resolve(import.meta.dirname, "..");
const dir = resolve(root, "src/episodes", episode);
const input = file => readFileSync(resolve(dir, file));
const hash = data => createHash("sha256").update(data).digest("hex");
const digest = file => hash(readFileSync(file));
const soundtrack = input("soundtrack.json");
const narration = input("narration.generated.json");
const config = JSON.parse(soundtrack);
const cut = JSON.parse(narration);
if (!Number.isFinite(config.speechLufs) || !Number.isFinite(config.bedLufs) ||
    config.speechLufs <= config.bedLufs) {
  throw new Error("Set a speech loudness above the music bed in soundtrack.json.");
}
if (Object.keys(config.stations).some(id => !cut.stations.some(s => s.id === id))) {
  throw new Error("The score refers to a missing station.");
}
const path = resolve(root, "public/audio", episode + "-narration.wav");
if (config.episode !== episode ||
    digest(resolve(dir, "script.json")) !== cut.scriptSha256 || digest(path) !== cut.audioSha256) {
  throw new Error("Run npm run narrate for the same episode and script before scoring.");
}
const { cue } = editClock(cut);
const rate = 48000;
const raw = execFileSync("ffmpeg", ["-v", "error", "-i", path, "-ar", String(rate), "-ac", "1",
  "-f", "f32le", "-"], { maxBuffer: 512 * 1024 * 1024 });
const voice = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
const size = voice.length;
const left = new Float32Array(size);
const right = new Float32Array(size);
const db = value => 10 ** (value / 20);
const level = (l, r) => loudness(l, r, rate).integrated;
const envelope = musicGain(cut, config.liftDb, rate, size);
const tones = planTones(cut, config.examples ?? []);
const arrangements = [];
const shore = config.shore ? planShore(cut, config.shore) : undefined;
if (shore) {
  const surf = renderShore(shore, rate);
  const offset = Math.round(shore.start * rate);
  const gain = db(shore.lufs - level(surf.left, surf.right));
  for (let i = 0; i < surf.left.length; i++) {
    const g = gain * Math.pow(envelope[offset + i], .32);
    left[offset + i] += g * surf.left[i];
    right[offset + i] += g * surf.right[i];
  }
}

for (const station of cut.stations) {
  const cfg = config.stations[station.id];
  if (!cfg) throw new Error("Write an arrangement or mark silence for " + station.id);
  if (cfg.silence) continue;
  if (!(Number.isFinite(cfg.tempo) && cfg.tempo > 0 && Number.isFinite(cfg.levelDb ?? 0))) {
    throw new Error("Invalid tempo or level at " + station.id);
  }
  const start = cfg.startAt ? cue(cfg.startAt).clipStartSec : station.startSec;
  const end = cfg.endBefore ? cue(cfg.endBefore).clipStartSec : station.endSec;
  if (start < station.startSec || end > station.endSec || end <= start) {
    throw new Error("Music cue outside station " + station.id);
  }
  // Fit whole bars to the performance before synthesis. Crossfade tails
  // across cuts, leaving explicit listening gaps free of accompaniment.
  const duration = end - start;
  const bars = Math.max(1, Math.round(duration * cfg.tempo / 240));
  const tempo = Math.round(240 * bars / duration);
  const score = ["v19." + config.title, "tempo=" + tempo, config.settings, ...config.parts,
    "Act=" + cfg.music + ";bars:" + bars].join("/");
  const { warnings, performance } = check(score);
  if (warnings.length) throw new Error(station.id + " " + warnings.join(", "));
  const mix = renderAll(performance, { rate, tail: 2 });
  const gain = db(config.bedLufs + (cfg.levelDb ?? 0) - level(mix.left, mix.right));
  const next = cut.stations[cut.stations.indexOf(station) + 1];
  const tail = !cfg.endBefore && next && !config.stations[next.id]?.silence &&
    !config.stations[next.id]?.startAt ? 1 : 0;
  const fade = station === cut.stations.at(-1) ? 3 : 1.35;
  const offset = Math.round(start * rate);
  const length = Math.min(mix.left.length, size - offset, Math.round((duration + tail) * rate));
  for (let i = 0; i < length; i++) {
    const sec = i / rate;
    const shape = ease(sec, 0, start === 0 ? 0.21 : 0.65) *
      (1 - ease(sec, duration + tail - fade, fade));
    const g = gain * envelope[offset + i] * Math.sqrt(shape);
    left[offset + i] += mix.left[i] * g;
    right[offset + i] += mix.right[i] * g;
  }
  arrangements.push({ station: station.id, start, end, bars, tempo });
  console.log("[score]", station.id, bars, "bars at", tempo, "bpm");
}

const strikes = config.strikes ? planStrikes(cut, config.strikes) : undefined;
if (strikes) playStrikes(strikes, rate, left, right);
for (const tone of tones) {
  for (let i = Math.floor(rate * tone.startSec); i < rate * tone.endSec; i++) {
    if (left[i] !== 0 || right[i] !== 0) {
      throw new Error("Silence the accompaniment during " + tone.after);
    }
  }
}
for (const tone of tones) {
  for (let i = Math.floor(rate * tone.startSec); i < rate * tone.endSec; i++) {
    const value = component(tone.hz, i / rate - tone.startSec) * toneLevel(tone, i / rate);
    left[i] += value;
    right[i] += value;
  }
}
const energy = frameRms(left, right, rate, cut.fps, cut.totalFrames);
const musicPath = resolve(root, "public/audio", episode + "-score.wav");
const backing = encodeWav(left, right, rate);
const voiceGain = db(config.speechLufs - level(voice, voice));
let peak = 0;
for (let i = 0; i < size; i++) {
  left[i] += voice[i] * voiceGain;
  right[i] += voice[i] * voiceGain;
  peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
}
if (!Number.isFinite(peak) || peak === 0) throw new Error("Invalid master level.");
const trim = Math.min(1, db(-1.8) / peak);
for (let i = 0; i < size; i++) {
  left[i] *= trim;
  right[i] *= trim;
}

const master = "audio/" + episode + "-mix.wav";
const masterPath = resolve(root, "public", master);
writeFileSync(musicPath, backing);
writeFileSync(masterPath, encodeWav(left, right, rate));
const masterLufs = Number(level(left, right).toFixed(2));
const metadata = {
  episode, audioFile: master, sampleRate: rate, fps: cut.fps, totalFrames: cut.totalFrames,
  durationSec: cut.totalDurationSec, masterLufs,
  soundtrackSha256: hash(soundtrack),
  narrationSha256: hash(narration),
  scoreSha256: digest(musicPath),
  audioSha256: digest(masterPath),
  arrangements, tones, shore, strikes,
};
// Keep one second of energy in each row for reviewable diffs.
const rows = [];
for (let i = 0; i < energy.length; i += cut.fps) rows.push(energy.slice(i, i + cut.fps).join(", "));
const json = JSON.stringify(metadata, null, 2).slice(0, -2) + ',\n  "frameEnergy": [\n    ' +
  rows.join(",\n    ") + "\n  ]\n}\n";
writeFileSync(resolve(dir, "score.generated.json"), json);
console.log("[score]", master, masterLufs, "LUFS integrated");
