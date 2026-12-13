import React from "react";
import { reframe } from "../../engine/crop";
import { ease } from "../../engine/edit";
import type { Shot } from "../../engine/EditorialFilm";
import { OXIDE, TEAL, PEN, Paper } from "../../engine/Plot";
import { At } from "../../engine/Scene";
import { Display, COPPER, ICE, INK, Label, QUIET } from "../../engine/SplitEditorialScene";
import { beat } from "./clock";
import { figures } from "./figures";
import { Plate, RunningHead } from "./Plate";

export const guessing = (t:number) => t >= beat("cover")-.12 && t < beat("log")-.14;

// Four paths are equally likely. Two disappear and their share flows to
// the two survivors. An evenly divided ring gives a geometric readout.
function Choices({ time }:Shot) {
  const show = ease(time,beat("choices")-.42,.88);
  const answer = ease(time,beat("choices","right")-.1,.58);
  const push = ease(time,beat("narrow")-.06,1.1);
  const radius = 306;
  const x = 1324, y = 497;
  const size = 4 - 2 * push;
  const total = 2 * Math.PI * radius;
  const piece = 1 - push;
  const sectors = [1,1,piece,piece].map((p,i) => {
    const start = (i < 3 ? i : 2 + piece)/size;
    return { start, fraction:p/size, middle:(start+p/size*.5)*Math.PI*2 };
  });
  const result = time >= beat("four")-.22;
  return <>
    <RunningHead left="Predict the next token" right="Illustration · equal chances"/>
    <svg width={1920} height={945} style={{position:"absolute",inset:0}}>
      <g transform={`translate(${x} ${y})`}>
        {Array.from({length:144}, (_,i) =>
          <path key={i} d={i%6 ? "M0 -349v-8":"M0 -343v-19"} stroke={QUIET}
            strokeWidth={i%6 ? 1.5:3} opacity={.39+.32*show} transform={`rotate(${i*2.5})`}/>)}
        <circle r={radius} fill="none" stroke={QUIET} strokeWidth="1"/>
        {sectors.map(({start,fraction},i) => fraction>.006 && <circle key={i}
          transform={`rotate(${-89+360*start})`} r={radius} fill="none" strokeWidth={36}
          stroke={i===0 && answer>.5 ? COPPER : ICE} opacity={show}
          strokeDasharray={`${Math.max(0,total*(fraction-.005)*show)} ${total}`}/>)}
        <circle r={137} fill="#07181b" fillOpacity=".63" stroke={QUIET} strokeWidth="1.6"/>
      </g>
    </svg>
    {sectors.map(({middle,fraction},i)=>
      <At key={i} x={x+209*Math.sin(middle)} y={y-209*Math.cos(middle)}
        opacity={show*(i>1 ? 1-push : 1)}>
        <Label color={!i && answer>.5 ? COPPER : ICE} size={43}>{Math.round(100*fraction)}%</Label>
      </At>)}
    <At x={x} y={y+18} opacity={show}><Display size={158} italic>{push>.64 ? "2":"4"}</Display></At>
    <At x={111} y={284} align="left"><Label size={46} color={QUIET}>move(<span style={{color:COPPER}}>
      {answer || time < beat("cover","Hide") ? "left" : "____"}</span>)</Label></At>
    {result ? <>
      <At x={102} y={511} align="left"><Display size={133}>Perplexity</Display></At>
      <At x={109} y={660} align="left"><Label size={55} color={COPPER}>
        {push>.64 ? "2 equal choices" : "4 equal choices"}</Label></At>
    </> : <>
      {["left","right","up","down"].map((text,i)=>
        <At key={text} x={112+i%2*344} y={476+Math.floor(i/2)*122} align="left"
          opacity={ease(time,beat("cover","Hide")+.19+i*.186,.29)}>
          <Label size={68} color={answer ? (i===0 ? COPPER : QUIET) : ICE}>{text}</Label>
        </At>)}
    </>}
    <At x={112} y={824} align="left" opacity={answer}><Label color={INK} size={32}>Actual token · left</Label></At>
  </>;
}

export function Loss(shot: Shot) {
  const {time}=shot;
  if (guessing(time)) return <Choices {...shot}/>;
  const units = time >= beat("log")-.14;
  const paired = time >= beat("scale")-.18;
  const dive = ease(time,beat("bend")-.21,1.49);
  const question = ease(time,beat("question")-.32,.82);
  const { astra } = figures.openai.anchors;
  if (!paired) return <>
    <Paper/>
    <RunningHead left="Jakub Pachocki · OpenAI · 22 Nov 2026" right="OpenAI chart · light version and shading by METR" color={PEN}/>
    <Plate id="openai" box={[631,135,1244,786]} crop={units ? [53,171,807] :
      reframe(reframe([53,171,807],[527,364,348],dive),[92,440,335],question)}
      marks={units ? [] : [{at:astra,amount:ease(time,beat("bend")+1.16,.59),color:TEAL,radius:30},
        {at:[145,610],amount:ease(question,.58,.42),color:OXIDE,radius:39}]}/>
    <At x={95} y={369} align="left"><Display size={units?100:119} color={PEN}>
      {units ? <>Loss is<br/>the <i style={{color:TEAL}}>log</i> of<br/>perplexity.</> :
        question > .4 ? <>What<br/><i style={{color:OXIDE}}>next?</i></> :
        dive > .55 ? <><i style={{color:TEAL}}>0.761</i></> : <>Read<br/><i style={{color:TEAL}}>down.</i></>}
    </Display></At>
    <At x={101} y={677} align="left"><Label color={TEAL} size={32}>
      {units ? <>Average surprise<br/>per token</> : question > .4 ? <>OpenAI’s shaded band<br/>0.68 to 0.70</> :
        dive > .55 ? <>GPT-6.2 Astra<br/>November 2026</> : <>One fixed sample<br/>of held-out code</>}</Label></At>
  </>;
  const zoom = ease(time,beat("scale","units")-1.7,1);
  return <>
    <Paper/>
    <RunningHead left="Jared Kaplan · Anthropic · 4 Dec 2026" right="Figure 1 · two different loss scales" color={PEN}/>
    <Plate id="loss" box={[60,128,1800,776]} crop={[0,0,1390]}
      marks={[[66,116],[770,116]].map(([x,y],i)=>({
        at:[x!,y!], amount:zoom, color:i ? TEAL:OXIDE, radius:39,
      }))}/>
  </>;
}
