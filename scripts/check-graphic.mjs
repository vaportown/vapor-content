import { execFileSync } from "node:child_process";
import { studyFps } from "../src/engine/studies/catalog.ts";
import { comparePicture } from "./film-picture.mjs";

// QuickTime can open a ProRes file with all its transparency flattened.
// Check the codec and compare the decoded alpha at the approved poster.
export function checkGraphicStream(streams, frames, width, alpha) {
  const [v] = streams;
  const [n, d] = (v?.avg_frame_rate ?? "").split("/").map(Number);
  const codec = alpha
    ? v?.codec_name === "prores" && v.profile === "4444" && /^yuva444p/.test(v.pix_fmt)
    : v?.codec_name === "h264" && v.pix_fmt === "yuv420p";
  if (streams.length !== 1 || !codec || v.width !== width || v.height !== width * 9 / 16 ||
      Number(v.nb_frames) !== frames || n / d !== studyFps) {
    throw new Error("The study clip has the wrong size, frame clock, or encoding.");
  }
}

export function verifyGraphic(movie, png, shot, { width = 1920, alpha = false } = {}) {
  const report = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_streams", "-of", "json", movie]));
  checkGraphicStream(report.streams, shot.end - shot.start, width, alpha);
  function sample(file, frame) {
    const extract = alpha ? "alphaextract," : "";
    const filter = "select=eq(n\\," + frame + ")," + extract +
      "scale=320:180:flags=area:out_color_matrix=bt709:out_range=full,format=gray";
    return execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-xerror", "-i", file, "-vf", filter,
      "-frames:v", "1", "-fps_mode", "passthrough", "-f", "rawvideo", "-"]);
  }
  const approved = sample(png, 0);
  if (alpha && (!approved.some(x => x < 5) || !approved.some(x => x > 20))) {
    throw new Error("Check transparency in the poster for " + shot.id);
  }
  const { mean, large } = comparePicture(sample(movie, shot.frame - shot.start), approved);
  if (mean > 3 || large > .001) throw new Error("Study differs from its poster at " + shot.id);
}
