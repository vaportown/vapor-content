import React from "react";
import { ease } from "../../engine/edit";
import type { Shot } from "../../engine/EditorialFilm";
import { Mark, trace, type Point } from "../../engine/Plot";
import { At } from "../../engine/Scene";
import { COPPER, Display, ICE, INK, Label } from "../../engine/SplitEditorialScene";
import { beat } from "./clock";
import { incident, radians, reflected } from "./optics";

function position(degrees: number, length: number): Point {
  const a = radians * degrees;
  return [960 + length * Math.cos(a), 668 - length * Math.sin(a)];
}

function Ray({ angle, length, amount, time, inbound = false }: {
  angle: number; length: number; amount: number; time: number; inbound?: boolean;
}) {
  const color = inbound ? COPPER : INK;
  const along = (u: number) => position(angle, length * (inbound ? 1 - u : u));
  const path = trace(along, 1, amount);
  return <g stroke={color} strokeLinecap="round">
    {[44, 19, 9, 3].map((w, i) => <path key={i} d={path} strokeWidth={w} opacity={[.04, .08, .16, 1][i]} />)}
    {Array.from({ length: 4 }, (_, i) => {
      const phase = (i + time * 1.49) / 4 % 1;
      const [x, y] = along(phase);
      const strength = Math.sin(Math.PI * phase) * ease(amount, phase, .12);
      return <g key={i} transform={"translate(" + x + " " + y + ") rotate(" + ((inbound ? 180 : 0) - angle) + ")"}
        opacity={strength} strokeWidth="5">
        <path d="M-12 -8L0 0 -12 8"/>
      </g>;
    })}
  </g>;
}

export function Mirror({ time }: Shot) {
  const start = beat("mirror") - .12;
  const from = beat("tilt", "ten") - .44;
  const t = ease(time, from, 2.09);
  const angle = 10 * t;
  const direction = reflected(angle);
  const show = ease(time, start + .25, 1.24);
  const arc = (a: number, b: number, r: number) => trace(u => position(a + (b - a) * u, r));
  const result = ease(time, beat("twice", "twenty") - .28, .52);
  return <>
    <At x={136} y={169} align="left"><Display size={116}>A tiny <i>mirror</i></Display></At>
    <svg width="1920" height="1080" stroke="none" fill="none" style={{ position: "absolute", inset: 0 }}>
      <path d="M130 668H1790" stroke={ICE} strokeWidth="2" strokeDasharray="6 10" opacity=".56"/>
      <g transform={"rotate(" + -angle + " 960 668)"}>
        <path d="M431 668H1489" stroke={ICE} strokeWidth="9" strokeLinecap="round" />
        <path d="M431 680H1489" stroke={ICE} strokeWidth="7" opacity=".4" />
        {Array.from({ length: 48 }, (_, i) =>
          <path key={i} d={"M" + (451 + 22 * i) + " 687l-19 20"} stroke={ICE} strokeWidth="2.4" opacity=".35" />)}
        <path d="M960 668V113" stroke={INK} strokeDasharray="7 11" strokeWidth="2" opacity=".57" />
      </g>
      <g opacity={ease(t, 0, .4)}>
        <path d={trace(u => position(reflected(0), 804 * u), 1)} stroke={INK} strokeWidth="2.5"
          strokeDasharray="8 9" opacity=".67"/>
        <path d={arc(reflected(0), direction, 528)} stroke={COPPER} strokeWidth="5" />
        <path d={arc(180, 180 + angle, 630)} stroke={ICE} strokeWidth="5"/>
      </g>
      <Ray angle={180 + incident} length={811} amount={show} inbound time={time} />
      <Ray angle={direction} length={804} amount={ease(time, start + 1.47, .92)} time={time} />
      <Mark at={[960, 668]} amount={show} radius={12} color={INK}/>
    </svg>
    <At x={303} y={286} opacity={show}><Label size={36} color={COPPER}>Sunlight</Label></At>
    <At x={1576} y={94} opacity={ease(time, from - 1.09)}><Label size={36} color={INK}>Reflected ray</Label></At>
    <At x={223} y={735} opacity={ease(t, .14, .7)}><Display size={86} color={ICE}>{Math.round(angle)}°</Display></At>
    <At x={1511} y={347} opacity={result}><Display size={90} color={COPPER}>{Math.round(direction + incident)}°</Display></At>
  </>;
}
