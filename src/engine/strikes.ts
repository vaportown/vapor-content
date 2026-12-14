import { editClock, type Cut } from "./edit.ts";

type Strike = {
  cue: string; word: string; occurrence?: number;
  note: number; x: number; levelDb: number;
};

// Resolve the onset against the same word that lands the drawing. A millisecond
// of attack keeps the click out. Equal-power panning leaves room at the centre.
const length = .86;
export function planStrikes(cut: Cut, strikes: readonly Strike[]) {
  const { beat } = editClock(cut);
  return strikes.map(({cue, word, occurrence, note, x, levelDb}) => {
    const invalid = () => new Error("Choose a quiet strike inside the shot at " + cue + " / " + word);
    if (typeof word !== "string" || !word.trim() ||
      (occurrence !== undefined && (!Number.isSafeInteger(occurrence) || occurrence < 1)) ||
      !Number.isInteger(note) || note < 36 || note > 84 || !Number.isFinite(x) || x < 0 || x > 1 ||
      !Number.isFinite(levelDb) || levelDb < -55 || levelDb > -24) throw invalid();
    const start = beat(cue, word, occurrence);
    if (start + length > cut.totalDurationSec) throw invalid();
    return { cue, word, start, end: start + length, note, x, levelDb };
  });
}

export function playStrikes(plan: ReturnType<typeof planStrikes>, rate: number,
  left: Float32Array, right: Float32Array) {
  if (left.length !== right.length || !Number.isSafeInteger(rate) || rate < 12000) {
    throw new Error("Supply equal stereo buffers and a sample rate of at least 12 kHz.");
  }
  for (const { note, x, start, end, levelDb } of plan) {
    const first = Math.round(start * rate), last = Math.round(end * rate);
    if (first < 0 || last > left.length) throw new RangeError("Strike outside the mix.");
    const frequency = 440 * 2 ** ((note - 69) / 12);
    const angle = (.1 + .8*x) * Math.PI / 2;
    const gain = 10 ** (levelDb / 20);
    const l = gain * Math.cos(angle), r = gain * Math.sin(angle);
    for (let i = first; i < last; i++) {
      const t = (i - first)/rate;
      const a = t * 2 * Math.PI * frequency;
      // A short inharmonic attack over a longer pitched resonance.
      const body = .69 * Math.sin(a) * Math.exp(-6.5*t)
        + .22 * Math.sin(2.009*a) * Math.exp(-14*t)
        + .09 * Math.sin(3.71*a) * Math.exp(-39*t);
      const value = body * (1-Math.exp(-1050*t)) * Math.min(1, (end-start-t)*32);
      left[i] = left[i]! + value*l;
      right[i] = right[i]! + value*r;
    }
  }
}
