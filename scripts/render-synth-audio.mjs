#!/usr/bin/env node
/**
 * Deterministic Vapor Music audio + analysis asset generator for Episode 03 (synth-101).
 *
 * Uses the upgraded `vapor-music` SDK (`vapor-music`, `vapor-music/dsp`, `vapor-music/audio`,
 * `vapor-music/analyze`) to synthesize real PCM audio clips and precomputed spectrogram/waveform
 * data so both the soundtrack and every visualization come from authentic vapor-music DSP.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { render, encodeWav, spectrogram } from "vapor-music";
import { adsr, clamp, midiHz, pulseWave, sawWave, sine, svf, triWave } from "vapor-music/dsp";
import { oscilloscope, spectrum } from "vapor-music/analyze";

const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const AUDIO_DIR = resolve(REPO_ROOT, "public/audio");
const EP_DIR = resolve(REPO_ROOT, "src/episodes/synth-101");
mkdirSync(AUDIO_DIR, { recursive: true });

const RATE = 44100;

function normalizePeak(left, right, target = 0.72) {
  let peak = 1e-6;
  for (let i = 0; i < left.length; i++) {
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  }
  const g = target / peak;
  for (let i = 0; i < left.length; i++) {
    left[i] *= g;
    right[i] *= g;
  }
}

function fadeEdges(left, right, fadeSec = 0.04) {
  const n = Math.min(Math.round(fadeSec * RATE), Math.floor(left.length / 4));
  for (let i = 0; i < n; i++) {
    const g = i / n;
    left[i] *= g;
    right[i] *= g;
    left[left.length - 1 - i] *= g;
    right[right.length - 1 - i] *= g;
  }
}

// 1. Render a full multi-track electronic score via vapor-music's URL score engine
const FULL_TRACK_SCORE = [
  "v19.Synth-101-Demo",
  "tempo=120",
  "key=D.dor",
  "space=hall.decay34",
  "echo=8d.fb36",
  "drums:k909.lp9500",
  "bass:contour.duck35",
  "arp:celestial.dly18",
  "keys:dx.rev22",
  "pad:warm.duck45",
  "A=chords:i9,i9,IV9,IV9;drums:~deep;bass:1--1--1-,1--1-n1-;arp:~phase5;keys:x---....,..x-----;pad:x;pad.lp:600~5200",
  "B=A;chords:bVIImaj7,bVIImaj7,vm9,IV13;arp.oct:1;pad.lp:900~7500",
  "form=A.B",
].join("/");

console.log("[synth-audio] Rendering full multi-track vapor-music electronic score...");
const fullMix = render(FULL_TRACK_SCORE, { rate: RATE });
// Trim cleanly to 16 seconds with smooth fade
const mixLen = Math.min(fullMix.left.length, Math.round(16 * RATE));
const mixL = fullMix.left.slice(0, mixLen);
const mixR = fullMix.right.slice(0, mixLen);
normalizePeak(mixL, mixR, 0.72);
fadeEdges(mixL, mixR, 0.12);
writeFileSync(resolve(AUDIO_DIR, "synth-101-fullmix.wav"), encodeWav(mixL, mixR, RATE));

// 2. Build the 4-stage Hook Sizzle Reel audio (21s):
//    0..5s:   Warm detuned analog saw pad + sub (D minor 9 chord)
//    5..10s:  Resonant SVF acid filter sweep over PolyBLEP sawtooth bassline
//    10..15s: Glassy FM electric keys + metallic bell overtones
//    15..21s: Full multi-track vapor-music groove fade-in
console.log("[synth-audio] Synthesizing 21s 4-regime Hook sizzle soundtrack...");
const hookSec = 21.0;
const hookN = Math.round(hookSec * RATE);
const hookL = new Float32Array(hookN);
const hookR = new Float32Array(hookN);

// Segment 1 (0..5.2s): Lush detuned unison saw pad through slow SVF
{
  const pitches = [50, 57, 60, 64, 69]; // D3, A3, C4, E4, A4 (Dm9)
  const fL = svf(RATE), fR = svf(RATE);
  const start = 0, end = Math.round(5.4 * RATE);
  const phases = pitches.flatMap((p) => [
    { hz: midiHz(p) * 0.996, ph: 0, pan: 0.3 },
    { hz: midiHz(p) * 1.004, ph: 0.37, pan: 0.7 },
  ]);
  for (let i = start; i < end; i++) {
    const t = i / RATE;
    const env = clamp(t / 0.45, 0, 1) * clamp((5.4 - t) / 0.65, 0, 1);
    const cut = 340 + 1800 * (0.5 - 0.5 * Math.cos((t / 5.4) * Math.PI * 2));
    fL.set(cut, 0.35);
    fR.set(cut * 1.04, 0.35);
    let sl = 0, sr = 0;
    for (const o of phases) {
      const step = o.hz / RATE;
      const w = sawWave(o.ph, step);
      sl += w * (1 - o.pan);
      sr += w * o.pan;
      o.ph += step;
      if (o.ph >= 1) o.ph -= 1;
    }
    hookL[i] += fL.run(sl * 0.14) * env;
    hookR[i] += fR.run(sr * 0.14) * env;
  }
}

// Segment 2 (4.8..10.2s): Resonant acid SVF filter sweep over 16th-note saw/pulse bass
{
  const notes = [38, 38, 50, 38, 45, 38, 48, 41]; // D2 acid riff
  const fL = svf(RATE), fR = svf(RATE);
  const start = Math.round(4.8 * RATE), end = Math.round(10.3 * RATE);
  let ph = 0;
  for (let i = start; i < end; i++) {
    const t = (i - start) / RATE;
    const envWin = clamp(t / 0.35, 0, 1) * clamp((5.5 - t) / 0.45, 0, 1);
    const stepIdx = Math.floor(t * 4) % notes.length;
    const localT = (t * 4) % 1;
    const hz = midiHz(notes[stepIdx]);
    const step = hz / RATE;
    const noteEnv = adsr({ a: 0.005, d: 0.14, s: 0.28, r: 0.06 }, 0.18)(localT * 0.25);
    const sweep = 220 + 3600 * Math.pow(Math.sin((t / 5.5) * Math.PI), 1.4);
    fL.set(sweep + 1200 * noteEnv, 0.78);
    fR.set(sweep * 1.03 + 1200 * noteEnv, 0.78);
    const raw = sawWave(ph, step) * 0.65 + pulseWave(ph, step, 0.32) * 0.35;
    ph += step;
    if (ph >= 1) ph -= 1;
    hookL[i] += fL.run(raw) * noteEnv * envWin * 0.55;
    hookR[i] += fR.run(raw) * noteEnv * envWin * 0.55;
  }
}

// Segment 3 (9.8..15.2s): Glassy FM Electric Keys + Metallic Bell Chimes
{
  const chords = [
    { at: 0.0, notes: [62, 69, 72, 76], ratio: 2.0, idx: 2.2 },
    { at: 1.3, notes: [60, 67, 71, 74], ratio: 2.0, idx: 2.6 },
    { at: 2.6, notes: [65, 72, 76, 81], ratio: 2.76, idx: 3.1 }, // metallic bell
    { at: 3.9, notes: [62, 69, 74, 79], ratio: 2.76, idx: 2.8 },
  ];
  const baseStart = Math.round(9.8 * RATE);
  for (const ch of chords) {
    const s0 = baseStart + Math.round(ch.at * RATE);
    const durN = Math.round(1.9 * RATE);
    for (let k = 0; k < ch.notes.length; k++) {
      const hz = midiHz(ch.notes[k]);
      const pan = 0.25 + (k / Math.max(1, ch.notes.length - 1)) * 0.5;
      const cStep = hz / RATE;
      const mStep = (hz * ch.ratio) / RATE;
      let cp = 0, mp = 0;
      for (let i = 0; i < durN && s0 + i < hookN; i++) {
        const t = i / RATE;
        const amp = (1 - Math.exp(-t / 0.005)) * Math.exp(-t / 0.72);
        const modIdx = ch.idx * Math.exp(-t / 0.32);
        const sample = sine(cp + (modIdx / (2 * Math.PI)) * sine(mp)) * amp * 0.24;
        hookL[s0 + i] += sample * (1 - pan);
        hookR[s0 + i] += sample * pan;
        cp += cStep; if (cp >= 1) cp -= 1;
        mp += mStep; if (mp >= 1) mp -= 1;
      }
    }
  }
}

// Segment 4 (14.4..21.0s): Full vapor-music electronic groove crossfading in!
{
  const start = Math.round(14.4 * RATE);
  for (let i = start; i < hookN; i++) {
    const j = i - start;
    const t = j / RATE;
    const fade = clamp(t / 0.55, 0, 1) * clamp((hookSec - i / RATE) / 0.6, 0, 1);
    hookL[i] += (mixL[j % mixL.length] ?? 0) * fade * 0.85;
    hookR[i] += (mixR[j % mixR.length] ?? 0) * fade * 0.85;
  }
}

normalizePeak(hookL, hookR, 0.68);
fadeEdges(hookL, hookR, 0.08);
writeFileSync(resolve(AUDIO_DIR, "synth-101-hook.wav"), encodeWav(hookL, hookR, RATE));

// 3. Synthesize short clean station demo clips (waveforms, filter sweep, FM sweep)
function writeMonoDemo(filename, samples) {
  const l = new Float32Array(samples);
  const r = new Float32Array(samples);
  normalizePeak(l, r, 0.58);
  fadeEdges(l, r, 0.03);
  writeFileSync(resolve(AUDIO_DIR, filename), encodeWav(l, r, RATE));
}

// 4-waveform demonstration (Sine, Triangle, Square, Sawtooth @ 220 Hz, 1.5s each = 6s)
{
  const segN = Math.round(1.5 * RATE);
  const out = new Float32Array(segN * 4);
  const hz = 220, step = hz / RATE;
  const fns = [
    (p) => sine(p),
    (p) => triWave(p),
    (p) => pulseWave(p, step, 0.5),
    (p) => sawWave(p, step),
  ];
  for (let w = 0; w < 4; w++) {
    let ph = 0;
    for (let i = 0; i < segN; i++) {
      const t = i / RATE;
      const env = clamp(t / 0.03, 0, 1) * clamp((1.5 - t) / 0.08, 0, 1);
      out[w * segN + i] = fns[w](ph) * env * 0.6;
      ph += step; if (ph >= 1) ph -= 1;
    }
  }
  writeMonoDemo("synth-101-waveforms.wav", out);
}

// Resonant SVF filter sweep demo (6s)
{
  const n = Math.round(6.0 * RATE);
  const out = new Float32Array(n);
  const f = svf(RATE);
  const notes = [110, 165, 220, 261.63];
  const phs = notes.map(() => 0);
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const cut = 180 * Math.pow(36, 0.5 - 0.5 * Math.cos((t / 6.0) * Math.PI * 2));
    const res = 0.25 + 0.58 * Math.sin((t / 6.0) * Math.PI);
    f.set(cut, res);
    let s = 0;
    for (let k = 0; k < notes.length; k++) {
      const step = notes[k] / RATE;
      s += sawWave(phs[k], step) * 0.25;
      phs[k] += step; if (phs[k] >= 1) phs[k] -= 1;
    }
    const env = clamp(t / 0.08, 0, 1) * clamp((6.0 - t) / 0.2, 0, 1);
    out[i] = f.run(s) * env;
  }
  writeMonoDemo("synth-101-filter.wav", out);
}

// FM sideband sweep demo (6s: harmonic 1:2 electric piano -> inharmonic 1:2.76 bell)
{
  const n = Math.round(6.0 * RATE);
  const out = new Float32Array(n);
  const hz = 220;
  let cp = 0, mp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const ratio = t < 3.0 ? 2.0 : 2.76;
    const localT = t % 3.0;
    const idx = 0.2 + 4.0 * Math.sin((localT / 3.0) * Math.PI);
    const env = clamp(localT / 0.03, 0, 1) * clamp((3.0 - localT) / 0.12, 0, 1);
    out[i] = sine(cp + (idx / (2 * Math.PI)) * sine(mp)) * env * 0.65;
    cp += hz / RATE; if (cp >= 1) cp -= 1;
    mp += (hz * ratio) / RATE; if (mp >= 1) mp -= 1;
  }
  writeMonoDemo("synth-101-fm.wav", out);
}

// 4. Precompute compact analysis snapshots for Remotion rendering (30fps hook & fullmix spectrogram)
console.log("[synth-audio] Extracting deterministic vapor-music spectrogram & 30fps scope/spectrum tracks...");
const hookMono = new Float32Array(hookN);
for (let i = 0; i < hookN; i++) hookMono[i] = (hookL[i] + hookR[i]) * 0.5;

const FPS = 30;
const hookFrames = Math.ceil(hookSec * FPS);
const hookScopes = [];
const hookSpecs = [];
for (let f = 0; f < hookFrames; f++) {
  const t = f / FPS;
  const sc = oscilloscope(hookMono, RATE, { startSec: t, windowSec: 0.018, count: 96, trigger: "rising" });
  const sp = spectrum(hookMono, RATE, { startSec: t, size: 2048, bins: 44, low: 50, high: 12000, floorDb: -68 });
  hookScopes.push(Array.from(sc.samples, (v) => Math.round(v * 1000) / 1000));
  hookSpecs.push(Array.from(sp.normalized, (v) => Math.round(v * 1000) / 1000));
}

const fullSpec = spectrogram(mixL, mixR, RATE, { columns: 160, rows: 48, low: 45, high: 12000, size: 2048 });
const mixMono = new Float32Array(mixL.length);
for (let i = 0; i < mixL.length; i++) mixMono[i] = (mixL[i] + mixR[i]) * 0.5;
const mixFrames = Math.ceil((mixL.length / RATE) * FPS);
const mixSpecs = [];
for (let f = 0; f < mixFrames; f++) {
  const sp = spectrum(mixMono, RATE, { startSec: f / FPS, size: 2048, bins: 36, low: 50, high: 12000, floorDb: -68 });
  mixSpecs.push(Array.from(sp.normalized, (v) => Math.round(v * 1000) / 1000));
}

const outData = {
  rate: RATE,
  fps: FPS,
  score: FULL_TRACK_SCORE,
  hook: {
    durationSec: hookSec,
    scopes: hookScopes,
    specs: hookSpecs,
  },
  fullMix: {
    durationSec: Number((mixL.length / RATE).toFixed(3)),
    spectrogram: {
      columns: fullSpec.columns,
      rows: fullSpec.rows,
      data: Array.from(fullSpec.data, (db) => Math.round(clamp((db + 68) / 68, 0, 1) * 1000) / 1000),
    },
    specs: mixSpecs,
  },
};

writeFileSync(resolve(EP_DIR, "synth-tracks.generated.json"), JSON.stringify(outData) + "\n", "utf8");
console.log(
  `[synth-audio] Wrote 5 WAV demos + synth-tracks.generated.json (${hookFrames} hook frames, ${fullSpec.columns}x${fullSpec.rows} spectrogram)`,
);
