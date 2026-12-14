import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, resolve } from "node:path";
import { CAPTION, lineAt } from "../src/engine/edit.ts";
import { stillsFor } from "./film-previews.mjs";

// Work on area averages, so film grain and the encoder's chroma subsampling
// cannot dominate the comparison. Retain only the last two frames in memory.
const width = 320, height = 180, size = width * height;
const scale = ["-vf", "scale=320:180:flags=area:out_color_matrix=bt709:out_range=full,format=gray",
  "-fps_mode", "passthrough", "-f", "rawvideo", "-"];
const flags = ["-nostdin", "-v", "error", "-xerror"];

// A tiled capture can pass both caption checks. Look for matching texture
// one period apart and distinct texture half a period apart, on both axes.
// Work above the subtitle wash. Allow for H.264 and fractional sample shifts.
export function repeatedRaster(frame) {
  const rows = Math.floor(height * CAPTION.top / 1080);
  function repeats(vertical) {
    const length = vertical ? rows : width;
    for (let shift = Math.ceil(length / 6); shift <= length / 2; shift++) {
      const stride = vertical ? width : 1;
      const full = shift * stride, half = Math.round(shift / 2) * stride;
      const right = vertical ? width : width - shift;
      const bottom = vertical ? rows - shift : rows;
      let delta = 0, contrast = 0, n = 0;
      for (let y = 3; y < bottom; y += 7) {
        for (let x = 1; x < right; x += 7) {
          const i = y * width + x;
          delta += Math.abs(frame[i] - frame[i + full]);
          contrast += Math.abs(frame[i] - frame[i + half]);
          n++;
        }
      }
      if (contrast > 1.5*n && delta < 1.9*n && delta * 5 < contrast) return true;
    }
    return false;
  }
  return repeats(true) && repeats(false);
}

const readStill = path => execFileSync("ffmpeg", [...flags, "-i", path, "-frames:v", "1", ...scale]);

export function invalidPng(buffer, checks, decode = readStill) {
  // A large PNG on synchronous stdin can stall the capture callback even
  // after the decoder has produced the whole frame. Give it a seekable file.
  const dir = mkdtempSync(resolve(tmpdir(), "vapor-still-"));
  try {
    const path = resolve(dir, "still.png");
    writeFileSync(path, buffer);
    const frame = decode(path);
    if (frame.length !== size) throw new Error("Incomplete poster.");
    return repeatedRaster(frame) || Boolean(missingPrint(frame, checks));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function grayFrames(pattern, first, end) {
  const bytes = (end - first) * size;
  const gray = execFileSync("ffmpeg", [...flags, "-start_number", String(first),
    "-start_number_range", "1", "-i", pattern, "-frames:v", String(end - first), ...scale],
    { maxBuffer: bytes + size });
  if (gray.length !== bytes) throw new Error("Incomplete PNG sequence at frame " + first);
  return i => i < first || i >= end ? undefined : gray.subarray((i - first) * size, (i - first + 1) * size);
}

export function comparePicture(frame, reference) {
  if (frame.length !== reference.length || !frame.length) throw new Error("Different picture sizes.");
  let difference = 0, missing = 0;
  for (let i = 0; i < frame.length; i++) {
    const delta = Math.abs(frame[i] - reference[i]);
    difference += delta;
    if (delta > 58) missing++;
  }
  return { mean: difference / frame.length, large: missing / frame.length };
}

export function flashPixels(left, middle, right) {
  let count = 0;
  for (let i = 0; i < middle.length; i++) {
    // Isolated change followed by an immediate return to the original tone.
    if (Math.abs(middle[i] - left[i]) > 62 && Math.abs(middle[i] - right[i]) > 62 &&
        Math.abs(right[i] - left[i]) < 15) count++;
  }
  return count;
}

// Include isolated late failures even when a scrolling list triggers an
// entire run of early warnings. All callers pass sorted frame numbers.
export function frameRanges(numbers) {
  const ranges = [];
  for (const n of numbers) {
    const last = ranges.at(-1);
    if (last && last.end + 1 === n) last.end = n;
    else ranges.push({ start: n, end: n });
  }
  return ranges.map(({ start, end }) => start === end ? start : start + "-" + end).join(", ");
}

// A dropped Chromium tile can erase the start of a caption while leaving
// the rest perfectly legible. Measure each letter or digit separately in
// the centred OpenMono line. Spaces and punctuation may carry too little
// ink to survive the area filter. This tests contrast, not the spelling.
export function missingInk(frame, text) {
  const scale = height / 1080;
  const advance = CAPTION.fontSize * CAPTION.advanceEm * scale;
  const y0 = Math.floor(CAPTION.top * scale);
  const y1 = Math.floor((CAPTION.top + CAPTION.height) * scale);
  const chars = Array.from(text);
  for (const [i, char] of chars.entries()) {
    if (!/[\p{L}\p{N}]/u.test(char)) continue;
    const centre = width / 2 + (i - (chars.length - 1) / 2) * advance;
    const left = Math.floor(centre - .4 * advance);
    const right = Math.floor(centre + .4 * advance);
    let min = 255, max = 0;
    for (let y = y0; y < y1; y++) {
      for (let x = left; x <= right; x++) {
        const pixel = frame[width * y + x];
        min = Math.min(min, pixel);
        max = Math.max(max, pixel);
      }
    }
    if (max - min < 68) return i;
  }
  return -1;
}

// The wash is opaque on paper and 94% ink on a night scene. The
// bottom scan line is below all letters. Even a white facet behind it
// cannot lift the night matte above 30. Allow for YUV ringing.
export function brokenWash(frame) {
  const bottom = frame.subarray(size - width);
  const paper = bottom[width / 2] > 128;
  return bottom.some(x => paper ? x < 212 : x > 38);
}

// A whole tile can drop for several frames without an isolated flash.
// Each area is in 1080p composition pixels. Count the samples whose
// centres fall inside it. Coverage is a fraction, independent of font size.
export function missingPrint(frame, checks = []) {
  const edge = value => Math.ceil(value * height / 1080 - .5);
  for (const { name, x, y, w, h, coverage, luma } of checks) {
    const left = edge(x), right = edge(x + w), top = edge(y), bottom = edge(y + h);
    if (!name || !(0 <= left && left < right && right <= width &&
        0 <= top && top < bottom && bottom <= height && coverage > 0 &&
        coverage <= 1 && luma >= 0 && luma < 255)) throw new Error("Invalid print area " + name);
    let ink = 0;
    for (let j = top; j < bottom; j++) {
      for (let i = left; i < right; i++) if (frame[j * width + i] > luma) ink++;
    }
    if (ink < (right - left) * (bottom - top) * coverage) return name;
  }
}

export function inspectFrame({ cut, lines, print }, index, before, frame, after) {
  const line = lineAt(lines, index / cut.fps);
  const gap = line ? missingInk(frame, line.words.map(w => w.text).join(" ")) : -1;
  const flash = Boolean(before && after && flashPixels(before, frame, after) >= 32);
  return { gap, flash, wash: Boolean(line && brokenWash(frame)), tiled: repeatedRaster(frame),
    missing: missingPrint(frame, print?.[index]) };
}

export async function checkPicture(film, stem) {
  const { cut, script } = film;
  const shots = stillsFor(cut, [], cut.totalFrames, script);
  const references = new Map();
  for (const [frame, names] of shots) {
    const name = names.values().next().value;
    const file = resolve(dirname(stem), "stills", basename(stem) + "-" + name + ".png");
    const gray = execFileSync("ffmpeg", [...flags, "-i", file, ...scale]);
    references.set(frame, { name, gray });
  }
  let index = 0, worst = 0;
  let before, last;
  const flashes = [], absent = [], mismatch = [], tiledFrames = [], dropped = [];
  const inspect = next => {
    if (!last) return;
    const { gap, flash, wash, tiled, missing } = inspectFrame(film, index - 1, before, last, next);
    if (missing) dropped.push((index - 1) + " (" + missing + ")");
    if (tiled) tiledFrames.push(index - 1);
    if (gap >= 0) absent.push((index - 1) + " (letter " + (gap + 1) + ")");
    if (wash) absent.push((index - 1) + " (wash)");
    if (flash) flashes.push(index - 1);
  };
  await decodeMovie(stem + ".mp4", cut.totalFrames, frame => {
    const reference = references.get(index);
    if (reference) {
      const { mean, large } = comparePicture(frame, reference.gray);
      worst = Math.max(worst, mean);
      if (mean > 3 || large > .001) mismatch.push(reference.name);
    }
    inspect(frame);
    before = last;
    last = frame;
    index++;
  });
  inspect();
  if (tiledFrames.length) throw new Error("Repeated raster at frames " + frameRanges(tiledFrames));
  if (dropped.length) throw new Error("Missing print at " + dropped.join(", "));
  // A fast-moving dot or a deliberate strobe can also trigger this diagnostic.
  if (flashes.length) console.warn("[film] Inspect transients at frames", frameRanges(flashes));
  if (mismatch.length) throw new Error("Picture differs from station PNGs at " + mismatch.join(", "));
  if (absent.length) throw new Error("Missing caption detail in " + absent.length + " frames including " + absent.slice(0, 16).join(", "));
  console.log("[film]", index, "frames,", references.size, "matching station previews, worst mean luma delta",
    worst.toFixed(2), "of 255,", flashes.length, "transients");
  return { frames: index, flashes };
}

async function decodeMovie(file, count, receive) {
  const decoder = spawn("ffmpeg", [...flags, "-i", file, "-map", "0:v:0", ...scale],
    { stdio: ["ignore", "pipe", "inherit"] });
  const done = new Promise(resolve => {
    decoder.once("error", resolve);
    decoder.once("close", resolve);
  });
  let index = 0, pending = Buffer.alloc(0);
  for await (const chunk of decoder.stdout) {
    pending = Buffer.concat([pending, chunk]);
    while (pending.length >= size) {
      receive(pending.subarray(0, size), index++);
      pending = pending.subarray(size);
    }
  }
  const exit = await done;
  if (exit !== 0 || index !== count || pending.length) throw new Error("Incomplete picture decode.");
}

export async function checkRasterMovie(file, count, print, first = 0) {
  const tiled = [], dropped = [];
  await decodeMovie(file, count, (frame, index) => {
    const missing = missingPrint(frame, print?.[first + index]);
    if (missing) dropped.push((first + index) + " (" + missing + ")");
    if (repeatedRaster(frame)) tiled.push(first + index);
  });
  if (tiled.length) throw new Error("Repeated raster at frames " + frameRanges(tiled));
  if (dropped.length) throw new Error("Missing print at " + dropped.join(", "));
}
