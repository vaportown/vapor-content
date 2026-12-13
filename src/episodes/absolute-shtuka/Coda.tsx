import React from "react";
import { Study } from "../../engine/studies/Study";
import { ease } from "../../engine/edit";
import { Folio } from "../../engine/Folio";
import { Mark, trace, type Point } from "../../engine/Plot";
import { At, Layer } from "../../engine/Scene";
import { COPPER, Display, ICE, INK, Label, SplitEditorialScene } from "../../engine/SplitEditorialScene";
import archive from "./archive.json";
import { beat, cue, type Shot } from "./clock";

function Reuse({ time }: Shot) {
  const proof = ease(time, beat("hypothesis", "proof") - .82, .96);
  const search = beat("test", "look") - .76;
  const match = ease(time, beat("testai", "match") - .26, .88);
  const transfer = ease(time, beat("testai", "new") - .43, 1.15);
  const spread = ease(time, beat("testai", "else") - .32, 1.74);
  const target = 5;
  const origin: Point = [292, 560];
  const first: Point = [766, 560];
  const found: Point = [1258, 560];
  const x = found[0] + 364 * transfer;
  return <>
    <At x={960} y={165}><Display size={105}>{match > .5 ? "One useful match" : "Suppose it works."}</Display></At>
    <svg width="1920" height="1080" fill="none">
      <path d={trace(u => [origin[0] + (first[0] - origin[0]) * u, 560], 4, proof)} stroke={COPPER} strokeWidth="4" />
      <Mark at={origin} amount={1} color={COPPER} radius={22} />
      <Mark at={first} amount={proof} color={ICE} radius={22} />
      {Array.from({ length: 11 }, (_, i) => {
        const dy = (i - target) * 53;
        const path = (u: number): Point => [766 + 492 * u, 560 + dy * ease(u, .03, .86)];
        const reach = ease(time, search + i * .21, 1.35);
        if (!reach) return null;
        const selected = i === target;
        const color = selected && match > 0 ? COPPER : ICE;
        return <g key={i} opacity={reach * (selected ? 1 : .45 * (1 - .85 * match))}>
          <path d={trace(path, 70, reach)} stroke={color} strokeWidth={selected ? 3.6 : 2}/>
          <Mark at={path(reach)} color={color} amount={reach} radius={selected ? 10 + match * 12 : 9}/>
        </g>;
      })}
      {transfer > 0 && <path d={"M1258 560H" + x} stroke={COPPER} opacity={transfer} strokeWidth="4" />}
      <Mark at={[x, 560]} color={INK} radius={21} amount={transfer}/>
      {spread > 0 && Array.from({length: 13}, (_, i) => <path key={i}
        d={trace(u => [1622 + 403 * u, 560 + 66 * (i - 6) * ease(u, 0, 1)], 90, spread)}
        stroke={COPPER} opacity={.73} fill="none" strokeWidth="2.7" />)}
    </svg>
    <At x={292} y={665}><Label size={36} color={COPPER}>Item 6</Label></At>
    <At x={766} y={665} opacity={proof}><Label size={36}>First proof</Label></At>
    <At x={1515} y={551} align="left" opacity={ease(time, search) * (1 - match)}>
      <Label size={33}>Other<br/>problems</Label>
    </At>
    <At x={1258} y={665} opacity={match}><Label size={36} color={COPPER}>Match</Label></At>
    <At x={1622} y={665} opacity={transfer}><Label size={36} color={INK}>New proof</Label></At>
  </>;
}

export function Coda(shot: Shot) {
  const { time } = shot;
  const suppose = beat("hypothesis") - .21;
  const end = beat("next") - .43;
  const sign = cue("next").clipEndSec + .17;
  return <>
    <Layer time={time} to={suppose} duration={0} keepCanvas>
      <SplitEditorialScene art={<Study id="sea-fan" time={time - beat("explosion") + .48} energy={shot.energy}/>}>
        <Label color={COPPER}>A question about AI</Label>
        <Display size={124}>A Cambrian<br/><i>explosion?</i></Display>
      </SplitEditorialScene>
    </Layer>
    <Layer time={time} from={suppose} to={end} fadeIn={0} fadeOut={.24}><Reuse {...shot}/></Layer>
    <Layer time={time} from={end} to={sign} fadeIn={.48} fadeOut={.39}>
      <SplitEditorialScene art={<div style={{ transform: "translateX(-65px) scale(.87)" }}>
        <Folio files={archive.files} time={time} selected={5} open={1 - .81 * ease(time, end + .76, 4.2)} />
      </div>}>
        <Label color={COPPER}>Citing item 6</Label>
        <Display size={141}>Beyond<br/><i>the list</i></Display>
      </SplitEditorialScene>
    </Layer>
    <Layer time={time} from={sign - .22} duration={0} keepCanvas>
      <Study id="signature" time={time - sign + .22} energy={shot.energy}/>
    </Layer>
  </>;
}
