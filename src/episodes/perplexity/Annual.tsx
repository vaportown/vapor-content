import React from "react";
import { ease, handoff } from "../../engine/edit";
import { monthNumber } from "../../engine/observations";
import { At } from "../../engine/Scene";
import { Display, COPPER, ICE, INK, Label, QUIET } from "../../engine/SplitEditorialScene";
import type { Shot } from "../../engine/EditorialFilm";
import { beat, cue } from "./clock";
import { after, anthropic, before, claudeIndex, gptIndex, openAI, otherReleases, outsideLine } from "./measurements";
import { RunningHead } from "./Plate";

const labs = [
  {key:"anthropic", name:"Anthropic", color:COPPER, index:[...claudeIndex,...outsideLine], loss:[...anthropic,...otherReleases]},
  {key:"openAI", name:"OpenAI", color:ICE, index:gptIndex, loss:openAI},
] as const;
const ticks = [before.from,before.to,after.to];
const x = (date: string) => 105 + (monthNumber(date)-monthNumber(ticks[0]!))*26;
const fmt = (n:number, index:boolean) => n.toFixed(index ? 1 : 3);

// Follow the record at the actual release months. A horizontal segment
// means that the best observation hasn't changed since the preceding dot.
export function Annual({ time, index = false }: Shot & {index?:boolean}) {
  const which = index ? "index" : "loss";
  const start = beat(index ? "year" : "pin");
  const first = index ? start+.16 : beat("small")-.34;
  const last = index ? start+1.49 : beat("big")-.13;
  const show = ease(time,beat(index ? "factor" : "double")-.41,.55);
  const a = ease(time,first,index?1:1.69), b = ease(time,last,index?1.33:1.55);
  const span = 312*(a+b);
  const cliff = handoff(index ? 0 : ease(time,cue("stair").startSec-.02,.66));
  return <>
    <RunningHead left={index ? "Best released AECI · include previews" : "Lowest released loss · separate scales"}
      right={index ? "Kaplan · Figure 2" : "Pachocki and Kaplan · Figure 1"}/>
    {labs.map(({key, name, color, ...sources},i) => {
      const ox = 82 + i*916;
      const one = before[key][which], two = after[key][which];
      const series = [one.start,one.end,two.end];
      const lo = index ? 128 : Math.min(one.start[2],two.end[2]);
      const hi = index ? 183 : Math.max(one.start[2],two.end[2]);
      const y = (v:number) => index ? 526-(v-lo)*300/(hi-lo) : 260+(v-lo)*246/(hi-lo);
      const rows = [...sources[which]].filter(([date])=>date>ticks[0]! && date<=ticks[2]!)
        .sort(([a],[b])=>a.localeCompare(b));
      let best = one.start[2];
      let path = `M105 ${y(best)}`;
      for (const [date,,v] of rows) {
        if (index ? v>best : v<best) {
          best=v;
          path += `H${x(date)}V${y(v)}`;
        }
      }
      path += "H729";
      return <React.Fragment key={key}>
        <At x={ox+417} y={169}><Display color={color} size={78}>{name}</Display></At>
        <svg width={842} height={622} style={{position:"absolute",left:ox,top:0}}>
          <defs><clipPath id={key+"-months"}><rect x={91} y={194} width={18+span} height={344}/></clipPath></defs>
          {ticks.map((date,k)=>
            <path key={date} d={`M${x(date)} 220V550`} stroke={QUIET} strokeDasharray="2 9" strokeWidth={2}
              opacity={.32+.55*(k===2 ? b:k===1 ? a:1)}/>)}
          {!index && <g opacity={ease(time,start+.08,1.48)*.5}>
            {rows.map(([d,label,v])=>
              <circle key={label} cx={x(d)} cy={y(v)} r={6} stroke={color} strokeWidth={2} fill="none"/>)}
          </g>}
          <g clipPath={`url(#${key}-months)`}>
            <path d={path} strokeWidth="5" fill="none" strokeLinejoin="round" stroke={color}/>
            {rows.map(([d,label,v])=><circle key={label} cx={x(d)} cy={y(v)} r="6" fill={color} opacity={.72}/>)}
          </g>
          {series.map((p,j)=><circle key={j} cx={105+312*j} cy={y(p[2])} r={14} fill={color}
            stroke="#061418" strokeWidth="4" opacity={j===0?1:j===1?a:b}/>)}
        </svg>
        {series.map((p,j)=><React.Fragment key={j}>
          <At x={ox+105+312*j} y={y(p[2])+(index ? (j===2 ? 90 : j===0 ? -103 : -83) : -51)}
            opacity={j===0?ease(time,start-.15,.48):j===1?a:b}>
            <Label color={INK} size={39}>{fmt(p[2],index)}</Label>
          </At>
          <At x={ox+105+312*j} y={594}><Label size={31} color={QUIET}>Nov {ticks[j]?.slice(0,4)}</Label></At>
        </React.Fragment>)}
        {!index && <At x={ox+417} y={734} opacity={ease(time,start+.28,.58)*(1-ease(time,first-.4,.43))}>
          <Label size={38} color={color}>{one.start[1]}</Label>
        </At>}
        {[one,two].map(({change},k)=><At key={k} x={ox+258+316*k} y={706} opacity={k ? b:a}>
          <Label size={54} color={color}>{(index?"+":"−")+fmt(change,index)}</Label>
        </At>)}
        <At x={ox+417} y={850} opacity={show*cliff.outgoing}>
          <Display color={INK} size={84} italic>
            {index ? ((two.change/one.change-1)*100).toFixed(0)+"% more points" :
              (two.change/one.change).toFixed(1)+"× the drop"}
          </Display>
        </At>
      </React.Fragment>;
    })}
    <At x={960} y={857} opacity={cliff.incoming}><Display size={84}>Can one dot hide <i>two models?</i></Display></At>
  </>;
}
