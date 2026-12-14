import React from "react";
import { ease, handoff } from "../../engine/edit";
import { reframe } from "../../engine/crop";
import type { Shot } from "../../engine/EditorialFilm";
import { Paper, PEN, OXIDE, TEAL } from "../../engine/Plot";
import { At } from "../../engine/Scene";
import { Display, Label } from "../../engine/SplitEditorialScene";
import { beat } from "./clock";
import { figures } from "./figures";
import { pairs, proposedLimit } from "./measurements";
import { Plate, RunningHead } from "./Plate";

const x = (loss:number) => 359 + (.910-loss)*34300;
const y = (score:number) => 764 - (score-124)*19;

function Gate({time}:Shot) {
  const together = time < beat("rule")-.21;
  const split = ease(time,beat("split")+.33,.91);
  const gate = ease(time,beat("gate")-.2,.6);
  const blocked = ease(time,beat("gate","stop")-.13,.44);
  const passes = ease(time,beat("pass")-.13,.54);
  const [gpt,one,four,three] = pairs;
  const limit = x(proposedLimit);
  const x0 = x(gpt.loss);
  const score = gpt.score + (one.score-gpt.score)*split;
  const show = handoff(ease(time,beat("train")-.11,.4));
  return <>
    <RunningHead left={together ? "Same pretraining loss" : "What if we set a limit on loss?"}
      right="OpenAI models · Kaplan, Figure 3 · detail" color={PEN}/>
    <At x={108} y={157} align="left"><Label size={32} color={TEAL}>Task index ↑</Label></At>
    <svg style={{position:"absolute", inset:0}} width={1920} height={940}>
      {[125,130,135,140,145,150].map(v=><path key={v} d={`M322 ${y(v)}H1770`}
        stroke="#1f534e" opacity=".19" strokeWidth="2" strokeDasharray="4 7"/>)}
      <path d="M326 205V786H1771" stroke={PEN} strokeWidth="3" fill="none"/>
      {together ? <>
        <line x1={x0} x2={x0} y1={y(gpt.score)} y2={y(score)} stroke={TEAL} strokeWidth="6"/>
        <line x1={x0} x2={x0} y1={y(gpt.score)} y2={786} stroke={TEAL} strokeWidth="3" strokeDasharray="5 6"/>
        <circle cx={x0} cy={y(gpt.score)} r="15" fill={TEAL}/>
        <circle cx={x0} cy={y(score)} r="15" fill={TEAL}/>
      </> : <>
        <path d={`M${limit} 189H1770V786H${limit}Z`} opacity={gate*.088} fill={OXIDE}/>
        <path d={`M${limit} 786V189`} stroke={OXIDE} strokeWidth="4" pathLength={1}
          strokeDasharray={gate+" 1"}/>
        {[four, three].map((p,i) => <g key={p.label}>
          <path d={`M${x(p.loss)} ${y(p.score)}V786`} stroke={PEN} strokeWidth="2" strokeDasharray="6 7"/>
          <circle cx={x(p.loss)} cy={y(p.score)} fill={i ? TEAL : OXIDE} r="17"/>
          <circle cx={x(p.loss)} cy={y(p.score)} r={38} fill="none" stroke={i ? TEAL : OXIDE}
            strokeWidth="4" pathLength={1} strokeDasharray={(i ? passes : blocked)+" 1"}/>
        </g>)}
      </>}
    </svg>
    {[125,130,135,140,145,150].map(v=><At key={v} x={275} y={y(v)} align="right">
      <Label size={33} color={PEN}>{v}</Label></At>)}
    {together ? <>
      <At x={x0+50} y={y(gpt.score)} align="left"><Label color={PEN} size={46}>GPT-4o · {gpt.score}</Label></At>
      <At x={x0+50} y={y(score)} align="left" opacity={ease(split,.35,.53)}>
        <Label color={TEAL} size={46}>o1 · {one.score}</Label>
      </At>
      <At x={x0} y={834}><Label color={TEAL} size={43}>{gpt.loss}</Label></At>
      <At x={1394} y={447} opacity={ease(split,.58,.42)}>
        <Display color={TEAL} size={154}>+{(one.score-gpt.score).toFixed(1)}</Display>
      </At>
      <At x={1394} y={569} opacity={show.outgoing}><Label color={PEN} size={35}>AECI points</Label></At>
      <At x={1394} y={585} opacity={show.incoming}><Label color={PEN} size={34}>Training can continue<br/>after this measurement.</Label></At>
    </> : <>
      <At x={limit} y={152} opacity={gate}><Label color={OXIDE} size={34}>Hypothetical limit</Label></At>
      <At x={limit} y={837} opacity={gate}><Label color={OXIDE} size={42}>{proposedLimit.toFixed(3)}</Label></At>
      {[three,four].map((p,i)=><React.Fragment key={p.label}>
        <At x={x(p.loss)} y={y(p.score)-83}><Label color={PEN} size={42}>{p.label} · {p.score}</Label></At>
        <At x={x(p.loss)} y={837}><Label color={PEN} size={40}>{p.loss}</Label></At>
        <At x={x(p.loss)} y={y(p.score)+125} opacity={i ? blocked : passes}>
          <Display italic color={i ? OXIDE:TEAL} size={92}>{i ? "Stops" : "Passes"}</Display>
        </At>
      </React.Fragment>)}
    </>}
    <At x={1784} y={892} align="right"><Label size={34} color={PEN}>Lower loss →</Label></At>
  </>;
}

export function Ceiling(shot:Shot) {
  const {time}=shot;
  const shift = beat("rotate")-.14;
  const turn = ease(time,beat("up")-.26,1.22);
  const { twins }=figures.openai.anchors;
  return <>
    <Paper/>
    {time < shift ? <>
      <RunningHead left="Two models · one point" right="OpenAI · chart via METR" color={PEN}/>
      <Plate id="openai" box={[142,151,1636,707]} crop={reframe([248,237,493],[335,311,301],
        ease(time,beat("twins")-.16,1.84))}
        marks={[{at:twins,amount:ease(time,beat("twins")+.62,.57),color:TEAL,radius:45}]}/>
    </> : time < beat("split")-.17 ? <>
      <RunningHead left="Where do the two models go?" right="Anthropic · Figure 3" color={PEN}/>
      <Plate id="scatter" box={[60,128,1800,777]} crop={reframe([0,0,1390],[703,220,646],turn)}
        marks={[{at:figures.scatter.anchors.gpt,amount:ease(turn,.58,.42),color:TEAL,radius:30},
          {at:figures.scatter.anchors.one,amount:ease(turn,.58,.42),color:TEAL,radius:30}]}/>
    </> : <Gate {...shot}/>}
  </>;
}
