#!/usr/bin/env node
/**
 * npm run render -- --episode=ocean-sim --composition=OceanSim-DeepDive-16x9
 * npm run render -- --episode=absolute-shtuka --stills-only --frames=0,100,250
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { withRenderBrowser } from "./render-browser.mjs";
import { verifyGraphic } from "./check-graphic.mjs";
import { readFilm } from "./film.mjs";
import { verifyFigures } from "./figures.mjs";
import { captureStills, letteringReport, renderFilm } from "./film-capture.mjs";
import { checkRasterMovie } from "./film-picture.mjs";
import { studyPrint } from "./film-print.mjs";
import { stillsFor } from "./film-previews.mjs";
import { finishFilm } from "./film-delivery.mjs";
import { compositions, coverId, coverText, films } from "../src/episodes/catalog.ts";
import { ringFrames } from "../src/episodes/absolute-shtuka/plate.ts";

const REPO_ROOT = resolve(import.meta.dirname, "..");
const OUT_DIR = resolve(REPO_ROOT, "out");
const STILLS_DIR = resolve(OUT_DIR, "stills");

const owners = new Map([...compositions].map(([episode, id]) => [id, episode]));

function checkComposition(episode, id, plate) {
  if (plate !== undefined &&
      (episode !== "absolute-shtuka" || id !== films[episode] || plate !== "armillary")) {
    throw new Error("Use --plate=armillary with the registered absolute-shtuka composition.");
  }
  const owner = owners.get(id);
  if (owner && episode !== owner) {
    throw new Error("Use --episode=" + owner + " with --composition=" + id + ".");
  }
}

export function renderOptions(args) {
  const { values } = parseArgs({
    args,
    options: {
      episode: { type: "string" },
      composition: { type: "string" },
      plate: { type: "string" },
      "stills-only": { type: "boolean" },
      "videos-only": { type: "boolean" },
      frames: { type: "string", multiple: true, default: [] },
    },
  });
  const episode = values.episode ?? owners.get(values.composition) ?? "ocean-sim";
  const id = values.composition ?? compositions.get(episode);
  if (!/^[\w-]+$/.test(episode) || !id || !/^[\w-]+$/.test(id)) {
    throw new Error("Supply an episode ID and a registered composition ID with --composition.");
  }
  checkComposition(episode, id, values.plate);
  if (values["videos-only"] && (values["stills-only"] || values.frames.length)) {
    throw new Error("Remove --videos-only to request stills.");
  }
  const frames = values.frames.flatMap(list => list.split(",")).map(value => {
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) {
      throw new Error("Use --frames=0,100,250 with zero-based integer frame numbers.");
    }
    return Number(value);
  });
  return { episode, id, frames, plate: values.plate, stills: !values["videos-only"], video: !values["stills-only"] };
}

export async function renderEpisode({ episode, id, frames, stills, video, previews, artwork, plate }) {
  checkComposition(episode, id, plate);
  const stem = plate ? id + "-" + plate + "-cpp" : id;
  const dir = resolve(REPO_ROOT, "src/episodes", episode);
  const path = resolve(dir, "narration.generated.json");
  const scored = Object.hasOwn(films, episode) ||
    ["soundtrack.json", "score.generated.json", "sources.json"].some(file => existsSync(resolve(dir, file)));
  const film = scored ? readFilm(episode, { audio: video, edition: stem }) : null;
  verifyFigures(episode);
  const print = episode === "studies" ? studyPrint() : film?.print;
  for (const warning of film?.warnings ?? []) console.warn("[render]", warning);
  const narration = film?.cut ?? (existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null);
  const script = film?.script ?? (narration && JSON.parse(readFileSync(resolve(dir, "script.json"), "utf8")));
  const { bundle } = await import("@remotion/bundler");
  const renderer = await import("@remotion/renderer");
  const outDir = mkdtempSync(resolve(tmpdir(), "vapor-episode-"));
  const start = Date.now();
  try {
    console.log(`[render] Bundling ${id}`);
    const serveUrl = await bundle({
      entryPoint: resolve(REPO_ROOT, "src/index.ts"),
      publicDir: resolve(REPO_ROOT, "public"),
      outDir,
    });
    if (plate) {
      const { preparePlate } = await import("./native-plate.mjs");
      const selected = video ? undefined : stillsFor(narration, frames, narration.totalFrames, script).keys();
      const poses = ringFrames(narration, selected);
      console.log("[render] Tracing", poses.length, "frames of", plate);
      await preparePlate({ id: plate, frames: poses, directory: resolve(outDir, "public/plates") });
    }
    await withRenderBrowser(renderer, REPO_ROOT, async browser => {
      const lettering = letteringReport();
      const inputProps = artwork ? { transparent: artwork.alpha } : film ? { reviewType: true, ...(plate && { plate }) } : {};
      const options = { ...browser, serveUrl, inputProps, onBrowserLog: lettering.receive };
      const composition = await renderer.selectComposition({ ...options, id });
      const { durationInFrames, fps } = composition;
      if (narration && (narration.fps !== fps || narration.totalFrames !== durationInFrames)) {
        throw new Error(`The narration clock for ${episode} does not match ${id}.`);
      }
      mkdirSync(STILLS_DIR, { recursive: true });
      if (stills) {
        if (Object.hasOwn(coverText, episode) && id === films[episode]) {
          if (coverText[episode].join(" ") !== script.title) throw new Error("Update the cover title for " + episode);
          const cover = await renderer.selectComposition({ ...options, id: coverId(episode) });
          const output = resolve(STILLS_DIR, stem + "-cover.png");
          await captureStills([0], async (_, receive) => {
            const { buffer } = await renderer.renderStill({ ...options, composition: cover, frame: 0, imageFormat: "png" });
            receive(buffer, 0);
          }, buffer => writeFileSync(output, buffer));
          console.log("[render] Cover → out/stills/" + stem + "-cover.png");
        }
        const outputs = previews ?? stillsFor(narration, frames, durationInFrames, script);
        await captureStills([...outputs.keys()].sort((a, b) => a - b),
          (frames, onFrameBuffer, retry) => renderer.renderFrames({
            ...options, composition, frames, onFrameBuffer,
            // Each worker keeps a copy of the volume and the scene textures.
            concurrency: retry ? 1 : Math.min(3, availableParallelism()),
            imageFormat: "png", outputDir: null, muted: true,
          }), (buffer, frame) => {
            for (const name of outputs.get(frame)) {
              const file = `${stem}-${name}.png`;
              writeFileSync(resolve(STILLS_DIR, file), buffer);
              console.log(`[render] Frame ${frame} → out/stills/${file}`);
            }
          }, { print });
      }
      const name = artwork ? id + "-" + artwork.name : stem;
      const destination = resolve(OUT_DIR, name + (artwork?.alpha ? ".mov" : ".mp4"));
      if (video && film) {
        const raw = resolve(outDir, "render.mp4");
        const mix = resolve(REPO_ROOT, "public", film.score.audioFile);
        await renderFilm(renderer, options, composition, film, mix, raw);
        finishFilm(film, raw, destination);
      } else if (video) {
        let next = 0;
        const range = artwork?.frameRange ?? [0, durationInFrames - 1];
        const encoding = artwork?.alpha
          ? { codec: "prores", pixelFormat: "yuva444p10le", proResProfile: "4444", muted: true }
          : { codec: "h264", pixelFormat: "yuv420p", crf: 16, audioBitrate: "320k" };
        const dir = mkdtempSync(resolve(OUT_DIR, "encode-"));
        const staged = resolve(dir, artwork?.alpha ? "clip.mov" : "clip.mp4");
        try {
          await renderer.renderMedia({
            ...options, ...encoding, composition, frameRange: range,
            concurrency: Math.min(5, availableParallelism()),
            imageFormat: "png",
            outputLocation: staged,
            onProgress({ progress, renderedFrames }) {
              const percent = Math.floor(progress * 100);
              if (percent < next) return;
              console.log(`[render] ${percent}% · ${renderedFrames}/${range[1] - range[0] + 1} frames`);
              next = percent + 5;
            },
          });
          if (artwork || episode === "studies" || episode === "atmosphere") {
            await checkRasterMovie(staged, range[1] - range[0] + 1, print, range[0]);
          }
          if (artwork) {
            const png = resolve(STILLS_DIR, name + ".png");
            verifyGraphic(staged, png, artwork.shot, { alpha: artwork.alpha });
          }
          renameSync(staged, destination);
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
      }
      for (const line of lettering.lines()) console.warn("[render] Inspect type at", line);
      if (video) console.log(`[render] Wrote ${destination}`);
    });
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
  console.log(`[render] Finished in ${((Date.now() - start) / 1000).toFixed(1)}s`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await renderEpisode(renderOptions(process.argv.slice(2)));
}
