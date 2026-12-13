import { ease } from "./edit.ts";

// Share the release of the printed mark with the decoded picture check.
export function signatureInk(time: number) {
  return { symbol: ease(time, 1.15, .36), address: ease(time, 1.22, .4) };
}

export function fadeToBlack(time: number, duration: number) {
  return ease(time, duration - .98, .92);
}
