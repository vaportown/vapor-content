import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { frameRanges, grayFrames, inspectFrame, invalidPng } from "./film-picture.mjs";
import { layoutPrefix } from "../src/engine/lettering.ts";

// Capture tabs can visit the same frame twice or send findings out of order.
export function letteringReport() {
  const byIssue = new Map();
  return {
    receive({ text }) {
      if (!text.startsWith(layoutPrefix)) return;
      const { frame, issues } = JSON.parse(text.slice(layoutPrefix.length));
      for (const issue of issues) {
        if (!byIssue.has(issue)) byIssue.set(issue, new Set());
        byIssue.get(issue).add(frame);
      }
    },
    lines() {
      return [...byIssue].map(([issue, frames]) =>
        frameRanges([...frames].sort((a,b) => a-b)) + " · " + issue);
    },
  };
}

// Keep the last approved still until its replacement passes. A retry uses
// the same absolute frame on a fresh tab, including for a one-frame cover.
export async function captureStills(frames, capture, save, { inspect = invalidPng, print } = {}) {
  let retry = [];
  const receive = (buffer, frame) => {
    if (inspect(buffer, print?.[frame])) retry.push(frame);
    else save(buffer, frame);
  };
  await capture(frames, receive);
  if (retry.length) {
    const failed = retry.sort((a,b) => a-b);
    console.warn("[render] Recapturing incomplete stills", frameRanges(failed));
    retry = [];
    await capture(failed, receive, true);
    if (retry.length) throw new Error("Repeated raster or missing print after recapture at " + frameRanges(retry));
  }
}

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
    const missing = [], flashes = [], repeats = [], dropped = new Map();
    for (let i = start; i < end; i++) {
      const { gap, flash, wash, tiled, missing: label } = inspectFrame(film, i, frame(i - 1), frame(i), frame(i + 1));
      if (label) dropped.set(i, label);
      if (tiled) repeats.push(i);
      if (gap >= 0 || wash) missing.push(i);
      if (flash) flashes.push(i);
    }
    return { missing, flashes, repeats, dropped };
  }
  let { missing, flashes, repeats, dropped } = inspect();
  const retry = [...new Set([...missing, ...flashes, ...repeats, ...dropped.keys()])].sort((a, b) => a - b);
  if (retry.length) {
    // Ask for the exact same frame on a fresh tab. A neighbour or a
    // blended substitute would be incorrect at a word or a cut.
    await recapture(retry);
    ({ missing, flashes, repeats, dropped } = inspect());
  }
  if (repeats.length) throw new Error("Repeated raster after recapture at " + frameRanges(repeats));
  if (dropped.size) throw new Error("Missing print after recapture at " +
    [...dropped].map(([frame, name]) => frame + " (" + name + ")").join(", "));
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
