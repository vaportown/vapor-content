import React from "react";
import type { Shot } from "../../engine/EditorialFilm";
import { ease } from "../../engine/edit";
import { At } from "../../engine/Scene";
import { Study } from "../../engine/studies/Study";
import { Display, Label, ICE, INK, COPPER, QUIET } from "../../engine/SplitEditorialScene";
import { beat, cue } from "./clock";
import { comparison } from "./measurements";
import { RunningHead } from "./Plate";

function Dials({time}: Shot) {
  const work=beat("work")-.12, wait=beat("wait")-.21;
  const at=time>=wait?2:time>=work?1:0;
  const unit=["Output tokens per second","Output tokens per task","Model minutes per task"][at]!;
  const source=["200 tokens per turn · five days of samples",
    "300k per turn · includes reasoning tokens","60 min per turn · estimate excludes tool time"][at]!;
  const clock = Math.max(0,(time-wait)*14);
  return <>
    <RunningHead left="Artificial Analysis · maximum effort" right="13 Dec 2026 · Fable with default fallback"/>
    <At x={960} y={178}><Display size={79}>{unit}</Display></At>
    {comparison.map(({name,output,tokens,minutes},i)=>{
      const cx = i?1374:546, color=i?ICE:COPPER;
      const f = at===0 ? Math.max(0,time-beat("time"))*output/200%1 :
        at===1 ? tokens/300000*ease(time,work,1.14) : Math.min(minutes,clock)/60;
      const trail = Math.min(.206, Math.max(0,time-beat("time"))*output/200);
      const v = at===0 ? String(output) : at===1 ? tokens/1000+"k" : minutes.toFixed(1);
      return <React.Fragment key={name}>
        <svg width={712} height={682} style={{position:"absolute",left:cx-356,top:181}}>
          <g transform="translate(356 355)">
            <circle r={248} stroke={QUIET} strokeWidth={1.5} opacity={.47} fill="#07171b"/>
            {Array.from({length:120}, (_,j)=><path key={j}
              d={j%10===0 ? "M0 -257v-23" : j%2===0 ? "M0 -257v-11":"M0 -257v-5"}
              transform={`rotate(${j*3})`} stroke={j%10 ? QUIET : INK} strokeWidth={j%10 ? 2 : 3.5}/>)}
            <circle r="229" transform={`rotate(${at === 0 ? (f-trail)*360-90 : -90})`} fill="none"
              pathLength={1} strokeWidth={17} stroke={color}
              strokeDasharray={(at===0 ? trail : f)+" 1"} opacity={at===0?.56:1}/>
            <g transform={`rotate(${f*360})`}>
              <path d="M0 -193V-270" stroke={color} strokeWidth="5"/>
              <circle r="13" cy="-229" fill={color}/>
            </g>
          </g>
        </svg>
        <At x={cx} y={473}><Label color={color} size={32}>{name}</Label></At>
        <At x={cx} y={586}><Display size={137} color={color}>{v}</Display></At>
      </React.Fragment>;
    })}
    <At x={960} y={868}><Label color={INK} size={30}>{source}</Label></At>
  </>;
}

export function Stopwatches(shot: Shot) {
  const {time,energy}=shot;
  const logo=cue("tests").clipEndSec;
  if (time < beat("bug")-.19) return <Dials {...shot}/>;
  if (time >= logo) return <Study id="signature" time={time-logo} energy={energy}/>;
  return <>
    <At x={119} y={191} align="left"><Label size={35} color={ICE}>The test I’d run</Label></At>
    <At x={102} y={416} align="left"><Display size={117}>Same bug.<br/><i>Same budget.</i></Display></At>
    <At x={114} y={678} align="left" opacity={ease(time,beat("start")-.1,.29)}>
      <Label color={INK} size={36}>Start · bug filed</Label>
    </At>
    <At x={114} y={756} align="left" opacity={ease(time,beat("tests")-.1,.29)}>
      <Label color={COPPER} size={36}>Stop · hidden tests pass</Label>
    </At>
  </>;
}
