import type { NarrationManifest } from "../../engine/timing.ts";

// CodeBlock uses one-based, inclusive line numbers.
const highlights = [
  { word: "Init", range: [4, 5], tone: "ok" },
  { word: "AcquireLease", range: [7, 11], tone: "accent" },
  { word: "Spec", range: [13, 13], tone: "warn" },
  { word: "NoDoubleLease", range: [15, 17], tone: "ok" },
] as const;

export function poolLeaseFocus(manifest: NarrationManifest, timeSec: number) {
  let focus: (typeof highlights)[number] | null = null;
  for (const phrase of manifest.phrases) {
    if (phrase.stationId !== "vapor_spec") continue;
    for (const word of phrase.words) {
      if (timeSec < word.startSec - 0.2) return focus;
      // The introduction says "specification" before the definition named "Spec".
      const match = highlights.find(row => row.word === word.text);
      if (match) focus = match;
    }
  }
  return focus;
}
