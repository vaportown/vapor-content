import React from "react";
import type { BackdropProps } from "../../engine/AsciiFluidBackdrop";
import { VaporMark } from "../../engine/brand";
import { ease } from "../../engine/edit";
import { editorialFilm, type Shot } from "../../engine/EditorialFilm";
import { At } from "../../engine/Scene";
import { INK, Label } from "../../engine/SplitEditorialScene";
import { beat, cut, music } from "./clock";
import { afterglow, Measurements } from "./Measurements";
import { Mirror } from "./Mirror";

const horizon = .433;

function reflection({ time }: Shot): Partial<BackdropProps> {
  const flat = ease(time, beat("flatten") - .1, 1.97);
  const breeze = ease(time, beat("ripples", "back") - .19, 1.85);
  const lower = ease(time, beat("low") - .65, 3.43);
  const elevation = .248 - .176 * lower;
  return {
    seed: 23, centre: [.317 + time * .0017, .235], zoom: .198,
    sun: [.648, horizon - elevation], sunPower: 4.32,
    horizon, waveMix: .82 * (1 - flat) + .95 * breeze,
    hold: 0, intensity: 1, dusk: .045 + .19 * (1 - lower), print: .025,
    audioEnergy: 0,
  };
}

function research(shot: Shot) {
  const { time } = shot;
  if (time >= afterglow) return {
    ...reflection(shot), horizon: .624, sun: [.675, .51] as const, dusk: .95,
    intensity: .82, print: .58, hold: .84, centre: [.483, .27] as const, zoom: .321,
  };
  return time < beat("density") - .57 ? { dusk: .88, intensity: .17 } : "paper" as const;
}

function Finish(shot: Shot) {
  const appear = ease(shot.time, afterglow + .56, .5);
  return <>
    <Measurements {...shot}/>
    <At x={960} y={472} opacity={appear}><VaporMark size={213} color={INK}/></At>
    <At x={960} y={621} opacity={appear}><Label size={43} color={INK}>vapor.town</Label></At>
  </>;
}

const Water = () => null;
export const SunPath = editorialFilm({
  cut, music,
  pulses: [
    { x: .34, y: .708, triggerSec: beat("ripples", "ripples"), strength: .72, color: [1, .67, .38] },
    { x: .76, y: .71, triggerSec: beat("glint", "bounce"), strength: .35, color: [.81, .88, 1] },
  ],
  scenes: {
    mirror: { picture: Water, background: reflection },
    tilt: { picture: Mirror, background: { horizon: .642, intensity: .29, dusk: .97, hold: .83 } },
    glitter: { picture: Water, background: reflection },
    measure: { picture: Finish, background: research },
  },
});
export const SUN_FPS = cut.fps;
export const SUN_FRAMES = cut.totalFrames;
