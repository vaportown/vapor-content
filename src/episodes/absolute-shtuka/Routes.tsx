import React from "react";
import { ease, handoff } from "../../engine/edit";
import { OXIDE, Paper, PEN, TEAL } from "../../engine/Plot";
import { At } from "../../engine/Scene";
import { SourceCamera } from "../../engine/SourceCamera";
import { Display, Label } from "../../engine/SplitEditorialScene";
import { beat, type Shot } from "./clock";
import { left, products, right } from "./examples";
import { excerpts } from "./figures";
import { sumSweep } from "./sums";

export function MatrixProduct({time,start,prologue=false}:{time:number;start:number;prologue?:boolean}) {
  const from = start - .14;
  const step = Math.min(3, Math.max(0, Math.floor((time - from) / .88)));
  const row = Math.floor(step / 2), column = step % 2;
  const explain = ease(time, from + (prologue ? 3.3 : 4.1),.38);
  const px = [370, 960, 1550];
  return <>
    <Paper/>
    <At x={960} y={159}><Display color={PEN} size={106}>
      {prologue?<>What’s this doing in <i>abc?</i></>:"Matrix multiplication"}
    </Display></At>
    <At x={665} y={466}><Display color={PEN} size={103}>×</Display></At>
    <At x={1255} y={466}><Display color={PEN} size={103}>=</Display></At>
    {[left, right, products].map((matrix, m) => <React.Fragment key={m}>
      <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
        <path transform={"translate(" + px[m] + " 456)"} d="M-134 -153h-33v306h33 M134 -153h33v306h-33"
          fill="none" stroke={PEN} strokeWidth="5" />
      </svg>
      {matrix.map((entries, i) => entries.map((value, j) => {
        const selected = (m === 0 ? i === row : m === 1 ? j === column : i === row && j === column);
        const color = !selected || explain > .5 || time < from ? PEN : m === 1 ? TEAL : OXIDE;
        return <At key={i + "-" + j} x={px[m]! + (j - .5) * 158} y={469 + (i - .5) * 154}
          opacity={m === 2 ? ease(time, from + (i * 2 + j) * .88 + .32, .32) : 1}>
          <Display color={color} size={103}>{value}</Display>
        </At>;
      }))}
    </React.Fragment>)}
    <At x={960} y={788} opacity={ease(time, from) * handoff(explain).outgoing}>
      <Display color={PEN} size={83}>
        {left[row]!.map((a, k) => <React.Fragment key={k}>
          {k > 0 && " + "}<span style={{ color: OXIDE }}>{a}</span>
          {" × "}<span style={{ color: TEAL }}>{right[k]![column]}</span>
        </React.Fragment>)} = {products[row]![column]}
      </Display>
    </At>
    <At x={960} y={788} opacity={handoff(explain).incoming}>
      <Label color={TEAL} size={41}>{prologue?"A clue from algorithms":"24 Nov · A tool for studying algorithms"}</Label>
    </At>
  </>;
}

// The manuscript counts dyadic intervals of log₂ c. The film asks
// about strict hits, so the dots below use that same strict test.
const hits=sumSweep(255).rows.filter(row=>row.maxHundredths>=101);
const ranges=["2 to 3","4 to 15","16 to 255","256 to 65,535"];
function Bands({time,returning}:{time:number;returning:boolean}) {
  const start=beat(returning?"final":"suppose")-.19;
  const ask=returning && time>=beat("final","how",2)-.2;
  return <>
    <Paper/>
    <At x={960} y={158}><Display size={95} color={PEN}>
      {ask ? <>Where is the <i>last</i> hit?</> :
        returning ? <>How many ranges <i>contain a hit?</i></> : <>What if the hits <i>keep coming?</i></>}
    </Display></At>
    <At x={107} y={313} align="left"><Label size={34} color={TEAL}>Total c · power 1.01</Label></At>
    <At x={1809} y={313} align="right"><Label size={32} color={PEN}>Counted through 255</Label></At>
    <svg width={1920} height={924} style={{position:"absolute",inset:0}}>
      <path d="M110 614H1513l10 -18 10 36 10 -36 10 36 10 -18H1812" stroke={PEN} strokeWidth={3} fill="none"/>
      {[112,424,736,1048,1498,1812].map(x=><path key={x} d={"M"+x+" 586v56"} stroke={PEN} strokeWidth={3}/>)}
      {hits.map(({a,c},k)=>{
        const x=c<16 ? 580 : 892+((k-1)%4-1.5)*49, y=c<16 ? 519:553-Math.floor((k-1)/4)*54;
        const p=returning?1:ease(time,start+.39+k*.063,.28);
        return <circle key={c+"-"+a} cx={x} cy={y} r={p*19} fill={c===128?OXIDE:TEAL}/>;
      })}
    </svg>
    {ranges.map((span,i)=><At key={i} x={[268,580,892,1273][i]!} y={690}>
      <Label size={37} color={PEN}>{span}</Label>
    </At>)}
    <At x={268} y={516}><Label size={41} color={PEN}>0 hits</Label></At>
    {[1273,1698].map((x,i)=><At x={x} y={501} key={i} opacity={ease(time,start+.93+i*.5,.5)}>
      <Display color={i&&ask?OXIDE:PEN} size={130}>?</Display></At>)}
    <At x={956} y={836}><Label color={TEAL} size={37}>
      {returning?"A count can’t tell us the distance.":"Square each boundary to get the next one."}
    </Label></At>
  </>;
}

// C represents the target probe. U contains the earlier material.
// Read the positions left to right in exactly the order printed on p. 7.
function Blocks({time}:Shot) {
  const first=["first","middle","last"].map(word=>beat("block",word)-.1);
  const together=ease(time,beat("bands")-.24,1.09);
  const single=time<beat("tensor")-.16;
  const waiting=time<first[0]!;
  const active=first.filter(t=>t<=time).length-1;
  const W=1674, X=(1920-W)/2;
  const u=(x:number)=>X+(x-177)*W/358;
  return <>
    <Paper/>
    <At x={118} y={108} align="left"><Label size={32} color={TEAL}>OpenAI · The abc conjecture · p. 7</Label></At>
    <At x={1804} y={108} align="right"><Label size={32} color={PEN}>Three positions</Label></At>
    <div style={{position:"absolute",inset:0,mixBlendMode:"multiply"}}>
      <SourceCamera src="media/absolute-shtuka/blocks.png" sheet={excerpts.blocks}
        crop={[0,0,358]} x={X} y={187} width={W} height={61} ground="white"/>
    </div>
    <svg width={1920} height={918} style={{position:"absolute",inset:0}}>
      {[345,426,525].map((x,i)=><path key={x} d={"M"+(u(x)-23)+" 260h46"} fill="none"
        stroke={OXIDE} strokeWidth={7} opacity={i===active||!single?1:.08}/>)}
      {Array.from({length:3},(_,i)=>{
        const x=417+543*i;
        return <g key={i}>
          <path d={"M"+(x-194)+" 597v30h388v-30"} stroke={PEN} fill="none" opacity={1-together} strokeWidth="3"/>
          {Array.from({length:3},(_,j)=>{
            const dx=x+(j-1)*144, high=i===j;
            const reveal=high ? (!waiting&&active>=i?1:.14):.43;
            const motion=high?ease(time,first[i]!-.24,.34):1;
            const color=high?OXIDE:TEAL;
            return <g key={j} transform={"translate("+dx+" "+(493-57*(1-motion))+")"} opacity={reveal}>
              <path d="M-54 -42l33 -25h108l-33 25Z" fill={color} opacity={.65}/>
              <path d="M54 -42l33 -25v102L54 60Z" fill={PEN}/>
              <path d="M-54 -42h108V60H-54Z" fill={color}/>
            </g>;
          })}
        </g>;
      })}
      <path d="M201 590v40H1724v-40" fill="none" stroke={TEAL} opacity={together} strokeWidth="6"/>
    </svg>
    {Array.from({length:9},(_,k)=>{
      const i=Math.floor(k/3), j=k%3;
      return <At key={k} x={417+543*i+(j-1)*144} y={509} opacity={i===j&&active<i?0:1}>
        <Display size={72} color={i===j?"#fff5db":PEN} italic>{i===j?"C":"U"}</Display>
      </At>;
    })}
    <At x={960} y={757}><Display size={76} color={PEN}>
      {single ? <><i style={{color:OXIDE}}>C</i> comes from the chosen hit.</> :
        together<.53 ? <>Separate estimates can <i>lose the gain.</i></> : <>Bound <i style={{color:TEAL}}>all positions together.</i></>}
    </Display></At>
    <At x={960} y={857}><Label color={TEAL} size={32}>
      {single?"U holds the earlier work.":together<.53?"An extra error of order log m":"One estimate for the whole sum"}
    </Label></At>
  </>;
}

function Positions({time}:Shot) {
  const amount=ease(time,beat("bands","Add")-.18,1.79);
  const n=3+Math.round(10*amount);
  const size=488/n;
  return <>
    <Paper/>
    <At x={108} y={215} align="left"><Label size={38} color={TEAL}>m = {n} positions</Label></At>
    <At x={101} y={517} align="left">
      <Display size={99} color={PEN}>More positions.<br/><i style={{color:OXIDE}}>One limit</i><br/>on the error.</Display>
    </At>
    <svg width={1920} height={920} style={{position:"absolute",inset:0}}>
      {Array.from({length:n*n},(_,i)=>{
        const row=Math.floor(i/n), col=i%n;
        return <rect key={i} x={1176+col*size} y={230+row*size} width={size*.84} height={size*.84}
          fill={row===col?OXIDE:TEAL} opacity={row===col?1:.31}/>;
      })}
      <path d="M1144 736v22h544v-22" stroke={TEAL} strokeWidth={5} fill="none"/>
    </svg>
    <At x={1416} y={833}><Label size={38} color={TEAL}>Error ≤ constant</Label></At>
  </>;
}

export function Routes(shot:Shot) {
  const {time}=shot;
  if(time<beat("suppose")-.23) return <MatrixProduct time={time} start={beat("source")}/>;
  if(time<beat("block")-.17) return <Bands time={time} returning={false}/>;
  if(time<beat("bands","Add")-.18) return <Blocks {...shot}/>;
  if(time<beat("final")-.21) return <Positions {...shot}/>;
  return <Bands time={time} returning/>;
}
