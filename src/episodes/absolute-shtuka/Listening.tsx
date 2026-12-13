import React from "react";
import { ease } from "../../engine/edit";
import { trace } from "../../engine/Plot";
import { At, Layer } from "../../engine/Scene";
import { component, toneLevel } from "../../engine/sound";
import { COPPER, Display, ICE, INK, Label } from "../../engine/SplitEditorialScene";
import { beat, music, type Shot } from "./clock";

const solo = music.tones.filter(t => t.after === "air");
const chord = music.tones.find(t => t.after === "listen")!;
const colours = [COPPER, ICE, "#c4b8ff"];
const windowSec = 2 / 55;
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

function Wave({ time }: Shot) {
  const first = chord.startSec;
  const reveal = ease(time, first - .14, .56);
  const split = ease(time, beat("air", "three") - .46, 1.46) *
    (1 - ease(time, beat("together", "together"), .95));
  const together = music.tones.find(t => t.after === "together")!;
  const intensity = Math.max(toneLevel(chord, time) / chord.gain, toneLevel(together, time) / together.gain);
  const activeSolo = solo.some(t => time >= t.startSec && time <= t.endSec);
  const active = solo.map(t => toneLevel(t, time) / t.gain);
  // In each view the horizontal axis is the same 36.36 ms of sound.
  // Sweep the phase slowly. Sampling 330 Hz at video rate aliases to DC.
  const sample = (u: number, hz: number) => component(hz, u * windowSec - (time - first) * .00085);
  const total = (u: number) => solo.reduce((sum, tone) => sum + sample(u, tone.hz), 0);
  return <div style={{ position: "absolute", inset: 0, opacity: reveal }}>
    <At x={960} y={140}>
      <Display size={100}>{split > .55 ? "Three tones" : "One wave"}</Display>
    </At>
    <svg width="1920" height="1080" fill="none">
      {solo.map((tone, i) => {
        const y = 510 + (i - 1) * split * 214;
        const x = 152 + 214 * split;
        const path = (k: number) => trace(u => {
          const wave = total(u) * (1 - split) + sample(u, tone.hz) * split;
          const gain = 1 + .085 * (active[i]! + intensity);
          return [x + (1770 - x) * u, y - (76 + k) * gain * wave];
        }, 680);
        const show = (i === 0 ? 1 : split) * (activeSolo ? .24 + .76 * active[i]! : 1);
        const color = split < .04 ? INK : colours[i]!;
        return <g key={tone.hz} opacity={show}>
          <path d={"M" + x + " " + y + "H1770"} strokeWidth="1.5" stroke={color} opacity=".38"/>
          <path d={path(0)} strokeWidth="23" stroke={color} opacity=".072" />
          {[-8,-4,0,4,8].map(k => <path key={k} d={path(k)}
            stroke={color} strokeWidth={k ? 1.5 : 5} opacity={k ? .34 : 1} />)}
        </g>;
      })}
    </svg>
    {solo.map((tone, i) => <At x={213} y={510 + (i - 1) * split * 214} opacity={ease(split, .78, .22) * (activeSolo ? .49 + .51 * active[i]! : 1)}
      key={tone.hz}><Label color={colours[i]} size={39}>{tone.hz} Hz</Label></At>)}
    <At x={960} y={867} opacity={ease(time, beat("air", "wave") - .5)}>
      <Label color={INK} size={29}>{number.format(1000 * windowSec)} milliseconds</Label>
    </At>
  </div>;
}

function Diffusion({ time }: Shot) {
  const start = beat("fourier");
  const separate = ease(time, beat("fourier", "broke") - .25, 1.66);
  // A one-dimensional heat equation with fixed ends. Finer variations
  // smooth faster. The lower plots keep the same coefficients as the sum.
  const terms = [[1, 1], [3, -.55], [6, .46]] as const;
  const age = Math.min(3.1, Math.max(0, time - start));
  const term = (u: number, [k, a]: (typeof terms)[number]) =>
    a * Math.sin(k * Math.PI * u) * Math.exp(-.025 * age * k ** 2);
  return <>
    <At x={960} y={142}><Display size={104}>Joseph Fourier <i style={{ color: COPPER }}>on heat</i></Display></At>
    <svg width="1920" height="1080">
      <defs>
        <linearGradient id="temperature" x1="0" y1="0" x2="1" y2="0">
          {Array.from({ length: 73 }, (_, i) => {
            const temp = terms.reduce((sum, k) => sum + term(i / 72, k), 0);
            return <stop key={i} offset={i / 72}
              stopColor={"rgb(" + (59 + 176 * temp) + "," + (143 + 32 * temp) + "," + (169 - 92 * temp) + ")"} />;
          })}
        </linearGradient>
      </defs>
      {Array.from({ length: 43 }, (_, j) => {
        const k = j / 42;
        const d = trace(u => {
          const sum = terms.reduce((s, termData) => s + term(u, termData), 0);
          return [190 + 1460 * u + k * 74, 685 + 70 * k - (232 + 29 * k) * sum - 145 * separate];
        }, 248);
        return <path key={j} d={d} stroke="url(#temperature)" strokeWidth={j === 0 ? 6 : 1.5} fill="none"
          opacity={.27 + .72 * (1 - k)} />;
      })}
      {terms.map((k,i) => <path key={i} d={trace(u => [
        168 + i * 561 + u * 456, 793 - 120 * term(u, k),
      ])} stroke={colours[i]} strokeWidth={6} fill="none" opacity={separate}/>)}
    </svg>
    {[674,1240].map(x =>
      <At x={x} y={780} key={x} opacity={separate}><Display size={74}>+</Display></At>)}
  </>;
}

function Frequencies({ time }: Shot) {
  const start = beat("hear");
  const peaks = ease(time, beat("hear", "pick") - .94, 1.4);
  const close = ease(time, beat("outside") - .35);
  return <>
    <At x={960} y={165}>
      <Display size={101}>{close < .5 ? "Inside the chord" : <>From <i style={{ color: COPPER }}>heat</i> to <i style={{ color: ICE }}>sound</i></>}</Display>
    </At>
    {solo.map(({hz}, i) => {
      const x = 521 + i * 439;
      const reveal = ease(time, start + .26 * i - .12);
      return <React.Fragment key={i}>
        <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
          {Array.from({ length: 29 }, (_, j) => <path key={j}
            d={trace(u => [x - 170 + u * 340, 415 + j * 1.9 -
              87 * sampleCycle(u, hz, time, j)])} fill="none" stroke={colours[i]}
            strokeWidth={1.9} opacity={reveal * (.18 + .65 * j / 29)}/>)}
          <path d={"M"+x+" 606v92"} stroke={colours[i]} strokeWidth={4} opacity={peaks} />
        </svg>
        <At x={x} y={800} opacity={peaks}><Display size={89} color={colours[i]}>{hz} Hz</Display></At>
      </React.Fragment>;
    })}
  </>;
}

function sampleCycle(u: number, hz: number, time: number, strand: number) {
  return component(hz, u / 110 - time * .00093 + strand * .000012);
}

export function Listening(shot: Shot) {
  const { time } = shot;
  const heat = beat("fourier") - .13;
  const hear = beat("hear") - .26;
  return <>
    <Layer time={time} to={heat} duration={0}><Wave {...shot}/></Layer>
    <Layer time={time} from={heat} to={hear} duration={0}><Diffusion {...shot}/></Layer>
    <Layer time={time} from={hear} duration={0}><Frequencies {...shot}/></Layer>
  </>;
}
