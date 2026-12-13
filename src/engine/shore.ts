import { ease, editClock, type Cut } from "./edit.ts";

type Entry = {
  from: string; until: string; seed: number; lufs: number;
  crests: { cue: string; word: string; occurrence?: number; x: number }[];
};

export function planShore(cut: Cut, entry: Entry) {
  const { cue, beat } = editClock(cut);
  const start = cue(entry.from).clipStartSec;
  const end = cue(entry.until).clipStartSec;
  if (end - start < 1.5 || !(entry.lufs >= -55 && entry.lufs <= -25) ||
      !Number.isSafeInteger(entry.seed) || !entry.crests.length) {
    throw new Error("Set a shore interval, a seed, a quiet level, and at least one crest.");
  }
  const crests = entry.crests.map(c => {
    const time = beat(c.cue, c.word, c.occurrence);
    if (!(c.x >= 0 && c.x <= 1 && time >= start && time + .4 < end)) {
      throw new Error("Place each crest within the picture and the shore interval.");
    }
    return { time, x: c.x };
  });
  return { start, end, crests, lufs: entry.lufs, seed: entry.seed };
}

// Narrow the surf to a shared low wash and a wider, brighter spray.
// Each crest has a slow arrival, a brief break, and a longer retreat.
export function renderShore(plan: ReturnType<typeof planShore>, rate: number) {
  const duration = plan.end - plan.start;
  const size = Math.round(duration * rate);
  const left = new Float32Array(size), right = new Float32Array(size);
  let state = plan.seed;
  function filter(hz: number) {
    const a = 1 - Math.exp(-2 * Math.PI * hz / rate);
    let value = 0;
    return (input: number) => value += a * (input - value);
  }
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2147483648 - 1;
  }
  const air = filter(176), rumble = filter(58);
  function side(pan: number) {
    const mid = filter(644), low = filter(180), high = filter(3390), edge = filter(1720);
    const gust = filter(4.3);
    return (time: number, common: number) => {
      let surge = .14, foam = .016;
      for (const crest of plan.crests) {
        const t = time - (crest.time - plan.start) + pan * .098;
        const location = Math.sqrt(1 + (crest.x * 2 - 1) * pan * .84);
        surge += location * ease(t, -1.33, 1.76) * (1 - ease(t, .43, 1.85));
        foam += location * ease(t, .14, .81) * (1 - ease(t, .61, 1.67));
      }
      const n = random();
      const wash = common * 3.25 + (mid(n) - low(n)) * .65;
      const spray = (high(n) - edge(n)) * (.12 + .089 * Math.tanh(gust(n) * 120));
      return wash * surge + spray * foam;
    };
  }
  const l = side(-1), r = side(1);
  for (let i = 0; i < size; i++) {
    const time = i / rate;
    const fade = ease(time, 0, .55) * (1 - ease(time, duration - 1.09, .86));
    const n = random();
    const common = air(n) - rumble(n);
    left[i] = l(time, common) * fade;
    right[i] = r(time, common) * fade;
  }
  return { left, right };
}
