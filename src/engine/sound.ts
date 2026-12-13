import { ease, type Cut } from "./edit.ts";

export type Example = {
  after: string;
  pattern: "chord" | "separate";
  hz: readonly number[];
};

export type Tone = {
  after: string;
  startSec: number;
  endSec: number;
  hz: number;
  gain: number;
};

// The sound renderer and the diagram both read these intervals. Leave a
// little room on either side of the take for the last consonant and breath.
export function planTones(cut: Cut, examples: readonly Example[]) {
  if (new Set(examples.map(e => e.after)).size !== examples.length) {
    throw new Error("Use one listening example per pause.");
  }
  return examples.flatMap(({ after, hz, pattern }) => {
    const at = cut.phrases.findIndex(p => p.id === after);
    const cue = cut.phrases[at];
    if (!cue || !hz.length || hz.some(f => !Number.isFinite(f) || f < 20 || f > 16000) ||
        !["chord", "separate"].includes(pattern)) throw new Error("Invalid listening cue " + after);
    const start = cue.clipEndSec + 0.19;
    const end = (cut.phrases[at + 1]?.clipStartSec ?? cut.totalDurationSec) - 0.22;
    const voices = pattern === "chord" ? hz.length : 1;
    const step = (end - start) * voices / hz.length;
    if (step < 0.45) throw new Error("Leave a longer pause after " + after);
    return hz.map((frequency, i) => {
      const startSec = start + (voices === 1 ? i * step : 0);
      return { after, hz: frequency, startSec, endSec: startSec + step, gain: 0.108 / Math.sqrt(voices) };
    });
  });
}

export function toneLevel(tone: Tone, time: number) {
  const attack = ease(time, tone.startSec, 0.08);
  const release = 1 - ease(time, tone.endSec - 0.22, 0.22);
  return attack * release * tone.gain;
}

// Use the note envelope for movement. Crossfade the light independently
// so the zero crossing between notes can't extinguish every trace at once.
export function toneFocus(tones: readonly Tone[], time: number) {
  const active = tones.map(t => ease(time, t.startSec - .12, .24) * (1 - ease(time, t.endSec - .12, .24)));
  const shared = Math.max(0, 1 - active.reduce((sum, value) => sum + value, 0));
  return active.map(value => value + shared);
}

export function component(hz: number, seconds: number) {
  return Math.sin(2 * Math.PI * hz * seconds);
}

// Each complete recording protects speech, including consonants outside
// recognized word times. Do not swell in ordinary punctuation gaps.
export function musicGain(cut: Cut, liftDb: number, rate: number, samples: number) {
  if (!Number.isFinite(liftDb) || liftDb < 0 || liftDb > 18) {
    throw new Error("Set the music lift between 0 and 18 dB.");
  }
  const gain = new Float32Array(samples).fill(1);
  const { phrases } = cut;
  for (let i = 0; i < phrases.length; i++) {
    const start = phrases[i]!.clipEndSec + 0.08;
    const end = (phrases[i + 1]?.clipStartSec ?? cut.totalDurationSec) - 0.1;
    if (end - start < 0.72) continue;
    for (let j = Math.ceil(start * rate); j < Math.min(samples, end * rate); j++) {
      const t = j / rate;
      const up = ease(t, start, 0.83);
      const down = 1 - ease(t, end - 0.45, 0.45);
      gain[j] = 10 ** (liftDb * up * down / 20);
    }
  }
  return gain;
}

export function frameRms(left: Float32Array, right: Float32Array, rate: number, fps: number, frames: number) {
  let envelope = 0;
  return Array.from({ length: frames }, (_, f) => {
    const begin = Math.floor(f * rate / fps);
    const end = Math.min(left.length, Math.floor((f + 1) * rate / fps));
    let power = 0;
    for (let i = begin; i < end; i++) power += (left[i]! ** 2 + right[i]! ** 2) / 2;
    const rms = Math.sqrt(power / Math.max(1, end - begin));
    // Stereo power survives opposite-phase signals. Smooth in seconds so
    // the decay feels the same in a 24 fps cut and a 60 fps cut.
    const target = Math.min(1, rms * 13);
    envelope += (target - envelope) * (1 - Math.exp(-1 / (fps * (target > envelope ? 0.08 : 0.32))));
    return Number(envelope.toFixed(3));
  });
}
