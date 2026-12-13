import React from "react";
import { ease, handoff } from "../../engine/edit";
import { OXIDE, Paper, PEN, TEAL } from "../../engine/Plot";
import { At, Layer } from "../../engine/Scene";
import { Display, Label, SplitEditorialScene } from "../../engine/SplitEditorialScene";
import { VAPOR_FONT_FAMILY } from "../../engine/tokens";
import { beat, type Shot } from "./clock";
import { left, products, right } from "./examples";

// An array with three indices, seen in perspective. The copper plane
// passes through one layer at a time before the cut to two dimensions.
function ArrayStudy({ time }: Shot) {
  const dt = time - beat("second");
  const theta = .64 + .22 * Math.sin(dt * .35 - 1.18);
  const phi = -.51 + .099 * Math.sin(dt * .48);
  const plane = Math.round(2 - 2 * Math.cos(dt * .87));
  const values = Array.from({ length: 125 }, (_, id) => {
    const i = id % 5, j = Math.floor(id / 5) % 5, k = Math.floor(id / 25);
    const x = (i - 2) * 128, y = (j - 2) * 128, z = (k - 2) * 128;
    const rx = x * Math.cos(theta) + z * Math.sin(theta);
    const rz = z * Math.cos(theta) - x * Math.sin(theta);
    const ry = y * Math.cos(phi) - rz * Math.sin(phi);
    const depth = y * Math.sin(phi) + rz * Math.cos(phi);
    const f = 1660 / (1660 - depth);
    return { x: 556 + rx * f, y: 514 + ry * f, f, id, i, j, k };
  });
  return <svg width="1110" height="1080">
    {values.map(v => [[1, v.i], [5, v.j], [25, v.k]].map(([step, start]) => {
      if (start === 4) return null;
      const other = values[v.id + step!]!;
      return <line key={v.id + "-" + step} x1={v.x} y1={v.y} x2={other.x} y2={other.y}
        stroke={v.k === plane && other.k === plane ? OXIDE : PEN}
        opacity={v.k === plane && other.k === plane ? .62 : .125} strokeWidth={1.4} />;
    }))}
    {values.filter(v => v.k !== plane).map(v =>
      <circle key={v.id} cx={v.x} cy={v.y} r={v.f * 5.8}
        fill={TEAL} opacity={Math.min(.84, (v.f - .67) * 1.8)} />)}
    {values.filter(v => v.k === plane).map(v =>
      <text key={v.id} x={v.x} y={v.y} dy=".36em"
        textAnchor="middle" fontFamily={VAPOR_FONT_FAMILY}
        stroke="#f6f0df" strokeWidth="10" paintOrder="stroke"
        fontSize={v.f * 58} fill={OXIDE}>
        {(v.i * 3 + v.k * 7 + v.j * 2) % 10}
      </text>)}
  </svg>;
}

function Multiply({ time }: Shot) {
  const from = beat("grids", "multiply") - .24;
  const step = Math.min(3, Math.max(0, Math.floor((time - from) / 1.08)));
  const row = Math.floor(step / 2), column = step % 2;
  const explain = ease(time, beat("travel", "turned") - .33);
  const px = [370, 960, 1550];
  return <>
    <At x={960} y={159}><Display color={PEN} size={111}>Matrix multiplication</Display></At>
    <At x={665} y={466}><Display color={PEN} size={103}>×</Display></At>
    <At x={1255} y={466}><Display color={PEN} size={103}>=</Display></At>
    {[left, right, products].map((matrix, m) => <React.Fragment key={m}>
      <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
        <path transform={"translate(" + px[m] + " 456)"} d="M-134 -153h-33v306h33 M134 -153h33v306h-33"
          fill="none" stroke={PEN} strokeWidth="5" />
      </svg>
      {matrix.map((entries, i) => entries.map((value, j) => {
        const selected = (m === 0 ? i === row : m === 1 ? j === column : i === row && j === column);
        const color = !selected || explain > .5 || time < from ? PEN : m === 1 ? TEAL : OXIDE;
        return <At key={i + "-" + j} x={px[m]! + (j - .5) * 158} y={469 + (i - .5) * 154}
          opacity={m === 2 ? ease(time, from + (i * 2 + j) * 1.08 + .32, .32) : 1}>
          <Display color={color} size={103}>{value}</Display>
        </At>;
      }))}
    </React.Fragment>)}
    <At x={960} y={788} opacity={ease(time, from) * handoff(explain).outgoing}>
      <Display color={PEN} size={83}>
        {left[row]!.map((a, k) => <React.Fragment key={k}>
          {k > 0 && " + "}<span style={{ color: OXIDE }}>{a}</span>
          {" × "}<span style={{ color: TEAL }}>{right[k]![column]}</span>
        </React.Fragment>)} = {products[row]![column]}
      </Display>
    </At>
    <At x={960} y={788} opacity={handoff(explain).incoming}>
      <Label color={TEAL} size={41}>A tool from algorithms reaches number theory</Label>
    </At>
  </>;
}

export function Routes(shot: Shot) {
  const { time } = shot;
  const grids = beat("grids") - .42;
  const read = beat("read") - .3;
  const answer = beat("answer") - .19;
  const borrow = beat("borrow") - .13;
  const title = ease(time, beat("second", "tool") - .42);
  const names = ["Alpöge and colleague", "OpenAI"];
  return <>
    <Layer time={time} to={borrow + .64} duration={.67}>
      <Paper/>
      <Layer time={time} to={grids} duration={0}>
        <SplitEditorialScene art={<ArrayStudy {...shot}/>}>
          <Label color={OXIDE}>December 12, 2026</Label>
          <div style={{ height: 411, position: "relative" }}>
            <div style={{ position: "absolute", opacity: 1 - ease(title, 0, .46) }}>
              <Display color={PEN} size={137}>OpenAI’s<br/>paper on <i>abc</i></Display>
            </div>
            <div style={{ position: "absolute", opacity: ease(title, .46, .54) }}>
              <Display color={PEN} size={128}>Arithmetic<br/><i>tensor</i><br/>geometry</Display>
            </div>
          </div>
          <div style={{ opacity: ease(time, beat("back", "back") - .36) }}>
            <Label color={TEAL} size={35}>Where did it come from?</Label>
          </div>
        </SplitEditorialScene>
      </Layer>
      <Layer time={time} from={grids} to={read} duration={0}><Multiply {...shot}/></Layer>
      <Layer time={time} from={read} to={answer} fadeIn={0} fadeOut={.21}>
        <At x={960} y={215}><Label color={TEAL} size={37}>Peter Scholze on OpenAI’s papers</Label></At>
        <At x={960} y={503}>
          <Display size={119} color={PEN}>“As far as I can see there is<br/>
            <span style={{ color: OXIDE, opacity: ease(time, beat("read", "no") - .48) }}>no mention of ‘shtukas’…”</span>
          </Display>
        </At>
        <At x={960} y={796}><Label color={TEAL}>MathOverflow, December 12, 2026</Label></At>
      </Layer>
      <Layer time={time} from={answer} to={borrow + .13} duration={.25}>
        {names.map((name, i) => <React.Fragment key={name}>
          <At x={527 + i * 866} y={231}><Label color={TEAL} size={41}>{name}</Label></At>
          <At x={527 + i * 866} y={456} opacity={ease(time, answer + .19 + i * .23)}>
            <Display italic size={192} color={PEN}>abc</Display>
          </At>
          <At x={527 + i * 866} y={709} opacity={ease(time, beat("answer", "one") - .25 + i * .45)}>
            <Display size={80} color={i ? TEAL : OXIDE}>
              {i ? <>Arithmetic<br/>tensor geometry</> : <>Did it use<br/>item 6?</>}
            </Display>
          </At>
        </React.Fragment>)}
      </Layer>
    </Layer>
  </>;
}
