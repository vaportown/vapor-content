import React from "react";
import { ease, handoff } from "../../engine/edit";
import { At, Layer } from "../../engine/Scene";
import { COPPER, Display, ICE, INK, Label, QUIET } from "../../engine/SplitEditorialScene";
import { beat, type Shot } from "./clock";
import { original, doubled, power } from "./examples";

const color = (n: number) => n === 2 ? ICE : n === 3 ? COPPER : INK;
const xPositions = [370, 919, 1516];

function Equation({ time, y, size, values, active = true }: {
  time: number; y: number; size: number; values: number[]; active?: boolean;
}) {
  const times = [beat("add"), beat("add", "125"), beat("add", "128")];
  return <>
    {values.map((n, i) => {
      const show = active ? ease(time, times[i]! - .14, .35) : 1;
      return <At key={i} x={xPositions[i]!} y={y} scale={1 + .08 * (1 - show)}>
        <Display size={size} color={show ? i === 2 ? COPPER : INK : ICE} italic={!show}>
          {show ? n : "abc"[i]}
        </Display>
      </At>;
    })}
    <At x={580} y={y}><Display size={size * .71} color={QUIET}>+</Display></At>
    <At x={1206} y={y}><Display size={size * .71} color={QUIET}>=</Display></At>
  </>;
}

function FactorRows({ time }: Shot) {
  const shift = ease(time, beat("once"), 1.42);
  const show = ease(time, beat("once", "thirty") - .16, .43);
  const rows = [beat("fives"), beat("fives", "125"), beat("twos")];
  return <>
    <At x={960} y={136}>
      <Label>{shift > .55 ? "One copy of each prime" : "Prime factors"}</Label>
    </At>
    {original.groups.map((factors, row) => {
      const y = 298 + row * 188;
      return <React.Fragment key={row}>
        <At x={411} y={y} align="right" opacity={1 - .76 * shift}>
          <Display size={114}>{original.values[row]}</Display>
        </At>
        <At x={516} y={y} opacity={1 - .76 * shift}><Display size={87} color={QUIET}>=</Display></At>
        {factors.map((p, i) => {
          const progress = ease(time, rows[row]! - .17 + i * .2, .36);
          const destination = original.primes.indexOf(p);
          const x = 658 + i * 155;
          const move = i === 0 ? shift : 0;
          const label = 1 - .8 * shift;
          return <React.Fragment key={i}>
            {i === 0 && shift > 0 && <At x={x} y={y} opacity={.2 * shift}>
              <Display size={106} color={color(p)}>{p}</Display>
            </At>}
            {i !== 0 && <At x={x - 78} y={y} opacity={progress * label}>
              <Display size={64} color={QUIET}>×</Display>
            </At>}
            <At x={x + (568 + 188 * destination - x) * move}
              y={y + (822 - y) * move + 20 * (1 - progress)}
              opacity={progress * (i === 0 ? 1 : label)}>
              <Display size={106} color={color(p)}>{p}</Display>
            </At>
          </React.Fragment>;
        })}
      </React.Fragment>;
    })}
    <At x={662} y={822} opacity={shift}><Display size={66} color={QUIET}>×</Display></At>
    <At x={850} y={822} opacity={shift}><Display size={66} color={QUIET}>×</Display></At>
    <At x={1084} y={822} opacity={shift}><Display size={83} color={QUIET}>=</Display></At>
    <At x={1270} y={816} opacity={show}><Display size={138}>{original.product}</Display></At>
  </>;
}

function Comparison({ time }: Shot) {
  const twice = beat("abc");
  const doubling = ease(time, twice, .87);
  const select = ease(time, beat("rule", "trick"), .5);
  const label = handoff(select);
  const twiceVisible = ease(time, beat("abc", "six") - .16, .55);
  const status = ease(time, beat("repeat"));
  return <>
    <At x={960} y={162} opacity={label.outgoing}>
      <Label size={40} color={ICE}>{status > .5 ? "Same primes" : doubling > .5 ? "Double the sum" : "The sum and the product"}</Label>
    </At>
    <At x={960} y={162} opacity={label.incoming}>
      <Label size={40} color={COPPER}>Exclude a shared prime</Label>
    </At>
    <Equation time={time} y={396 - 58 * doubling} size={188 - doubling * 42} values={original.values} active={false}/>
    <div style={{ opacity: twiceVisible * (1 - .52 * select) }}>
      <Equation time={time} y={585} size={146} values={doubled.values} active={false} />
    </div>
    <svg width="1920" height="1080">
      {xPositions.map(x => <path key={x} d={"M" + x + " 398 v65 m-9 -9 l9 9 9 -9"} fill="none" stroke={ICE} strokeWidth="3" opacity={twiceVisible} />)}
      <path d="M194 559 H1702" stroke={COPPER} strokeWidth="7" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - select} />
    </svg>
    <At x={960} y={701} opacity={1 - doubling}>
      <Display size={106}>128 &gt; 4 × 30</Display>
    </At>
    <At x={960} y={803} opacity={status * label.outgoing}>
      <Display size={97} color={ICE}>2 × 3 × 5 = 30</Display>
    </At>
    <At x={960} y={803} opacity={label.incoming}>
      <Label size={39} color={COPPER}>All three are multiples of 2</Label>
    </At>
  </>;
}

export function Sum(shot: Shot) {
  const { time } = shot;
  const breakUp = ease(time, beat("primes"), .84);
  const prime = ease(time, beat("primes", "prime"), .55);
  const first = beat("fives") - .35;
  const check = beat("beat") - .36;
  const raise = beat("power") - .25;
  const exponent = ease(time, beat("power", "power") - .25);
  const target = ease(time, beat("power", "1.01"));
  const result = handoff(ease(time, beat("finite", "finitely") - .3));
  return <>
    <Layer time={time} to={first} duration={0}>
      <At x={960} y={166}><Label size={38}>The abc conjecture</Label></At>
      <Equation time={time} y={504 - breakUp * 123} size={244 - breakUp * 34} values={original.values} />
      {original.primes.map((p, i) => {
        const appear = ease(time, beat("primes") + .48 * i + .2, .48);
        return <At x={690 + i * 270} y={611 + 52 * (1 - appear)} opacity={appear} key={p}>
          <Display size={139} color={color(p)}>{p}</Display>
        </At>;
      })}
      <At x={960} y={795} opacity={prime}>
        <Label size={37} color={INK}>Positive divisors of 5<em style={{ color: ICE }}> &nbsp; 1 and 5</em></Label>
      </At>
    </Layer>
    <Layer time={time} from={first} to={check} duration={0}><FactorRows {...shot} /></Layer>
    <Layer time={time} from={check} to={raise} fadeIn={0} fadeOut={.22}><Comparison {...shot} /></Layer>
    <Layer time={time} from={raise} duration={.25}>
      <At x={960} y={195}><Label size={39}>3 + 125 = 128</Label></At>
      <At x={960 - 270 * (1 - target)} y={467}>
        <Display size={220}>
          <span style={{ color: COPPER, opacity: target }}>128 &gt; </span>30<sup style={{ display: "inline-block", width: 164, textAlign: "left", fontSize: 103, color: ICE, opacity: exponent }}>
            {target > 0 ? power : "p"}
          </sup>
        </Display>
      </At>
      <At x={960} y={666} opacity={exponent * handoff(target).outgoing}>
        <Label color={ICE} size={42}>p &gt; 1</Label>
      </At>
      <At x={960} y={666} opacity={handoff(target).incoming * result.outgoing}>
        <Label color={ICE} size={42}>Target ≈ {(original.product ** power).toFixed(2)}</Label>
      </At>
      <At x={960} y={691} opacity={result.incoming}>
        <Display size={78}>Finitely many exceptions</Display>
        <Label size={32}>For each fixed power above 1</Label>
      </At>
    </Layer>
  </>;
}
