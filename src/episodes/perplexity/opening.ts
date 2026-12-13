import { ease, editClock, handoff, type Cut } from "../../engine/edit.ts";

// The page turn and its inspection windows follow both voice edits.
export function opening(cut: Cut) {
  const { beat } = editClock(cut);
  const turn = beat("later") - .17;
  return {
    pageAt: (time: number) => handoff(ease(time, turn, .72)),
    both: beat("lower") - .31,
    fadeOut: .24,
  };
}

// Sample inside each printed shape, away from the rim of the sun. The
// shortest name, model and unit have to clear the same threshold. Luma
// follows the dissolve, down to the faintest legible tenth of the ink.
export function readingChecks(cut: Cut) {
  const { pageAt, both, fadeOut } = opening(cut);
  const areas = [
    { name: "date", x: 132, y: 192, w: 198, h: 48, coverage: .10 },
    { name: "publisher", x: 132, y: 288, w: 516, h: 180, coverage: .18 },
    { name: "model", x: 138, y: 528, w: 360, h: 54, coverage: .13 },
    { name: "measure", x: 138, y: 630, w: 372, h: 48, coverage: .20 },
    { name: "number", x: 1182, y: 420, w: 330, h: 162, coverage: .15 },
  ];
  return Array.from({ length: Math.ceil(both * cut.fps) }, (_, frame) => {
    const t = frame / cut.fps;
    const { incoming, outgoing } = pageAt(t);
    const opacity = Math.max(incoming, outgoing) * (1 - ease(t, both - fadeOut, fadeOut));
    return opacity < .1 ? [] : areas.map(area => ({ ...area, luma: 12 + 60 * opacity }));
  });
}
