import React from "react";
import { AbsoluteFill } from "remotion";
import { AsciiFluidBackdrop } from "../engine/AsciiFluidBackdrop";
import { VaporMark } from "../engine/brand";
import { useFilmFonts } from "../engine/fonts";
import { COPPER, DISPLAY, INK, Label } from "../engine/SplitEditorialScene";
import { Study } from "../engine/studies/Study";
import { Corona } from "../engine/studies/Corona";
import { coverText, type CoverEpisode } from "./catalog";

function Cover({ sky, art, children }: {
  sky: React.ReactNode;
  art?: React.ReactNode;
  children: React.ReactNode;
}) {
  useFilmFonts();
  return <AbsoluteFill style={{ background: "#071015", fontFamily: DISPLAY, color: INK, overflow: "hidden" }}>
    {sky}
    <AbsoluteFill style={{ background: "linear-gradient(90deg,#050d12e8,#060e14b8 30%,transparent 66%)" }} />
    {art}
    <div style={{ position: "absolute", display: "flex", alignItems: "center", gap: 8,
      left: 98, top: 60, fontSize: 63, letterSpacing: "-.045em", fontWeight: 530 }}>
      <VaporMark size={127} style={{ margin: "-20px -12px 0 -15px" }}/>Vapor
    </div>
    <div style={{ position: "absolute", left: 116, top: 228, height: 734, display: "flex",
      flexDirection: "column", justifyContent: "center", alignItems: "flex-start",
      letterSpacing: "-.033em", fontWeight: 410, fontSize: 166, lineHeight: 1.01 }}>
      {children}
    </div>
  </AbsoluteFill>;
}

function ShtukaCover() {
  const [question, action, subject, name] = coverText["absolute-shtuka"];
  return <Cover
    sky={<AsciiFluidBackdrop timeSec={2.6} seed={7} centre={[.84,.21]} zoom={.235}
      horizon={.68} dusk={.97} print={.76} waveMix={.52} intensity={.18}/>}
    art={<div style={{ position: "absolute", left: 844, top: -45, transform: "scale(.93)" }}>
      <Study id="filaments" time={3.15} energy={.69}/>
    </div>}>
    <div style={{fontSize:122,lineHeight:1}}>{question}<br/>{action}</div>
    <i style={{ fontSize:193,color:COPPER }}>{subject}</i>
    <span style={{fontSize:224}}>{name}</span>
  </Cover>;
}

function SunCover() {
  const [subject, action, on, water] = coverText["sun-path"];
  return <Cover sky={<AsciiFluidBackdrop timeSec={3.65} seed={23} centre={[.627,.222]}
    zoom={.205} horizon={.451} sun={[.852,.292]} sunPower={4.5} waveMix={.93} print={.026} dusk={.06}/>}>
    <div style={{ fontSize: 150 }}>{subject}<br/>{action}<br/>{on} <i>{water}</i></div>
  </Cover>;
}

function PerplexityCover() {
  const [start, subject, end] = coverText.perplexity;
  return <Cover
    sky={<AsciiFluidBackdrop timeSec={11.2} seed={92} centre={[.739,.16]} zoom={.38}
      horizon={.72} dusk={.96} print={.66} waveMix={.62} intensity={.27}/>}
    art={<div style={{position:"absolute",left:846,top:-11,transform:"scale(1.06)"}}>
      <Corona time={2.6} energy={.55}/>
    </div>}>
    <span style={{fontSize:96}}>{start}</span>
    <i style={{fontSize:201,color:COPPER}}>{subject}</i>
    <span style={{fontSize:167}}>{end}</span>
  </Cover>;
}

export const covers = {
  "absolute-shtuka": ShtukaCover,
  "sun-path": SunCover,
  perplexity: PerplexityCover,
} satisfies Record<CoverEpisode, React.FC>;
