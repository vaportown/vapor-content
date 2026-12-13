import React from "react";
import { ease } from "../../engine/edit";
import type { Shot } from "../../engine/EditorialFilm";
import { At, Layer } from "../../engine/Scene";
import { Display, COPPER, ICE, INK, Label, QUIET } from "../../engine/SplitEditorialScene";
import { beat } from "./clock";
import { odds, pieces, split, target } from "./measurements";

// Eight equal parts of the probability mass. At each halving the left
// half stays lit. These are units of mass, not eight candidate words.
function LightMeter({ time }: Shot) {
  const halves = ["half", "quarter", "eighth"].map(word =>
    ease(time, beat("third",word) - .13, .33));
  const bits = halves.reduce((b, step) => b + step, 0);
  const count = Math.round(bits);
  const divisions = odds[1]!;
  const read = 2 ** count;
  const r = 335, span = 2*Math.PI/divisions;
  const pt = (i: number, radius: number) => [radius * Math.sin(span*i), -radius * Math.cos(span*i)].join(" ");
  return <>
    <svg width={1920} height={940}>
      <defs>
        <radialGradient id="ray" gradientUnits="userSpaceOnUse" cx="0" cy="0" r={r}>
          <stop stopColor="#ffa65b" stopOpacity={0}/>
          <stop offset=".52" stopColor="#ffa65b" stopOpacity={0}/>
          <stop offset=".78" stopColor="#ffa44c" stopOpacity={.26}/>
          <stop offset="1" stopColor="#ffba77" stopOpacity={.72}/>
        </radialGradient>
      </defs>
      <g transform="translate(1354,487)">
        {Array.from({length: divisions}, (_, i) => {
          const fraction = Math.max(0,Math.min(1, divisions / 2 ** bits - i));
          const start = i+.014, end = i+.986;
          return <g key={i}>
            <path d={`M0 0 L${pt(start,r)} A${r} ${r} 0 0 1 ${pt(end,r)} Z`} fill="url(#ray)" opacity={fraction}/>
            <path d={`M${pt(start,r)} A${r} ${r} 0 0 1 ${pt(end,r)}`}
              stroke={COPPER} opacity={.18+.82*fraction} strokeWidth={13} fill="none"/>
            <path d={Array.from({length:24}, (_,j) => {
              const a = i+j/24;
              const luminance = .45+.3*Math.sin(8*a-time*.73)+.23*Math.cos(38*a-time*2.4);
              return "M"+pt(a, 354)+"L"+pt(a,360 + (j === 0 ? 44 : 24*luminance*fraction));
            }).join("")} stroke={INK} strokeWidth={2} opacity={.3+.57*fraction}/>
            <path d={"M"+pt(i,206)+"L"+pt(i,r-9)} stroke={QUIET} opacity=".32" strokeWidth={1.7}/>
          </g>;
        })}
      </g>
    </svg>
    <At x={1354} y={501}><Display size={164} color={INK}>{read === 1 ? "1" : "1/" + read}</Display></At>
    <At x={135} y={254} align="left"><Label size={41} color={COPPER}>After “sun”</Label></At>
    <At x={130} y={441} align="left"><Display size={135}>How likely<br/>is <i>light?</i></Display></At>
    <At x={143} y={687} align="left"><Label color={ICE} size={59}>{count} {count === 1 ? "bit" : "bits"}</Label></At>
  </>;
}

export function Surprise(shot: Shot) {
  const { time } = shot;
  const word = ease(time,beat("sentence","sunlight")-.53,.78);
  const part = beat("pieces")-.31;
  const splitAt = ease(time, beat("pieces","split")-.25,.9);
  const sun = ease(time,beat("chance","sun")-.19,.49);
  const branch = beat("next")-.19;
  const meter = beat("half")-.31;
  return <>
    <Layer time={time} to={part} fadeOut={.35}>
      <At x={137} y={241} align="left"><Display size={99}>The room filled with</Display></At>
      <At x={130} y={419} align="left" opacity={word}><Display size={184} color={COPPER} italic>{target}.</Display></At>
    </Layer>
    <Layer time={time} from={part} to={branch} duration={.24}>
      <At x={960} y={206}><Display size={88}>The room filled with</Display></At>
      {pieces.map((name,i) => {
        const x = 960 + (i ? 3 : -5)*55 + (i ? 1 : -1)*225*splitAt;
        const color = i ? COPPER : ICE;
        return <React.Fragment key={name}>
          <At x={x} y={464}><Label size={180} color={color}>{name}</Label></At>
          <At x={x} y={594} opacity={splitAt}>
            <div style={{width:name.length*108, borderTop:"3px solid " + color}}/>
          </At>
          <At x={x} y={685} opacity={splitAt}>
            <Label size={46} color={i ? QUIET : INK}>{sun > .45 ? i ? "?" : "1 in " + odds[0] : "token " + (i+1)}</Label>
          </At>
          {!i && <At x={x} y={795} opacity={ease(time,beat("bit","one")-.17,.51)}>
            <Label size={50} color={ICE}>{split.bits[0]} bit</Label>
          </At>}
        </React.Fragment>;
      })}
    </Layer>
    <Layer time={time} from={branch} to={meter} duration={.22}>
      <At x={960} y={136}><Display size={94}>Which piece comes <i>next?</i></Display></At>
      <At x={432} y={521}><Label size={140}>{pieces[0]}</Label></At>
      {["rise", "set", "light"].map((s,i) => {
        const progress = ease(time,beat("next",s)-.37,.48);
        const y = 330+192*i;
        const color = i === 2 ? COPPER : QUIET;
        const show = i !== 2 ? 1 - .61 * ease(time,beat("eight"),.42) : 1;
        return <div key={s} style={{ opacity: show }}>
          <svg width={1920} height={944} style={{position:"absolute",inset:0}}>
            <path d={`M618 521 C880 521 820 ${y} 1052 ${y}`} fill="none" stroke={color} strokeWidth="4"
              pathLength="1" strokeDasharray="1 1" strokeDashoffset={1-progress}/>
          </svg>
          <At x={1116} y={y} align="left" opacity={progress}>
            <Label size={100} color={color}>{s}</Label>
          </At>
        </div>;
      })}
      <At x={1619} y={714} opacity={ease(time,beat("eight","light")-.1,.44)}>
        <Label size={60} color={INK}>1 in {odds[1]}</Label>
      </At>
    </Layer>
    <Layer time={time} from={meter} duration={.24}><LightMeter {...shot}/></Layer>
  </>;
}
