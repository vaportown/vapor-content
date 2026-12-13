import React from "react";
import { ease, handoff } from "../../engine/edit";
import { At, Layer } from "../../engine/Scene";
import { Display, COPPER, ICE, INK, Label, QUIET } from "../../engine/SplitEditorialScene";
import { Corona } from "../../engine/studies/Corona";
import type { Shot } from "../../engine/EditorialFilm";
import { beat, cut } from "./clock";
import { opening } from "./opening";
import { openAI, anthropic, lossTrack, type Point } from "./measurements";

const labs = [
  { name: "OpenAI", series: openAI, date: "22 Nov 2026", measure: "Base model log-perplexity", color: ICE },
  { name: "Anthropic", series: anthropic, date: "4 Dec 2026", measure: "Pretraining loss", color: COPPER },
];
type Lab = typeof labs[number];

function Datum({ lab, x, y, scale = 1 }: { lab: Lab; x: number; y: number; scale?: number }) {
  const [, model, value] = lab.series.at(-1)!;
  return <>
    <At x={x} y={y-149*scale} scale={scale}><Label color={lab.color} size={44}>{lab.name}</Label></At>
    <At x={x} y={y+18*scale} scale={scale}><Display size={222}>{value.toFixed(3)}</Display></At>
    <At x={x} y={y+159*scale} scale={scale}><Label color={QUIET} size={36}>{model}</Label></At>
  </>;
}

const { pageAt, both, fadeOut } = opening(cut);

export function Charts({ time, energy }: Shot) {
  const page = pageAt(time);
  const answer = handoff(ease(time, beat("trick") - .18, .68));
  return <>
    <Layer time={time} to={both} keepCanvas fadeOut={fadeOut}>
      <At x={1349} y={490} scale={1 + .024 * Math.sin(.32*time)}>
        <Corona time={time} energy={energy}/>
      </At>
    </Layer>
    {/* Repaint the printed page as one full frame, independently of the
        scaled WebGL canvas. A cached text tile can vanish on a sparse seek. */}
    <Layer time={time} to={both} fadeOut={fadeOut}>
      {labs.map(({ name, date, series, color, measure }, i) => {
        const [, model, loss] = series.at(-1)!;
        return <div key={name} style={{ position: "absolute", inset: 0, opacity: i ? page.incoming : page.outgoing }}>
          <At x={138} y={215} align="left"><Label color={QUIET} size={35}>{date}</Label></At>
          <At x={131} y={380} align="left"><Display size={161}>{name}</Display></At>
          <At x={138} y={556} align="left"><Label color={color} size={55}>{model}</Label></At>
          <At x={138} y={653} align="left"><Label color={INK} size={39}>{measure}</Label></At>
          <At x={1349} y={499}><Display size={159}>{loss.toFixed(3)}</Display></At>
        </div>;
      })}
    </Layer>
    <Layer time={time} from={both} fadeIn={.26}>
      <At x={960} y={179} opacity={answer.outgoing}><Display size={113}>Who predicted <i>better?</i></Display></At>
      <At x={960} y={179} opacity={answer.incoming}><Display size={107}>What counts as <i>one?</i></Display></At>
      <Datum lab={labs[0]!} x={501} y={544}/>
      <Datum lab={labs[1]!} x={1419} y={544}/>
      <At x={960} y={544}><Display size={149} color={QUIET} italic>?</Display></At>
    </Layer>
  </>;
}

function Trend({ series, reveal, color }: { series: readonly Point[]; reveal: number; color: string }) {
  const track = lossTrack(series);
  const width = 565, height = 248;
  const a = track[0]!, b = track.at(-1)!;
  const step = track.map((p, i) => (i ? "H" + p.x*width + "V" : "M0 ") + p.recordY*height).join("");
  return <>
    <svg style={{ position: "absolute", inset: 0, overflow: "visible" }} width={width} height={height}>
      {Array.from({ length: 5 }, (_, i) => <line key={i} x1={0} x2={width} y1={height*i/4} y2={height*i/4}
        stroke={QUIET} strokeOpacity={.23} strokeWidth={1.6} strokeDasharray="3 6"/>)}
      <path d={step} fill="none" stroke={color} strokeWidth={4} pathLength="1"
        strokeDasharray="1 1" strokeDashoffset={1-reveal} strokeLinejoin="round"/>
      {track.map(p => <circle key={p.model} cx={p.x*width} cy={p.y*height} r={p.best === p.loss ? 8 : 6}
        fill={p.best === p.loss ? color : INK} stroke="#061116" strokeWidth={2}
        opacity={ease(reveal, p.x*.91, .09)}/>)}
    </svg>
    {[a,b].map(p => <React.Fragment key={p.date}>
      <At x={-23} y={p.y*height} align="right"><Label color={INK} size={34}>{p.loss.toFixed(3)}</Label></At>
      <At x={p.x*width} y={height+56} align={p === a ? "left" : "right"}>
        <Label size={31} color={QUIET}>{p.date}</Label>
      </At>
    </React.Fragment>)}
  </>;
}

function Plateau({ time }: Shot) {
  const points = lossTrack(openAI.slice(openAI.findIndex(p => p[1] === "GPT-4.5")));
  const start = points[0]!;
  const next = points.findIndex(p => p.loss < start.loss);
  const x = (i: number) => 238 + points[i]!.x*1405;
  const y = (v: number) => 311 + (.915-v)*2587;
  const span = ease(time, beat("flat","stretch")-.28,2.12);
  const record = ease(time,beat("flat","beat")-.47,.73);
  const count = 1 + 4*ease(time,beat("stairs")-.15,2.33);
  const path = points.map((p,i)=>(i?"H"+x(i)+"V":"M"+x(i)+" ")+y(p.best)).join("");
  const title = handoff(ease(time,beat("stairs")-.25,.49));
  return <>
    <At x={960} y={119} opacity={title.outgoing}><Display size={94}>A year at <i>{start.loss.toFixed(3)}</i></Display></At>
    <At x={960} y={119} opacity={title.incoming}><Display size={94}>Five new lows in a row</Display></At>
    <At x={960} y={228}><Label size={36} color={ICE}>OpenAI · Base model log-perplexity</Label></At>
    <svg width="1920" height="940" style={{position:"absolute",inset:0}}>
      {[.90,.85,.80,.75].map(v => <line key={v} x1={x(0)} y1={y(v)} x2={x(points.length-1)}
        y2={y(v)} stroke={QUIET} strokeOpacity={.33} strokeDasharray="4 7" strokeWidth={2}/>)}
      <path d={path} fill="none" stroke={ICE} strokeWidth={4} strokeLinejoin="round"/>
      <path d={`M${x(0)} ${y(start.loss)} H${x(0)+(x(next)-x(0))*span}`} stroke={COPPER} strokeWidth="8"/>
      {points.map((p,i) => <circle key={p.model} cx={x(i)} cy={y(p.loss)} r={11} stroke="#091821" strokeWidth={3}
        fill={i < next ? i===0 ? COPPER : QUIET : ICE}/>)}
    </svg>
    <At x={x(0)} y={y(start.loss)+71}><Label color={COPPER} size={40}>{start.model}</Label></At>
    <At x={(x(0)+x(next))*.5} y={y(start.loss)+93} opacity={span*title.outgoing}>
      <Label size={36} color={INK}>12 months</Label>
    </At>
    {points.map((p,i) => i < next ? null :
      <At key={p.model} x={x(i)} y={y(points[i-1]!.best)-56} opacity={record*ease(count,i-next+.58,.42)}>
        <Label size={46} color={COPPER}>{i-next+1}</Label>
      </At>)}
    {[0,next,points.length-1].map(i =>
      <At key={i} x={x(i)} y={841}><Label color={QUIET} size={35}>{points[i]!.date}</Label></At>)}
    <At x={x(next)-32} y={y(points[next]!.loss)+94} opacity={record}>
      <Label color={INK} size={42}>{points[next]!.loss.toFixed(3)}</Label>
    </At>
    <At x={x(points.length-1)+32} y={y(points.at(-1)!.loss)} align="left">
      <Label color={INK} size={42}>{points.at(-1)!.loss.toFixed(3)}</Label>
    </At>
  </>;
}

export function Units(shot: Shot) {
  const { time } = shot;
  const label = beat("log") - .23, shift = beat("code") - .21;
  const trend = beat("scale") - .72, focus = beat("flat")-.32, compare = beat("common") - .23;
  const floor = ease(time, beat("floor") - .19, .4);
  const reveal = ease(time, trend + .19, 2.13);
  return <>
    <Layer time={time} to={label} fadeOut={.21}>
      <At x={960} y={194}><Display size={115}>Below <i>one?</i></Display></At>
      {labs.map((lab, i) => <Datum key={lab.name} lab={lab} x={513+i*894} y={470} scale={.89}/>)}
      <At x={960} y={793} opacity={floor}><Label size={47} color={INK}>Minimum perplexity = 1</Label></At>
    </Layer>
    <Layer time={time} from={label} to={focus} duration={.21}>
      <At x={960} y={141} opacity={1-ease(time,trend-.31,.28)}><Display size={104}>Read the <i>axes</i></Display></At>
      <At x={960} y={141} opacity={ease(time,trend,.27)}><Display size={101}>Lowest loss so far</Display></At>
      {labs.map((lab, i) => {
        const x = 501 + i*918;
        return <React.Fragment key={lab.name}>
          <At x={x} y={290}><Label color={lab.color} size={46}>{lab.name}</Label></At>
          <At x={x} y={390}><Display size={67}>{lab.measure}</Display></At>
          <Layer time={time} from={shift} to={trend} duration={.24}>
            <At x={x} y={542}><Label color={QUIET} size={39}>{lab.name}’s code</Label></At>
          </Layer>
          <div style={{ position: "absolute", left: x-220, top: 490, opacity: ease(time,trend,.26) }}>
            <Trend series={lab.series} reveal={reveal} color={lab.color}/>
          </div>
        </React.Fragment>;
      })}
      <Layer time={time} from={beat("base")-.18} to={shift} duration={.32}>
        <At x={960} y={636}><Display size={89} italic>Before post-training</Display></At>
      </Layer>
      <At x={960} y={768} opacity={ease(time,beat("code","units")-.25,.34)*(1-ease(time,trend-.33,.31))}>
        <Display size={89} italic>Different units</Display>
      </At>
      <At x={960} y={885} opacity={ease(time,trend,.45)}><Label size={30} color={QUIET}>Selected releases · Separate scales and dates</Label></At>
    </Layer>
    <Layer time={time} from={focus} to={compare} duration={.21}><Plateau {...shot}/></Layer>
    <Layer time={time} from={compare} duration={.29}>
      <At x={960} y={172}><Display size={110}>A head-to-head test</Display></At>
      {["The same unseen text","The same context","A common unit"].map((s, i) => {
        const at = [beat("common","both"),beat("common","context")-.61,beat("rule")][i]!;
        return <Layer key={s} time={time} from={at-.28} duration={.42}>
          <At x={366} y={382+i*151} align="left"><Label color={COPPER} size={45}>0{i+1}</Label></At>
          <At x={509} y={384+i*151} align="left"><Display size={92}>{s}</Display></At>
        </Layer>;
      })}
      <At x={965} y={829} opacity={ease(time,beat("rule","bits")-.32,.48)}>
        <Label color={ICE} size={43}>Total bits ÷ total bytes</Label>
      </At>
    </Layer>
  </>;
}
