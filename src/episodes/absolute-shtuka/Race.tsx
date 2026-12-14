import React from "react";
import { ease } from "../../engine/edit";
import { trace, type Point } from "../../engine/Plot";
import { At, Layer } from "../../engine/Scene";
import { SourceCamera } from "../../engine/SourceCamera";
import { COPPER, Display, ICE, INK, Label, QUIET, SplitEditorialScene } from "../../engine/SplitEditorialScene";
import { Study } from "../../engine/studies/Study";
import { beat, type Shot } from "./clock";
import { excerpts } from "./figures";
import { MatrixProduct } from "./Routes";

// The two paths meet at the same question. Their colours follow the
// announcements through the paper close-up and the return to the archive.
function Paths({time,energy}:Shot) {
  const meet=ease(time,.03,2.07);
  const both=ease(time,beat("forty")-.37,.56);
  const ask=ease(time,beat("same")-.38,.44);
  return <>
    <At x={960} y={95}><Label size={32} color={QUIET}>December 2026</Label></At>
    {[COPPER,ICE].map((color,i)=>{
      const x=i?1467:453;
      const arrive=.78+.22*ease(time,.41*i,.57);
      function point(u:number, strand:number):Point {
        const phi=u*7-time*.79+strand*2.2;
        const r=u*(1-u)*(306+143*energy);
        return [x+(960-x)*u*u+Math.cos(phi)*r,
          384+111*u+Math.sin(phi)*r*.74];
      }
      return <React.Fragment key={color}>
        <svg width={1920} height={900} style={{position:"absolute",inset:0}}>
          {Array.from({length:47},(_,k)=>{
            const f=(k-23)/23, t=(.93+.07*meet)*(.96+.04*Math.cos(f));
            return <path key={k} d={trace(u=>point(u,f),66,t)} fill="none"
              stroke={k%13===0?INK:color} strokeWidth={k%13===0?1.8:1.2}
              opacity={(1-.18*both)*arrive*(.2+.68*Math.cos(f)**3)}/>;
          })}
          <circle cx={point(meet,0)[0]} cy={point(meet,0)[1]} r={12} fill={INK} opacity={1-both}/>
          <circle cx={x} cy={384} r={9*arrive} fill={color}/>
        </svg>
        <At x={x} y={207-14*arrive} opacity={.43+arrive*.57}>
          <Display size={149} color={color}>{i?"12 Dec":"7 Dec"}</Display>
        </At>
        <At x={x} y={310} opacity={.47+.53*arrive}>
          <Label size={40} color={INK}>{i?"OpenAI":"Alpöge and colleague"}</Label>
        </At>
      </React.Fragment>;
    })}
    <At x={960} y={636} scale={.93+.07*both}>
      <Display size={181} italic>a + b = c</Display>
    </At>
    <At x={960} y={831}>
      {ask < .5 ? <Label color={QUIET} size={38}>{both>.5?"The abc conjecture · 1985":"Two announcements · five days apart"}</Label>
        : <Display size={87}>Did they use the <i style={{color:COPPER}}>same tool?</i></Display>}
    </At>
  </>;
}

export function Race(shot:Shot) {
  const {time,energy}=shot;
  const at=beat("title")-.26, next=beat("no")-.25;
  if(time<at) return <Paths key={time} {...shot}/>;
  if(time<next) return <SplitEditorialScene art={<Study id="filaments" time={time-at+1.75} energy={energy}/>}>
    <div key={time}>
      <Label color={COPPER} size={34}>Alpöge and colleague · with Claude</Label>
      <div style={{height:74}}/>
      <Display size={136}>An <i style={{color:COPPER}}>absolute</i><br/>shtuka?</Display>
      <div style={{height:63}}/>
      <Label color={INK} size={38}>{time>beat("vision")-.12?"Geometry for the primes":"Item 6 · proposed definition"}</Label>
    </div>
  </SplitEditorialScene>;
  if(time>=beat("trail")-.23) return <MatrixProduct key={time} time={time} start={beat("trail")} prologue/>;
  return <Layer time={time} duration={0}>
    <At x={105} y={168} align="left"><Label size={33}>Peter Scholze · 12 Dec</Label></At>
    <At x={100} y={423} align="left"><Display size={115}>No mention<br/>of <i style={{color:ICE}}>shtukas.</i></Display></At>
    <At x={107} y={705} align="left"><Label size={35} color={QUIET}>His reading of the OpenAI papers</Label></At>
    <SourceCamera src="media/absolute-shtuka/heading.png" sheet={excerpts.heading}
      crop={[0,0,192]} x={931} y={280} width={908} height={341} ground="white"/>
    <At x={1385} y={706}><Label size={32} color={INK}>Manuscript 11 Dec · public 12 Dec</Label></At>
  </Layer>;
}
