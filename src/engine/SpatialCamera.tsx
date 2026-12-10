import { spring } from "remotion";
import { getStationStart, type NarrationManifest } from "./timing";

export type RgbTriplet = readonly [number, number, number];

export interface SpatialStationSpec {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly mood: RgbTriplet;
}

export const MOOD_COLORS = {
  ivory: [0.88, 0.85, 0.8] as RgbTriplet,
  accent: [0.91, 0.365, 0.165] as RgbTriplet, // #e85d2a
  ok: [0.184, 0.639, 0.42] as RgbTriplet, // #2fa36b
  warn: [0.831, 0.608, 0.153] as RgbTriplet, // #d49b27
  err: [0.851, 0.294, 0.239] as RgbTriplet, // #d94b3d
  ocean: [0.16, 0.58, 0.78] as RgbTriplet, // deep Pacific cyan-teal
  amberSun: [0.95, 0.56, 0.22] as RgbTriplet, // golden-hour sunlight
} as const;

const CAM_SPRING = { damping: 28, stiffness: 76, mass: 1.05 };

function lerp3(a: RgbTriplet, b: RgbTriplet, t: number): RgbTriplet {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

/**
 * Computes damped virtual camera coordinates, smooth transit pull-back zoom,
 * and interpolated LivingDotField ambient mood color for an ordered list of
 * spatial stations synchronized to a NarrationManifest.
 */
export function computeSpatialCamera(
  manifest: NarrationManifest,
  stations: readonly SpatialStationSpec[],
  timeSec: number,
  fps: number,
  stageW = 1920,
  stageH = 1080,
) {
  const first = stations[0]!;
  let camX = first.x;
  let camY = first.y;
  let moodColor: RgbTriplet = first.mood;
  let panVelocity = 0;

  for (let i = 1; i < stations.length; i++) {
    const prev = stations[i - 1]!;
    const curr = stations[i]!;
    const tStart = getStationStart(manifest, curr.id);
    const p = spring({
      frame: Math.max(0, (timeSec - (tStart - 0.15)) * fps),
      fps,
      config: CAM_SPRING,
    });
    camX += (curr.x - prev.x) * p;
    camY += (curr.y - prev.y) * p;
    moodColor = lerp3(moodColor, curr.mood, p);
    panVelocity += Math.sin(p * Math.PI);
  }

  const zoom = 1 - Math.min(0.085, panVelocity * 0.065);
  const focalWorld: readonly [number, number] = [
    camX + stageW * 0.5,
    camY + stageH * 0.54,
  ];

  return { camX, camY, zoom, moodColor, focalWorld };
}
