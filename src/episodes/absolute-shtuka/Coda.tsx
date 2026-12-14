import React from "react";
import { ease } from "../../engine/edit";
import { At, Layer } from "../../engine/Scene";
import { Study } from "../../engine/studies/Study";
import { COPPER, Display, ICE, INK, Label, SplitEditorialScene } from "../../engine/SplitEditorialScene";
import { beat, cue, type Shot } from "./clock";

export const sign=cue("next").clipEndSec-.05;
export const sea=beat("next")-.47;

export function Coda({time,energy}:Shot) {
  const question=beat("bet")-.22;
  const tools=beat("watch")-.13;
  if(time>=sign) return <Study id="signature" time={time-sign} energy={energy}/>;
  if(time>=sea) return <Layer time={time} from={sea} to={sign} fadeIn={.45} fadeOut={.4}>
    <div style={{position:"absolute",inset:0,background:"linear-gradient(90deg,#07121aa8,transparent 62%)"}}/>
    <At x={111} y={176} align="left"><Label color={COPPER} size={35}>If item 6 appears</Label></At>
    <At x={107} y={412} align="left"><Display size={133}>Who uses<br/>it <i>next?</i></Display></At>
    <At x={111} y={690} align="left" opacity={ease(time,beat("next","problem")-.23,.44)}>
      <Label color={INK} size={37}>A problem outside the list</Label>
    </At>
  </Layer>;
  return <SplitEditorialScene art={<Study id="sea-fan" energy={energy}
    time={.13+(time-beat("borrow"))*.45}/>}>
    <div style={{position:"relative",height:546}}>
      <Layer time={time} to={question} duration={.14}>
        <Label color={ICE} size={35}>A tool that travelled</Label>
        <div style={{height:58}}/>
        <Display size={114}>Algorithms<br/><i style={{color:COPPER}}>to number<br/>theory</i></Display>
      </Layer>
      <Layer time={time} from={question} to={tools} duration={.14}>
        <Label color={COPPER} size={36}>AI and discovery</Label>
        <div style={{height:70}}/>
        <Display size={122}>A Cambrian<br/><i>explosion?</i></Display>
      </Layer>
      <Layer time={time} from={tools} to={sea} duration={.14}>
        <Label size={35}>My test</Label>
        <div style={{height:60}}/>
        <Display size={109}>One tool.<br/><span style={{color:ICE}}>Two teams.</span><br/>
          <i style={{color:COPPER}}>New tools?</i></Display>
      </Layer>
    </div>
  </SplitEditorialScene>;
}
