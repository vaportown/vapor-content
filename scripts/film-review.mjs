import { mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { frameRanges } from "./film-picture.mjs";
import { stillsFor } from "./film-previews.mjs";
import { reviewAssets } from "./review-assets.mjs";
import { studioPage } from "./studio-page.mjs";

// Recordings use milliseconds. Chrome can return the microsecond before
// an exact seek (32.659999 for a 32.660 cue), selecting the previous line.
// Preserve sub-frame seeks everywhere except at these rounding boundaries.
export function recordingTime(time) {
  const stamped = Math.round(time * 1000) / 1000;
  return Math.abs(time - stamped) < .000002 ? stamped : time;
}

// Use relative links to the verified 1080p master and full-rate WAVs.
// The page carries no recording, voice reference, or absolute machine path.
export function reviewPage({ cut, script, score, sources }, id, { flashes, lufs, peak }, edit) {
  if (!/^[\w-]+$/.test(id)) throw new Error("Invalid composition name.");
  const { fps, totalFrames, stations, phrases } = cut;
  const previews = [...stillsFor(cut, [], totalFrames, script)]
    .flatMap(([,names]) => [...names].map(name => "stills/" + id + "-" + name + ".png"));
  const chapters = stations.map(({ id, startSec }, i) => {
    // A station can start between frames. A chapter jump needs the first
    // picture in that station. A cue jump keeps the exact audio timestamp.
    const frame = Math.floor(startSec * fps);
    const first = frame / fps < startSec ? frame + 1 : frame;
    return { id, first, title: sources.chapters[id], poster: previews[i] };
  });
  const cues = phrases.map(({ id, clipStartSec, clipEndSec, text, stationId }, i) => {
    const chapter = stations.findIndex(s => s.id === stationId);
    const next = Math.min(stations[chapter].endSec, phrases[i+1]?.clipStartSec ?? Infinity);
    // Take the answer with the question. A chord or separated tones may
    // fill the silence after a spoken instruction to listen.
    const example = score.tones.filter(t => t.after === id).map(t => t.endSec);
    const release = end => end + Math.min(.24, (next - end) / 2);
    return {
      id, start: clipStartSec, end: clipEndSec, text, chapter,
      voiceEnd: release(clipEndSec), loopEnd: release(Math.max(clipEndSec, ...example)),
      note: sources.notes.findIndex(n => n.cues.includes(id)),
    };
  });
  return studioPage("film-viewer.html", {
    title: script.title, fps, totalFrames, chapters, cues, sources, lufs, peak, edit,
    energy: score.frameEnergy, flags: flashes.length ? frameRanges(flashes).split(", ") : [],
    tracks: [id + ".mp4", "../public/" + cut.audioFile, "../public/audio/" + score.episode + "-score.wav"],
  }, { CLOCK: recordingTime.toString() });
}

export async function writeReview(film, stem, report) {
  const { edit } = await reviewAssets(dirname(dirname(stem)), film, basename(stem));
  const dir = mkdtempSync(resolve(dirname(stem), "review-"));
  try {
    const file = resolve(dir, "index.html");
    writeFileSync(file, reviewPage(film, basename(stem), report, edit));
    renameSync(file, stem + ".review.html");
    console.log("[film] Wrote " + stem + ".review.html");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
