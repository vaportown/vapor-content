import React from "react";
import type { Shot } from "../../engine/EditorialFilm";
import { reframe } from "../../engine/crop";
import { ease } from "../../engine/edit";
import { OXIDE, TEAL } from "../../engine/Plot";
import { At } from "../../engine/Scene";
import { COPPER, Display, ICE, INK, Label, QUIET } from "../../engine/SplitEditorialScene";
import { Corona } from "../../engine/studies/Corona";
import { beat, cut } from "./clock";
import { figures } from "./figures";
import { comparison, releaseDays } from "./measurements";
import { opening } from "./opening";
import { Plate } from "./Plate";

const page = opening(cut);
function Chart({time}: Shot) {
  const push = ease(time,page.focus-.42,1.42);
  const second = ease(time,page.second,.37);
  const {fable, astra} = figures.index.anchors;
  return <>
    <At x={106} y={168} align="left"><Label color={QUIET} size={34}>Anthropic · Figure 2</Label></At>
    <Plate id="index" box={[744,110,1176,795]} crop={reframe([1,1,920],[586,98,292],push)}
      marks={[
        {at:fable, color:OXIDE, amount:ease(time,page.focus+.53,.42), radius:36},
        {at:astra, color:TEAL, amount:second, radius:36},
      ]}/>
    {time < page.focus ? <>
      <At x={98} y={487} align="left"><Display size={131}>Two<br/><i style={{color:COPPER}}>months</i><br/>ahead?</Display></At>
      <At x={106} y={826} align="left"><Label color={ICE} size={35}>Fable vs. Astra</Label></At>
    </> : comparison.map(({name},i) =>
      <React.Fragment key={name}>
        <At x={109} y={324+252*i} align="left" opacity={i ? second : push}>
          <Label size={39} color={i ? ICE : COPPER}>{name}</Label>
        </At>
        <At x={102} y={435+252*i} align="left" opacity={i ? second : push}>
          <Display size={104}>{i ? "November" : "September"}</Display>
        </At>
      </React.Fragment>)}
    {time >= page.focus && <At x={107} y={828} align="left"><Label size={30} color={QUIET}>Chart dates · 2026</Label></At>}
  </>;
}

function Calendar({time}: Shot) {
  const open = ease(time,beat("public")-.21,.33);
  return <>
    <At x={111} y={167} align="left"><Label color={QUIET} size={35}>Public releases · 2026</Label></At>
    <At x={95} y={503} align="left"><Display size={open ? 196 : 140} color={open ? COPPER : INK}>
      {open ? <>{releaseDays} <i>days</i></> : <>How<br/>long?</>}
    </Display></At>
    <At x={111} y={813} align="left"><Label color={QUIET} size={30}>Epoch AI · column headings</Label></At>
    {comparison.map(({release},i) => {
      const start = i ? 424 : 921;
      return <React.Fragment key={release}>
        <Plate id="epoch" box={[802+i*503,226,490,314]} crop={[start,1,247]}/>
        <At x={1047+503*i} y={689}><Display size={113} color={i ? ICE : COPPER}>Nov {Number(release.slice(-2))}</Display></At>
      </React.Fragment>;
    })}
    <svg style={{position:"absolute",inset:0}} width={1920} height={1080}>
      {Array.from({length:9},(_,i) => <g key={i} transform={`translate(${1047+i*503/8} 801)`}>
        <path d="M0 -14V14" stroke={i===0 ? COPPER : i===8 ? ICE : QUIET} strokeWidth={3}/>
        {i<8 && <path d="M0 0H63" stroke={QUIET} opacity={.7} strokeWidth={2}/>}
      </g>)}
      <circle cx={1047+503*ease(time,page.calendar+.18,beat("public")-page.calendar-.18)}
        cy={801} r={12} fill={ICE}/>
    </svg>
  </>;
}

export function Dates(shot: Shot) {
  const { time, energy } = shot;
  if (time < page.calendar) return <Chart {...shot}/>;
  if (time < page.turn) return <Calendar {...shot}/>;
  if (time < page.out) {
    const reveal = ease(time, beat("footnote","September")-.32,.64);
    return <>
      <At x={108} y={132} align="left"><Label size={34} color={QUIET}>Anthropic · Note to Figure 2</Label></At>
      <At x={107} y={308} align="left"><Display size={78}>“Claude models are dated at <i style={{color:COPPER}}>internal release</i>”</Display></At>
      <svg width={1920} height={1080} style={{position:"absolute",inset:0}}>
        <path d="M155 671H1724" stroke={QUIET} strokeWidth="2"/>
        <path d="M260 671H1608" stroke={COPPER} strokeWidth="5" pathLength={1} strokeDasharray={reveal+" 1"}/>
        <circle cx={260+1348*reveal} cy={671} r={15} fill={COPPER}/>
      </svg>
      {["September","November 9"].map((date,i)=><React.Fragment key={date}>
        <At x={i?1760:154} y={563} align={i?"right":"left"}><Display size={97}>{date}</Display></At>
        <At x={i?1760:154} y={749} align={i?"right":"left"}><Label size={40} color={i?INK:COPPER}>
          {i?"Public release":"Fable 5.2 inside Anthropic"}</Label></At>
      </React.Fragment>)}
      <At x={108} y={877} align="left"><Label size={28} color={QUIET}>Figure 2 uses the public date for Claude 2.</Label></At>
    </>;
  }
  return <>
    <At x={1329} y={489}><Corona time={time-page.out+1.68} energy={energy}/></At>
    <At x={110} y={160} align="left"><Label size={35}>The perplexity charts</Label></At>
    <At x={100} y={511} align="left"><Display size={139}>Who’s ahead?<br/>Who’s moving<br/><i style={{color:COPPER}}>faster?</i></Display></At>
  </>;
}
