import React, {useLayoutEffect, useRef} from "react";
import { CountingCube } from "../../engine/CountingCube";
import { ease, handoff } from "../../engine/edit";
import { At } from "../../engine/Scene";
import { COPPER, Display, ICE, INK, Label, QUIET } from "../../engine/SplitEditorialScene";
import { beat, type Shot } from "./clock";
import { original, power } from "./examples";
import { sumSweep } from "./sums";

const {groups,product} = original;
const total = original.values[2]!;
const limit = product ** power;
const {rows}=sumSweep(total);

function Cube({time}:Shot) {
  const enter = beat("cube")-.23;
  const near = ease(time,beat("near")-.12,.9);
  const ask = time > beat("ask")-.12;
  return <>
    <At x={112} y={159} align="left"><Label color={ICE} size={35}>A near miss</Label></At>
    <At x={1344} y={500}>
      <CountingCube time={time-enter} assemble={.25+.75*ease(time,enter,2.3)}
        layer={.86*(1-ease(time,enter+1.56,1.35))} extra={near}/>
    </At>
    <At x={112} y={414} align="left"><Display size={145}>
      {near<.46 ? <>5 × 5 × 5<br/><i style={{color:ICE}}>= 125</i></> :
        ask ? <>How many<br/><i style={{color:COPPER}}>more?</i></> :
        <><span style={{color:ICE}}>125</span> + <span style={{color:COPPER}}>3</span><br/>= 128</>}
    </Display></At>
    <At x={117} y={728} align="left" opacity={near}>
      <Label size={56} color={INK}>5³ <span style={{color:COPPER}}>+ 3</span> = 2⁷</Label>
      {ask && <div style={{marginTop:29}}><Label size={32} color={QUIET}>Cube + 3 = power of two</Label></div>}
    </At>
  </>;
}

function Strip({time}:Shot) {
  const once=ease(time,beat("once")-.18,.82);
  const first=beat("split")-.27;
  const bar=ease(time,beat("bar")-.23,.69);
  const hit=ease(time,beat("hit")-.11,.65);
  const win=ease(time,beat("hit","beats")-.26,.53);
  const productAt=ease(time,beat("once","Thirty")-.26,.45);
  return <>
    <At x={960} y={157}><Display size={113}>
      3 <span style={{color:QUIET}}>+</span> 125 <span style={{color:QUIET}}>=</span> 128
    </Display></At>
    <svg style={{position:"absolute",inset:0}} width={1920} height={950}>
      {[309,469,629].map((y,i)=>
        <path key={y} d={"M102 "+(y+81)+"H1818"} stroke={INK} strokeWidth={1.7} opacity={i===2?.35:.13}/>)}
    </svg>
    {[2,0,1].map((k,j)=>{
      const cy=309+j*160, values=groups[k]!;
      return <React.Fragment key={k}>
        <At x={327} y={cy} align="right"><Label size={61} color={INK}>{original.values[k]}</Label></At>
        <At x={415} y={cy}><Label size={44} color={QUIET}>=</Label></At>
        {values.map((n,i)=><At key={i} x={539+i*120} y={cy}
          opacity={ease(time,first+j*.26+i*.091,.36)*(i ? 1-.87*once : 1)}>
          {i>0 && <div style={{position:"absolute",left:-53,top:17}}><Label color={QUIET} size={37}>×</Label></div>}
          <Label size={63} color={i?INK:ICE}>{n}</Label>
        </At>)}
        <At x={1600} y={cy} opacity={once}><Label size={58} color={ICE}>{values[0]}</Label></At>
      </React.Fragment>;
    })}
    <At x={1600} y={220} opacity={once}><Label size={28} color={QUIET}>Keep once</Label></At>
    <At x={960} y={818} opacity={once}>
      {bar<.25 ? <Display size={93} color={ICE}>2 × 3 × 5 <span style={{opacity:productAt}}>= 30</span></Display>
        : <Display color={INK} size={92}>
            <span style={{opacity:win,color:COPPER}}>128 &gt; </span>30<sup style={{fontSize:49,color:ICE}}>{power}</sup>
            <span style={{opacity:hit}}> ≈ {limit.toFixed(2)}</span>
            <i style={{opacity:win,color:COPPER}}> · Hit</i>
          </Display>}
    </At>
  </>;
}

export function Sum(shot:Shot){
  return shot.time < beat("split")-.27 ? <Cube {...shot}/> : <Strip {...shot}/>;
}

// Each pair owns exactly one point. The grid order stays fixed while
// the test changes. All comparisons were made with integers in sums.ts.
function Field({time}:Shot){
  const ref=useRef<HTMLCanvasElement>(null);
  const enter=beat("search")-.31;
  const load=.07+.93*ease(time,enter,beat("filter")-enter+.56);
  const light=ease(time,beat("eight")-1.01,1.35);
  const threshold=101+Math.round(29*ease(time,beat("one")-.12,1.93));
  const count=rows.filter(r=>r.maxHundredths>=threshold).length;
  const only = time >= beat("ours")-.1;
  const focus = ease(time,beat("ours")-.46,.69);
  const printed = Math.round(load*rows.length);
  useLayoutEffect(()=>{
    const pen=ref.current!.getContext("2d")!;
    pen.clearRect(0,0,1920,939);
    const warm=[];
    pen.beginPath();
    for(let j=0;j<printed;j++){
      const x=120+j%81*21, y=267+Math.floor(j/81)*17.1;
      if(rows[j]!.maxHundredths>=threshold && j/rows.length < light)warm.push([x,y]);
      else {
        pen.moveTo(x+2.85,y);
        pen.arc(x,y,2.85,0,2*Math.PI);
      }
    }
    pen.fillStyle="rgba(143,233,231,"+(.77-.43*light)+")";pen.fill();
    for(const [i,p] of warm.entries()){
      const x=p[0]!,y=p[1]!,r=12+2*Math.sin(time*4+i);
      const glow=pen.createRadialGradient(x,y,0,x,y,60);
      glow.addColorStop(0,"#ff9e41bd");glow.addColorStop(1,"#ff9e4100");pen.fillStyle=glow;
      pen.fillRect(x-60,y-60,120,120);
      pen.beginPath();pen.arc(x,y,r,0,Math.PI*2);pen.fillStyle="#ffb05a";pen.fill();
      pen.beginPath();pen.arc(x,y,r+9+focus*17,0,Math.PI*2);
      pen.lineWidth=3;pen.strokeStyle="#fff4c6";pen.stroke();
    }
  },[threshold,light,printed,time,focus]);
  return <>
    <canvas ref={ref} width={1920} height={939} style={{position:"absolute",inset:0}}/>
    <At x={110} y={141} align="left">
      <Display size={104}>{printed.toLocaleString("en-US")} <i style={{color:ICE}}>sums</i></Display>
    </At>
    <At x={954} y={149}><Label size={49} color={QUIET}>Power {(threshold/100).toFixed(2)}</Label></At>
    <At x={1810} y={141} align="right" opacity={ease(light,.79,.21)}>
      <Display size={104} color={COPPER}>{count} {count===1?"hit":"hits"}</Display>
    </At>
    <At x={960} y={880}><Label color={only?COPPER:INK} size={39}>
      {only?"3 + 125 = 128":time<beat("filter")-.1?"One dot for each pair":"No shared prime  ·  Sum ≤ 128"}
    </Label></At>
  </>;
}

export function Sweep(shot:Shot){
  const {time}=shot;
  if(time<beat("law")-.15)return <Field {...shot}/>;
  const end=ease(time,beat("ends")-.29,.67);
  return <>
    <At x={108} y={137} align="left"><Label size={33}>The abc conjecture</Label></At>
    <At x={110} y={422} align="left"><Display size={138}>
      Pick <i>any</i> power<br/>above one.
    </Display></At>
    <At x={119} y={722} align="left" opacity={end}><Display size={89} italic color={COPPER}>The hits stop.</Display></At>
    {["1.3","1.01","1.0001","1.000001"].map((n,i)=>
      <At key={n} x={1800} y={243+150*i} align="right" opacity={ease(time,beat("law")-.2+i*.83,.64)}>
        <Label color={i%2?INK:ICE} size={85}>{n}</Label></At>)}
  </>;
}

export function Growth(shot:Shot){
  const {time}=shot;
  const large=beat("lip")-.14;
  const move=ease(time,beat("side","Double")-.39,1.57);
  const chase=ease(time,beat("chase")-.12,2.18);
  const side=5+Math.floor(19*chase);
  const bound=6*side;
  const end=handoff(ease(time,beat("never")-.2,.5));
  if(time<large)return <>
    <At x={113} y={172} align="left"><Label size={34}>Compare sizes</Label></At>
    <At x={110} y={410} align="left"><Display size={132}>Twice<br/>the <i>side</i></Display></At>
    <At x={116} y={740} opacity={move} align="left"><Display size={79} color={COPPER}>8 × the volume</Display></At>
    <At x={1330} y={490}><CountingCube time={time-beat("side")} side={10} divide={move}/></At>
  </>;
  const compare=time>beat("chase")-.25;
  const boosted=(bound**power);
  const bx=ease(time,beat("bound")-.16,.53);
  return <>
    <At x={115} y={135} align="left"><Label size={33}>{compare?"Compare sizes as the side grows":"Cube + 3 = power of two"}</Label></At>
    <At x={1800} y={135} align="right"><Label color={QUIET} size={31}>{compare?"Relative to the cube":"Odd side · no factor of three"}</Label></At>
    <At x={114} y={418} align="left"><Display size={133}>{compare?<>The cube<br/><i>pulls away.</i></>:<>All its primes<br/>are in the <i>side.</i></>}</Display></At>
    {compare ? <>
      <At x={122} y={719} align="left" opacity={end.outgoing}><Label size={41} color={INK}>Side = {side}</Label></At>
      <At x={120} y={733} align="left" opacity={end.incoming}><Display italic color={COPPER} size={79}>Only finitely many.</Display></At>
      {[{x:1195,n:side**3,title:"Cube",ink:ICE},{x:1587,n:boosted,title:"6 × side",ink:COPPER}].map(({x,n,title,ink},i)=>{
        const h=Math.max(3,450*n/(side**3));
        return <React.Fragment key={title}>
          <At x={x} y={819}><Label color={ink} size={36}>{i?<>({title})<sup style={{fontSize:26}}>1.01</sup></>:title}</Label></At>
          <div style={{position:"absolute",left:x-107,top:728-h,width:214,height:h,background:ink}}/>
          <At x={x} y={665-h}><Label size={52} color={ink}>{i?n.toFixed(1):n.toLocaleString("en-US")}</Label></At>
        </React.Fragment>;
      })}
    </> : <>
      <At x={120} y={717} align="left" opacity={bx}>
        <Label size={44} color={COPPER}>Product ≤ 6 × side</Label>
      </At>
      <At x={1407} y={323}><Label size={55} color={ICE}>5 × 5 × 5</Label></At>
      <At x={1407} y={471}><Label size={51} color={QUIET}>Keep 5 once</Label></At>
      <At x={1407} y={665} opacity={bx}><Label size={55} color={COPPER}>2 × 3 × 5</Label></At>
    </>}
  </>;
}
