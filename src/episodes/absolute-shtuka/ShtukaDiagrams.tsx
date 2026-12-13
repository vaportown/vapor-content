import React from "react";
import { ease, handoff } from "../../engine/edit";
import { Mark, trace, type Point } from "../../engine/Plot";
import { At, Layer } from "../../engine/Scene";
import { COPPER, Display, ICE, INK, Label, SplitEditorialScene } from "../../engine/SplitEditorialScene";
import { beat, type Shot } from "./clock";
import { Dial } from "./Dial";

function Bundle({ time, energy }: Shot) {
  const dt = time - beat("bundle");
  const copy = ease(time, beat("copy", "frobenius") - .33, 1.26);
  const width = ease(time, beat("bundle", "imagine") - .57, 1.63);
  const match = ease(time, beat("match", "match") - .43, 1.55);
  const mark = ease(time, beat("match", "except") - .22);
  const name = ease(time, beat("legs", "legs", 1) - .22);
  const move = ease(time, beat("legs", "move") - .32, 3.46);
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
  const label = time < beat("copy", "frobenius") ? "A bundle of threads" :
    time < beat("match", "shtuka") ? "The Frobenius pullback" :
    time < beat("family", "family") ? "A shtuka" : "A family of shtukas";
  return <>
    <At x={960} y={154}><Display size={104}>{label}</Display></At>
    <svg width="1920" height="1080" fill="none">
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
    {legs.map((u, i) => <At key={i} x={cord(u, true)[0]} y={851} opacity={handoff(mark).incoming}>
      <Label size={34} color={INK}>{name > .5 ? "leg " + (i + 1) : "marked point"}</Label>
    </At>)}
    <At x={960} y={857} opacity={copy * handoff(mark).outgoing}>
      <Label size={35}><span style={{ color: ICE }}>Original bundle</span> &nbsp; <span style={{ color: COPPER }}>Frobenius pullback</span></Label>
    </At>
  </>;
}

// A visual analogy for the two sides of the correspondence over function
// fields. The braids and waves do not encode a particular representation.
function Translation({ time }: Shot) {
  const later = ease(time, beat("why", "Laurent") - .28);
  const swap = beat("translation", "solutions") - .58;
  const order = [1, 2, 0];
  const colors = [COPPER, INK, ICE];
  const send = ease(time, swap, 1.7);
  const receive = ease(time, beat("translation", "into") + .13, 1.76);
  return <>
    <At x={960} y={170}>
      <Display size={84}>Vladimir Drinfeld<span style={{ color: ICE, opacity: later }}> &amp; Laurent Lafforgue</span></Display>
    </At>
    <svg width="1920" height="1080" fill="none">
      {order.map((to, i) => {
        const y = 385 + i * 122;
        const point = (u: number, k: number): Point => [
          176 + 602 * u, y + ease(u, .12, .76) * (to - i) * 122 + k * 2.27 * Math.sin(u * 7 + time * .74 + i),
        ];
        const wave = (u: number, k: number): Point => [
          1142 + 602 * u, 385 + to * 122 + (42 + k * 1.61) * Math.sin(u * Math.PI * (to + 2) * 2 - time * 1.5),
        ];
        return <g key={i}>
          {Array.from({ length: 16 }, (_, k) => <g key={k} stroke={colors[i]} opacity={k === 8 ? .97 : .26}
            strokeWidth={k === 8 ? 3.6 : 1.4}>
            <path d={trace(u => point(u, k - 8))}/>
            <path d={trace(u => wave(u, k - 8))} opacity={.28 + receive * .72}/>
          </g>)}
          <Mark color={colors[i]!} at={point(send, 0)} amount={1}/>
          <Mark color={colors[i]!} at={wave(receive, 0)} amount={receive}/>
        </g>;
      })}
      <path d="M881 511H1039m-28 -27 28 27 -28 27" stroke={INK} strokeWidth="5"
        opacity={ease(time, beat("why", "connect") - .35)} />
    </svg>
    <At x={480} y={795} opacity={ease(time, swap)}><Label size={35} color={INK}>Permutations of solutions</Label></At>
    <At x={1440} y={795} opacity={ease(time, beat("translation", "patterns") - .36)}>
      <Label size={35} color={INK}>Patterns in functions</Label>
    </At>
  </>;
}

export function Threads(shot: Shot) {
  const { time } = shot;
  const bundle = beat("bundle") - .22;
  const why = beat("why") - .26;
  const hours = 10 + ease(time, beat("drinfeld", "curves"), 3.26) * 3;
  return <>
    <Layer time={time} to={bundle} duration={0}>
      <SplitEditorialScene art={<Dial size={769} modulus={12} position={hours} start={10} conventional />}>
        <Label>Curves over finite fields</Label>
        <Display size={143}>Vladimir<br/><i>Drinfeld</i></Display>
        <div style={{ opacity: ease(time, beat("drinfeld", "wraps") - .17) }}>
          <Label color={COPPER} size={37}>Arithmetic wraps around</Label>
        </div>
      </SplitEditorialScene>
    </Layer>
    <Layer time={time} from={bundle} to={why} duration={0}><Bundle {...shot}/></Layer>
    <Layer time={time} from={why} duration={0}><Translation {...shot}/></Layer>
  </>;
}
