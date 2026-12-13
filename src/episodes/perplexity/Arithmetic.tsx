import React from "react";
import { ease, handoff } from "../../engine/edit";
import type { Shot } from "../../engine/EditorialFilm";
import { Paper, PEN, OXIDE, TEAL } from "../../engine/Plot";
import { At, Layer } from "../../engine/Scene";
import { Display, ICE, INK, COPPER, Label, QUIET } from "../../engine/SplitEditorialScene";
import { beat } from "./clock";
import { odds, pieces, split, target, whole } from "./measurements";

// Each engraved unit stands for one bit. A divider can slide without
// changing the length of either path, or how many bits the word costs.
function Rod({ count, color, unit = 181, height = 74 }: {
  count: number; color: string; unit?: number; height?: number;
}) {
  return <svg width={count*unit} height={height} style={{ display: "block" }}>
    {Array.from({length:count}, (_, n) => <g key={n} transform={"translate("+n*unit+" 0)"}>
      <rect x={5} width={unit-10} height={height} fill={color}/>
      {Array.from({length:15}, (_, i) => <line key={i}
        x1={5+(i+1)*(unit-10)/16} x2={5+(i+1)*(unit-10)/16} y1={0}
        y2={height*(i === 7 ? .57 : (i+1)%4 ? .18 : .31)} stroke={PEN} strokeWidth="2" opacity=".63"/>)}
    </g>)}
  </svg>;
}

function Add({ time }: Shot) {
  const together = ease(time,beat("add","four")-.16,.95);
  const divided = ease(time,beat("divide","two",1)-.45,.91);
  const answer = handoff(ease(time,beat("divide")-.16,.44));
  const label = ease(time,beat("loss")-.61,.74);
  const unit = 270;
  const a = 960-1.5*unit-104*(1-together);
  const b = 960+.5*unit+104*(1-together);
  return <>
    <At x={960} y={142}><Display size={100} color={PEN}>Average <i>surprise</i></Display></At>
    {[a,b].map((x,i) => {
      const color = i ? OXIDE : TEAL;
      const bits = split.bits[i]!;
      const show = i ? ease(time,beat("add","three")-.31,.49) : 1;
      return <React.Fragment key={i}>
        <At x={x} y={302} opacity={show}><Label color={color} size={66}>{pieces[i]}</Label></At>
        <At x={x} y={429} opacity={show}><Rod count={bits} color={color} unit={unit} height={97}/></At>
        <At x={x} y={554} opacity={show*(1-divided)}>
          <Label size={45} color={color}>{bits} {i ? "bits" : "bit"}</Label>
        </At>
      </React.Fragment>;
    })}
    {[-1,1].map(n => <At x={960+unit*n} y={552} key={n} opacity={divided}>
      <svg width={unit*2-10} height={80} style={{ display:"block" }}>
        <path d={`M2 1v24H${unit*2-12}v-24M${unit-5} 25v24`} fill="none" stroke={PEN} strokeWidth="4"/>
      </svg>
    </At>)}
    <At x={960} y={706} opacity={together*answer.outgoing}>
      <Display size={122} color={PEN}>{split.bits.join(" + ")} = <i>{split.total} bits</i></Display>
    </At>
    <At x={960} y={681} opacity={answer.incoming}>
      <Display size={103} color={PEN}>{split.total} bits ÷ {split.tokens} tokens = <i>{split.loss} bits per token</i></Display>
    </At>
    <At x={960} y={831} opacity={label}><Label color={OXIDE} size={45}>Loss = {split.loss} bits per token</Label></At>
  </>;
}

function Exponent({ time }: Shot) {
  const log = beat("loss","logarithm")-.57;
  const undo = handoff(ease(time,beat("power")-.12,.59));
  const exponent = ease(time,beat("power","raise")-.17,.73);
  const value = ease(time,beat("square","four")-.31,.57);
  return <>
    <At x={960} y={164} opacity={undo.outgoing}><Display size={95} color={PEN}>Counting halvings</Display></At>
    <At x={960} y={164} opacity={undo.incoming}><Display size={106} color={PEN}>From loss to <i>perplexity</i></Display></At>
    <At x={960} y={465} opacity={ease(time,log,.42)*undo.outgoing}>
      <Label size={103} color={PEN}>−log₂(1/8) = <span style={{color:OXIDE}}>3 bits</span></Label>
    </At>
    <At x={960} y={712} opacity={undo.outgoing}><Label size={47} color={TEAL}>1 → 1/2 → 1/4 → 1/8</Label></At>
    <At x={960} y={335} opacity={undo.incoming}>
      <Label size={47} color={TEAL}>Loss = {split.loss} bits per token</Label>
    </At>
    <At x={960} y={580} opacity={undo.incoming}>
      <Display size={164} color={PEN}>2<sup style={{color:TEAL,fontSize:99}}>{exponent < .5 ? <i>loss</i> : split.loss}</sup>
        <span style={{marginLeft:52}}>=</span> <i>{value < .44 ? "?" : split.perplexity}</i>
      </Display>
    </At>
    <At x={960} y={796} opacity={exponent}><Label size={41} color={OXIDE}>Base two for bits</Label></At>
  </>;
}

function Choices({ time }: Shot) {
  const start = beat("meaning")-.32;
  const choices = split.perplexity;
  return <>
    <At x={960} y={151}><Display color={PEN} size={105}>Perplexity of <i>{choices}</i></Display></At>
    {[-1,1].map((side, step) =>
      <React.Fragment key={side}>
        <At x={960+side*416} y={324}><Label color={TEAL} size={46}>Step {step+1}</Label></At>
        {Array.from({length:choices},(_,i) => {
          const pick = i === (step ? 1 : 3);
          const selected = pick && time > beat("meaning","choices") + step*.53;
          const color = selected ? OXIDE : TEAL;
          const x = 960+side*416+(i-1.5)*155;
          return <At key={i} x={x} y={526} opacity={ease(time,start+i*.13+step*.31,.44)}>
            <svg width={151} height={174} style={{display:"block"}}>
              <circle cx={75} cy={87} r={63} stroke={color} fill={color} fillOpacity={selected?1:.05} strokeWidth={4}/>
              <circle cx={75} cy={87} r={43} fill={color} fillOpacity={selected?0:.08}/>
            </svg>
            <At x={75} y={87}><Label size={42} color={selected ? INK : color}>1/{choices}</Label></At>
          </At>;
        })}
      </React.Fragment>)}
    <At x={960} y={775} opacity={ease(time,beat("meaning","four")-.26,.59)}>
      <Label size={49} color={PEN}>Same score · Four equal choices per step</Label>
    </At>
  </>;
}

export function Average(shot: Shot) {
  const { time } = shot;
  const log = beat("loss","logarithm")-.58, choices = beat("meaning")-.28;
  return <>
    <Paper/>
    <Layer time={time} to={log} fadeOut={.24}><Add {...shot}/></Layer>
    <Layer time={time} from={log} to={choices} duration={.23}><Exponent {...shot}/></Layer>
    <Layer time={time} from={choices} duration={.24}><Choices {...shot}/></Layer>
  </>;
}

function Compare({ time }: Shot) {
  const count = beat("still")-.17, divide = beat("still","divide")-.21;
  const result = beat("sixteen","perplexity")-.26;
  const rule = beat("double")-.31;
  const join = ease(time,beat("second","single")-.63,.88);
  const head = handoff(ease(time, count-.22,.47));
  const equality = ease(time, beat("product","eighth")-.3,.59);
  const doubling = ["four","eight","sixteen"].map(s=>ease(time,beat("double",s,1)-.26,.42));
  return <>
    <At x={960} y={143} opacity={head.outgoing}><Display size={101}>One word, <i>two ways</i></Display></At>
    <At x={960} y={143} opacity={head.incoming}><Display size={98}>The cost of <i>one token</i></Display></At>
    {[split,whole].map((m,i) => {
      const x = 506 + i*908;
      const show = ease(time,beat(i?"one":"product")-.25,.39);
      const showResult = i ? ease(time,result,.61) : ease(time,divide,.61);
      const color = i ? COPPER : ICE;
      return <React.Fragment key={i}>
        <At x={x} y={291}><Label color={QUIET} size={37}>Model {i?"B":"A"}</Label></At>
        <At x={x} y={402}>
          <Label size={86} color={color}>{pieces[0]}<span style={{display:"inline-block",
            marginLeft: 62*(i?1-join:1)}}>{pieces[1]}</span></Label>
        </At>
        <At x={x} y={557} opacity={show*head.outgoing}>
          <Label size={54} color={INK}>{i ? "1/" + 2**m.total : "1/"+odds[0]+" × 1/"+odds[1]}</Label>
        </At>
        <At x={x} y={687} opacity={show*head.outgoing}><Label color={color} size={42}>
          {i && join < .5 ? "2 tokens" : m.tokens === 1 ? "1 token" : "2 tokens"}
        </Label></At>
        <At x={x} y={523} opacity={head.incoming}><Rod count={m.total} unit={158} color={color} height={58}/></At>
        <At x={x} y={642} opacity={ease(time,divide,.47)}>
          <Label size={45} color={INK}>{m.total} bits ÷ {m.tokens} = {m.loss} bits/token</Label>
        </At>
        <At x={x} y={762} opacity={showResult}>
          <Display size={78}>Perplexity <span style={{color, marginLeft:14}}>{m.perplexity}</span></Display>
        </At>
      </React.Fragment>;
    })}
    <At x={960} y={556} opacity={head.outgoing*equality}><Display size={88}>=</Display></At>
    <At x={960} y={839} opacity={head.outgoing*equality}>
      <Label color={INK} size={43}>Both paths cost {whole.total} bits</Label>
    </At>
    <At x={960} y={873} opacity={ease(time,rule,.6)}>
      <Label size={40} color={QUIET}>+1 bit/token
        {doubling.map((v,i) => <span key={i} style={{opacity:v,color:i===0?ICE:i===2?COPPER:INK}}>
          {i?" → ":"     "}{split.perplexity*2**i}</span>)}
      </Label>
    </At>
  </>;
}

function Bytes({ time }: Shot) {
  const at = beat("byte")-.28;
  const solve = ease(time,beat("tie","both")-.49,.68);
  return <>
    <At x={960} y={166}><Display size={110}>Count the <i>bytes</i></Display></At>
    {target.split("").map((letter,i) => {
      const x=960+(i-3.5)*163;
      return <React.Fragment key={i}>
        <At x={x} y={383}><Label color={INK} size={106}>{letter}</Label></At>
        <At x={x} y={502} opacity={ease(time,at+.45+i*.158,.4)}>
          <div style={{width:140,borderTop:"3px solid "+ICE,marginBottom:16}}/>
          <Label size={32} color={ICE}>{letter.charCodeAt(0).toString(16)}</Label>
        </At>
      </React.Fragment>;
    })}
    <At x={960} y={640} opacity={ease(time,at+1.85,.49)}>
      <Label color={QUIET} size={39}>UTF-8 · {whole.bytes} bytes in hexadecimal</Label>
    </At>
    <At x={960} y={803} opacity={ease(time,beat("tie")-.23,.42)}>
      <Display size={94}>{whole.total} bits ÷ {whole.bytes} bytes
        <span style={{color:COPPER,opacity:solve}}> = {whole.perByte} bits per byte</span>
      </Display>
    </At>
  </>;
}

export function Whole(shot: Shot) {
  const { time } = shot;
  const boundary = beat("byte")-.3;
  return <>
    <Layer time={time} to={boundary} duration={.23}><Compare {...shot}/></Layer>
    <Layer time={time} from={boundary} duration={.23}><Bytes {...shot}/></Layer>
  </>;
}
