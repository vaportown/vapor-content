import React from "react";
import { Composition, Still } from "remotion";
import { StudyReel } from "./engine/studies/Study";
import { studyFps, studyLength } from "./engine/studies/catalog";
import { AtmosphereStudy } from "./engine/AtmosphereStudy";
import { coverId, type CoverEpisode, films, narrated, previews } from "./episodes/catalog";
import { covers } from "./episodes/Covers";
import sun from "./episodes/sun-path/narration.generated.json";
import perplexity from "./episodes/perplexity/narration.generated.json";
import shtuka from "./episodes/absolute-shtuka/narration.generated.json";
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
// Only load the selected film's cues and score. Between a retake and its
// rescore the other films and the studies must remain renderable.
const performances = {
  perplexity: {
    cut: perplexity,
    lazyComponent: () => import("./episodes/perplexity/Perplexity").then(m => ({ default: m.Perplexity })),
  },
  "absolute-shtuka": {
    cut: shtuka,
    lazyComponent: () => import("./episodes/absolute-shtuka/AbsoluteShtukaSpatial")
      .then(m => ({ default: m.AbsoluteShtukaSpatial })),
  },
  "sun-path": {
    cut: sun,
    lazyComponent: () => import("./episodes/sun-path/SunPath").then(m => ({ default: m.SunPath })),
  },
} satisfies Record<keyof typeof films, {
  cut: { fps: number; totalFrames: number };
  lazyComponent: () => Promise<{ default: React.FC }>;
}>;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {(Object.keys(films) as (keyof typeof films)[]).map(episode => {
        const { cut, lazyComponent } = performances[episode];
        return <Composition key={episode} id={films[episode]} lazyComponent={lazyComponent}
          durationInFrames={cut.totalFrames} fps={cut.fps} width={1920} height={1080} />;
      })}
      {(Object.keys(covers) as CoverEpisode[]).map(episode =>
        <Still key={coverId(episode)} id={coverId(episode)} component={covers[episode]} width={1920} height={1080}/>
      )}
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
