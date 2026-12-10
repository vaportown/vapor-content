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
