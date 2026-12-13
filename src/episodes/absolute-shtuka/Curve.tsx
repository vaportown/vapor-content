import React from "react";
import { ease, handoff } from "../../engine/edit";
import { Mark, OXIDE, Paper, PEN, TEAL, trace, type Point } from "../../engine/Plot";
import { At, Layer } from "../../engine/Scene";
import { COPPER, Display, ICE, Label } from "../../engine/SplitEditorialScene";
import { beat, type Shot } from "./clock";
import { polynomial } from "./examples";

const xAt = (x: number) => 1290 + 259 * x;
const yAt = (x: number) => 525 - 168 * polynomial(x);
const graph = (u: number): Point => {
  const x = (u - .5) * 3.6;
  return [xAt(x), yAt(x)];
};

function Parabola({ time }: Shot) {
  const draw = ease(time, beat("cross") + .14, 1.81);
  const point = graph(draw);
  return <svg width="1920" height="1080" fill="none" stroke={PEN}>
    <g opacity={.15}>
      {Array.from({ length: 17 }, (_, i) =>
        <path key={i} d={"M" + xAt(i / 4 - 2) + " 146V806"} />)}
      {Array.from({ length: 15 }, (_, i) =>
        <path key={i} d={"M772 " + (525 + (i - 8) * 42) + "h1036"} />)}
    </g>
    <path d="M772 525 H1808 m-14 -9 l14 9 -14 9 M1290 806 V136 m-9 14 l9 -14 9 14"
      strokeWidth="2.2" opacity=".74" />
    <path d={trace(graph, 180, draw)} strokeWidth="7" strokeLinecap="round" />
    <circle cx={point[0]} cy={point[1]} r="11" fill={PEN} opacity={draw < 1 ? 1 : 0} />
  </svg>;
}

function Formula(shot: Shot) {
  const { time } = shot;
  const start = beat("algebra");
  const split = ease(time, beat("split") - .1, .86);
  const draw = ease(time, beat("cross") - .38, .85);
  const title = handoff(ease(time, start - .18, .74));
  const intro = title.outgoing;
  return <>
    {intro > 0 && <div style={{ opacity: intro }}>
      <At x={136} y={477} align="left">
        <Label color={TEAL} size={32}>Mason and Stothers, 1980s</Label>
        <div style={{ height: 57 }} />
        <Display size={120} color={PEN}><i>abc</i> for<br/>polynomials</Display>
      </At>
      <svg width="1920" height="1080">
        {Array.from({ length: 48 }, (_, i) => <path key={i}
          d={trace(u => {
            const phase = i * .029 + .29 * (time - start);
            return [758 + u * 1296 + i * 3.7,
              476 + 301 * Math.cos(u * 6 + phase) + i * 2.5 - 133 * (1 - u)];
          })}
          stroke={i === 23 ? OXIDE : TEAL} strokeWidth={i === 23 ? 7 : 1.58}
          opacity={.34 + .66 * Math.sin(i * .066)} fill="none" />)}
      </svg>
    </div>}
    <At x={960 - draw * 560} y={462 - 200 * split - draw * 6} opacity={title.incoming}>
      <Display size={210 - 52 * split - draw * 36} color={PEN}>
        {draw > .5 && <i>y = </i>}<i>x</i>² − 1
      </Display>
    </At>
    <div style={{ position: "absolute", inset: 0, opacity: draw }}>
      <Parabola {...shot}/>
      <At x={1795} y={581}><Display color={PEN} italic size={53}>x</Display></At>
      <At x={1245} y={143}><Display color={PEN} italic size={53}>y</Display></At>
    </div>
    <At x={960} y={491} opacity={split * (1 - ease(draw, 0, .36))}><Display size={80} color={PEN}>×</Display></At>
    {[1, -1].map((x, i) => {
      const text = i === 0 ? "1" : "−1";
      const color = i === 0 ? OXIDE : TEAL;
      const show = ease(time, beat("split", "x", i + 1) - .76, .73);
      const zero = ease(time, beat("zero", "one", i + 1) - .18, .4);
      const mark = ease(time, beat("cross") + (i ? .73 : 1.34), .4);
      const fromX = i ? 1301 : 619;
      // Separate the rows before the two evaluations share a column.
      const y = 495 + ease(draw, 0, .7) * (i === 0 ? -26 : 206);
      return <React.Fragment key={i}>
        <At x={fromX + (400 - fromX) * draw} y={y} opacity={.22 * split + .78 * show}>
          <Display size={135 - 44 * draw} color={color}>(<i>x</i> {i ? "+" : "−"} 1)</Display>
        </At>
        <At x={fromX + (400 - fromX) * draw} y={y + 157 - draw * 65} opacity={zero}>
          <Label color={PEN} size={43 - draw * 6}>{text} {i ? "+" : "−"} 1 = 0</Label>
        </At>
        {mark > 0 && <>
          <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
            <Mark at={[xAt(x), yAt(x)]} color={color} amount={mark} radius={18} paper />
          </svg>
          <At x={xAt(x) + x * 57} y={596} opacity={mark}>
            <Display color={color} size={78}>{text}</Display>
          </At>
        </>}
      </React.Fragment>;
    })}
  </>;
}

const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31];

export function Addresses({ time, paper = false, start }: { time: number; paper?: boolean; start: number }) {
  const position = (u: number): Point => [
    124 + u * 1672, 570 + 86 * Math.cos(u * 6.6 + (time - start) * .52) + 18 * Math.sin(u * 13),
  ];
  const ink = paper ? PEN : ICE;
  const active = paper ? OXIDE : COPPER;
  return <>
    <svg width="1920" height="1080">
      {Array.from({ length: 20 }, (_, i) => <path key={i}
        d={trace(position, 150, ease(time, start + i * .017, 1.46))}
        transform={"translate(0 " + i * 4 + ")"} stroke={ink} fill="none"
        strokeWidth={i ? 1.4 : 4} opacity={i ? .24 * (1 - i / 20) : 1} />)}
    </svg>
    {primes.map((p, i) => {
      const [x, y] = position(i / (primes.length - 1));
      const amount = ease(time, start + .19 * i + .45, .4);
      return <React.Fragment key={p}>
        <At x={x} y={y} opacity={amount} scale={amount}>
          <div style={{ width: 24, height: 24, borderRadius: "50%", background: active }} />
        </At>
        <At x={x} y={y - 80 - (1 - amount) * 40} opacity={amount}>
          <Display size={76} color={active}>{p}</Display>
        </At>
      </React.Fragment>;
    })}
  </>;
}

export function Curve(shot: Shot) {
  const { time } = shot;
  const address = beat("address") - .1;
  return <>
    <Paper/>
    <Layer time={time} to={address} duration={0}><Formula {...shot}/></Layer>
    <Layer time={time} from={address} duration={0}>
      <At x={960} y={217}><Display color={PEN} size={105}>An address for every <i>prime?</i></Display></At>
      <Addresses time={time} start={address + .39} paper/>
    </Layer>
  </>;
}
