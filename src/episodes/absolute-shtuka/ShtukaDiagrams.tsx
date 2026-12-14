import React from "react";
import { ease, handoff } from "../../engine/edit";
import { Mark, trace, type Point } from "../../engine/Plot";
import { At } from "../../engine/Scene";
import { COPPER, Display, ICE, INK, Label } from "../../engine/SplitEditorialScene";
import { beat, type Shot } from "./clock";

function Derivative({time}:Shot) {
  const repeated=ease(time,beat("reason","repeated")-.5,.62);
  const shared=ease(time,beat("reason","factors")-.19,.72);
  return <>
    <At x={960} y={156}><Display size={99}>Can you spot the <i>repeat?</i></Display></At>
    {["Polynomial","Derivative"].map((label,i)=>{
      const y=379+i*236;
      return <React.Fragment key={label}>
        <At x={128} y={y} align="left"><Label size={39} color={INK}>{label}</Label></At>
        <At x={675} y={y}><Display size={124} color={INK} italic>{i?"3x²":"x³"}</Display></At>
        <At x={913} y={y}><Label size={58} color={ICE}>=</Label></At>
        {[0,1,2].map(j=>
          <At key={j} x={1120+j*218} y={y} opacity={ease(time,beat("reason")-.19+j*.19+i*.62,.4)}>
            <Display size={135} color={j && repeated>.44 ? COPPER:INK} italic={!i||!!j}>{!j&&i?"3":"x"}</Display>
            {j<2 && <At x={143} y={59}><Label size={47} color={ICE}>×</Label></At>}
          </At>)}
      </React.Fragment>;
    })}
    <svg width="1920" height="939" style={{position:"absolute",inset:0}} opacity={repeated}>
      {[1338,1556].map(x=>
        <path key={x} d={"M"+x+" 454v85"} strokeWidth={3.5} strokeDasharray="4 6" stroke={COPPER}/>)}
    </svg>
    <At x={960} y={830} opacity={shared}><Label size={42} color={COPPER}>Both have a factor of x²</Label></At>
  </>;
}

export function Threads({ time, energy }: Shot) {
  if (time < beat("picture")-.21) return <Derivative time={time} energy={energy}/>;
  const dt = time - beat("threads");
  const copy = ease(time, beat("twist") - .33, 1.26);
  const width = ease(time, beat("threads", "bundle") - .57, 1.63);
  const match = ease(time, beat("legs", "match") - .43, 1.55);
  const mark = ease(time, beat("legs", "except") - .22);
  const name = ease(time, beat("legs", "legs") - .4,.34);
  const move = ease(time, beat("thing") - .32, 3.46);
  const legs = [.224 + move * .187, .706 - move * .098];
  // A schematic section of each bundle. Vertical guides compare fibers
  // over the SAME point of the curve, never different base points.
  function cord(u: number, second: boolean, strand = 0): Point {
    const a = Math.PI * (u * 2.55 + .54) - .39 * dt;
    const axis = Math.sin(a) * 48 + Math.sin(a * .68 + dt * .1) * 19;
    const offset = (second ? 1 : -1) * copy * 126;
    const twist = u * 11 + dt * .5 + (second ? -.78 : .44);
    const h = (1 + energy * .25) * (64 * Math.sin(twist + strand * .32) + strand * 15);
    return [112 + u * 1696, 513 + axis + offset + width * h * strand];
  }
  const label = time < beat("threads") ? "Primes as points?" :
    time < beat("twist") ? "A bundle on a curve" :
    time < beat("legs") ? "Twist a copy" :
    time < beat("thing") ? "Match away from the legs" : "A shtuka";
  return <>
    <At x={960} y={154}><Display size={104}>{label}</Display></At>
    <svg width="1920" height="1080" fill="none" style={{position:"absolute",inset:0}}>
      {match > 0 && Array.from({ length: 102 }, (_, i) => {
        const u = i / 101;
        const distance = Math.min(...legs.map(leg => Math.abs(leg - u)));
        const upper = cord(u, false);
        const lower = cord(u, true);
        const visible = ease(match, .8 * u, .16) * ease(distance, .02, .018);
        return <g key={i} opacity={visible}>
          <line x1={upper[0]} y1={upper[1]} x2={lower[0]} y2={lower[1]}
            stroke={INK} strokeWidth={i % 5 ? 1 : 2} opacity={i % 5 ? .16 : .63}/>
          {i % 5 === 0 && <circle r="4" cx={upper[0]} cy={upper[1] + ((dt * .37 + i / 7) % 1) * (lower[1] - upper[1])}
            fill={INK} />}
        </g>;
      })}
      {[false, true].map(second => {
        const color = second ? COPPER : ICE;
        return <g key={String(second)} opacity={second ? copy : 1}>
          {width > 0 && Array.from({ length: 47 }, (_, i) => {
            const strand = (i - 23) / 23;
            return <path key={i} d={trace(u => cord(u, second, strand), 130)}
              stroke={i % 8 === 0 ? INK : color} strokeWidth={i % 8 === 0 ? 1.9 : 1.2}
              opacity={width * (.33 + .27 * Math.cos(strand * 3 + dt * .75)) + .14} />;
          })}
          <path d={trace(u => cord(u, second))} stroke={color} strokeWidth="4" />
          {mark > 0 && legs.map((u, i) => <Mark key={i} at={cord(u, second)} color={INK} radius={17} amount={mark} />)}
        </g>;
      })}
      {mark > 0 && legs.map((u, i) => {
        const [x,y] = cord(u, true);
        return <path key={i} d={"M" + x + " " + (y + 22) + "V805"}
          stroke={INK} strokeWidth="2" opacity={mark} strokeDasharray="7 7"/>;
      })}
    </svg>
    {time<beat("threads") && [2,3,5,7,11,13,17].map((p,i)=>{
      const [x,y]=cord((i+.5)/7,false);
      return <At key={p} x={x} y={y}>
        <div style={{border:"2px solid "+ICE,borderRadius:"50%",width:99,height:99,background:"#071618",display:"grid",placeItems:"center"}}>
          <Label size={37}>{p}</Label>
        </div>
      </At>;
    })}
    {legs.map((u, i) => <At key={i} x={cord(u, true)[0]} y={851} opacity={handoff(mark).incoming}>
      <Label size={34} color={INK}>{name > .5 ? "leg " + (i + 1) : "marked point"}</Label>
    </At>)}
    <At x={960} y={857} opacity={copy * handoff(mark).outgoing}>
      <Label size={35}><span style={{ color: ICE }}>Original bundle</span> &nbsp; <span style={{ color: COPPER }}>Frobenius pullback</span></Label>
    </At>
  </>;
}
