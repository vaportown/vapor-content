import React from "react";
import { ease } from "../../engine/edit";
import type { Shot } from "../../engine/EditorialFilm";
import { At, Layer } from "../../engine/Scene";
import { Display, Label, INK, COPPER, ICE, QUIET } from "../../engine/SplitEditorialScene";
import { Study } from "../../engine/studies/Study";
import { beat, cue } from "./clock";
import { sonnets } from "./measurements";

function Sonnet({ time }: Shot) {
  const loss = ease(time, beat("same")-.35,.65);
  const tasks = beat("spread")-.28;
  const axis = ease(time,tasks,.56);
  const low = 128, high = 144;
  const x = (n: number) => 1064 + (n-low)*680/(high-low);
  return <>
    <At x={133} y={130} align="left"><Display size={103}>Three versions of <i>Sonnet</i></Display></At>
    <At x={133} y={292} align="left"><Label size={39}>Claude</Label></At>
    <At x={766} y={292} opacity={loss}><Label size={39} color={ICE}>Loss</Label></At>
    <At x={1064} y={292} align="left" opacity={axis}><Label size={39} color={COPPER}>Capability index · AECI</Label></At>
    {sonnets.map(([,model,value,index],i) => {
      const y = 423+124*i;
      const show = ease(time, beat("response","look")-.24+i*.26, .48);
      const fraction = ease(time, tasks+1.24+i*.39,1.26);
      const point = x(index!);
      return <React.Fragment key={model}>
        <At x={134} y={y} align="left" opacity={show}><Display size={72}>{model}</Display></At>
        <At x={766} y={y} opacity={loss}><Label size={60} color={INK}>{value.toFixed(3)}</Label></At>
        <svg width={1920} height={900} style={{position:"absolute",inset:0,opacity:axis}}>
          <line x1={x(low)} y1={y} x2={x(high)} y2={y} stroke="#55737b" strokeWidth={2} strokeDasharray="3 6"/>
          <line x1={x(low)} y1={y} x2={x(low)+(point-x(low))*fraction} y2={y}
            stroke={COPPER} strokeWidth="4" opacity={1-ease(fraction,.75,.25)}/>
          <circle cx={point} cy={y} r="14" fill={COPPER} opacity={ease(fraction,.86,.14)}/>
        </svg>
        <At x={point+41} y={y} opacity={ease(fraction,.81,.19)} align="left">
          <Label size={51} color={INK}>{index!.toFixed(1)}</Label>
        </At>
      </React.Fragment>;
    })}
    {[128,132,136,140,144].map(v=>
      <At x={x(v)} y={774} key={v} opacity={axis}><Label size={31} color={QUIET}>{v}</Label></At>)}
    <At x={133} y={866} align="left" opacity={loss}>
      <Label size={30} color={QUIET}>Anthropic · Figures 1 and 2 · 3.7 loss from a near-final checkpoint</Label>
    </At>
  </>;
}

export function Tasks(shot: Shot) {
  const { time, energy } = shot;
  const three = beat("response")-.23, ask = beat("ask")-.19;
  const run = beat("tests")-.41, logo = cue("tests").clipEndSec;
  return <>
    <Layer time={time} to={three} keepCanvas>
      <At x={1374} y={468}><Study id="filaments" time={time-beat("debate")+3.3} energy={energy}/></At>
      <At x={132} y={251} align="left"><Label size={42}>OpenAI’s proposal</Label></At>
      <At x={126} y={517} align="left"><Display size={125}>When should<br/>training<br/><i>slow down?</i></Display></At>
    </Layer>
    <Layer time={time} from={three} to={ask} duration={.2}><Sonnet {...shot}/></Layer>
    <Layer time={time} from={ask} to={run} duration={.32}>
      <At x={131} y={364} align="left"><Display size={123}>Which <i>text?</i></Display></At>
      <At x={131} y={547} align="left" opacity={ease(time, beat("ask","and")-.14,.47)}>
        <Display size={123}>Which <i>unit?</i></Display>
      </At>
    </Layer>
    <Layer time={time} from={run} to={logo} duration={.21}>
      <At x={138} y={405} align="left"><Display size={108}>Did it fix your <i>bug?</i></Display></At>
      <At x={143} y={559} align="left" opacity={ease(time,beat("tests","run")-.21,.34)}>
        <Label size={67} color={ICE}>$ node --test</Label>
      </At>
    </Layer>
    {time >= logo && <Study id="signature" time={time-logo} energy={energy}/>}
  </>;
}
