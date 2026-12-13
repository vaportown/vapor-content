import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync } from "node:fs";
import { availableParallelism } from "node:os";
import { resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { studyFps, studyShots } from "../src/engine/studies/catalog.ts";
import { ringPose, ringRim, ringSize, ringWidth } from "../src/engine/studies/rings.ts";
import { previews as compositions } from "../src/episodes/catalog.ts";
import { verifyGraphic } from "./check-graphic.mjs";

const root = resolve(import.meta.dirname, "..");
const ffmpeg = ["-nostdin", "-v", "error", "-xerror"];
const workers = Math.min(12, availableParallelism());

// Compile only the in-tree study. A frame's name belongs to the edit,
// while its pose depends solely on the supplied local time.
async function capture(parent, frames, artwork, deliver) {
  const dir = mkdtempSync(resolve(parent, ".plate-"));
  try {
    const binary = resolve(dir, "armillary");
    execFileSync("c++", ["-std=c++17", "-O3", "-pthread", resolve(root, "native/armillary.cpp"), "-o", binary]);
    const macro = artwork?.macro ?? false;
    const height = macro ? 1080 : ringSize;
    const width = macro ? 1920 : ringSize;
    const bytes = width * height * 4;
    function* render() {
      for (const [i, { frame, time }] of frames.entries()) {
        const pose = ringPose(time).flatMap(({ n, radius, azimuth, tilt, spin }) => [n, radius, azimuth, tilt, spin]);
        const input = [height, workers, Number(macro), time, ringWidth, ringRim, ...pose].join(" ") + "\n";
        const rgba = execFileSync(binary, [], { input, maxBuffer: bytes + 1 });
        if (rgba.length !== bytes) throw new Error("Wrong RGBA byte count at frame " + frame);
        yield rgba;
        if ((i + 1) % studyFps === 0) console.log("[native]", i + 1, "of", frames.length, "frames");
      }
    }
    const filter = !artwork ? "format=rgba" : artwork.alpha
      ? "pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=black@0,format=rgba"
      : "color=c=0x071015:s=1920x1080:r=" + studyFps + ",format=rgb24[base];" +
        "[base][in]overlay=(W-w)/2:(H-h)/2:format=rgb:shortest=1,format=rgb24";
    // Keep the pipe bounded. One encoder numbers its input densely even
    // when the requested composition frames are far apart.
    const png = i => resolve(dir, i + ".png");
    const encoder = spawn("ffmpeg", [...ffmpeg, "-f", "rawvideo", "-pix_fmt", "rgba",
      "-video_size", width + "x" + height, "-framerate", String(studyFps), "-i", "pipe:0",
      "-vf", filter, "-fps_mode", "passthrough", "-compression_level", "1", "-start_number", "0", png("%d")],
      { stdio: ["pipe", "ignore", "inherit"] });
    const done = new Promise(resolve => {
      encoder.once("error", resolve);
      encoder.once("close", resolve);
    });
    try {
      await pipeline(render(), encoder.stdin);
    } finally {
      await done;
    }
    const exit = await done;
    if (exit !== 0) throw new Error("Native frame encoding failed (" + exit + ")");
    const count = readdirSync(dir).filter(file => /^\d+\.png$/.test(file)).length;
    if (count !== frames.length) throw new Error("Native frame encoding produced an incomplete sequence.");
    deliver(dir, png);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export async function preparePlate({ id, frames, directory }) {
  if (id !== "armillary") throw new Error("Unknown native plate.");
  const plan = Array.isArray(frames) && Array.from(frames, row => ({ frame: row?.frame, time: row?.time }));
  if (!plan || plan.some(({ frame, time }, i) =>
    !Number.isSafeInteger(frame) || frame < 0 || (i && frame <= plan[i - 1].frame) ||
    !Number.isFinite(time) || time < 0 || time >= 86400)) {
    throw new Error("Supply distinct ascending frame numbers with local times from 0 to under 86400 seconds.");
  }
  if (!plan.length) return;
  mkdirSync(directory, { recursive: true });
  if (!lstatSync(directory).isDirectory() || readdirSync(directory).length) {
    throw new Error("Use an empty directory for the native plate.");
  }
  await capture(directory, plan, null, (_, png) => {
    plan.forEach(({ frame }, i) => renameSync(png(i), resolve(directory, frame + ".png")));
  });
}

export async function renderNative({ artwork, previews, motion }) {
  const { name, alpha, macro, shot, frameRange } = artwork;
  const approved = studyShots.find(s => s.id === "armillary");
  if (shot.id !== approved.id || shot.start !== approved.start || shot.end !== approved.end ||
      shot.frame !== approved.frame || frameRange.length !== 2 ||
      frameRange[0] !== shot.start || frameRange[1] !== shot.end - 1 ||
      typeof alpha !== "boolean" || typeof macro !== "boolean" ||
      name !== "armillary-cpp" + (macro ? "-macro" : "") + (alpha ? "-alpha" : "")) {
    throw new Error("Use the registered armillary shot and output name.");
  }
  if (!previews.size || (motion && !previews.get(shot.frame)?.has(name))) {
    throw new Error("Include the armillary poster with motion.");
  }
  const posters = new Map();
  for (const [frame, names] of previews) {
    const labels = [...names];
    const numbered = name + "-frame-" + String(frame - shot.start).padStart(6, "0");
    if (!Number.isSafeInteger(frame) || frame < shot.start || frame >= shot.end || !labels.length ||
        labels.some(label => label !== numbered && (frame !== shot.frame || label !== name))) {
      throw new Error("Invalid native preview frame or filename.");
    }
    posters.set(frame, labels);
  }
  const out = resolve(root, "out");
  const stills = resolve(out, "stills");
  const prefix = compositions.studies + "-";
  mkdirSync(stills, { recursive: true });
  const list = motion ? Array.from({ length: shot.end - shot.start }, (_, i) => shot.start + i) : [...posters.keys()];
  const frames = list.map(frame => ({ frame, time: (frame - shot.start) / studyFps }));
  await capture(out, frames, artwork, (dir, png) => {
    if (motion) {
      const file = prefix + name + (alpha ? ".mov" : ".mp4");
      const staged = resolve(dir, file);
      const codec = alpha
        ? ["-c:v", "prores_ks", "-profile:v", "4", "-pix_fmt", "yuva444p10le", "-alpha_bits", "16"]
        : ["-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart"];
      execFileSync("ffmpeg", [...ffmpeg, "-framerate", String(studyFps), "-start_number", "0",
        "-start_number_range", "1", "-i", png("%d"), "-an", ...codec, "-vf", "scale=out_color_matrix=bt709",
        "-color_primaries", "bt709", "-colorspace", "bt709", "-color_trc", "bt709", staged]);
      verifyGraphic(staged, png(shot.frame - shot.start), shot, { alpha });
      renameSync(staged, resolve(out, file));
      console.log("[native] Wrote out/" + file);
    }
    for (const [frame, labels] of posters) {
      for (const label of labels) {
        const file = prefix + label + ".png";
        const staged = resolve(dir, file);
        copyFileSync(png(list.indexOf(frame)), staged);
        renameSync(staged, resolve(stills, file));
        console.log("[native] Wrote out/stills/" + file);
      }
    }
  });
}
