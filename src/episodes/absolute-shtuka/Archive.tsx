import React from "react";
import { ease } from "../../engine/edit";
import { Study } from "../../engine/studies/Study";
import { Folio } from "../../engine/Folio";
import { At, Layer } from "../../engine/Scene";
import { COPPER, Display, ICE, INK, Label, QUIET, SplitEditorialScene } from "../../engine/SplitEditorialScene";
import { VAPOR_FONT_FAMILY } from "../../engine/tokens";
import { beat, type Shot } from "./clock";
import archive from "./archive.json";

const files = archive.files;
const example = files.indexOf("AbcInequalityRationals.lean");
const list = [
  "abc", "Effective Roth", "Effective Mordell", "Vojta", "Effective Zilber–Pink",
  "Absolute shtuka", "Extended Riemann hypothesis", "Corollaries",
];

function Catalogue({ time, position, count }: { time: number; position: number; count: number }) {
  return <div style={{ width: 915, height: 740, overflow: "hidden", position: "relative",
    maskImage: "linear-gradient(transparent,#000 24%,#000 76%,transparent)" }}>
    <div style={{ transform: "translateY(" + (342 - 58 * position) + "px)" }}>
      {files.map((file, i) => {
        const amount = Math.max(0, 1 - Math.abs(i - position));
        return <div key={file} style={{
          height: 58, display: "flex", gap: 24, alignItems: "center", color: INK,
          opacity: .35 + .65 * amount, fontSize: 31, fontFamily: VAPOR_FONT_FAMILY,
        }}>
          <span style={{ color: ICE }}>{String(i + 1).padStart(2, "0")}</span>
          <span>{file}</span>
          <span style={{ color: COPPER, opacity: ease(time, beat("same") + .026 * i, .18) }}>
            {i < count ? "sorry" : ""}
          </span>
        </div>;
      })}
    </div>
  </div>;
}

export function Archive({ time }: Shot) {
  const pull = beat("files", "scroll") - .12;
  const sorry = beat("sorry");
  const all = beat("same") - .1;
  const end = beat("name") - .25;
  const focus = ease(time, pull, .83);
  const show = ease(time, sorry - .065, .25);
  const selected = Math.round(8 - 7 * ease(time, 0, pull));
  const count = Math.round(ease(time, all, 1.65) * files.length);
  const scroll = 5 + 30 * ease(time, all - .35, end - all + 1);
  return <>
    <Layer time={time} to={pull + .57} duration={.48}>
      <SplitEditorialScene art={<div style={{ transform: "translateX(-48px) scale(" + (.88 + .3 * focus) + ")" }}>
        <Folio files={files} time={time} selected={selected} open={.1 + .9 * ease(time, -.4, 3)} />
      </div>}>
        <Label>December 7, 2026</Label>
        <Display size={232}>{files.length} <i>files</i></Display>
        <Label size={31} color={COPPER}>{files[selected]}</Label>
      </SplitEditorialScene>
    </Layer>
    <Layer time={time} from={pull + .57} to={all} fadeOut={0}>
      <At x={960} y={218}><Label size={34}>{files[example]}</Label></At>
      <At x={960} y={410} scale={.93 + .07 * focus}>
        <div style={{ display: "flex", color: INK, fontFamily: VAPOR_FONT_FAMILY, fontSize: 67, fontVariantLigatures: "none" }}>
          <span style={{ color: ICE }}>theorem</span>
          <span style={{ whiteSpace: "pre" }}>{archive.theorem.slice(7, -5)}</span>
          <span style={{ color: COPPER, opacity: show }}>sorry</span>
        </div>
      </At>
      <svg width="1920" height="1080" fill="none">
        <path d="M150 487 H1770" stroke={QUIET} strokeOpacity=".32" />
        <path d="M1523 487 H1724" stroke={COPPER} strokeWidth="4" pathLength={1}
          strokeDasharray="1" strokeDashoffset={1 - ease(time, beat("word", "proof"), .58)} />
      </svg>
      <At x={960} y={680} opacity={show * (1 - ease(time, beat("lean") + .72, .38))}>
        <Display italic color={COPPER} size={192}>sorry</Display>
      </At>
      <At x={960} y={666} opacity={ease(time, beat("lean") + 1.1, .41)}>
        <Display size={96}>A placeholder for a proof</Display>
      </At>
    </Layer>
    <Layer time={time} from={all} to={end} fadeIn={0} fadeOut={.21}>
      <At x={416} y={476}>
        <Display size={180} color={INK}>{count}<i style={{ color: ICE }}>/{files.length}</i></Display>
        <Label size={35} color={COPPER}>proofs left open</Label>
      </At>
      <At x={1317} y={477}><Catalogue time={time} position={scroll} count={count} /></At>
    </Layer>
    <Layer time={time} from={end}>
      <At x={960} y={446}><Display size={159}>Statements <i style={{ color: COPPER }}>only</i></Display></At>
      <At x={960} y={602}><Label size={38}>statements_only.tar.gz</Label></At>
    </Layer>
  </>;
}

export function Six({ time, energy }: Shot) {
  const count = beat("findings");
  const locate = beat("gap", "six") - .8;
  const title = beat("title") - .2;
  const second = beat("lead", "openai");
  const question = beat("question") - .25;
  return <>
    <Layer time={time} to={title} duration={0}>
      <At x={135} y={459} align="left">
        <Label color={ICE}>December 7, 2026</Label>
        <div style={{ height: 38 }} />
        <Display size={118}>Levent Alpöge</Display>
        <Label color={QUIET} size={36}>Anthropic</Label>
        <div style={{ marginTop: 65, opacity: ease(time, beat("findings", "claude") - .6) }}>
          <Label color={INK}>With a colleague and Claude</Label>
        </div>
      </At>
      {list.map((name, i) => {
        const marked = i === 5;
        const focus = ease(time, locate - .3, .45);
        const y = 197 + i * 79;
        return <React.Fragment key={name}>
          <At x={959} y={y} align="left" opacity={ease(time, beat("date") + i * .22, .5) * (marked ? 1 : 1 - .55 * focus)}>
            <Label color={marked ? COPPER : ICE} size={32}>0{i + 1}</Label>
          </At>
          <At x={1052} y={y} align="left" opacity={ease(time, count - 4.84 + i * .55, .5) * (marked ? 1 : .93 - .6 * focus)}>
            {marked ? <Label color={COPPER} size={40}>{focus > .5 ? "No file in the archive" : "···············"}</Label>
              : <Display size={55}>{name}</Display>}
          </At>
        </React.Fragment>;
      })}
    </Layer>
    <Layer time={time} from={title} duration={0} keepCanvas>
      <SplitEditorialScene art={<Study id="filaments" time={time - title} energy={energy} />}>
        <Label color={COPPER}>{time < second ? "Item 6" : "December 12, 2026"}</Label>
        <div style={{ height: 302, position: "relative" }}>
          <Layer time={time} to={second}><Display size={148}>An absolute<br/><i>shtuka</i></Display></Layer>
          <Layer time={time} from={second}><Display size={148}>OpenAI<br/>on <i>abc</i></Display></Layer>
        </div>
        <div style={{ height: 96, position: "relative" }}>
          <Layer time={time} to={second}><Label size={36}>Proposed definition</Label></Layer>
          <Layer time={time} from={second} to={question}><Label size={38}>Five days later</Label></Layer>
          <Layer time={time} from={question}><Label size={40}>A shtuka here too?</Label></Layer>
        </div>
      </SplitEditorialScene>
    </Layer>
  </>;
}
