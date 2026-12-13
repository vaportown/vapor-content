import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { AsciiFluidBackdrop } from "../AsciiFluidBackdrop";
import { DepthAsciiStage } from "../DepthAsciiStage";
import { ease } from "../edit";
import { Filaments } from "../Filaments";
import { useFilmFonts } from "../fonts";
import { armillary } from "./armillary";
import { ringSize } from "./rings";
import { Corona } from "./Corona";
import { studyFps, studyShots, type StudyId } from "./catalog";
import { Glints } from "./Glints";
import { Jelly } from "./Jelly";
import { SeaFan } from "./SeaFan";
import { Signature } from "./Signature";

type Shot = { time: number; energy?: number; transparent?: boolean };

// Figures fit the artwork slot in SplitEditorialScene. Fields fill the
// composition. All times are local seconds, including after a backward seek.
const library = {
  corona: Corona,
  filaments: Filaments,
  "sea-fan": SeaFan,
  jelly: Jelly,
  glitter: Glints,
  signature: Signature,
  armillary: ({ time, transparent }) => <DepthAsciiStage width={ringSize} height={ringSize} timeSec={time} sourceAlpha={transparent}
    mode="photo-ascii-blend" blend={.87} depthScale={.012} cellPx={4.8} relief={armillary}/>,
  "sun-path": ({ time, energy }) => <AsciiFluidBackdrop timeSec={time} audioEnergy={energy}
    seed={23} centre={[.323, .245]} zoom={.207} horizon={.485} print={.023}
    sun={[.65, .286]} sunPower={4.32} waveMix={.87 * ease(time, .95, 1.87)}/>,
  cloudbank: ({ time, energy }) => <AsciiFluidBackdrop timeSec={time} audioEnergy={energy}
    seed={1} centre={[.466 + .005 * time,.411]} horizon={.813} zoom={.424} waveMix={.51}
    dusk={.04} print={.034}/>,
  "night-tide": ({ time, energy }) => <AsciiFluidBackdrop timeSec={time} audioEnergy={energy}
    seed={7} centre={[.52,.326]} zoom={.242} horizon={.539} dusk={.97} print={.83}
    waveMix={.53} cellPx={8.8} pulses={[
      { x: .59, y: .775, triggerSec: .55, color: [1,.55,.19] },
      { x: .33, y: .79, triggerSec: 2.83, color: [.43,.88,1] },
    ]}/>,
} satisfies Record<StudyId, React.FC<Shot>>;

export function Study({ id, time, energy = 0, transparent = false }: Shot & { id: StudyId }) {
  const Picture = library[id];
  return <Picture time={time} energy={energy} transparent={transparent}/>;
}

// The catalogue and the reel both photograph the episode components at
// their native size. Only the gallery supplies a ground for cutout figures.
export function StudyReel({ transparent = false }: { transparent?: boolean }) {
  useFilmFonts();
  const frame = useCurrentFrame();
  const entry = studyShots.find(s => s.start <= frame && frame < s.end)!;
  const time = (frame - entry.start) / studyFps;
  return <AbsoluteFill style={{
    background: transparent ? "transparent" : "radial-gradient(ellipse at 50% 50%, #0c1c23, #040b10 81%)",
    display: "grid", placeItems: "center", overflow: "hidden",
  }}>
    <Study id={entry.id} time={time} transparent={transparent}/>
  </AbsoluteFill>;
}
