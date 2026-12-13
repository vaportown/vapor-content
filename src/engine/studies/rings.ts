// This rig drives the interactive shader and the offline C++ plate.
// Object-space u (in radians) follows the engraved band as it spins.
export const primes = [5, 7, 11, 13, 17, 19, 23, 29] as const;
export const ringSize = 910;
export const ringWidth = .029;
export const ringRim = .015;

export function ringPose(time: number) {
  return primes.map((n, i) => ({
    n, radius: .251 + i * .099,
    azimuth: i * .724 - .88 + .083 * time,
    tilt: .85 + .53 * Math.sin(i * 1.16 + time * (.28 - .018 * i)),
    spin: i * .84 + time * (.092 - i * .027),
  }));
}
