import { editClock, ease } from "../src/engine/edit.ts";
import { fadeToBlack, signatureInk } from "../src/engine/closing.ts";
import { studyFps, studyShots } from "../src/engine/studies/catalog.ts";
import { abcChecks } from "../src/episodes/absolute-shtuka/print.ts";
import { readingChecks } from "../src/episodes/perplexity/opening.ts";

// Register shots whose meaning depends on a small printed detail.
const printChecks = new Map([["perplexity", readingChecks], ["absolute-shtuka", abcChecks]]);
const endings = new Map([
  ["absolute-shtuka", { cue: "next", offset: -.05 }],
  ["perplexity", { cue: "tests", offset: 0 }],
  ["sun-path", { cue: "end", offset: .98, compact: true }],
]);

// Check the address separately. A complete mark can survive a dropped
// text tile. Use film frame numbers even for a single study export.
function closing(print, fps, start, end, compact = false, duration) {
  for (let frame = Math.ceil(start*fps); frame < end; frame++) {
    const t = frame / fps, local = t - start;
    const fade = duration === undefined ? 1 : 1 - fadeToBlack(t, duration);
    const { symbol, address } = compact
      ? { symbol: ease(local, 0, .5), address: ease(local, 0, .5) }
      : signatureInk(local);
    const check = (area, opacity) => {
      if (opacity * fade >= .25) (print[frame] ??= []).push({ ...area, luma: 20 + 60 * opacity * fade });
    };
    check({ name: "Vapor mark", x: 882, y: 396, w: 156, h: 162, coverage: .18 }, symbol);
    check({ name: "vapor.town", x: 822, y: compact ? 594 : 618, w: 276, h: 54, coverage: .12 }, address);
  }
}

export function filmPrint(episode, cut) {
  const print = printChecks.get(episode)?.(cut) ?? [];
  const end = endings.get(episode);
  if (end) {
    const at = editClock(cut).cue(end.cue).clipEndSec + end.offset;
    closing(print, cut.fps, at, cut.totalFrames, end.compact, cut.totalDurationSec);
  }
  return print;
}

export function studyPrint() {
  const shot = studyShots.find(s => s.id === "signature");
  const print = [];
  closing(print, studyFps, shot.start / studyFps, shot.end);
  return print;
}
