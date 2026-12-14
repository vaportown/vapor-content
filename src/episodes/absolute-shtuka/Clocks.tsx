import React from "react";
import { ease } from "../../engine/edit";
import { At, Layer } from "../../engine/Scene";
import { INK, ICE, QUIET, Label, COPPER, Display } from "../../engine/SplitEditorialScene";
import { beat, type Shot } from "./clock";
import { original } from "./examples";
import { primeClock } from "./sums";

const a=original.values[0]!, c=original.values[2]!;
const numbers=[0,a,c];
const pigments=[ICE,INK,COPPER];
const degrees=2*Math.PI;

export function Clock({p,x,y,radius,progress,focus}:{p:number;x:number;y:number;radius:number;progress:number;focus:number}) {
  const {residues,pair}=primeClock(a,c,p);
  function point(pos:number,r=radius) {
    return [x+Math.sin(pos/p*degrees)*r, y-Math.cos(pos/p*degrees)*r] as const;
  }
  const [u,v]=point(residues[pair?.[0]??0]!);
  return <>
    <svg width={1920} height={954} style={{position:"absolute",inset:0}}>
      <circle cx={x} cy={y} r={radius} fill="#071318" fillOpacity=".71" stroke={QUIET} strokeWidth="2"/>
      <circle cx={x} cy={y} r={radius-14} fill="none" stroke={QUIET} opacity=".34" strokeWidth="2" strokeDasharray="2 8"/>
      {Array.from({length:p},(_,n)=>{
        const t=point(n,radius-29),s=point(n,radius+17);
        return <path key={n} d={"M"+t.join(" ")+"L"+s.join(" ")} stroke={QUIET} strokeWidth="3"/>;
      })}
      {numbers.map((value,j)=>{
        const pos=(1-progress)*(.1+j*.22)*p+progress*(residues[j]!+(j?1:0)*p);
        const [cx,cy]=point(pos);
        const ring=j===2 || (j===1 && residues[0]===residues[1]);
        return <g key={j}>
          <path d={Array.from({length:20},(_,n)=>{
            const angle=pos-(1-progress)*n*.011*p;
            return (n?"L":"M")+point(angle).join(" ");
          }).join(" ")} fill="none" stroke={pigments[j]} strokeWidth="5" opacity={.28*(1-progress)}/>
          <circle cx={cx} cy={cy} r={ring?19:11} fill={ring?"none":pigments[j]} stroke={pigments[j]} strokeWidth={ring?6:2}/>
        </g>;
      })}
      {pair && <circle cx={u} cy={v} r={28+focus*8} stroke={COPPER} strokeWidth="2.5" fill="none" opacity={focus}/>}
    </svg>
    {Array.from({length:p},(_,i)=>{
      const [cx,cy]=point(i,radius+54);
      return <At x={cx} y={cy} key={i}><Label color={QUIET} size={radius>200?34:29}>{i}</Label></At>;
    })}
    <At x={x} y={y+7}><Display color={pair?INK:QUIET} size={radius>200?147:82}>{p}</Display></At>
  </>;
}

export function Clocks({time}:Shot) {
  const wrap=beat("wrap")-.23;
  const many=beat("others")-.16;
  const test=beat("seven")-.25;
  const follow=beat("back")-.14;
  if(time<wrap){
    return <>
      <At x={960} y={218}><Display size={114}>Where’s the <i>geometry?</i></Display></At>
      <svg width="1920" height="945" style={{position:"absolute",inset:0}}>
        <path d="M137 537H906l10 -21 15 42 15 -42 15 42 10 -21H1783" fill="none" stroke={QUIET} strokeWidth="3"/>
        <path d="M238 604V626H608V604 M608 626H1682V604 M238 747V773H1682V747" opacity={ease(time,beat("marks","gaps")-.24,.57)}
          stroke={QUIET} strokeWidth={2} fill="none"/>
      </svg>
      {[238,608,1682].map((x,i)=>
        <At x={x} y={537} key={x} opacity={ease(time,beat("marks",["zero","three","128"][i]!,1)-.19,.49)}>
          <div style={{width:34,height:34,borderRadius:"100%",background:pigments[i]}}/>
          <At x={17} y={-80}><Label size={61} color={pigments[i]}>{numbers[i]}</Label></At>
        </At>)}
      {[423,1145,960].map((x,i)=><At key={x} x={x} y={i===2?832:685}
        opacity={ease(time,beat("marks","gaps")-.29+i*.15,.44)}><Label size={46} color={INK}>{original.values[i]}</Label></At>)}
    </>;
  }
  if(time<many) {
    const meet=ease(time,beat("meet")-.22,.73);
    return <>
      <At x={110} y={177} align="left"><Label size={37}>A five-tick clock</Label></At>
      <At x={103} y={401} align="left">
        <Display size={99}>{meet>.5?<>Two marks<br/><i>meet at 3.</i></>:<>Where will<br/><i>128</i> land?</>}</Display>
      </At>
      <At x={111} y={660} align="left">
        <Label size={41} color={ICE}>● 0 &nbsp; <span style={{color:INK}}>● 3</span> &nbsp; <span style={{color:COPPER}}>○ 128</span></Label>
      </At>
      <At x={111} y={812} align="left" opacity={meet}>
        <Label color={COPPER} size={46}>128 − 3 = 25 × 5</Label></At>
      <Clock x={1362} y={490} p={5} radius={295} progress={ease(time,wrap,beat("meet")-wrap+.25)} focus={meet}/>
    </>;
  }
  return <>
    <At x={960} y={141}>
      <Display size={92}>{time<follow?<>Which <i>marks meet?</i></>:<>The primes behind <i>3 + 125 = 128</i></>}</Display>
    </At>
    {[2,3,5,7].map((p,i)=>{
      const x=300+440*i;
      const {pair}=primeClock(a,c,p);
      const enter=p===7?test:many+.32*i;
      const t=p===5?1:ease(time,enter,.94);
      return <Layer key={p} time={time} from={p===5?many-.3:enter} duration={.22}>
        <Clock x={x} y={489} p={p} radius={135} progress={t} focus={ease(t,.79,.21)}/>
        <At x={x} y={758} opacity={ease(t,.77,.23)}>
          <Label size={38} color={pair?INK:QUIET}>{pair?numbers[pair[0]]+" and "+numbers[pair[1]]:"No pair"}</Label>
        </At>
        {pair && <At x={x} y={846} opacity={ease(time,follow,.24)}>
          <Label color={COPPER} size={32}>Gap {numbers[pair[1]]!-numbers[pair[0]]!}</Label>
        </At>}
      </Layer>;
    })}
  </>;
}
