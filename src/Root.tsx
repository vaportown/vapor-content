import React from "react";
import { Composition } from "remotion";
import {
  OCEAN_SIM_FPS,
  OCEAN_SIM_FRAMES,
  OceanSimSpatial,
} from "./episodes/ocean-sim/OceanSimSpatial";
import {
  SYNTH101_FPS,
  SYNTH101_FRAMES,
  Synth101Spatial,
} from "./episodes/synth-101/Synth101Spatial";
import {
  DEFAULT_HOMEPAGE_OG_PROPS,
  OG_FPS,
  OG_HEIGHT,
  OG_LOOP_FRAMES,
  OG_WIDTH,
  OgSeascapeBanner,
  ogSeascapeSchema,
} from "./og/OgSeascapeBanner";
import {
  TLA101_FPS,
  TLA101_FRAMES,
  Tla101SpatialComposition,
} from "./episodes/tla101/Tla101Spatial";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="OgSeascape-1200x630"
        component={OgSeascapeBanner}
        schema={ogSeascapeSchema}
        defaultProps={DEFAULT_HOMEPAGE_OG_PROPS}
        durationInFrames={OG_LOOP_FRAMES}
        fps={OG_FPS}
        width={OG_WIDTH}
        height={OG_HEIGHT}
      />
      <Composition
        id="Synth101-DeepDive-16x9"
        component={Synth101Spatial}
        durationInFrames={SYNTH101_FRAMES}
        fps={SYNTH101_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="OceanSim-DeepDive-16x9"
        component={OceanSimSpatial}
        durationInFrames={OCEAN_SIM_FRAMES}
        fps={OCEAN_SIM_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="TLA-101-Comprehensive-16x9"
        component={Tla101SpatialComposition}
        durationInFrames={TLA101_FRAMES}
        fps={TLA101_FPS}
        width={1920}
        height={1080}
      />
    </>
  );
};
