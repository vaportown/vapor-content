import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { studioPage } from "./studio-page.mjs";
import { studyFps, studyLength } from "../src/engine/studies/catalog.ts";
import { referenceSources } from "./graphic-references.mjs";
import { verifyGraphic } from "./check-graphic.mjs";

const project = resolve(import.meta.dirname, "..");
const out = resolve(project, "out");
const ffmpeg = args => execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-xerror", ...args]);

function media(id, shot, motion, dir) {
  const png = resolve(out, "stills", id + "-" + shot.id + ".png");
  const image = ffmpeg(["-i", png, "-vf", "scale=1280:-2:flags=lanczos", "-q:v", "2",
    "-frames:v", "1", "-c:v", "mjpeg", "-f", "image2pipe", "-"]);
  const poster = "data:image/jpeg;base64," + image.toString("base64");
  if (!motion) return { poster };
  const file = resolve(dir, shot.id + ".mp4");
  ffmpeg(["-ss", String(shot.start / studyFps), "-i", resolve(out, id + ".mp4"),
    "-frames:v", String(shot.end - shot.start), "-an", "-vf", "scale=960:540:flags=lanczos",
    "-c:v", "libx264", "-threads", "4", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", file]);
  verifyGraphic(file, png, shot, { width: 960 });
  return { poster, clip: "data:video/mp4;base64," + readFileSync(file, "base64") };
}

export function galleryPage({ library, searchGraphics, assets }) {
  return studioPage("graphics-viewer.html", { library, assets, sources: referenceSources, fps: studyFps },
    { SEARCH: searchGraphics.toString() });
}

export function writeGallery({ library, searchGraphics, motion, id }) {
  const cache = mkdtempSync(resolve(out, "gallery-"));
  try {
    if (motion) {
      const count = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=nb_frames", "-of", "csv=p=0", resolve(out, id + ".mp4")]);
      if (Number(count) !== studyLength) throw new Error("Render the complete study reel.");
    }
    const assets = Object.fromEntries(library.filter(row => row.kind === "vapor")
      .map(shot => [shot.id, media(id, shot, motion, cache)]));
    const local = resolve(cache, "gallery.html");
    const destination = resolve(out, "VaporGraphics.html");
    writeFileSync(local, galleryPage({ library, searchGraphics, assets }));
    renameSync(local, destination);
    console.log("[graphics] Wrote " + destination);
  } finally {
    rmSync(cache, { recursive: true, force: true });
  }
}
