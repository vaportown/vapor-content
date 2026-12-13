import type { TimedPhrase, TimedWord } from "./TemporalCaptions";
import type { NarrationManifest } from "./timing";

export type Cue = TimedPhrase & {
  readonly id: string;
  readonly clipStartSec: number;
  readonly clipEndSec: number;
};

export type Cut = Omit<NarrationManifest, "phrases"> & {
  readonly phrases: readonly Cue[];
};

function token(text: string) {
  return text.toLowerCase().replace(/[^\p{Letter}\p{Number}]/gu, "");
}

// Resolve the edit once. A changed sentence must never silently move a shot
// to another station or to the first approximate substring in the script.
export function editClock(cut: Cut) {
  const index = new Map<string, Cue>();
  for (const phrase of cut.phrases) {
    if (!phrase.id || index.has(phrase.id)) throw new Error("Missing or duplicate cue ID " + phrase.id);
    index.set(phrase.id, phrase);
  }
  function cue(id: string): Cue {
    const result = index.get(id);
    if (!result) throw new Error("No cue named " + id);
    return result;
  }
  function beat(id: string, word?: string, occurrence?: number) {
    const phrase = cue(id);
    if (!word) return phrase.startSec;
    const hits = phrase.words.filter(w => token(w.text) === token(word));
    const match = hits[(occurrence ?? 1) - 1];
    if (!match || (occurrence === undefined && hits.length !== 1)) {
      throw new Error("Expected one matching word in " + id + " for " + word + ", got " + hits.length);
    }
    return match.startSec;
  }
  function station(time: number) {
    const current = cut.stations.find(s => time >= s.startSec && time < s.endSec);
    if (!current) throw new Error("No station at " + time);
    return current;
  }
  return { beat, cue, station };
}

// Group speech by clauses. A short final word can borrow from the preceding
// group. Never reflow a line mid-phrase as the highlight advances.
export type CaptionLine = {
  startSec: number;
  endSec: number;
  words: readonly TimedWord[];
};

// Frame geometry shared by TerminalCaptions and the decoder's ink check.
export const CAPTION = {
  limit: 42, charsPerSecond: 24, fontSize: 44, advanceEm: .6, top: 966, height: 55,
} as const;

export function breakCaption(words: readonly TimedWord[], maxChars: number = CAPTION.limit) {
  const cost = new Array<number>(words.length + 1).fill(Infinity);
  cost[words.length] = 0;
  const next: number[] = [];
  for (let i = words.length - 1; i >= 0; i--) {
    let chars = 0;
    for (let j = i; j < Math.min(i + 8, words.length); j++) {
      const last = words[j]!;
      chars += last.text.length + (i === j ? 0 : 1);
      if (chars > maxChars && i !== j) break;
      const duration = last.endSec - words[i]!.startSec;
      const pause = (words[j + 1]?.startSec ?? Infinity) - last.endSec;
      const stop = /[.!?][”"']?$/.test(last.text) || pause > 0.46;
      const comma = /[,;:][”"']?$/.test(last.text) || pause > 0.25;
      const dangling = /^(a|an|the|to|at|of|with|as|and|in|by|for|on|its|these|his|our|their|your|into|about|you|plus|times)$/i.test(last.text);
      const score = cost[j + 1]! + 4 + ((chars - 30) / 10) ** 2 +
        (duration < 0.75 ? 8 : 0) + (duration > 3.2 ? 6 : 0) +
        (i === j ? 12 : 0) + (stop ? 0 : comma ? 1 : dangling ? 11 : 5);
      if (score < cost[i]!) {
        cost[i] = score;
        next[i] = j + 1;
      }
      if (stop) break;
    }
  }
  const lines: TimedWord[][] = [];
  for (let i = 0; i < words.length; i = next[i]!) {
    lines.push(words.slice(i, next[i]!));
  }
  return lines;
}

export function captionLines(phrases: readonly TimedPhrase[]): CaptionLine[] {
  const groups = phrases.flatMap(({ words, text }) => {
    if (!text.includes("\n")) return breakCaption(words);
    let index = 0;
    const lines = text.split("\n").map(line => {
      const from = index;
      index += line.trim().split(/\s+/).length;
      const span = words.slice(from, index);
      if (!line.trim() || span.map(w => w.text).join(" ") !== line.trim()) {
        throw new Error("Caption does not match the recording for " + line);
      }
      return span;
    });
    if (index !== words.length) throw new Error("Uncaptioned words in " + text);
    return lines;
  });
  const starts = groups.map((words, i) => {
    const start = words[0]!.startSec;
    const rest = start - (groups[i - 1]?.at(-1)?.endSec ?? -Infinity);
    return Math.max(0, start - (rest > .32 ? .13 : .075));
  });
  const lines: CaptionLine[] = [];
  for (const [i, words] of groups.entries()) {
    const next = starts[i + 1] ?? Infinity;
    const settle = Math.max(words.at(-1)!.endSec + .235, words[0]!.startSec + .8);
    // A one- or two-frame gap flashes the gradient. Cut directly to
    // the next line in running speech and let a deliberate pause clear.
    const endSec = next - settle < .16 ? next : settle;
    const start = starts[i]!;
    // Take up to 70 extra ms from an actual pause. Preserve the preceding
    // line, the 160 ms quiet interval, and every spoken word timestamp.
    const earliest = Math.max(0, words[0]!.startSec - .2, (lines.at(-1)?.endSec ?? -Infinity) + .16);
    const needed = words.map(w=>w.text).join(" ").length / CAPTION.charsPerSecond;
    const startSec = Math.min(start, Math.max(earliest, Math.floor((endSec-needed)*1000)/1000));
    lines.push({ words, startSec, endSec });
  }
  return lines;
}

export function lineAt(lines: readonly CaptionLine[], timeSec: number) {
  return lines.find(line => timeSec >= line.startSec && timeSec < line.endSec);
}

export function ease(time: number, start: number, length = 0.6) {
  // A zero-length transition belongs to the incoming shot on the cut.
  if (length === 0) return time < start ? 0 : 1;
  const u = Math.max(0, Math.min(1, (time - start) / length));
  return u * u * (3 - 2 * u);
}

// Never print two labels on the same baseline during a dissolve.
export function handoff(progress: number) {
  return { outgoing: 1 - ease(progress, 0, .5), incoming: ease(progress, .5, .5) };
}
