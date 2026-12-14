import React, { useCallback, useRef } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { AsciiFluidBackdrop, type BackdropProps, type FluidPulseEvent } from "./AsciiFluidBackdrop";
import { editClock, type Cut } from "./edit";
import { fadeToBlack } from "./closing";
import { useFilmFonts } from "./fonts";
import { inspectLettering, layoutPrefix } from "./lettering";
import { TerminalCaptions } from "./TerminalCaptions";
import { timeAtFrame } from "./timing";

type FilmProps = { plate?: string; reviewType?: boolean };
export type Shot = FilmProps & { time: number; energy: number };
type Background = "paper" | Partial<BackdropProps>;
type Direction = {
  picture: React.FC<Shot>;
  keepCanvas?: boolean;
  background: Background | ((shot: Shot) => Background);
};
type Performance = {
  cut: Cut;
  music: { audioFile: string; totalFrames: number; frameEnergy: readonly number[]; fps: number };
  scenes: Record<string, Direction>;
  pulses?: readonly FluidPulseEvent[];
  // Retain picture canvases by default. Vector cuts may request a fresh tree.
  redraw?: boolean;
};

// Declare once at module scope. React keeps the GPU surfaces across adjacent
// shots. The one mixed track already includes the voice and listening gaps.
export function editorialFilm({ cut, music, scenes, pulses = [], redraw = false }: Performance): React.FC<FilmProps> {
  const { station } = editClock(cut);
  for (const { id } of cut.stations) {
    if (!Object.hasOwn(scenes, id)) throw new Error("Missing picture for station " + id);
  }
  if (music.totalFrames !== cut.totalFrames || music.frameEnergy.length !== cut.totalFrames || music.fps !== cut.fps) {
    throw new Error("Run npm run score for the updated performance.");
  }
  return function EditorialFilm({ plate, reviewType }) {
    const frame = useCurrentFrame();
    const stage = useRef<HTMLDivElement>(null);
    const inspect = useCallback(() => {
      const issues = stage.current && inspectLettering(stage.current);
      if (issues?.length) console.debug(layoutPrefix + JSON.stringify({ frame, issues }));
    }, [frame]);
    useFilmFonts(reviewType ? inspect : undefined);
    const time = timeAtFrame(frame, cut);
    const energy = music.frameEnergy[frame]!;
    const { picture: Picture, background, keepCanvas } = scenes[station(time).id]!;
    const grade = typeof background === "function" ? background({ time, energy }) : background;
    const skyTime = grade === "paper" ? time : grade.timeSec ?? time;
    const events = pulses.map(ev => ({ ...ev, triggerSec: ev.triggerSec + skyTime - time }));
    const fade = fadeToBlack(time, cut.totalDurationSec);
    return (
      <AbsoluteFill ref={stage} style={{ background: "#04090d", overflow: "hidden" }}>
        <Audio src={staticFile(music.audioFile)} />
        {grade !== "paper" && <AsciiFluidBackdrop timeSec={skyTime} waveMix={.64} intensity={.21}
          audioEnergy={energy} hold={.94} print={.83} pulses={events} {...grade}/>}
        {/* Repaint vector tiles on every seek. A retained DOM layer above
            a WebGL canvas can lose a whole tile when the caption changes. */}
        <Picture key={redraw && !keepCanvas ? frame : undefined} time={time} energy={energy} plate={plate} />
        <TerminalCaptions phrases={cut.phrases} timeSec={time} paper={grade === "paper"} />
        {fade > 0 && <AbsoluteFill style={{ background: "#04090d", opacity: fade }}/>}
      </AbsoluteFill>
    );
  };
}
