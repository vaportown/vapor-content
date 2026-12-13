import type { BackdropProps, FluidPulseEvent } from "../../engine/AsciiFluidBackdrop";
import { editorialFilm } from "../../engine/EditorialFilm";
import { ease } from "../../engine/edit";
import { beat, cue, cut, music } from "./clock";
import { Archive, Six } from "./Archive";
import { Sum } from "./Arithmetic";
import { Curve } from "./Curve";
import { Threads } from "./ShtukaDiagrams";
import { Primes } from "./Primes";
import { Routes } from "./Routes";
import { Listening } from "./Listening";
import { Coda } from "./Coda";

export const ABSOLUTE_SHTUKA_FPS = cut.fps;
export const ABSOLUTE_SHTUKA_FRAMES = cut.totalFrames;

const firstTone = music.tones[0]!.startSec;
const hero = beat("borrow") - .23;
const pulses: FluidPulseEvent[] = [
  { x: .81, y: .825, triggerSec: beat("sorry"), color: [1, .55, .23] },
  { x: .68, y: .83, triggerSec: beat("title", "shtuka"), color: [.45, .78, .83] },
  { x: .53, y: .855, triggerSec: beat("once", "thirty"), color: [.97, .45, .2] },
  { x: .33, y: .88, triggerSec: beat("legs", "move"), color: [.26, .81, .88] },
  ...music.shore.crests.map(({time, x}, i): FluidPulseEvent => ({
    x, y: .855, strength: i ? 1.17 : 1.06, triggerSec: time,
    color: i ? [.62, .95, 1] : [1, .62, .25],
  })),
  ...music.tones.map(t => ({
    triggerSec: t.startSec, x: .5 + (t.hz - 275) / 201, y: .825,
    color: [1, .71, .44] as const, strength: .68,
  })),
  { x: .52, y: .835, triggerSec: beat("next", "six"), color: [.97, .55, .27] },
];

function lighting(time: number): Partial<BackdropProps> {
  const dusk = ease(time, hero + 3.37, 6.22);
  const dip = ease(time, firstTone - .57, .86);
  const end = ease(time, cue("next").clipEndSec - .16, 1.58);
  return {
    timeSec: time - hero, centre: [.439 + .047 * dusk, .357], horizon: .645,
    zoom: .336 + .019 * dusk, dusk, waveMix: .5, print: .01 + .67 * dusk,
    intensity: 1 - .773 * dip + .33 * end, hold: dip - .19 * end,
  };
}

export const AbsoluteShtukaSpatial = editorialFilm({
  cut, music, pulses,
  scenes: {
    archive: { picture: Archive, background: { dusk: .93, focus: .44, centre: [.79, .29], zoom: .56 } },
    six: { picture: Six, background: { dusk: .86, focus: .52, centre: [.13, .15], zoom: .52, intensity: .158 } },
    sum: { picture: Sum, background: { dusk: .96, horizon: .74, centre: [.81, .2], intensity: .16 } },
    curve: { picture: Curve, background: "paper" },
    threads: { picture: Threads, background: { dusk: .74, horizon: .765, zoom: .64, centre: [.12, .15], intensity: .158 } },
    primes: { picture: Primes, background: { dusk: .92, horizon: .72, zoom: .43, centre: [.66, .2], intensity: .176 } },
    routes: { picture: Routes, background: ({ time }) => time < hero ? "paper" : lighting(time) },
    sound: { picture: Listening, background: ({ time }) => lighting(time) },
    coda: { picture: Coda, background: ({ time }) => time >= cue("next").clipEndSec - .16
      ? lighting(time) : { dusk: .93, centre: [.82, .18], zoom: .53, intensity: .215 } },
  },
});
