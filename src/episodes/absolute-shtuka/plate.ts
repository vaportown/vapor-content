import { editClock, type Cut } from "../../engine/edit.ts";

// The live shader and the offline renderer start on the same spoken cue.
// Keep the fractional frame. Rounding the offset makes the two poses differ.
export function ringStart(cut: Cut) {
  const at = editClock(cut).cue("all");
  if (at.stationId !== "primes") throw new Error("Place the rings in the primes chapter.");
  return at.startSec - .24;
}

export function ringFrames(cut: Cut, selected?: Iterable<number>) {
  const start = ringStart(cut);
  const chapter = cut.stations.find(s => s.id === "primes")!;
  const frames = selected ? [...new Set(selected)].sort((a, b) => a - b)
    : Array.from({ length: cut.totalFrames }, (_, i) => i);
  return frames.flatMap(frame => {
    const t = frame / cut.fps;
    return t > start && t >= chapter.startSec && t < chapter.endSec
      ? [{ frame, time: t - start }] : [];
  });
}
