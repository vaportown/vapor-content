import type { BackdropProps, FluidPulseEvent } from "../../engine/AsciiFluidBackdrop";
import { ease } from "../../engine/edit";
import { editorialFilm, type Shot } from "../../engine/EditorialFilm";
import { Archive } from "./Archive";
import { Growth, Sum, Sweep } from "./Arithmetic";
import { beat, cue, cut, music } from "./clock";
import { Clocks } from "./Clocks";
import { Coda, sea, sign } from "./Coda";
import { Primes } from "./Primes";
import { Proof } from "./Proof";
import { Race } from "./Race";
import { Routes } from "./Routes";
import { Threads } from "./ShtukaDiagrams";

export const ABSOLUTE_SHTUKA_FPS = cut.fps;
export const ABSOLUTE_SHTUKA_FRAMES = cut.totalFrames;

const pulses:FluidPulseEvent[]=[
  {triggerSec:beat("title","shtuka"),x:.81,y:.83,color:[.44,.95,1]},
  {triggerSec:beat("once","thirty"),x:.58,y:.84,color:[1,.64,.39]},
  {triggerSec:beat("ours"),x:.74,y:.82,color:[1,.54,.2]},
  {triggerSec:beat("meet","collide"),x:.66,y:.82,color:[.37,.89,1]},
  {triggerSec:beat("sorry","sorry"),x:.69,y:.82,color:[1,.65,.33]},
  ...music.shore.crests.map(({time,x},i): FluidPulseEvent=>({
    triggerSec:time,x,y:.82,strength:1.16,color:i?[.55,.94,1]:[1,.62,.26],
  })),
  {triggerSec:beat("next","six"),x:.67,y:.79,color:[1,.73,.42]},
];
const night:Partial<BackdropProps>={
  seed:7,dusk:.92,intensity:.18,hold:.88,print:.83,
  centre:[.74,.22],zoom:.41,horizon:.739,waveMix:.64,
};
function sunrise({time}:Shot):Partial<BackdropProps>{
  const light=ease(time,sea-.66,1.41)*(1-ease(time,sign-.53,1.12));
  return {...night,seed:23,timeSec:time-cue("borrow").clipStartSec,
    centre:[.404,.241],zoom:.214,sun:[.815,.415],sunPower:4.2,
    waveMix:.96,hold:.89-.25*light,print:.69-.66*light,dusk:.94-.88*light,
    intensity:.238+.88*light,horizon:.552};
}

export const AbsoluteShtukaSpatial = editorialFilm({
  cut, music, pulses, redraw:true,
  scenes:{
    race:{picture:Race, keepCanvas:true, background:({time})=>time>=beat("trail")-.23?"paper":night},
    sum:{picture:Sum,background:night},
    sweep:{picture:Sweep,background:{...night,centre:[.25,.19],intensity:.147}},
    growth:{picture:Growth,background:night},
    clocks:{picture:Clocks,background:{...night,zoom:.29,horizon:.69}},
    threads:{picture:Threads,background:{...night,seed:79,centre:[.19,.28],zoom:.67}},
    primes:{picture:Primes,keepCanvas:true,background:{...night,centre:[.68,.2]}},
    archive:{picture:Archive,background:night},
    tools:{picture:Routes,background:"paper"},
    proof:{picture:Proof,background:{...night,centre:[.41,.23]}},
    coda:{picture:Coda,keepCanvas:true,background:sunrise},
  },
});
