import type { BackdropProps } from "../../engine/AsciiFluidBackdrop";
import { editorialFilm, type Shot } from "../../engine/EditorialFilm";
import { ease } from "../../engine/edit";
import { Average, Whole } from "./Arithmetic";
import { Charts, Units } from "./Charts";
import { beat, cue, cut, music } from "./clock";
import { Surprise } from "./Surprise";
import { Tasks } from "./Tasks";

// Keep the word and the sun on opposite sides of the sky. Let the water
// reflect the disc, then take the light down before the arithmetic begins.
function daylight(time: number, strength: number): Partial<BackdropProps> {
  return {
    seed: 92, centre: [.636,.216], zoom: .251, sun: [.816,.385], horizon: .536,
    sunPower: 3.68, waveMix: .83, hold: .79, focus: .201, print: .65-.57*strength, audioEnergy: 0,
    intensity: .158+.896*strength, dusk: .97-.85*strength, timeSec: time * .77,
  };
}
function question({time}: Shot) {
  return daylight(time, 1-ease(time,beat("pieces")-.99,1.12));
}
function answer({time}: Shot) {
  return daylight(time, ease(time,beat("ask")-.45,1.31)*
    (1-.74*ease(time,cue("tests").clipEndSec-.18,.89)));
}

export const Perplexity = editorialFilm({
  cut, music,
  pulses: [
    { x: .77, y: .76, triggerSec: beat("sentence","sunlight")-.06, color: [1,.63,.31] },
    { x: .43, y: .81, triggerSec: beat("bit","bit"), color: [.37,.86,1] },
    { x: .719, y: .79, triggerSec: beat("puzzle","no"), color: [1,.67,.34] },
    { x: .28, y: .72, triggerSec: beat("ask","text"), color: [.45,.83,.91] },
    { x: .72, y: .79, triggerSec: beat("ask","piece"), color: [1,.61,.24] },
  ],
  scenes: {
    charts: { picture: Charts, background: {dusk:.97,intensity:.22,horizon:.732,centre:[.72,.31],zoom:.35} },
    surprise: { picture: Surprise, background: question },
    average: { picture: Average, background: "paper" },
    whole: { picture: Whole, background: {dusk:.96,intensity:.169,horizon:.722,centre:[.23,.31],zoom:.55} },
    units: { picture: Units, background: {dusk:.93,intensity:.155,horizon:.81,centre:[.66,.16],zoom:.42} },
    tasks: { picture: Tasks, background: answer },
  },
});
