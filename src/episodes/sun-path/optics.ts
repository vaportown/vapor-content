// Angles are measured upwards from screen right. The incident ray travels
// downwards to the right, so its direction is negative in this convention.
export const radians = Math.PI / 180;
export const incident = -21;
export const reflected = (tilt: number) => 2 * tilt - incident;

// Cox and Munk (1954), section 6.3, clean surface, along-wind component.
// The data constrain the variance of slope. Display a Gaussian with that
// variance per degree, including the change of variable from tan(theta).
export function tiltDensity(degrees: number, speed: number) {
  const variance = .00316 * speed;
  const slope = Math.tan(degrees * radians);
  const density = Math.exp(-(slope ** 2) / (2 * variance)) / Math.sqrt(2 * Math.PI * variance);
  return density * (1 + slope ** 2) * radians;
}
