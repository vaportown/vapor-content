import React from "react";
import { usePrint } from "./print";
import { createSky, type Weather } from "./sky/volume";
import { sea } from "./sky/sea";

type RGB = readonly [number, number, number];

export type FluidPulseEvent = {
  /** Coordinates use the top left of the frame as the origin. */
  readonly x: number;
  readonly y: number;
  readonly triggerSec: number;
  readonly color: RGB;
  readonly strength?: number;
};

export type BackdropProps = Partial<Weather> & {
  timeSec: number;
  width?: number;
  height?: number;
  /** Relative slope of the water surface, from mirror (0) to chop (1). */
  waveMix?: number;
  intensity?: number;
  audioEnergy?: number;
  print?: number;
  cellPx?: number;
  /** How much to dim the sky behind the subject, and where. */
  hold?: number;
  focus?: number;
  tintColor?: RGB;
  accentColor?: RGB;
  pulses?: readonly FluidPulseEvent[];
};

export const AsciiFluidBackdrop: React.FC<BackdropProps> = ({
  timeSec, width = 1920, height = 1080, sun, sunPower,
  seed = 1, centre = [.46, .35], zoom = .347, horizon = .646, dusk = .12,
  waveMix = .84, intensity = 1, print = .24, cellPx = 8, hold = 0, focus = .5,
  audioEnergy = 0, tintColor = [.36, .73, .81], accentColor = [1, .82, .59], pulses = [],
}) => {
  const ref = usePrint(sea, " .,:;=+*#%@", ({ gl, program, location, pass }) => {
    pass(createSky).render(program, { seed, timeSec, centre, zoom, horizon, dusk, sun, sunPower }, intensity >= .49);
    gl.uniform1f(location("time"), timeSec);
    gl.uniform1f(location("waveMix"), waveMix);
    gl.uniform1f(location("intensity"), intensity);
    gl.uniform1f(location("audioEnergy"), audioEnergy);
    gl.uniform1f(location("print"), print);
    gl.uniform1f(location("cell"), cellPx);
    gl.uniform1f(location("horizon"), horizon);
    gl.uniform1f(location("dusk"), dusk);
    gl.uniform3f(location("sun"), sun?.[0] ?? 0, sun?.[1] ?? 0, sun ? sunPower ?? 1 : 0);
    gl.uniform1f(location("hold"), hold);
    gl.uniform1f(location("focus"), focus);
    gl.uniform3f(location("tintColor"), ...tintColor);
    gl.uniform3f(location("accentColor"), ...accentColor);
    const drops = new Float32Array(16);
    const colors = new Float32Array(12);
    pulses.filter(ev => ev.triggerSec <= timeSec && timeSec < ev.triggerSec + 6).slice(-4)
      .forEach((ev, i) => {
        drops.set([ev.x, ev.y, timeSec - ev.triggerSec, ev.strength ?? .85], i * 4);
        colors.set(ev.color, i * 3);
      });
    gl.uniform4fv(location("pulses[0]"), drops);
    gl.uniform3fv(location("pulseColors[0]"), colors);
  });
  return <canvas ref={ref} width={width} height={height}
    style={{ display: "block", position: "absolute", inset: 0 }} />;
};
