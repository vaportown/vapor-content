import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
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
import { LiveOceanShader } from "./LiveOceanShader";
import {
  GpuPipelineDiagram,
  LearningRoadmap,
  OptimizationPanel,
  PipelineRecap,
  WaterOpticsDiagram,
  WavePhysicsDiagram,
} from "./OceanDiagrams";
import rawNarration from "./narration.generated.json";

const STAGE_W = 1920;
const STAGE_H = 1080;
const OCEAN_CYAN = "#38bdf8";
const OCEAN_TEAL = "#2dd4bf";

const NARRATION = rawNarration as unknown as NarrationManifest;
export const OCEAN_SIM_FPS = NARRATION.fps;
export const OCEAN_SIM_FRAMES = NARRATION.totalFrames;

const STATIONS: readonly SpatialStationSpec[] = [
  { id: "hook", x: 0, y: 0, mood: MOOD_COLORS.ocean },
  { id: "roadmap", x: 2350, y: 0, mood: MOOD_COLORS.accent },
  { id: "history", x: 4700, y: 0, mood: MOOD_COLORS.amberSun },
  { id: "waves", x: 7050, y: 0, mood: MOOD_COLORS.ocean },
  { id: "gpu_pipeline", x: 7050, y: 1400, mood: MOOD_COLORS.accent },
  { id: "live_shader", x: 4700, y: 1400, mood: MOOD_COLORS.ocean },
  { id: "glsl_code", x: 2350, y: 1400, mood: MOOD_COLORS.ok },
  { id: "optics", x: 0, y: 1400, mood: MOOD_COLORS.amberSun },
  { id: "optimizations", x: 0, y: 2800, mood: MOOD_COLORS.ok },
  { id: "recap", x: 2350, y: 2800, mood: MOOD_COLORS.ocean },
  { id: "outro", x: 4700, y: 2800, mood: MOOD_COLORS.ivory },
];

type StationId =
  | "hook"
  | "roadmap"
  | "history"
  | "waves"
  | "gpu_pipeline"
  | "live_shader"
  | "glsl_code"
  | "optics"
  | "optimizations"
  | "recap"
  | "outro";

const BY_ID: Record<StationId, SpatialStationSpec> = {
  hook: STATIONS[0]!,
  roadmap: STATIONS[1]!,
  history: STATIONS[2]!,
  waves: STATIONS[3]!,
  gpu_pipeline: STATIONS[4]!,
  live_shader: STATIONS[5]!,
  glsl_code: STATIONS[6]!,
  optics: STATIONS[7]!,
  optimizations: STATIONS[8]!,
  recap: STATIONS[9]!,
  outro: STATIONS[10]!,
};

const VAPOR_OCEAN_GLSL_LINES = [
  "// packages/mockups/src/webgl/water-foundation.ts + ocean-deck.ts",
  "float oceanWaveHeight(vec2 xz, float t, float detailAtten, vec2 wDir) {",
  "  float p1 = dot(xz, wDir) * 0.095 - t * 0.88;",
  "  float h  = pow(0.5 + 0.5 * sin(p1 + 0.52 * sin(p1 * 0.72)), 1.65);",
  "  if (detailAtten > 0.02) {  // Dynamic branch skips distant fBm",
  "    h += (fbm2(xz * 0.21 + warp) - 0.5) * 0.48 * detailAtten;",
  "  }",
  "  return h;",
  "}",
  "",
  "float eps = mix(0.28, 2.6, smoothstep(48.0, 640.0, dist));",
  "float hC = oceanWaveHeight(p.xz, t, detailAtten, wDir);",
  "float hX = oceanWaveHeight(p.xz + vec2(eps, 0.0), t, detailAtten, wDir);",
  "float hZ = oceanWaveHeight(p.xz + vec2(0.0, eps), t, detailAtten, wDir);",
  "vec3  N  = normalize(vec3(hC - hX, eps * 0.86, hC - hZ));",
  "",
  "float fres = roughSeaFresnel(max(dot(N, V), 0.0), sigma);",
  "float glit = coxMunkGlitterLobe(N, normalize(V + sunDir), sigma2);",
  "vec3  col  = acesFilm(mix(deepWater + sssGlow, skyRefl, fres) + glit);",
] as const;

// Helper for smooth piecewise keyframe interpolation across sizzle reel regimes
function sizzleInterp(t: number, times: readonly number[], vals: readonly number[]): number {
  return interpolate(t, [...times], [...vals], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
}

// ─── Station 1: Hook — Full Diurnal & Weather Live Ocean Sizzle Reel ───────
const HookStation: React.FC<{
  timeSec: number;
  fps: number;
  visible: boolean;
}> = ({ timeSec, fps, visible }) => {
  const tMidday = getWordTime(NARRATION, "hook", "midday", 5.2);
  const tStorm = getWordTime(NARRATION, "hook", "storms", 8.2);
  const tNight = getWordTime(NARRATION, "hook", "midnight", 10.6);
  const tEnd = getStationStart(NARRATION, "roadmap");

  const enter = spring({
    frame: Math.max(0, timeSec * fps),
    fps,
    config: VAPOR_SPRINGS.calm,
  });

  // Strictly monotonic 4-regime sizzle reel timeline synced to narration:
  //   0.0 -> tMidday : Golden Hour Sunset
  //   tMidday -> tStorm : Crisp Midday Trade Winds & Cumulus
  //   tStorm -> tNight : Storm Squall + Live Rain Rings + Whitecaps
  //   tNight -> 13.6s : Starry Moonlit Bioluminescent Midnight
  //   14.4s -> tEnd : Radiant Golden Hour Finale
  const t1 = Math.max(1.2, tMidday - 0.45);
  const t2 = t1 + 0.55;
  const t3 = Math.max(t2 + 0.4, tStorm - 0.45);
  const t4 = t3 + 0.55;
  const t5 = Math.max(t4 + 0.4, tNight - 0.45);
  const t6 = t5 + 0.55;
  const t7 = Math.max(t6 + 3.2, Math.min(tEnd - 6.5, 13.4));
  const t8 = t7 + 1.4;
  const kTimes = [0.0, t1, t2, t3, t4, t5, t6, t7, t8];

  const sunElev = sizzleInterp(timeSec, kTimes, [
    0.068, 0.068, 0.41, 0.41, 0.14, 0.14, -0.22, -0.22, 0.072,
  ]);
  const cloudCover = sizzleInterp(timeSec, kTimes, [
    0.36, 0.36, 0.44, 0.44, 0.94, 0.94, 0.24, 0.24, 0.38,
  ]);
  const wind = sizzleInterp(timeSec, kTimes, [
    0.92, 0.92, 1.05, 1.05, 1.66, 1.66, 1.02, 1.02, 0.96,
  ]);
  const rain = sizzleInterp(timeSec, kTimes, [
    0.0, 0.0, 0.0, 0.0, 1.0, 1.0, 0.0, 0.0, 0.0,
  ]);
  const storm = sizzleInterp(timeSec, kTimes, [
    0.0, 0.0, 0.0, 0.0, 0.92, 0.92, 0.0, 0.0, 0.0,
  ]);
  const bio = sizzleInterp(timeSec, kTimes, [
    0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 1.0, 0.0,
  ]);

  const activeRegime =
    timeSec >= t7 + 0.6
      ? 0
      : timeSec >= t5 + 0.2
        ? 3
        : timeSec >= t3 + 0.2
          ? 2
          : timeSec >= t1 + 0.2
            ? 1
            : 0;

  const regimes = [
    {
      name: "Golden Hour",
      hud: "GOLDEN HOUR  ·  18:10  ·  LOW SUN + SSS GLOW",
      color: VAPOR_COLORS.accent,
    },
    {
      name: "Midday Trade Winds",
      hud: "MIDDAY PACIFIC  ·  12:30  ·  CERULEAN SKY + CUMULUS",
      color: OCEAN_CYAN,
    },
    {
      name: "Storm Squall + Rain",
      hud: "STORM SQUALL  ·  16:40  ·  OVERCAST + RAIN RINGS",
      color: VAPOR_COLORS.warn,
    },
    {
      name: "Bioluminescent Night",
      hud: "MIDNIGHT  ·  00:45  ·  MOONLIGHT + BIOLUMINESCENCE",
      color: OCEAN_TEAL,
    },
  ];

  const cur = regimes[activeRegime]!;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 18,
        opacity: enter,
      }}
    >
      {visible ? (
        <LiveOceanShader
          width={1760}
          height={700}
          timeSec={timeSec * 1.05 + 1.8}
          passMode={4.0}
          sunElevation={sunElev}
          windStrength={wind}
          cloudCover={cloudCover}
          rain={rain}
          storm={storm}
          bioluminescence={bio}
          borderColor={cur.color}
          label={cur.hud}
        />
      ) : (
        <div
          style={{
            width: 1760,
            height: 700,
            borderRadius: 18,
            background: "#10141a",
          }}
        />
      )}

      {/* Clean 4-regime sizzle reel indicator bar */}
      <div
        style={{
          width: 1760,
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: 20,
        }}
      >
        {regimes.map((r, idx) => {
          const isCur = idx === activeRegime;
          return (
            <div
              key={r.name}
              style={{
                borderRadius: 13,
                background: "#151515",
                border: `2px solid ${isCur ? r.color : "rgba(242,242,240,0.12)"}`,
                padding: "14px 20px",
                opacity: isCur ? 1 : 0.44,
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <span
                style={{
                  width: 11,
                  height: 11,
                  borderRadius: "50%",
                  background: r.color,
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  color: isCur ? VAPOR_COLORS.inkLight : VAPOR_COLORS.inkLightMuted,
                }}
              >
                {r.name}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── Station 6: Live Shader Diagnostic Pass Breakdown ──────────────────────
const LiveShaderStation: React.FC<{
  timeSec: number;
  fps: number;
  visible: boolean;
}> = ({ timeSec, fps, visible }) => {
  const stStart = getStationStart(NARRATION, "live_shader");
  const tPass1 = getWordTime(NARRATION, "live_shader", "height", stStart + 5.5);
  const tPass2 = getWordTime(NARRATION, "live_shader", "finite", stStart + 11.5);
  const tPass3 = getWordTime(NARRATION, "live_shader", "fresnel", stStart + 17.5);
  const tPass4 = getWordTime(NARRATION, "live_shader", "aces", stStart + 22.0);

  const enter = spring({
    frame: Math.max(0, (timeSec - (stStart - 0.1)) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });

  // Smoothly ramp passMode: 1 -> 2 -> 3 -> 4 synced to narration
  let passMode = 1.0;
  if (timeSec >= tPass2 - 0.3) {
    passMode = interpolate(timeSec, [tPass2 - 0.3, tPass2 + 0.65], [1.0, 2.0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }
  if (timeSec >= tPass3 - 0.3) {
    passMode = interpolate(timeSec, [tPass3 - 0.3, tPass3 + 0.65], [2.0, 3.0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }
  if (timeSec >= tPass4 - 1.2) {
    passMode = interpolate(timeSec, [tPass4 - 1.2, tPass4 + 0.2], [3.0, 4.0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }

  const activeIdx =
    passMode >= 3.45 ? 3 : passMode >= 2.45 ? 2 : passMode >= 1.45 ? 1 : 0;

  const passes = [
    {
      num: "PASS 01",
      name: "Wave Height Field",
      expr: "oceanWaveHeight(xz, t)",
      color: OCEAN_CYAN,
    },
    {
      num: "PASS 02",
      name: "3D Surface Normals",
      expr: "normalize(hC-hX, ε, hC-hZ)",
      color: OCEAN_TEAL,
    },
    {
      num: "PASS 03",
      name: "Rough-Sea Fresnel",
      expr: "roughSeaFresnel(N·V, σ)",
      color: VAPOR_COLORS.warn,
    },
    {
      num: "PASS 04",
      name: "Beauty + Glitter + ACES",
      expr: "SSS + coxMunk + acesFilm",
      color: VAPOR_COLORS.accent,
    },
  ];

  const activePass = passes[activeIdx]!;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 20,
        opacity: enter,
      }}
    >
      {visible ? (
        <LiveOceanShader
          width={1760}
          height={660}
          timeSec={timeSec * 0.9}
          passMode={passMode}
          sunElevation={0.078}
          windStrength={0.98}
          cloudCover={0.34}
          borderColor={activePass.color}
          label={`${activePass.num}  ·  ${activePass.name}  (${activePass.expr})`}
        />
      ) : (
        <div
          style={{
            width: 1760,
            height: 660,
            borderRadius: 18,
            background: "#10141a",
          }}
        />
      )}

      {/* 4-pass live selector bar */}
      <div
        style={{
          width: 1760,
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: 20,
        }}
      >
        {passes.map((p, idx) => {
          const isCur = idx === activeIdx;
          const isDone = idx < activeIdx || timeSec >= tPass1 - 2;
          return (
            <div
              key={p.num}
              style={{
                borderRadius: 14,
                background: "#151515",
                border: `2px solid ${isCur ? p.color : "rgba(242,242,240,0.14)"}`,
                padding: "15px 20px",
                opacity: isCur ? 1 : isDone ? 0.52 : 0.35,
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <div style={{ fontSize: 15, fontWeight: 700, color: p.color }}>
                {p.num}
              </div>
              <div style={{ fontSize: 21, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
                {p.name}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── Station 11: Quiet Outro ───────────────────────────────────────────────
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

  const wavePts: string[] = [];
  for (let i = 0; i <= 80; i++) {
    const u = i / 80;
    const x = u * 520;
    const p = u * 12.0 - timeSec * 1.8;
    const y = 26 - Math.pow(0.5 + 0.5 * Math.sin(p + 0.45 * Math.sin(p * 0.7)), 1.65) * 18;
    wavePts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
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
      <VaporMark size={108} color={VAPOR_COLORS.accent} />
      <div
        style={{
          fontSize: 54,
          fontWeight: 700,
          letterSpacing: "-0.03em",
          color: VAPOR_COLORS.inkLight,
        }}
      >
        vapor.town
      </div>
      <svg width={520} height={36} viewBox="0 0 520 36">
        <path
          d={wavePts.join(" ")}
          fill="none"
          stroke={OCEAN_CYAN}
          strokeWidth={2.5}
          opacity={0.75}
        />
      </svg>
    </div>
  );
};

// ─── Main Composition: Spatial Canvas Ocean Simulation Deep-Dive ───────────
export const OceanSimSpatial: React.FC = () => {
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

  // Subtle narrative-synced LivingDotField ripple pulses (up to 4)
  const pulses = useMemo<DotPulseEvent[]>(
    () => [
      {
        triggerSec: getWordTime(NARRATION, "hook", "ocean", 1.8),
        x: BY_ID.hook.x + STAGE_W * 0.5,
        y: BY_ID.hook.y + STAGE_H * 0.55,
        color: MOOD_COLORS.ocean,
        strength: 1.0,
      },
      {
        triggerSec: getWordTime(NARRATION, "gpu_pipeline", "fragment", 125.0),
        x: BY_ID.gpu_pipeline.x + STAGE_W * 0.5,
        y: BY_ID.gpu_pipeline.y + STAGE_H * 0.55,
        color: MOOD_COLORS.accent,
        strength: 1.0,
      },
      {
        triggerSec: getWordTime(NARRATION, "live_shader", "aces", 160.0),
        x: BY_ID.live_shader.x + STAGE_W * 0.5,
        y: BY_ID.live_shader.y + STAGE_H * 0.55,
        color: MOOD_COLORS.amberSun,
        strength: 1.15,
      },
      {
        triggerSec: getWordTime(NARRATION, "recap", "sixty", 275.0),
        x: BY_ID.recap.x + STAGE_W * 0.5,
        y: BY_ID.recap.y + STAGE_H * 0.55,
        color: MOOD_COLORS.ok,
        strength: 1.05,
      },
    ],
    [],
  );

  // History station milestones with real Wikimedia Commons portraits
  const histStart = getStationStart(NARRATION, "history");
  const historyMilestones = useMemo<TimelineMilestone[]>(
    () => [
      {
        year: "1802",
        title: "Franz Josef von Gerstner",
        detail:
          "Proved water particles trace circular orbits—producing sharp crests and wide troughs.",
        color: OCEAN_CYAN,
        image: "media/ocean-sim/gerstner.jpg",
        objectPosition: "50% 24%",
        startSec: histStart + 0.4,
      },
      {
        year: "1823",
        title: "Augustin-Jean Fresnel",
        detail:
          "Derived how viewing angle governs reflection versus depth penetration in water.",
        color: VAPOR_COLORS.warn,
        image: "media/ocean-sim/fresnel.jpg",
        objectPosition: "50% 22%",
        startSec: getWordTime(NARRATION, "history", "1823", histStart + 9.0),
      },
      {
        year: "1954",
        title: "Cox & Walter Munk",
        detail:
          "Photographed Maui sun glitter from a B-17 to measure wind-driven wave slopes.",
        color: VAPOR_COLORS.accent,
        image: "media/ocean-sim/munk.jpg",
        objectPosition: "50% 22%",
        startSec: getWordTime(NARRATION, "history", "1954", histStart + 19.0),
      },
      {
        year: "1999",
        title: "Tessendorf & GPU Oceans",
        detail:
          "Brought oceanographic FFT wave spectra to film and real-time browser shaders.",
        color: OCEAN_TEAL,
        image: "media/ocean-sim/ocean-wave.jpg",
        objectPosition: "50% 42%",
        startSec: getWordTime(NARRATION, "history", "1999", histStart + 29.0),
      },
    ],
    [histStart],
  );

  // Synchronized GLSL code spotlighting
  const glslStart = getStationStart(NARRATION, "glsl_code");
  const tCodeWave = getWordTime(NARRATION, "glsl_code", "oceanwaveheight", glslStart + 4.5);
  const tCodeNorm = getWordTime(NARRATION, "glsl_code", "three", glslStart + 12.5);
  const tCodeOptics = getWordTime(NARRATION, "glsl_code", "roughseafresnel", glslStart + 20.0);

  let codeHighlight: readonly [number, number] | undefined = [1, 1];
  let codeColor: string = VAPOR_COLORS.ok;
  if (timeSec >= tCodeOptics - 0.25) {
    codeHighlight = [17, 19];
    codeColor = VAPOR_COLORS.accent;
  } else if (timeSec >= tCodeNorm - 0.25) {
    codeHighlight = [11, 15];
    codeColor = VAPOR_COLORS.warn;
  } else if (timeSec >= tCodeWave - 0.25) {
    codeHighlight = [2, 9];
    codeColor = OCEAN_CYAN;
  }

  // Only mount each WebGL2 LiveOceanShader when camera is close (keeps 1 active ocean GL context)
  const hookVisible =
    Math.abs(camX - BY_ID.hook.x) < 1850 && Math.abs(camY - BY_ID.hook.y) < 1200;
  const liveShaderVisible =
    Math.abs(camX - BY_ID.live_shader.x) < 1850 &&
    Math.abs(camY - BY_ID.live_shader.y) < 1200;
  const recapVisible =
    Math.abs(camX - BY_ID.recap.x) < 1850 && Math.abs(camY - BY_ID.recap.y) < 1200;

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

  // Subtle SFX transition hits at station boundaries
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

  const roadmapStart = getStationStart(NARRATION, "roadmap");
  const wavesStart = getStationStart(NARRATION, "waves");
  const gpuStart = getStationStart(NARRATION, "gpu_pipeline");
  const opticsStart = getStationStart(NARRATION, "optics");
  const optStart = getStationStart(NARRATION, "optimizations");
  const recapStart = getStationStart(NARRATION, "recap");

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

      {/* Subtle tactile camera-pan transition SFX */}
      {sfxCues.map((c) => (
        <Sequence key={c.id} from={c.frame} durationInFrames={45}>
          <Audio src={staticFile(c.file)} volume={0.14} />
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
        {/* 1. Hook — Diurnal & Weather Ocean Sizzle Reel */}
        <div style={stationShell("hook")}>
          <HookStation timeSec={timeSec} fps={fps} visible={hookVisible} />
        </div>

        {/* 2. L&D Advance Organizer — 4-Act Breakdown Roadmap */}
        <div style={stationShell("roadmap")}>
          <LearningRoadmap
            timeSec={timeSec}
            fps={fps}
            startSec={roadmapStart}
            tAct1={getWordTime(NARRATION, "roadmap", "first,", roadmapStart + 5.5)}
            tAct2={getWordTime(NARRATION, "roadmap", "second,", roadmapStart + 11.0)}
            tAct3={getWordTime(NARRATION, "roadmap", "third,", roadmapStart + 18.0)}
            tAct4={getWordTime(NARRATION, "roadmap", "finally,", roadmapStart + 24.5)}
          />
        </div>

        {/* 3. History Timeline with Wikimedia Commons Portraits */}
        <div style={stationShell("history")}>
          <EditorialTimeline
            milestones={historyMilestones}
            timeSec={timeSec}
            fps={fps}
            width={1760}
          />
        </div>

        {/* 4. Wave Physics: Gerstner Trochoid + Multi-Octave Sum */}
        <div style={stationShell("waves")}>
          <WavePhysicsDiagram
            timeSec={timeSec}
            fps={fps}
            startSec={wavesStart}
            tTrochoid={getWordTime(NARRATION, "waves", "trochoidal", wavesStart + 6.5)}
            tOctaves={getWordTime(NARRATION, "waves", "shader", wavesStart + 15.0)}
          />
        </div>

        {/* 5. GPU Shader Pipeline + Finite-Difference Normals */}
        <div style={stationShell("gpu_pipeline")}>
          <GpuPipelineDiagram
            timeSec={timeSec}
            fps={fps}
            startSec={gpuStart}
            tVertex={getWordTime(NARRATION, "gpu_pipeline", "vertex", gpuStart + 6.5)}
            tFragment={getWordTime(NARRATION, "gpu_pipeline", "fragment", gpuStart + 14.0)}
            tNormals={getWordTime(NARRATION, "gpu_pipeline", "normal", gpuStart + 21.5)}
          />
        </div>

        {/* 6. Live WebGL2 Shader 4-Pass Breakdown */}
        <div style={stationShell("live_shader")}>
          <LiveShaderStation
            timeSec={timeSec}
            fps={fps}
            visible={liveShaderVisible}
          />
        </div>

        {/* 7. Real Production GLSL Code */}
        <div style={stationShell("glsl_code")}>
          <CodeBlock
            title="water-foundation.ts + ocean-deck.ts"
            language="glsl"
            lines={VAPOR_OCEAN_GLSL_LINES}
            focusRange={codeHighlight}
            focusColor={codeColor}
            fontSize={24}
            width={1740}
          />
        </div>

        {/* 8. Physical Water Optics */}
        <div style={stationShell("optics")}>
          <WaterOpticsDiagram
            timeSec={timeSec}
            fps={fps}
            startSec={opticsStart}
            tFresnel={getWordTime(NARRATION, "optics", "fresnel", opticsStart + 4.8)}
            tSss={getWordTime(NARRATION, "optics", "subsurface", opticsStart + 13.0)}
            tGlitter={getWordTime(NARRATION, "optics", "cox-munk", opticsStart + 20.0)}
          />
        </div>

        {/* 9. GPU Optimizations: Distance LOD + fwidth AA + Instancing */}
        <div style={stationShell("optimizations")}>
          <OptimizationPanel
            timeSec={timeSec}
            fps={fps}
            startSec={optStart}
            tLod={getWordTime(NARRATION, "optimizations", "detailatten", optStart + 8.5)}
            tAa={getWordTime(NARRATION, "optimizations", "fwidth", optStart + 18.0)}
            tArch={getWordTime(NARRATION, "optimizations", "instanced", optStart + 26.5)}
          />
        </div>

        {/* 10. L&D Synthesis & Recap — Unified Pipeline Mental Model */}
        <div style={stationShell("recap")}>
          <PipelineRecap
            timeSec={timeSec}
            fps={fps}
            startSec={recapStart}
            tStep1={getWordTime(NARRATION, "recap", "trochoids", recapStart + 4.2)}
            tStep2={getWordTime(NARRATION, "recap", "fragment", recapStart + 10.5)}
            tStep3={getWordTime(NARRATION, "recap", "fresnel", recapStart + 17.5)}
            tStep4={getWordTime(NARRATION, "recap", "distance", recapStart + 23.0)}
            renderPreview={
              recapVisible ? (
                <LiveOceanShader
                  width={660}
                  height={560}
                  timeSec={timeSec * 0.95}
                  passMode={4.0}
                  sunElevation={0.075}
                  windStrength={0.96}
                  cloudCover={0.38}
                  borderColor={VAPOR_COLORS.ok}
                  label="LIVE OUTPUT  ·  60 FPS"
                />
              ) : (
                <div
                  style={{
                    width: 660,
                    height: 560,
                    borderRadius: 18,
                    background: "#10141a",
                  }}
                />
              )
            }
          />
        </div>

        {/* 11. Quiet Outro */}
        <div style={stationShell("outro")}>
          <OutroStation timeSec={timeSec} fps={fps} />
        </div>
      </div>

      {/* Top-Anchored Temporal Focus Ribbon Captions */}
      <TemporalCaptions phrases={NARRATION.phrases} />
    </AbsoluteFill>
  );
};
