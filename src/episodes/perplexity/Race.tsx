import React from "react";
import { reframe } from "../../engine/crop";
import { ease } from "../../engine/edit";
import type { Shot } from "../../engine/EditorialFilm";
import { leader } from "../../engine/observations";
import { At } from "../../engine/Scene";
import { OXIDE } from "../../engine/Plot";
import { COPPER, ICE, INK, Label, QUIET, Display } from "../../engine/SplitEditorialScene";
import { Annual } from "./Annual";
import { beat } from "./clock";
import { figures } from "./figures";
import { claudeIndex, gptIndex, outsideLine, preview, solid } from "./measurements";
import { Plate, RunningHead } from "./Plate";

const months = ["Apr","May","Jun","Jul","Aug","Sep"];
const x = (i:number) => 323+199*i;
const y = (n:number) => 743-(n-160)*24.5;

function Sprint({time,other}:Shot & {other:boolean}) {
  const report = other ? preview : solid;
  const index = other ? [...claudeIndex,...outsideLine] : claudeIndex;
  const origin = beat(other ? "count" : "spring");
  const start = other ? beat("count","race")-.23 : origin+.62;
  const advance = ease(time,start,other ? 2.53:3.02);
  const gain = ease(advance,.84,.16);
  const cursor=x(5*advance);
  const a = report.anthropic.index, b = report.openAI.index;
  return <>
    <RunningHead left="Anthropic’s test index · AECI" right="Month-end records · Figure 2"/>
    <At x={101} y={183} align="left"><Display size={76}>
      {other ? <>Include <i style={{color:COPPER}}>Mythos Preview</i></> : <>Follow the <i>solid lines</i></>}
    </Display></At>
    <At x={1807} y={172} align="right"><Label size={34} color={QUIET}>Points gained</Label></At>
    <svg width={1920} height={900} style={{position:"absolute",inset:0}}>
      <defs><clipPath id="race-clock"><rect x={300} y={235} width={cursor-283} height={550}/></clipPath></defs>
      {months.map((m,i)=><line key={m} x1={x(i)} x2={x(i)} y1="237" y2="791"
        stroke={QUIET} strokeDasharray="3 7" strokeWidth="2" opacity=".37"/>)}
      {other && <line x1={x(0)} x2={x(0)} y1={y(a.start[2])} y2={y(solid.anthropic.index.start[2])}
        stroke={COPPER} strokeDasharray="5 9" strokeWidth="4" opacity=".72"/>}
      <line x1={cursor} x2={cursor} y1="246" y2="802" stroke={INK} strokeWidth="2"
        opacity={.56*(1-gain)}/>
      {[index,gptIndex].map((series,k)=>{
        const points=months.map((_,i)=>leader(series,"2026-0"+(4+i),"higher"));
        const color = k ? ICE:COPPER;
        const path = points.map((p,i)=>i===0 ? "M"+x(0)+" "+y(p[2]) : "H"+x(i)+"V"+y(p[2])).join("");
        const level = points[Math.floor(advance*5)]![2];
        return <g key={k} clipPath="url(#race-clock)">
          <path d={path} stroke={color} strokeWidth="6" fill="none"/>
          {points.map((p,i)=> i===0||p!==points[i-1] ?
            <circle key={i} cx={x(i)} cy={y(p[2])} r="12" stroke="#07202a" strokeWidth="3" fill={color}/>:null)}
          <circle cx={cursor} cy={y(level)} r="16" fill={color} stroke="#041420" strokeWidth="4"/>
        </g>;
      })}
    </svg>
    {months.map((m,i)=><At key={m} x={x(i)} y={841}>
      <Label color={cursor+2>=x(i) ? INK : QUIET} size={34}>{i ? m : "Apr 2026"}</Label></At>)}
    {[a,b].map(({start:[,,v],end:[,,w],change},i)=>{
      const color=i ? ICE:COPPER, top = i===Number(!other);
      return <React.Fragment key={i}>
        <At x={276} y={y(v)+(top ? -26:30)} align="right">
          <Label color={color} size={41}>{v.toFixed(1)}</Label>
        </At>
        <At x={1399} y={y(w)} opacity={gain}>
          <Label color={color} size={34}>{w.toFixed(1)}</Label>
        </At>
        <At x={1800} y={293+276*i} align="right"><Label color={color} size={39}>{i?"OpenAI":"Anthropic"}</Label></At>
        <At x={1814} y={426+276*i} align="right" opacity={gain}>
          <Display color={color} size={143}>+{change.toFixed(1)}</Display>
        </At>
      </React.Fragment>;
    })}
    <At x={1721} y={841}><Label size={30} color={QUIET}>April → Sept</Label></At>
  </>;
}

export function Race(shot:Shot) {
  const {time}=shot;
  const stripe = beat("stripe")-.2, replay=beat("count")-.23;
  const clue=time>=stripe;
  if(time>=beat("year")-.16) return <Annual {...shot} index/>;
  if(time<beat("spring")-.23 || (clue && time<replay)) {
    const push=clue?ease(time,stripe,.96):0;
    return <>
      <At x={111} y={165} align="left"><Label size={33} color={QUIET}>Kaplan · Figure 2</Label></At>
      <At x={103} y={462} align="left"><Display size={clue?101:110}>
        {clue ? time < beat("preview")-.1 ? <>What’s<br/>this <i>dot?</i></> : <>Mythos<br/><i style={{color:COPPER}}>Preview</i></> :
          <>Read<br/><i style={{color:ICE}}>up.</i></>}
      </Display></At>
      <At x={110} y={759} align="left"><Label size={33} color={clue ? COPPER : ICE}>
        {clue ? <>April 2026<br/>168.0 points</> : <>Anthropic’s index<br/>of test scores</>}</Label></At>
      <Plate id="index" box={[730,106,1184,801]}
        crop={reframe(clue?[475,91,404]:[1,1,920],[597,109,274],push)}
        marks={clue?[{at:figures.index.anchors.mythos,amount:ease(time,stripe+.47,.51),color:OXIDE,radius:53}]:[]}/>
    </>;
  }
  return <Sprint {...shot} other={time>=replay}/>;
}
