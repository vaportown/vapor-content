import React from "react";
import { ease } from "../../engine/edit";
import type { Shot } from "../../engine/EditorialFilm";
import { At } from "../../engine/Scene";
import { OXIDE, TEAL } from "../../engine/Plot";
import { COPPER, ICE, INK, Display, Label, QUIET } from "../../engine/SplitEditorialScene";
import { beat } from "./clock";
import { figures } from "./figures";
import { after, comparison, internalOpenAI, privateIndex } from "./measurements";
import { Plate, RunningHead } from "./Plate";

const scores = [after.anthropic.index.end[2],after.openAI.index.end[2]] as const;

export function Gap({time}:Shot) {
  const staff = beat("rings")-.22, square = beat("square")-.18;
  const hole = beat("hole")-.19;
  const internal = time >= hole;
  const settings = ease(time,beat("settings")-.19,.45);
  if (time>=staff && time<hole) {
    const gpt = time >= square;
    const move = ease(time,gpt?square:staff,1.44);
    return <>
      <At x={105} y={190} align="left"><Label color={QUIET} size={30}>
        {gpt?"OpenAI · via METR":"Kaplan · Figure 2"}</Label></At>
      <At x={100} y={364} align="left"><Display size={85}>{gpt?"Internal GPT":"Internal Claude"}</Display></At>
      <At x={101} y={564} align="left"><Display size={183} color={gpt ? ICE:COPPER}>
        {gpt ? internalOpenAI[0]![2] : privateIndex.at(-1)![2]}</Display></At>
      <At x={107} y={732} align="left"><Label color={INK} size={36}>
        {gpt?"Loss":"AECI"} · Nov 2026</Label></At>
      {gpt ?
        <Plate id="openai" box={[758,127,1162,762]} crop={[561+35*move,400+59*move,332-82*move]}
          marks={[{at:figures.openai.anchors.internal,amount:ease(move,.43,.54),color:TEAL,radius:44}]}/> :
        <Plate id="index" box={[758,127,1162,762]} crop={[576+39*move,88,342-89*move]}
          marks={[{at:figures.index.anchors.last,amount:ease(move,.34,.65),color:OXIDE,radius:48}]}/>}
    </>;
  }
  const gap = scores[0]-scores[1];
  const verdict = ease(time,beat("verdict")-.12,.42);
  return <>
    <RunningHead left={internal ? "Unreleased models" : "Released models"} right="AECI · Kaplan, Figure 2"/>
    <At x={960} y={222}><Display size={97}>
      {internal ? <>What’s the <i>private</i> gap?</> : <>{gap.toFixed(1)} points <i>apart</i></>}
    </Display></At>
    <svg width="1920" height="890" style={{position:"absolute",inset:0}}>
      <path d="M958 354V716" stroke={QUIET} opacity=".48" strokeWidth="2"/>
    </svg>
    {comparison.map(({name},i)=>{
      const cx=i?1363:557, c=i?ICE:COPPER;
      const n = internal ? (i ? "?" : String(privateIndex.at(-1)![2])) : scores[i]!.toFixed(1);
      return <React.Fragment key={name}>
        <At x={cx} y={376}><Label color={c} size={44}>{internal ? i?"OpenAI":"Anthropic" : name}</Label></At>
        <At x={cx} y={570}>
          <Display size={219} color={internal && i?QUIET:c}>{n}</Display>
        </At>
        <At x={cx} y={721} opacity={internal ? 1 : settings}>
          <Label color={INK} size={36}>{internal ? (i ? "No published AECI" : "November checkpoint") :
            (i ? "Public settings" : "Best internal settings")}</Label>
        </At>
      </React.Fragment>;
    })}
    <At x={960} y={855} opacity={verdict}><Label size={33} color={QUIET}>A loss value can’t fill that blank.</Label></At>
  </>;
}
