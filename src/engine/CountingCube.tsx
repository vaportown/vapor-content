import React, { useLayoutEffect, useRef } from "react";

// Orthographic projection of individual units. Rotate inside one quadrant
// so the positive faces remain visible. Draw back to front, including
// through the open seams when the eight octants separate.
type Point = [number,number,number];
type Screen = [number,number];
const palette = [
  ["#155662","#409da4","#d7ffed","#adcfc8"],
  ["#785037","#ca7338","#ffeab6","#f3c79c"],
] as const;

export function CountingCube({time, side=5, assemble=1, divide=0, layer=0, extra=0}:{
  time:number; side?:number; assemble?:number; divide?:number; layer?:number; extra?:number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(()=>{
    const ctx=ref.current!.getContext("2d")!;
    const yaw=.586+.16*Math.sin(.54*time);
    const eye=.48+.075*Math.cos(.51*time);
    const a=Math.cos(yaw), b=Math.sin(yaw), c=Math.cos(eye), d=Math.sin(eye);
    if (!Number.isSafeInteger(side) || side < 1) throw new RangeError("Choose a positive integer side.");
    const scale=(460/Math.max(5,side))*(1-.097*divide);
    const project=([x,y,z]:Point):Screen=>[480+scale*(a*x-b*z),481+scale*((b*x+a*z)*d-c*y)];
    ctx.clearRect(0,0,960,960);
    const shadow=ctx.createRadialGradient(0,0,32,0,0,398);
    shadow.addColorStop(0,"#48cae10f");shadow.addColorStop(.66,"#2eb8d018");shadow.addColorStop(1,"#02121400");
    ctx.save();ctx.translate(480,660);ctx.scale(1,.44);ctx.fillStyle=shadow;ctx.fillRect(-400,-400,800,800);ctx.restore();
    const blocks:{p:Point,depth:number,hot:boolean,alpha:number}[]=[];
    function place(p:Point,hot:boolean,alpha:number) {
      const [x,y,z]=p;
      blocks.push({p,depth:c*(x*b+a*z)+d*y,hot,alpha});
    }
    for(let iy=0;iy<side;iy++)for(let iz=0;iz<side;iz++)for(let ix=0;ix<side;ix++) {
      const part=Math.max(0,Math.min(1,assemble*2.33-(iy*1.05+ix*.12+iz*.15)/Math.max(1,side-1)));
      if(!part)continue;
      const coordinate=(n:number)=>n-(side-1)/2+(n<side/2?-.6:.6)*divide;
      const rise=1-part;
      const p:Point=[coordinate(ix),coordinate(iy)+1.84*rise*rise+layer*(iy-(side-1)/2)*.37,coordinate(iz)];
      const hot=side>5 ? ix<side/2&&iz>=side/2&&iy>=side/2 : iy===side-1&&layer>.09;
      place(p,hot,Math.min(1,part*2.6));
    }
    if(extra>0)for(let j=0;j<3;j++) {
      const t=Math.min(1,Math.max(0,extra*1.45-j*.2));
      place([1-j,side/2+.64+(1-t)**2*1.62,1.75],true,t);
    }
    blocks.sort((m,n)=>m.depth-n.depth);
    ctx.lineJoin="round";
    const h=.457;
    const faces:Point[][]=[
      [[h,-h,h],[h,-h,-h],[h,h,-h],[h,h,h]],
      [[-h,-h,h],[h,-h,h],[h,h,h],[-h,h,h]],
      [[-h,h,h],[h,h,h],[h,h,-h],[-h,h,-h]],
    ];
    const offsets=faces.map(poly=>poly.map(q=>{const [x,y]=project(q);return [x-480,y-481] as Screen;}));
    for(const {p,hot,alpha,depth} of blocks) {
      ctx.save();
      ctx.translate(...project(p));
      const ink=palette[hot?1:0];
      const light=Math.max(.55,Math.min(1,.855+.21*depth/side+.25*p[1]/side));
      ctx.globalAlpha=alpha;
      for(const [i,corners] of offsets.entries()){
        ctx.beginPath();ctx.moveTo(...corners[0]!);
        for(let j=1;j<4;j++)ctx.lineTo(...corners[j]!);
        ctx.closePath();
        ctx.fillStyle=ink[i]!;ctx.fill();
        ctx.fillStyle="rgba(1,13,17,"+(1-light)+")";ctx.fill();
        ctx.strokeStyle=i===2?ink[3]:"#0b2533";ctx.lineWidth=1.5;ctx.stroke();
        if(i!==2){
          const [ux,uy]=corners[2]!,[vx,vy]=corners[3]!;
          ctx.beginPath();ctx.moveTo(ux,uy+1.2);ctx.lineTo(vx,vy+1.2);
          ctx.strokeStyle=hot?"#ffe5919e":"#b2fbff91";ctx.lineWidth=scale*.026;ctx.stroke();
        } else {
          ctx.fillStyle=hot?"#79380e6b":"#0d484c66";
          ctx.beginPath();ctx.ellipse(0,-h*scale*c,.065*scale,.065*scale*d,0,0,Math.PI*2);ctx.fill();
        }
      }
      ctx.restore();
    }
  },[time,side,assemble,divide,layer,extra]);
  return <canvas ref={ref} width={960} height={960} style={{display:"block"}}/>;
}
