import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CodeBlock } from "../../engine/CodeBlock";
import {
  EditorialTimeline,
  type TimelineMilestone,
} from "../../engine/EditorialCard";
import {
  LivingDotField,
  type DotPulseEvent,
} from "../../engine/LivingDotField";
import {
  MOOD_COLORS,
  computeSpatialCamera,
  type SpatialStationSpec,
} from "../../engine/SpatialCamera";
import { TemporalCaptions } from "../../engine/TemporalCaptions";
import { VaporMark } from "../../engine/brand";
import { useVaporFonts } from "../../engine/fonts";
import {
  getStationStart,
  getWordTime,
  type NarrationManifest,
} from "../../engine/timing";
import {
  VAPOR_COLORS,
  VAPOR_FONT_FAMILY,
  VAPOR_SPRINGS,
} from "../../engine/tokens";
import {
  AdsrEnvelopeLab,
  FmSynthesisLab,
  LiveSpectrogramView,
  SubtractiveFilterLab,
  SynthHookVisualizer,
  SynthRecap,
  SynthRoadmap,
  WaveformsHarmonicsLab,
} from "./SynthVisuals";
import rawNarration from "./narration.generated.json";

const STAGE_W = 1920;
const STAGE_H = 1080;
const SYNTH_CYAN = "#38bdf8";
const SYNTH_VIOLET = "#a78bfa";

const NARRATION = rawNarration as unknown as NarrationManifest;
export const SYNTH101_FPS = NARRATION.fps;
export const SYNTH101_FRAMES = NARRATION.totalFrames;

const STATIONS: readonly SpatialStationSpec[] = [
  { id: "hook", x: 0, y: 0, mood: MOOD_COLORS.ocean },
  { id: "roadmap", x: 2350, y: 0, mood: MOOD_COLORS.accent },
  { id: "history", x: 4700, y: 0, mood: MOOD_COLORS.amberSun },
  { id: "waveforms", x: 7050, y: 0, mood: MOOD_COLORS.ocean },
  { id: "subtractive", x: 7050, y: 1400, mood: MOOD_COLORS.warn },
  { id: "envelopes", x: 4700, y: 1400, mood: MOOD_COLORS.accent },
  { id: "fm_synthesis", x: 2350, y: 1400, mood: MOOD_COLORS.ocean },
  { id: "dsp_code", x: 0, y: 1400, mood: MOOD_COLORS.ok },
  { id: "live_track", x: 0, y: 2800, mood: MOOD_COLORS.ok },
  { id: "recap", x: 2350, y: 2800, mood: MOOD_COLORS.ocean },
  { id: "outro", x: 4700, y: 2800, mood: MOOD_COLORS.ivory },
];

type StationId =
  | "hook"
  | "roadmap"
  | "history"
  | "waveforms"
  | "subtractive"
  | "envelopes"
  | "fm_synthesis"
  | "dsp_code"
  | "live_track"
  | "recap"
  | "outro";

const BY_ID: Record<StationId, SpatialStationSpec> = {
  hook: STATIONS[0]!,
  roadmap: STATIONS[1]!,
  history: STATIONS[2]!,
  waveforms: STATIONS[3]!,
  subtractive: STATIONS[4]!,
  envelopes: STATIONS[5]!,
  fm_synthesis: STATIONS[6]!,
  dsp_code: STATIONS[7]!,
  live_track: STATIONS[8]!,
  recap: STATIONS[9]!,
  outro: STATIONS[10]!,
};

const VAPOR_MUSIC_DSP_LINES = [
  "// vapor-music/dsp — zero-dependency anti-aliased synthesis",
  "function blep(phase, step) {",
  "  if (phase < step) { const t = phase / step; return t + t - t * t - 1; }",
  "  if (phase > 1 - step) { const t = (phase - 1) / step; return t * t + t + t + 1; }",
  "  return 0;",
  "}",
  "export const sawWave = (phase, step) => 2 * phase - 1 - blep(phase, step);",
  "",
  "// Zero-delay trapezoidal state-variable filter (stable under sweeps)",
  "export function svf(rate) {",
  "  let g = 0, k = 1, a1 = 0, a2 = 0, a3 = 0, ic1 = 0, ic2 = 0;",
  "  return { set(hz, res) { g = Math.tan(Math.PI * hz / rate); k = 2 - 1.96 * res;",
  "    a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; },",
  "    run(x) { const v3 = x - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3;",
  "      ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2; return v2; } };",
  "}",
  "",
  "import { render, oscilloscope, harmonics, svfResponse } from 'vapor-music';",
  "const mix = render('v19.Demo/tempo=120/key=D.dor/bass:contour/keys:dx/pad:warm');",
] as const;

const OutroStation: React.FC<{ timeSec: number; fps: number }> = ({
  timeSec,
  fps,
}) => {
  const stStart = getStationStart(NARRATION, "outro");
  const enter = spring({
    frame: Math.max(0, (timeSec - (stStart - 0.1)) * fps),
    fps,
    config: VAPOR_SPRINGS.calm,
  });

  // Gentle harmonic sine wave accent under vapor.town/tutorials
  const pts: string[] = [];
  for (let i = 0; i <= 90; i++) {
    const u = i / 90;
    const x = u * 640;
    const y =
      22 -
      Math.sin(u * Math.PI * 6 - timeSec * 2.4) *
        Math.sin(u * Math.PI) *
        16;
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 28,
        opacity: enter,
        transform: `translateY(${(1 - enter) * 24}px)`,
      }}
    >
      <VaporMark size={112} color={VAPOR_COLORS.accent} />
      <div
        style={{
          fontSize: 44,
          fontWeight: 700,
          letterSpacing: "-0.03em",
          color: VAPOR_COLORS.inkLight,
        }}
      >
        vapor.town/blog/electronic-music-synthesis
      </div>
      <div style={{ fontSize: 22, color: VAPOR_COLORS.inkLightMuted }}>
        Interactive synthesis labs powered by <strong style={{ color: SYNTH_CYAN }}>vapor-music</strong>
      </div>
      <svg width={640} height={44} viewBox="0 0 640 44">
        <path d={pts.join(" ")} fill="none" stroke={SYNTH_CYAN} strokeWidth={3} opacity={0.85} />
      </svg>
    </div>
  );
};

export const Synth101Spatial: React.FC = () => {
  useVaporFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeSec = frame / fps;

  const { camX, camY, zoom, moodColor, focalWorld } = computeSpatialCamera(
    NARRATION,
    STATIONS,
    timeSec,
    fps,
    STAGE_W,
    STAGE_H,
  );

  const roadmapStart = getStationStart(NARRATION, "roadmap");
  const histStart = getStationStart(NARRATION, "history");
  const wavesStart = getStationStart(NARRATION, "waveforms");
  const subStart = getStationStart(NARRATION, "subtractive");
  const envStart = getStationStart(NARRATION, "envelopes");
  const fmStart = getStationStart(NARRATION, "fm_synthesis");
  const codeStart = getStationStart(NARRATION, "dsp_code");
  const trackStart = getStationStart(NARRATION, "live_track");
  const recapStart = getStationStart(NARRATION, "recap");

  const pulses = useMemo<DotPulseEvent[]>(
    () => [
      {
        triggerSec: getWordTime(NARRATION, "hook", "sound", 1.8),
        x: BY_ID.hook.x + STAGE_W * 0.5,
        y: BY_ID.hook.y + STAGE_H * 0.55,
        color: MOOD_COLORS.ocean,
        strength: 1.0,
      },
      {
        triggerSec: getWordTime(NARRATION, "subtractive", "resonance", subStart + 12.0),
        x: BY_ID.subtractive.x + STAGE_W * 0.5,
        y: BY_ID.subtractive.y + STAGE_H * 0.55,
        color: MOOD_COLORS.warn,
        strength: 1.05,
      },
      {
        triggerSec: getWordTime(NARRATION, "fm_synthesis", "sidebands", fmStart + 8.0),
        x: BY_ID.fm_synthesis.x + STAGE_W * 0.5,
        y: BY_ID.fm_synthesis.y + STAGE_H * 0.55,
        color: MOOD_COLORS.accent,
        strength: 1.1,
      },
      {
        triggerSec: getWordTime(NARRATION, "live_track", "spectrogram", trackStart + 8.0),
        x: BY_ID.live_track.x + STAGE_W * 0.5,
        y: BY_ID.live_track.y + STAGE_H * 0.55,
        color: MOOD_COLORS.ok,
        strength: 1.15,
      },
    ],
    [subStart, fmStart, trackStart],
  );

  const historyMilestones = useMemo<TimelineMilestone[]>(
    () => [
      {
        year: "1822",
        title: "Joseph Fourier",
        detail: "Proved every repeating waveform can be decomposed into pure sine harmonics.",
        color: SYNTH_CYAN,
        image: "media/synth-101/fourier.jpg",
        objectPosition: "50% 24%",
        startSec: histStart + 0.4,
      },
      {
        year: "1964",
        title: "Robert Moog",
        detail: "Paired voltage-controlled oscillators with the iconic 24 dB/oct resonant ladder filter.",
        color: VAPOR_COLORS.warn,
        image: "media/synth-101/moog.jpg",
        objectPosition: "35% 24%",
        startSec: getWordTime(NARRATION, "history", "1964", histStart + 9.0),
      },
      {
        year: "1973",
        title: "John Chowning",
        detail: "Discovered FM synthesis at Stanford—powering digital bells and iconic electric pianos.",
        color: SYNTH_VIOLET,
        image: "media/synth-101/chowning.jpg",
        objectPosition: "50% 24%",
        startSec: getWordTime(NARRATION, "history", "1973", histStart + 18.0),
      },
      {
        year: "Today",
        title: "Browser DSP (vapor-music)",
        detail: "Analog topologies and FM engines running live in zero-dependency JavaScript.",
        color: VAPOR_COLORS.ok,
        image: "media/synth-101/modular.jpg",
        objectPosition: "50% 50%",
        startSec: getWordTime(NARRATION, "history", "today", histStart + 28.0),
      },
    ],
    [histStart],
  );

  // Code spotlighting synced to narration
  const tCodeSaw = getWordTime(NARRATION, "dsp_code", "sawwave", codeStart + 5.0);
  const tCodeSvf = getWordTime(NARRATION, "dsp_code", "svf", codeStart + 13.0);
  const tCodeRender = getWordTime(NARRATION, "dsp_code", "render", codeStart + 21.0);

  let codeHighlight: readonly [number, number] | undefined = [1, 1];
  let codeColor: string = VAPOR_COLORS.ok;
  if (timeSec >= tCodeRender - 0.25) {
    codeHighlight = [18, 19];
    codeColor = VAPOR_COLORS.ok;
  } else if (timeSec >= tCodeSvf - 0.25) {
    codeHighlight = [9, 16];
    codeColor = VAPOR_COLORS.warn;
  } else if (timeSec >= tCodeSaw - 0.25) {
    codeHighlight = [2, 7];
    codeColor = SYNTH_CYAN;
  }

  const worldStyle: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    transformOrigin: `${STAGE_W / 2}px ${STAGE_H / 2}px`,
    transform: `scale(${zoom}) translate3d(${-camX}px, ${-camY}px, 0)`,
    willChange: "transform",
  };

  const stationShell = (id: StationId): React.CSSProperties => ({
    position: "absolute",
    left: BY_ID[id].x,
    top: BY_ID[id].y,
    width: STAGE_W,
    height: STAGE_H,
    paddingTop: 158,
    paddingBottom: 34,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxSizing: "border-box",
  });

  const sfxCues = useMemo(
    () =>
      STATIONS.slice(1).map((st, idx) => ({
        id: st.id,
        frame: Math.max(1, Math.round(getStationStart(NARRATION, st.id) * fps)),
        file:
          st.id === "outro"
            ? "audio/outro.wav"
            : idx % 2 === 0
              ? "audio/beat.wav"
              : "audio/tick.wav",
      })),
    [fps],
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: VAPOR_COLORS.black,
        fontFamily: VAPOR_FONT_FAMILY,
        color: VAPOR_COLORS.inkLight,
        overflow: "hidden",
      }}
    >
      {/* Master authentic British narration */}
      <Audio src={staticFile(NARRATION.audioFile)} volume={0.98} />

      {/* REAL vapor-music synthesized audio examples ducked cleanly beneath narration! */}
      <Sequence from={0} durationInFrames={Math.round(Math.min(21, roadmapStart) * fps)}>
        <Audio src={staticFile("audio/synth-101-hook.wav")} volume={0.22} />
      </Sequence>
      <Sequence from={Math.round((wavesStart + 3.0) * fps)} durationInFrames={Math.round(6.0 * fps)}>
        <Audio src={staticFile("audio/synth-101-waveforms.wav")} volume={0.14} />
      </Sequence>
      <Sequence from={Math.round((subStart + 3.5) * fps)} durationInFrames={Math.round(6.0 * fps)}>
        <Audio src={staticFile("audio/synth-101-filter.wav")} volume={0.16} />
      </Sequence>
      <Sequence from={Math.round((fmStart + 3.0) * fps)} durationInFrames={Math.round(6.0 * fps)}>
        <Audio src={staticFile("audio/synth-101-fm.wav")} volume={0.16} />
      </Sequence>
      <Sequence from={Math.round(trackStart * fps)} durationInFrames={Math.round(15.5 * fps)}>
        <Audio src={staticFile("audio/synth-101-fullmix.wav")} volume={0.24} />
      </Sequence>

      {/* Subtle tactile camera-pan transition SFX */}
      {sfxCues.map((c) => (
        <Sequence key={c.id} from={c.frame} durationInFrames={45}>
          <Audio src={staticFile(c.file)} volume={0.12} />
        </Sequence>
      ))}

      {/* Living micro-LED GLSL dot matrix backdrop */}
      <LivingDotField
        width={STAGE_W}
        height={STAGE_H}
        camX={camX}
        camY={camY}
        zoom={zoom}
        timeSec={timeSec}
        moodColor={moodColor}
        focalWorld={focalWorld}
        pulses={pulses}
      />

      {/* Spatial Canvas World */}
      <div style={worldStyle}>
        <div style={stationShell("hook")}>
          <SynthHookVisualizer
            timeSec={timeSec}
            fps={fps}
            tAcid={getWordTime(NARRATION, "hook", "acid", 5.0)}
            tFm={getWordTime(NARRATION, "hook", "keys", 9.8)}
            tGroove={getWordTime(NARRATION, "hook", "grooves", 14.4)}
          />
        </div>

        <div style={stationShell("roadmap")}>
          <SynthRoadmap
            timeSec={timeSec}
            fps={fps}
            startSec={roadmapStart}
            tAct1={getWordTime(NARRATION, "roadmap", "first,", roadmapStart + 5.5)}
            tAct2={getWordTime(NARRATION, "roadmap", "second,", roadmapStart + 13.0)}
            tAct3={getWordTime(NARRATION, "roadmap", "third,", roadmapStart + 21.0)}
            tAct4={getWordTime(NARRATION, "roadmap", "finally,", roadmapStart + 29.0)}
          />
        </div>

        <div style={stationShell("history")}>
          <EditorialTimeline
            milestones={historyMilestones}
            timeSec={timeSec}
            fps={fps}
            width={1760}
          />
        </div>

        <div style={stationShell("waveforms")}>
          <WaveformsHarmonicsLab
            timeSec={timeSec}
            fps={fps}
            startSec={wavesStart}
            tSine={getWordTime(NARRATION, "waveforms", "sine", wavesStart + 6.0)}
            tSquare={getWordTime(NARRATION, "waveforms", "square", wavesStart + 14.0)}
            tSaw={getWordTime(NARRATION, "waveforms", "sawtooth", wavesStart + 21.0)}
          />
        </div>

        <div style={stationShell("subtractive")}>
          <SubtractiveFilterLab
            timeSec={timeSec}
            fps={fps}
            startSec={subStart}
            tCutoff={getWordTime(NARRATION, "subtractive", "cutoff", subStart + 8.0)}
            tRes={getWordTime(NARRATION, "subtractive", "resonance", subStart + 15.0)}
          />
        </div>

        <div style={stationShell("envelopes")}>
          <AdsrEnvelopeLab
            timeSec={timeSec}
            fps={fps}
            startSec={envStart}
            tFilterEnv={getWordTime(NARRATION, "envelopes", "cutoff", envStart + 15.0)}
          />
        </div>

        <div style={stationShell("fm_synthesis")}>
          <FmSynthesisLab
            timeSec={timeSec}
            fps={fps}
            startSec={fmStart}
            tIndex={getWordTime(NARRATION, "fm_synthesis", "index", fmStart + 7.5)}
            tRatios={getWordTime(NARRATION, "fm_synthesis", "ratios", fmStart + 14.5)}
          />
        </div>

        <div style={stationShell("dsp_code")}>
          <CodeBlock
            title="vapor-music/audio/dsp.mjs"
            language="ts"
            lines={VAPOR_MUSIC_DSP_LINES}
            focusRange={codeHighlight}
            focusColor={codeColor}
            fontSize={22}
            width={1740}
          />
        </div>

        <div style={stationShell("live_track")}>
          <LiveSpectrogramView
            timeSec={timeSec}
            fps={fps}
            startSec={trackStart}
          />
        </div>

        <div style={stationShell("recap")}>
          <SynthRecap
            timeSec={timeSec}
            fps={fps}
            startSec={recapStart}
            tStep1={getWordTime(NARRATION, "recap", "oscillators", recapStart + 4.5)}
            tStep2={getWordTime(NARRATION, "recap", "filters", recapStart + 10.5)}
            tStep3={getWordTime(NARRATION, "recap", "adsr", recapStart + 16.0)}
            tStep4={getWordTime(NARRATION, "recap", "javascript", recapStart + 22.0)}
          />
        </div>

        <div style={stationShell("outro")}>
          <OutroStation timeSec={timeSec} fps={fps} />
        </div>
      </div>

      {/* Top-Anchored Temporal Focus Ribbon Captions */}
      <TemporalCaptions phrases={NARRATION.phrases} />
    </AbsoluteFill>
  );
};
