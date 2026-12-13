import React from "react";
import { Composition } from "remotion";
import { StudyReel } from "./engine/studies/Study";
import { studyFps, studyLength } from "./engine/studies/catalog";
import { AtmosphereStudy } from "./engine/AtmosphereStudy";
import { films, narrated, previews } from "./episodes/catalog";
import { SUN_FPS, SUN_FRAMES, SunPath } from "./episodes/sun-path/SunPath";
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
import {
  ABSOLUTE_SHTUKA_FPS,
  ABSOLUTE_SHTUKA_FRAMES,
  AbsoluteShtukaSpatial,
} from "./episodes/absolute-shtuka/AbsoluteShtukaSpatial";

const performances = {
  "absolute-shtuka": { component: AbsoluteShtukaSpatial, fps: ABSOLUTE_SHTUKA_FPS, frames: ABSOLUTE_SHTUKA_FRAMES },
  "sun-path": { component: SunPath, fps: SUN_FPS, frames: SUN_FRAMES },
} satisfies Record<keyof typeof films, { component: React.FC; fps: number; frames: number }>;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {(Object.keys(films) as (keyof typeof films)[]).map(episode => {
        const { component, fps, frames } = performances[episode];
        return <Composition key={episode} id={films[episode]} component={component}
          durationInFrames={frames} fps={fps} width={1920} height={1080} />;
      })}
      <Composition id={previews.studies} component={StudyReel} defaultProps={{transparent: false}}
        durationInFrames={studyLength} fps={studyFps} width={1920} height={1080} />
      <Composition
        id={previews.atmosphere}
        component={AtmosphereStudy}
        durationInFrames={420}
        fps={30}
        width={1920}
        height={1080}
      />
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
        id={narrated["synth-101"]}
        component={Synth101Spatial}
        durationInFrames={SYNTH101_FRAMES}
        fps={SYNTH101_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id={narrated["ocean-sim"]}
        component={OceanSimSpatial}
        durationInFrames={OCEAN_SIM_FRAMES}
        fps={OCEAN_SIM_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id={narrated.tla101}
        component={Tla101SpatialComposition}
        durationInFrames={TLA101_FRAMES}
        fps={TLA101_FPS}
        width={1920}
        height={1080}
      />
    </>
  );
};
