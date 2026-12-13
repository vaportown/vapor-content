import { editorialFilm, type Shot } from "../../engine/EditorialFilm";
import { ease } from "../../engine/edit";
import { Annual } from "./Annual";
import { Ceiling } from "./Ceiling";
import { Loss, guessing } from "./Charts";
import { beat, cue, cut, music } from "./clock";
import { Dates } from "./Dates";
import { Gap } from "./Gap";
import { Race } from "./Race";
import { Stopwatches } from "./Stopwatches";
import { Tasks } from "./Tasks";

const dusk = { seed:92, dusk:.94, intensity:.18, horizon:.78, centre:[.73,.21] as [number,number],
  zoom:.37, focus:.28, print:.72, waveMix:.62, hold:.85 };
function horizon({time}:Shot) {
  const dawn = ease(time,beat("bug")-.65,1.24)*(1-ease(time,cue("tests").clipEndSec-.42,1.09));
  return { ...dusk, centre:[.678,.176] as [number,number], zoom:.214, sun:[.828,.415] as [number,number],
    sunPower:3.03, waveMix:.92, hold:.86-.24*dawn, print:.71-.67*dawn, timeSec:time*.63,
    dusk:.96-.86*dawn, intensity:.18+.87*dawn, horizon:.58 };
}

export const Perplexity = editorialFilm({
  cut, music, redraw:true,
  pulses:[
    {x:.79,y:.81,triggerSec:beat("race","faster"),color:[1,.64,.37]},
    {x:.51,y:.84,triggerSec:beat("stripe"),color:[1,.64,.37]},
    {x:.33,y:.82,triggerSec:beat("count","again"),color:[.37,.89,1]},
    {x:.72,y:.84,triggerSec:beat("reverse","flips"),color:[.37,.89,1]},
    {x:.84,y:.79,triggerSec:beat("tests","passes"),color:[1,.64,.37]},
  ],
  scenes: {
    dates: { picture:Dates, background:dusk },
    loss: { picture:Loss, background:({time}) => guessing(time) ? dusk : "paper" },
    pace: { picture:Annual, background:dusk },
    ceiling: { picture:Ceiling, background:"paper" },
    race: { picture:Race, background:dusk },
    gap: { picture:Gap, background:{...dusk,centre:[.47,.21]} },
    tasks: { picture:Tasks, background:dusk },
    clock: { picture:Stopwatches, background:horizon },
  },
});
