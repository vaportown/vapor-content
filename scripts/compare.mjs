import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { studioPage } from "./studio-page.mjs";
import { hash, pageData, verifyReview } from "./review-assets.mjs";
import { verifyPath } from "./archive.mjs";
import { checkStreams } from "./check-film.mjs";
import { readFilm } from "./film.mjs";
import { notes, subtitles } from "./film-delivery.mjs";
import { films } from "../src/episodes/catalog.ts";
import { ringFrames } from "../src/episodes/absolute-shtuka/plate.ts";
import { ringSize } from "../src/engine/studies/rings.ts";

const project = resolve(import.meta.dirname, "..");
const out = resolve(project, "out");
const flags = ["-nostdin", "-v", "error", "-xerror"];
const probe = file => JSON.parse(execFileSync("ffprobe",
  ["-v","error","-show_streams","-show_chapters","-show_format","-of","json",file]));

// Both pictures live in the same video frame. A slow decode, pause, or
// backward seek can never leave one side a frame behind the other.
export function comparison(episode, plate) {
  if (episode !== "absolute-shtuka" || plate !== "armillary") {
    throw new Error("Use --episode=absolute-shtuka --plate=armillary.");
  }
  const original = films[episode], edition = original + "-" + plate + "-cpp";
  const { cut, script, sources, lines } = readFilm(episode, { edition, audio: false });
  const frames = ringFrames(cut);
  const first = frames[0]?.frame;
  if (!frames.length || frames.some((pose, i) => pose.frame !== first + i)) {
    throw new Error("Choose a continuous shot shared by both edits.");
  }
  const { fps } = cut;
  const count = frames.length;
  const captions = lines.filter(l => l.endSec*fps > first && l.startSec*fps < first + count)
    .map(l => [l.startSec*fps-first, l.endSec*fps-first, l.words.map(w => w.text).join(" ")]);
  const chapter = cut.stations.findIndex(s => first/fps >= s.startSec && first/fps < s.endSec);
  return {
    film: script.title, chapter: chapter + 1, chapterTitle: sources.chapters[cut.stations[chapter].id],
    episode, original, edition, first, count, fps, captions, credits: sources.credits,
    stem: original + "-" + plate + "-compare",
    poster: Math.min(count - 1, Math.round(2.1 * fps)),
    // Centre of the artwork slot in SplitEditorialScene, in film pixels.
    focus: { x: 1405, y: 488, size: ringSize },
  };
}

const movie = stem => "out/" + stem + ".mp4";
const signature = (plan, inputs, encoded) => hash(JSON.stringify([plan, inputs, hash(encoded)]));

export function comparePage(plan, clip, inputs) {
  const CLIP = clip.toString("base64");
  const shot = signature(plan, inputs, CLIP);
  return studioPage("compare.html", { ...plan, inputs, shot }, { CLIP });
}

// A portable comparison can outlive the second full movie. Always check
// the main edit, the shot plan, and the embedded clip. If the alternate
// is here as well, the clip must match that version too.
export function verifyComparison(root, plan, approved) {
  const name = "out/" + plan.stem + ".html";
  const page = readFileSync(verifyPath(root, name), "utf8");
  const { inputs, shot, licenses, ...recorded } = pageData(page) ?? {};
  const marker = 'data:video/mp4;base64,';
  const index = page.indexOf(marker);
  const start = index + marker.length;
  const end = page.indexOf('"', start);
  const original = approved.get(movie(plan.original));
  const edition = approved.get(movie(plan.edition));
  if (!isDeepStrictEqual(recorded, plan) || !original || inputs?.original !== original || !inputs.edition ||
      (edition && edition !== inputs.edition) || index < 0 || end <= start ||
      shot !== signature(plan, inputs, page.slice(start,end))) {
    throw new Error("Run npm run compare again for " + plan.episode);
  }
  approved.set(name, hash(page));
}

async function encode(plan, destination) {
  const { first, count, fps, original, edition, episode } = plan;
  const approved = new Map();
  const files = [];
  for (const id of [original, edition]) {
    const film = readFilm(episode, { audio: true, edition: id });
    await verifyReview(project, film, id, approved);
    const stem = resolve(out, id), file = stem + ".mp4";
    checkStreams(probe(file), film);
    if (readFileSync(stem + ".en.vtt","utf8") !== subtitles(film) ||
        readFileSync(stem + ".notes.md","utf8") !== notes(film)) {
      throw new Error("Check the edit and refresh its notes for " + id);
    }
    files.push(file);
  }
  const audio = files.map(file => execFileSync("ffmpeg", [...flags, "-i",file,"-map","0:a:0",
    "-c","copy","-f","hash","-hash","sha256","-"], { encoding:"utf8" }));
  if (audio[0] !== audio[1]) throw new Error("Use the same soundtrack and performance in both edits.");

  // Seek to a whole second first, then count exact frames. Preserve the
  // 1080p crop on each side and carry just one copy of the soundtrack.
  const second = Math.floor(first / fps);
  const offset = first - fps * second;
  const trim = "trim=start_frame=" + offset + ":end_frame=" + (offset+count) + ",setpts=PTS-STARTPTS";
  const length = count / fps;
  const filters = ["[0:v]" + trim + "[a]", "[1:v]" + trim + "[b]",
    "[a][b]hstack=inputs=2:shortest=1[pair]",
    "[0:a]atrim=start=" + offset/fps + ":end=" + (offset+count)/fps +
      ",asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st=" + (length-.04) + ":d=0.04[sound]"];
  execFileSync("ffmpeg", [...flags, ...files.flatMap(file => ["-ss",String(second),"-i",file]),
    "-filter_complex", filters.join(";"), "-map","[pair]","-map","[sound]",
    "-map_metadata","-1","-map_chapters","-1","-c:v","libx264","-threads:v","4","-crf","15",
    "-pix_fmt","yuv420p","-colorspace","bt709","-color_trc","bt709","-color_primaries","bt709",
    "-c:a","aac","-b:a","256k","-movflags","+faststart",destination]);
  const {streams:[v,a]} = probe(destination);
  if (v.width !== 3840 || v.height !== 1080 || Number(v.nb_frames) !== count ||
      Math.abs(Number(v.duration)-length) > .001 || a.channels !== 2 || Math.abs(Number(a.duration)-length) > 1/fps) {
    throw new Error("The comparison lost picture or sound.");
  }
  return { original: approved.get(movie(original)), edition: approved.get(movie(edition)) };
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { episode: { type: "string" }, plate: { type: "string" } } });
  const plan = comparison(values.episode, values.plate);
  const dir = mkdtempSync(resolve(out, ".compare-"));
  try {
    const clip = resolve(dir, "pair.mp4");
    const file = resolve(dir, "index.html");
    const target = resolve(out, plan.stem + ".html");
    const inputs = await encode(plan, clip);
    writeFileSync(file, comparePage(plan, readFileSync(clip), inputs));
    renameSync(file, target);
    console.log("[compare]", plan.count, "frames in", target);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
