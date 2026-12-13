// A shot moves across the source without stretching it. Keep coordinates in
// the units of the original capture so a ring tracks its point during a zoom.
export type Crop = readonly [left: number, top: number, width: number];
export type Position = readonly [number, number, ...unknown[]];
export function reframe(a: Crop, b: Crop, progress: number): Crop {
  const t = Math.max(0, Math.min(1, progress));
  return [a[0] + t*(b[0]-a[0]), a[1] + t*(b[1]-a[1]), a[2] + t*(b[2]-a[2])];
}

export function projection(width: number, [left, top, span]: Crop) {
  if (![left, top, span, width].every(Number.isFinite) || span <= 0 || width <= 0) {
    throw new RangeError("The source and frame must have positive widths.");
  }
  const scale = width / span;
  return {
    scale, left: -left * scale, top: -top * scale,
    map: ([x,y]: Position) => [(x-left)*scale, (y-top)*scale] as const,
  };
}
