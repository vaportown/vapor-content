import React from "react";
import { ease } from "../../engine/edit";
import { At } from "../../engine/Scene";
import { Display, Label, COPPER, ICE, INK, QUIET } from "../../engine/SplitEditorialScene";
import { beat, type Shot } from "./clock";
import { cutoffSeed, seedPreview } from "./sums";

const {exponent,digits}=cutoffSeed();
const {first,last}=seedPreview();
const commas = (n:number) => n.toLocaleString("en-US");

function Checks({time}:Shot) {
  const by=beat("checks")-.16;
  const report=ease(time,beat("checks","passed")-.39,.4);
  const where=time>beat("stop")-.13;
  return <>
    <At x={108} y={112} align="left">
      <Label size={33} color={ICE}>OpenAI · 12 Dec · Lean</Label></At>
    <At x={1808} y={112} align="right" opacity={ease(time,by,.5)}>
      <Label size={31} color={QUIET}>Andrew Sutherland · MIT</Label></At>
    <At x={960} y={262}><Display size={105}>{time<by?"Two proofs":<>What did the <i>checks</i> cover?</>}</Display></At>
    {["ClassicalABC","EffectiveABC"].map((id,i)=>{
      const y=469+i*207;
      return <React.Fragment key={id}>
        <At x={121} y={y} align="left"><Label size={45} color={i?COPPER:ICE}>{id}</Label></At>
        <At x={646} y={y} align="left"><Display size={69}>{i?"A cutoff":"Finitely many hits"}</Display></At>
        <At x={1788} y={y} align="right" opacity={report}>
          <Label size={38} color={INK}>Checks passed</Label></At>
      </React.Fragment>;
    })}
    <At x={960} y={850} opacity={report}>
      <Label size={35} color={where?COPPER:QUIET}>{where?"Beyond the cutoff, there are no hits.":
        "The checks apply to the statements in Lean."}</Label>
    </At>
  </>;
}

function Height({time}:Shot) {
  const more=beat("tower")-.15;
  const enough=ease(time,beat("first","nearly")-.68,.57);
  const spread=ease(time,beat("first")-.21,2.88);
  const width=12+Math.floor(spread*24);
  return <>
    <At x={112} y={101} align="left"><Label size={33}>EffectiveABC · power 1.01</Label></At>
    <At x={1813} y={101} align="right"><Label size={32} color={QUIET}>Lean · 0a7d702ba75d</Label></At>
    {time<more?<><At x={960} y={341}><Display size={163} color={ICE} italic>
      W = 2<sup style={{fontSize:75,color:INK,fontStyle:"normal",letterSpacing:"-.02em",marginLeft:10}}>{commas(exponent)}</sup>
    </Display></At>
      <At x={960} y={516}>
        <Label size={36} color={QUIET}>{first.slice(0,width)} … {last.slice(-width)}</Label>
      </At>
      <At x={960} y={743} opacity={enough} scale={.92+.08*enough}>
        <Display size={151}><span style={{color:COPPER}}>{commas(digits)}</span> <i>digits</i></Display>
      </At>
    </>:<>
      <At x={960} y={222}><Display size={82}>One <i>sufficient</i> cutoff</Display></At>
      {["W","D","H","Cutoff"].map((label,i)=>{
        const power = [commas(exponent),"W⁵⁰","D³","H"][i];
        const reveal=i===0?1:ease(time,more+.56*(i-1),.43);
        return <React.Fragment key={label}>
          <At x={786} y={363+i*134} align="right" opacity={reveal}>
            <Display italic={i!==3} color={i===3?COPPER:ICE} size={95}>{label}</Display>
          </At>
          <At x={899} y={363+i*134} align="left" opacity={reveal}>
            <Display size={99} color={INK}>= {i===3?3:2}<sup style={{fontSize:50,letterSpacing:"-.02em",marginLeft:6}}>{power}</sup></Display>
          </At>
        </React.Fragment>;
      })}
      <At x={960} y={881}><Label size={32} color={QUIET}>The last hit could come far earlier.</Label></At>
    </>}
  </>;
}

export function Proof(shot:Shot) {
  return shot.time<beat("first")-.16?<Checks {...shot}/>:<Height {...shot}/>;
}
