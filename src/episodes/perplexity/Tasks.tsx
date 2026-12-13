import React from "react";
import { BlackBox } from "../../engine/BlackBox";
import { ease } from "../../engine/edit";
import type { Shot } from "../../engine/EditorialFilm";
import { At } from "../../engine/Scene";
import { OXIDE, TEAL } from "../../engine/Plot";
import { INK, ICE, COPPER, Display, Label, QUIET } from "../../engine/SplitEditorialScene";
import { beat } from "./clock";
import { comparison } from "./measurements";
import { Plate, RunningHead } from "./Plate";

function Table({time}:Shot) {
  return <>
    <RunningHead left="Epoch AI · model comparison" right="Snapshot · 13 Dec 2026"/>
    <Plate id="epoch" box={[60,157,1800,461]} crop={[177,0,991]}
      marks={[{at:[472,206],color:TEAL,amount:ease(time,beat("epoch")+.51,.59),radius:59},
        {at:[969,206],color:OXIDE,amount:ease(time,beat("epoch")+1.01,.59),radius:59}]}/>
    <At x={960} y={756}><Display size={92}>Epoch’s index · <i>one point apart</i></Display></At>
    <At x={960} y={862}><Label size={29} color={QUIET}>Epoch ECI uses its own scale and mix of tests.</Label></At>
  </>;
}

function Program({time}:Shot) {
  const hidden = ease(time,beat("clone","hide")-.12,.58);
  const run = ease(time,beat("solve")-.1,.46);
  return <>
    <RunningHead left="MirrorCode" right="Epoch AI and METR"/>
    <At x={1353} y={504}><BlackBox time={time-beat("clone")} covered={hidden}/></At>
    <At x={111} y={417} align="left"><Display size={120}>
      {run>.55 ? <>Match <i style={{color:COPPER}}>every</i><br/>test.</> : <>Rebuild the<br/><i style={{color:ICE}}>program.</i></>}
    </Display></At>
    <At x={117} y={680} align="left" opacity={hidden}>
      <Label size={39} color={INK}>{run>.55 ? "Including hidden tests" : "No source code"}</Label></At>
    <At x={117} y={791} align="left"><Label color={QUIET} size={30}>15 programs · 2 languages · 3 runs</Label></At>
  </>;
}

// These grids encode percentages, not individual test cases. The header
// and denominator change together. Never morph one benchmark into another.
function Grids({time}:Shot) {
  const games = time >= beat("reverse")+.22;
  const from = games ? beat("reverse")+.22 : beat("rates")-.36;
  return <>
    <RunningHead left={games ? "SpireClimb · Epoch AI" : "MirrorCode · Epoch AI and METR"}
      right="Rounded results · 13 Dec 2026"/>
    <At x={960} y={204}><Display size={90}>
      {games ? <>Can it <i>win?</i></> : <>Did the whole program <i>pass?</i></>}
    </Display></At>
    {comparison.map(({name,rebuild,strategy},i)=>{
      const ox = 106+i*892;
      const percent = games ? strategy : rebuild;
      const amount = ease(time,from+.08+(games?1-i:i)*.65,1.19);
      const color = i ? ICE:COPPER;
      return <React.Fragment key={name}>
        <svg style={{position:"absolute",left:ox,top:339}} width={404} height={404}>
          {Array.from({length:100},(_,j)=>{
            const f = Math.max(0,Math.min(1,percent*amount-j));
            return <circle key={j} cx={23+(j%10)*39.5} cy={23+Math.floor(j/10)*39.5}
              r={5+f*9} opacity={.42+.58*f} fill={f ? color:QUIET}/>;
          })}
        </svg>
        <At x={ox+446} y={444} align="left"><Label color={color} size={38}>{name}</Label></At>
        <At x={ox+440} y={587} align="left" opacity={ease(amount,.5,.5)}>
          <Display color={color} size={156}>{percent}%</Display>
        </At>
      </React.Fragment>;
    })}
    <At x={960} y={852}><Label size={32} color={INK}>
      {games ? "Mean of two win rates · highest difficulty" : "Share of attempts that pass every test"}
    </Label></At>
  </>;
}

export function Tasks(shot:Shot) {
  if (shot.time<beat("clone")-.13) return <Table {...shot}/>;
  if (shot.time<beat("rates")-.36) return <Program {...shot}/>;
  return <Grids {...shot}/>;
}
