import React from "react";
import { Study } from "../../engine/studies/Study";
import { ease } from "../../engine/edit";
import type { Shot } from "../../engine/EditorialFilm";
import { OXIDE, Paper, PEN, TEAL, trace, type Point } from "../../engine/Plot";
import { At, Layer } from "../../engine/Scene";
import { COPPER, Display, Label, SplitEditorialScene } from "../../engine/SplitEditorialScene";
import { beat, cue } from "./clock";
import { radians, tiltDensity } from "./optics";

const left = 173;
const span = 1574;
const baseline = 736;
function curve(speed: number, u: number): Point {
  return [left + u * span, baseline - 4600 * tiltDensity((u - .5) * 60, speed)];
}

function Compare({ time }: Shot) {
  const draw = ease(time, beat("density", "photograph") - .54, 2.29);
  const wind = ease(time, beat("wind", "experiment") - .28, .6);
  const strong = ease(time, beat("end", "stronger") - .58, 2.37);
  return <>
    <Paper/>
    <At x={960} y={136}><Display color={PEN} size={109}>Which way did the water <i>tilt?</i></Display></At>
    <At x={960} y={248}><Label color={TEAL} size={31}>Cox and Munk, 1954 · simplified model</Label></At>
    <svg width="1920" height="1080" fill="none" stroke={PEN} style={{ position: "absolute", inset: 0 }}>
      <path d={"M" + left + " 330V" + baseline + "h" + span} opacity=".47" strokeWidth="2"/>
      {Array.from({ length: 61 }, (_, n) => {
        const k = (n - 30) * radians;
        const x = left + n / 60 * span;
        const end = [x + 57 * Math.cos(k), 861 - 57 * Math.sin(k)];
        return <g key={n}>
          <path d={"M" + x + " 736v" + (n % 10 ? 9 : 21)} opacity=".7" strokeWidth="2"/>
          {n % 10 === 0 && <path d={"M" + (2 * x - end[0]!) + " " + (1722 - end[1]!) + "L" + end.join(" ")}
            opacity={ease(time, beat("density") + n * .024)} stroke={TEAL} strokeWidth="7"/>}
        </g>;
      })}
      {[2, 12].map((speed, i) => {
        const amount = i ? strong : draw;
        const color = i ? OXIDE : TEAL;
        const point = (u: number) => curve(speed, u);
        return <g key={speed} stroke={color}>
          {Array.from({ length: 140 }, (_, j) => {
            const [x, y] = point(j / 139);
            return <path key={j} d={"M" + x + " " + y + "V" + baseline} strokeWidth="7"
              opacity={.124 * ease(amount, j / 148, .06)}/>;
          })}
          <path d={trace(point, 230, amount)} strokeWidth="7" strokeLinecap="round" />
        </g>;
      })}
    </svg>
    <At x={218} y={341} align="left"><Label color={PEN} size={32}>More frequent ↑</Label></At>
    {[-30, -20, -10, 0, 10, 20, 30].map(n =>
      <At key={n} x={960 + n / 60 * span} y={796}><Label color={PEN} size={36}>{n || "0"}°</Label></At>)}
    <At x={646} y={433} opacity={wind}><Display size={69} color={TEAL}>2 m/s</Display></At>
    <At x={1402} y={550} opacity={ease(strong, .32, .41)}><Display size={69} color={OXIDE}>12 m/s</Display></At>
  </>;
}

export const afterglow = cue("end").clipEndSec + .42;

export function Measurements(shot: Shot) {
  const { time } = shot;
  const study = beat("density") - .57;
  const names = beat("camera") - .63;
  return <>
    <Layer time={time} to={study}>
      <SplitEditorialScene art={<Study id="glitter" time={time - beat("flight")}/>}>
        <Label color={COPPER} size={36}>Pacific Ocean, 1951</Label>
        <div style={{ position: "relative", height: 287 }}>
          <Layer time={time} to={names}><Display size={138}>Above<br/><i>Hawaii</i></Display></Layer>
          <Layer time={time} from={names}><Display size={115}>Charles Cox<br/>Walter Munk</Display></Layer>
        </div>
        <Label size={32}>Simulated sun glitter</Label>
      </SplitEditorialScene>
    </Layer>
    <Layer time={time} from={study} to={afterglow + .59} duration={.58}><Compare {...shot}/></Layer>
  </>;
}
