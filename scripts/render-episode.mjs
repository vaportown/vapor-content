#!/usr/bin/env node
/**
 * Single-bundle Remotion renderer for vapor-content episodes.
 *
 * Usage:
 *   npm run render -- --episode=ocean-sim --composition=OceanSim-DeepDive-16x9
 *   npm run render -- --episode=ocean-sim --composition=OceanSim-DeepDive-16x9 --stills-only
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import {
  renderMedia,
  renderStill,
  selectComposition,
} from "@remotion/renderer";

const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const ENTRY_POINT = resolve(REPO_ROOT, "src/index.ts");
const PUBLIC_DIR = resolve(REPO_ROOT, "public");
const OUT_DIR = resolve(REPO_ROOT, "out");
const STILLS_DIR = resolve(OUT_DIR, "stills");

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(STILLS_DIR, { recursive: true });

function argVal(prefix) {
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : null;
}

const episode = argVal("--episode=") ?? "ocean-sim";
const compositionId =
  argVal("--composition=") ??
  (episode === "tla101"
    ? "TLA-101-Comprehensive-16x9"
    : episode === "synth-101"
      ? "Synth101-DeepDive-16x9"
      : "OceanSim-DeepDive-16x9");
const stillsOnly = process.argv.includes("--stills-only");
const videosOnly = process.argv.includes("--videos-only");

const narrationPath = resolve(
  REPO_ROOT,
  "src/episodes",
  episode,
  "narration.generated.json",
);
let keyframes = [{ name: "01-opening", frame: 90 }];
if (existsSync(narrationPath)) {
  const narration = JSON.parse(readFileSync(narrationPath, "utf8"));
  const fps = narration.fps ?? 30;
  keyframes = narration.stations.map((st, idx) => {
    const sampleSec = st.startSec + (st.endSec - st.startSec) * 0.7;
    return {
      name: `${String(idx + 1).padStart(2, "0")}-${st.id}`,
      frame: Math.min(narration.totalFrames - 2, Math.round(sampleSec * fps)),
    };
  });
}

const t0 = Date.now();
console.log("[render] Bundling Remotion project once...");
const serveUrl = await bundle({
  entryPoint: ENTRY_POINT,
  publicDir: PUBLIC_DIR,
});
console.log(`[render] Ready in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

const composition = await selectComposition({ serveUrl, id: compositionId });

if (!videosOnly) {
  for (const kf of keyframes) {
    const outStill = resolve(STILLS_DIR, `${compositionId}-${kf.name}.png`);
    await renderStill({
      composition,
      serveUrl,
      output: outStill,
      frame: kf.frame,
      imageFormat: "png",
      chromiumOptions: { gl: "angle" },
    });
  }
  console.log(`[render] Stills: ${compositionId} (${keyframes.length} PNGs)`);
}

if (!stillsOnly) {
  const outMp4 = resolve(OUT_DIR, `${compositionId}.mp4`);
  const renderStart = Date.now();
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    pixelFormat: "yuv420p",
    crf: 18,
    imageFormat: "png",
    outputLocation: outMp4,
    chromiumOptions: { gl: "angle" },
  });
  console.log(
    `[render] Video:  ${outMp4} (${((Date.now() - renderStart) / 1000).toFixed(1)}s)`,
  );
}

console.log(`\nDone in ${((Date.now() - t0) / 1000).toFixed(1)}s!`);
