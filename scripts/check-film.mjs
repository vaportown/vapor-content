#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { notes, subtitles } from "./film-delivery.mjs";
import { readFilm } from "./film.mjs";
import { checkPicture } from "./film-picture.mjs";
import { writeReview } from "./film-review.mjs";
import { compositions } from "../src/episodes/catalog.ts";

const root = resolve(import.meta.dirname, "..");
const assert = (ok, message) => { if (!ok) throw new Error(message); };

export function checkStreams({ streams, chapters, format }, { cut, sources, script, score }) {
  const video = streams.find(s => s.codec_type === "video");
  const audio = streams.find(s => s.codec_type === "audio");
  const duration = cut.totalFrames / cut.fps;
  const [n, d] = (video?.avg_frame_rate ?? "").split("/").map(Number);
  assert(video?.codec_name === "h264" && video.width === 1920 && video.height === 1080 &&
    video.pix_fmt === "yuv420p" && Number(video.nb_frames) === cut.totalFrames &&
    n / d === cut.fps && Math.abs(Number(video.duration) - duration) < .001,
    "The decoded H.264 picture disagrees with the 1080p frame clock.");
  assert(audio?.codec_name === "aac" && audio.channels === 2 && Number(audio.sample_rate) === score.sampleRate &&
    Math.abs(Number(audio.duration) - duration) <= 1 / cut.fps + 1024 / score.sampleRate,
    "Expected stereo AAC aligned to the picture.");
  assert(format.tags?.title === script.title && chapters.length === cut.stations.length &&
    chapters.every((c, i) => c.tags?.title === sources.chapters[cut.stations[i].id] &&
      Math.abs(Number(c.start_time) - cut.stations[i].startSec) < .002),
    "The title or chapter list differs from the edit.");
}

// Decode a small mono reference to compare the *content* of the audio.
// A previous take can fit the same number of frames and have the same LUFS.
function reference(file) {
  const raw = execFileSync("ffmpeg", ["-v", "error", "-nostdin", "-xerror", "-i", file,
    "-map", "0:a:0", "-ar", "8000", "-ac", "1", "-f", "f32le", "-"], { maxBuffer: 256 * 1024 * 1024 });
  return new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
}

export function correlation(a, b) {
  let dot = 0, aa = 0, bb = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    dot += a[i] * b[i];
    aa += a[i] ** 2;
    bb += b[i] ** 2;
  }
  return dot / Math.sqrt(aa * bb);
}

export async function checkVideo(film, stem) {
  const file = stem + ".mp4";
  const report = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_streams",
    "-show_chapters", "-show_format", "-of", "json", file]));
  checkStreams(report, film);
  assert(readFileSync(stem + ".en.vtt", "utf8") === subtitles(film) &&
    readFileSync(stem + ".notes.md", "utf8") === notes(film), "Refresh the captions and source notes.");
  const same = correlation(reference(resolve(root, "public", film.score.audioFile)), reference(file));
  assert(same > .98, "The movie does not match the timed mix. Audio correlation " + same);
  const result = spawnSync("ffmpeg", ["-nostdin", "-hide_banner", "-nostats", "-xerror", "-i", file,
    "-map", "0:a:0", "-af", "ebur128=peak=true:framelog=verbose", "-f", "null", "-"], { encoding: "utf8" });
  if (result.error) throw result.error;
  assert(result.status === 0, result.stderr);
  const summary = result.stderr.split("Summary:").at(-1);
  const lufs = Number(/\bI:\s+(-?[\d.]+) LUFS/.exec(summary)?.[1]);
  const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(summary)?.[1]);
  console.log("[film] Decoded audio", lufs, "LUFS,", peak, "dBTP, mix correlation", same.toFixed(5));
  assert(Number.isFinite(peak) && peak <= -1 && Math.abs(lufs - film.score.masterLufs) < 1,
    "Review peak headroom and the change in loudness after encoding.");
  return { ...await checkPicture(film, stem), lufs, peak };
}

async function main() {
  const { values: options } = parseArgs({ options: {
    episode: { type: "string" }, composition: { type: "string" },
    video: { type: "boolean" }, "metadata-only": { type: "boolean" }, review: { type: "boolean" },
  } });
  assert(!(options.video && options["metadata-only"]), "Choose either --video or --metadata-only.");
  assert(!options.review || options.video, "Use --review with --video to check the exported film.");
  const film = readFilm(options.episode, { audio: !options["metadata-only"], edition: options.composition });
  const { cut, lines, warnings } = film;
  console.log("[film]", film.script.title, "|", cut.stations.length, "chapters,", cut.phrases.length,
    "cues,", cut.totalFrames, "frames,", lines.length, "caption lines,", cut.totalDurationSec, "seconds");
  if (film.beats.length) {
    console.log("[film]", film.sources.story.question);
    for (const { startSec, role, shot } of film.beats) console.log("[film]", startSec+"s", role, "|", shot);
    for (const prompt of film.prompts) console.warn("[film]", prompt);
  }
  for (const warning of warnings) console.warn("[film]", warning);
  if (options.video) {
    const id = options.composition ?? compositions.get(options.episode);
    assert(id && /^[\w-]+$/.test(id), "Supply --composition=<id>.");
    const stem = resolve(root, "out", id);
    const report = await checkVideo(film, stem);
    if (options.review) await writeReview(film, stem, report);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
