import type { TimedPhrase } from "./TemporalCaptions";

export interface StationRange {
  readonly id: string;
  readonly startSec: number;
  readonly endSec: number;
}

export interface NarrationManifest {
  readonly engine: string;
  readonly voice: string;
  readonly sampleRate: number;
  readonly fps: number;
  readonly totalDurationSec: number;
  readonly totalFrames: number;
  readonly audioFile: string;
  readonly stations: readonly StationRange[];
  readonly phrases: readonly TimedPhrase[];
}

/** A zero-based position in this particular composition clock. */
export function timeAtFrame(frame: number, manifest: Pick<NarrationManifest, "fps" | "totalFrames">): number {
  if (!Number.isSafeInteger(frame) || frame < 0 || frame >= manifest.totalFrames) {
    throw new RangeError(`Frame must be an integer between 0 and ${manifest.totalFrames - 1}.`);
  }
  return frame / manifest.fps;
}

// Captions fade in ahead of speech and settle after it ends. The first matching
// cue wins during the short transition where two cue windows can overlap.
export const CAPTION_LEAD_SEC = 0.14;
export const CAPTION_TAIL_SEC = 0.32;

export function captionAtTime(phrases: readonly TimedPhrase[], timeSec: number): TimedPhrase | null {
  for (let i = 0; i < phrases.length; i++) {
    const phrase = phrases[i]!;
    const nextStart = phrases[i + 1]?.startSec ?? Infinity;
    const end = Math.min(phrase.endSec + CAPTION_TAIL_SEC, nextStart - 0.08);
    if (timeSec >= phrase.startSec - CAPTION_LEAD_SEC && timeSec <= end) {
      return phrase.words.length ? phrase : null;
    }
  }
  return null;
}

export function getStationStart(
  manifest: NarrationManifest,
  id: string,
): number {
  return manifest.stations.find((s) => s.id === id)?.startSec ?? 0;
}

/**
 * Returns the exact spoken timestamp (in seconds) of the first word inside
 * `stationId` containing `needle` (case-insensitive). Falls back cleanly to
 * `stationStart + fallbackOffset` if the script wording changes.
 */
export function getWordTime(
  manifest: NarrationManifest,
  stationId: string,
  needle: string,
  fallbackOffset = 0,
): number {
  const lower = needle.toLowerCase();
  for (const p of manifest.phrases) {
    if (p.stationId !== stationId) continue;
    for (const w of p.words) {
      if (w.text.toLowerCase().includes(lower)) {
        return w.startSec;
      }
    }
  }
  return getStationStart(manifest, stationId) + fallbackOffset;
}
