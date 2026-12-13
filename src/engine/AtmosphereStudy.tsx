import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { AsciiFluidBackdrop, type FluidPulseEvent } from "./AsciiFluidBackdrop";
import { ease } from "./edit";

const drops: FluidPulseEvent[] = [
  { x: .62, y: .85, triggerSec: 1.8, color: [1, .62, .25] },
  { x: .29, y: .845, triggerSec: 5.3, color: [.5, .93, 1] },
  { x: .48, y: .83, triggerSec: 9.2, color: [.46, .95, .9] },
];

export function AtmosphereStudy() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const mix = ease(t, 4, 7);
  return <AsciiFluidBackdrop timeSec={t} seed={1}
    centre={[.439 + t * .0037, .357]} zoom={.336 + .019 * mix} horizon={.645}
    dusk={mix} print={.01 + mix * .5} waveMix={.5} pulses={drops}/>;
}
