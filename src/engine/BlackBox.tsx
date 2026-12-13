import React from "react";
import { ICE, COPPER, INK } from "./SplitEditorialScene";

// A sample enters a rotating lattice. The wave front crosses one layer
// after another. A solid core conceals the path between input and output.
export function BlackBox({ time, covered }: {time:number; covered:number}) {
  const angle = .63+time*.225;
  const tilt = .42 + .086*Math.sin(time*.87);
  const c = Math.cos(angle), s = Math.sin(angle);
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const rotate = (u:number,v:number,w:number) => {
    const a = u*c + w*s, b = w*c - u*s;
    const z = b*ct + v*st;
    const zoom = 1520/(1520-z);
    return {x:444+zoom*a,y:420+zoom*(v*ct-b*st),z,zoom};
  };
  const particles = [];
  for (let u=-4;u<=4;u++) for(let v=-4;v<=4;v++) for(let w=-4;w<=4;w++) {
    const surface = Math.max(Math.abs(u),Math.abs(v),Math.abs(w));
    if (surface < 4 && Math.abs(u)+Math.abs(v)+Math.abs(w)>3) continue;
    const p = rotate(u*57,v*57,w*57);
    const phase = time*3 - (p.x-66)/118 + .22*v + .2*w;
    const wave = Math.max(0,Math.cos(phase))**4;
    const hidden = p.z < 0 || surface < 4;
    const opacity = (.31+.69*wave)*(hidden ? 1-.94*covered:1);
    const r = p.zoom*(2.6 + wave*6.2);
    particles.push({...p,opacity,r,accent:wave>.63?INK:p.x>444?COPPER:ICE});
  }
  const edges = [];
  for (const u of [-1,1]) for (const v of [-1,1]) for(const w of [-1,1]) {
    const start = [u,v,w];
    const a=rotate(228*u,228*v,228*w);
    for(let i=0;i<3;i++){
      if(start[i]!==1)continue;
      const b=rotate(228*(i===0?-1:u),228*(i===1?-1:v),228*(i===2?-1:w));
      edges.push(<line key={edges.length} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
        stroke={INK} opacity={(a.z+b.z)>0?.65:.14} strokeWidth={1.8}/>);
    }
  }
  return <svg width={888} height={840} style={{display:"block",overflow:"visible"}}>
    <defs>
      <radialGradient id="hidden-logic">
        <stop stopColor="#88e9e6" stopOpacity={.22}/><stop offset={1} stopColor="#296272" stopOpacity={0}/>
      </radialGradient>
    </defs>
    <circle cx="444" cy="420" r="444" fill="url(#hidden-logic)"/>
    {edges}
    {particles.sort((a,b)=>a.z-b.z).map((p,i)=>
      <circle key={i} cx={p.x} cy={p.y} r={p.r} opacity={p.opacity} fill={p.accent}/>)}
  </svg>;
}
