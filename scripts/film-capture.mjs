import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { frameRanges, grayFrames, inspectFrame } from "./film-picture.mjs";

// Keep only one batch of lossless frames. Include both neighbours, even
// across a batch boundary, without capturing or encoding any frame twice.
export function* batches(total, count = 360) {
  for (let start = 0; start < total; start += count) {
    const end = Math.min(total, start + count);
    yield {
      start, end, first: Math.max(0, start - 1), until: Math.min(end + 1, total),
      fresh: start === 0 ? 0 : start + 1,
    };
  }
}

export async function reviewBatch(film, { start, end }, decode, recapture) {
  function inspect() {
    const frame = decode();
    const missing = [], flashes = [];
    for (let i = start; i < end; i++) {
      const { gap, flash, wash } = inspectFrame(film, i, frame(i - 1), frame(i), frame(i + 1));
      if (gap >= 0 || wash) missing.push(i);
      if (flash) flashes.push(i);
    }
    return { missing, flashes };
  }
  let { missing, flashes } = inspect();
  const retry = [...new Set([...missing, ...flashes])].sort((a, b) => a - b);
  if (retry.length) {
    // Ask for the exact same frame on a fresh tab. A neighbour or a
    // blended substitute would be incorrect at a word or a cut.
    await recapture(retry);
    ({ missing, flashes } = inspect());
  }
  if (missing.length) throw new Error("Missing caption after recapture at " + missing.join(", "));
  return flashes;
}

export async function renderFilm(renderer, options, composition, film, mix, output) {
  const dir = mkdtempSync(resolve(dirname(output), "frames-"));
  const path = i => resolve(dir, i + ".png");
  const total = film.cut.totalFrames;
  function capture(range, concurrency) {
    return renderer.renderFrames({
      ...options, ...range, composition, concurrency,
      muted: true, imageFormat: "png", outputDir: null,
      onFrameBuffer(buffer, frame) { writeFileSync(path(frame), buffer); },
    });
  }
  async function* pictures() {
    for (const batch of batches(total)) {
      const { fresh, start, end, first, until } = batch;
      if (fresh < until) {
        await capture({ frameRange: [fresh, until - 1] }, Math.min(5, availableParallelism()));
      }
      const flashes = await reviewBatch(film, batch, () => grayFrames(path("%d"), first, until),
        frames => {
          console.log("[render] Recapturing", frameRanges(frames));
          return capture({ frames }, 1);
        });
      if (flashes.length) console.warn("[render] Inspect motion at", frameRanges(flashes));
      for (let frame = start; frame < end; frame++) {
        yield readFileSync(path(frame));
        if (frame) unlinkSync(path(frame - 1));
      }
      console.log("[render]", end + "/" + total, "frames");
    }
  }
  // One continuous x264 stream keeps motion compensation across batches.
  // Encode the verified stereo master once, with no page audio resampling.
  try {
    const encoder = spawn("ffmpeg", ["-nostdin", "-v", "error", "-xerror",
      "-f", "image2pipe", "-framerate", String(film.cut.fps), "-vcodec", "png", "-i", "pipe:0",
      "-i", mix, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "libx264", "-threads:v", "4",
      "-crf", "16", "-pix_fmt", "yuv420p", "-vf", "scale=out_color_matrix=bt709",
      "-color_primaries", "bt709", "-colorspace", "bt709", "-color_trc", "bt709",
      "-c:a", "aac", "-b:a", "320k", output], { stdio: ["pipe", "ignore", "inherit"] });
    const done = new Promise(resolve => {
      encoder.once("error", resolve);
      encoder.once("close", resolve);
    });
    try {
      await pipeline(pictures(), encoder.stdin);
    } finally {
      await done;
    }
    const exit = await done;
    if (exit !== 0) throw new Error("Film encoding failed (" + exit + ")");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
