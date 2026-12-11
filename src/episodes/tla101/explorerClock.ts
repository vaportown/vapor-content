import { getStationStart, getWordTime, type NarrationManifest } from "../../engine/timing.ts";

export const explorerLabels = {
  root: "leases = {}",
  step1: "Acquire(s1, tok=1)",
  step2: "stale host retry",
  bug: "DOUBLE LEASE  ✗",
  okStatus: "checking NoDoubleLease",
  errStatus: "NoDoubleLease violated · trace found",
} as const;

export function explorerClock(manifest: NarrationManifest, timeSec: number) {
  const start = getStationStart(manifest, "explorer3d");
  const next = getStationStart(manifest, "practice");
  const word = (text: string, fallback: number) => getWordTime(manifest, "explorer3d", text, fallback);
  const collisionWordSec = word("collision", 8.5);
  return {
    mounted: timeSec >= start - 1.2 && timeSec <= next + 1.4,
    localSec: Math.max(0, timeSec - start),
    exploreStartSec: Math.max(0.4, word("explores", 1.5) - start),
    collisionSec: Math.max(3.5, collisionWordSec - start),
    traceSec: Math.max(6.8, word("counterexample", 13.0) - start),
    collisionWordSec,
  };
}
