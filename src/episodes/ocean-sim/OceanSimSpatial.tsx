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
  OptimizationPanel,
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
  { id: "history", x: 2350, y: 0, mood: MOOD_COLORS.amberSun },
  { id: "waves", x: 4700, y: 0, mood: MOOD_COLORS.ocean },
  { id: "gpu_pipeline", x: 4700, y: 1400, mood: MOOD_COLORS.accent },
  { id: "live_shader", x: 2350, y: 1400, mood: MOOD_COLORS.ocean },
  { id: "glsl_code", x: 0, y: 1400, mood: MOOD_COLORS.ok },
  { id: "optics", x: 0, y: 2800, mood: MOOD_COLORS.amberSun },
  { id: "optimizations", x: 2350, y: 2800, mood: MOOD_COLORS.ok },
  { id: "outro", x: 4700, y: 2800, mood: MOOD_COLORS.ivory },
];

type StationId =
  | "hook"
  | "history"
  | "waves"
  | "gpu_pipeline"
  | "live_shader"
  | "glsl_code"
  | "optics"
  | "optimizations"
  | "outro";

const BY_ID: Record<StationId, SpatialStationSpec> = {
  hook: STATIONS[0]!,
  history: STATIONS[1]!,
  waves: STATIONS[2]!,
  gpu_pipeline: STATIONS[3]!,
  live_shader: STATIONS[4]!,
  glsl_code: STATIONS[5]!,
  optics: STATIONS[6]!,
  optimizations: STATIONS[7]!,
  outro: STATIONS[8]!,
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

// ─── Station 1: Hook — Live WebGL2 Pacific Ocean Morph ─────────────────────
const HookStation: React.FC<{
  timeSec: number;
  fps: number;
  visible: boolean;
}> = ({ timeSec, fps, visible }) => {
  const tRolls = getWordTime(NARRATION, "hook", "pacific", 3.2);
  const tGpu = getWordTime(NARRATION, "hook", "gpu", 16.0);

  const enter = spring({
    frame: Math.max(0, timeSec * fps),
    fps,
    config: VAPOR_SPRINGS.calm,
  });

  // Start as glowing triangle mesh wireframe, then morph rapidly into full Pacific beauty
  const revealBeauty = interpolate(timeSec, [0.4, tRolls + 1.8], [0, 4], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const badgePop = spring({
    frame: Math.max(0, (timeSec - (tGpu - 0.3)) * fps),
    fps,
    config: VAPOR_SPRINGS.snappy,
  });

  const modeText =
    revealBeauty < 0.8
      ? "MESH WIREFRAME  ·  FLAT TRIANGLE GRID"
      : revealBeauty < 2.2
        ? "EVALUATING WAVE HEIGHT & 3D NORMALS"
        : "LIVE WEBGL2 FRAGMENT SHADER  ·  vapor.town/ocean-deck.ts";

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
          width={1460}
          height={640}
          timeSec={timeSec * 0.95 + 1.4}
          passMode={revealBeauty}
          sunElevation={0.088}
          windStrength={0.96}
          borderColor={
            revealBeauty > 3.2
              ? "rgba(232, 93, 42, 0.42)"
              : "rgba(56, 189, 248, 0.42)"
          }
          label={modeText}
        />
      ) : (
        <div
          style={{
            width: 1460,
            height: 640,
            borderRadius: 18,
            background: "#10141a",
          }}
        />
      )}

      {/* Minimal real-time telemetry strip */}
      <div
        style={{
          display: "flex",
          gap: 36,
          fontSize: 16,
          color: VAPOR_COLORS.inkLightMuted,
          opacity: 0.45 + badgePop * 0.55,
        }}
      >
        <span>
          <strong style={{ color: OCEAN_CYAN }}>0</strong> ocean textures
        </span>
        <span>
          <strong style={{ color: VAPOR_COLORS.ok }}>60 fps</strong> procedural GLSL
        </span>
        <span>
          <strong style={{ color: VAPOR_COLORS.warn }}>220 yrs</strong> ocean wave physics
        </span>
      </div>
    </div>
  );
};

// ─── Station 5: Live Shader Diagnostic Pass Breakdown ──────────────────────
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
          width={1460}
          height={570}
          timeSec={timeSec * 0.9}
          passMode={passMode}
          sunElevation={0.078}
          windStrength={0.98}
          borderColor={activePass.color}
          label={`${activePass.num}  ·  ${activePass.name}  (${activePass.expr})`}
        />
      ) : (
        <div
          style={{
            width: 1460,
            height: 570,
            borderRadius: 18,
            background: "#10141a",
          }}
        />
      )}

      {/* 4-pass live selector bar */}
      <div
        style={{
          width: 1460,
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: 18,
        }}
      >
        {passes.map((p, idx) => {
          const isCur = idx === activeIdx;
          const isDone = idx < activeIdx || timeSec >= tPass1 - 2;
          return (
            <div
              key={p.num}
              style={{
                borderRadius: 12,
                background: "#151515",
                border: `1.5px solid ${isCur ? p.color : "rgba(242,242,240,0.14)"}`,
                padding: "12px 16px",
                opacity: isCur ? 1 : isDone ? 0.52 : 0.35,
                display: "flex",
                flexDirection: "column",
                gap: 4,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: p.color }}>
                {p.num}
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
                {p.name}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── Station 9: Quiet Outro ────────────────────────────────────────────────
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

  // Subtle animated trochoidal wave hairline beneath vapor.town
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
        triggerSec: getWordTime(NARRATION, "hook", "pacific", 3.5),
        x: BY_ID.hook.x + STAGE_W * 0.5,
        y: BY_ID.hook.y + STAGE_H * 0.55,
        color: MOOD_COLORS.ocean,
        strength: 1.0,
      },
      {
        triggerSec: getWordTime(NARRATION, "gpu_pipeline", "fragment", 85.0),
        x: BY_ID.gpu_pipeline.x + STAGE_W * 0.5,
        y: BY_ID.gpu_pipeline.y + STAGE_H * 0.55,
        color: MOOD_COLORS.accent,
        strength: 1.0,
      },
      {
        triggerSec: getWordTime(NARRATION, "live_shader", "aces", 118.0),
        x: BY_ID.live_shader.x + STAGE_W * 0.5,
        y: BY_ID.live_shader.y + STAGE_H * 0.55,
        color: MOOD_COLORS.amberSun,
        strength: 1.15,
      },
      {
        triggerSec: getWordTime(NARRATION, "optimizations", "detailatten", 172.0),
        x: BY_ID.optimizations.x + STAGE_W * 0.5,
        y: BY_ID.optimizations.y + STAGE_H * 0.55,
        color: MOOD_COLORS.ok,
        strength: 1.05,
      },
    ],
    [],
  );

  // History station milestones with real Wikimedia Commons portraits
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
        startSec: getStationStart(NARRATION, "history") + 0.4,
      },
      {
        year: "1823",
        title: "Augustin-Jean Fresnel",
        detail:
          "Derived how viewing angle governs reflection versus depth penetration in water.",
        color: VAPOR_COLORS.warn,
        image: "media/ocean-sim/fresnel.jpg",
        objectPosition: "50% 22%",
        startSec: getWordTime(NARRATION, "history", "1823", 31.5),
      },
      {
        year: "1954",
        title: "Cox & Walter Munk",
        detail:
          "Photographed Maui sun glitter from a B-17 to measure wind-driven wave slopes.",
        color: VAPOR_COLORS.accent,
        image: "media/ocean-sim/munk.jpg",
        objectPosition: "50% 22%",
        startSec: getWordTime(NARRATION, "history", "1954", 42.0),
      },
      {
        year: "1999",
        title: "Tessendorf & GPU Oceans",
        detail:
          "Brought oceanographic FFT wave spectra to film and real-time browser shaders.",
        color: OCEAN_TEAL,
        image: "media/ocean-sim/ocean-wave.jpg",
        objectPosition: "50% 42%",
        startSec: getWordTime(NARRATION, "history", "1999", 52.0),
      },
    ],
    [],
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
    paddingTop: 224,
    paddingBottom: 48,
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
        {/* 1. Hook */}
        <div style={stationShell("hook")}>
          <HookStation timeSec={timeSec} fps={fps} visible={hookVisible} />
        </div>

        {/* 2. History Timeline with Wikimedia Commons Portraits */}
        <div style={stationShell("history")}>
          <EditorialTimeline
            milestones={historyMilestones}
            timeSec={timeSec}
            fps={fps}
            width={1540}
          />
        </div>

        {/* 3. Wave Physics: Gerstner Trochoid + Multi-Octave Sum */}
        <div style={stationShell("waves")}>
          <WavePhysicsDiagram
            timeSec={timeSec}
            fps={fps}
            startSec={getStationStart(NARRATION, "waves")}
            tTrochoid={getWordTime(NARRATION, "waves", "trochoidal", 68.0)}
            tOctaves={getWordTime(NARRATION, "waves", "vapor.town", 76.0)}
          />
        </div>

        {/* 4. GPU Shader Pipeline + Finite-Difference Normals */}
        <div style={stationShell("gpu_pipeline")}>
          <GpuPipelineDiagram
            timeSec={timeSec}
            fps={fps}
            startSec={getStationStart(NARRATION, "gpu_pipeline")}
            tVertex={getWordTime(NARRATION, "gpu_pipeline", "vertex", 89.0)}
            tFragment={getWordTime(NARRATION, "gpu_pipeline", "fragment", 96.0)}
            tNormals={getWordTime(NARRATION, "gpu_pipeline", "normal", 104.0)}
          />
        </div>

        {/* 5. Live WebGL2 Shader 4-Pass Breakdown */}
        <div style={stationShell("live_shader")}>
          <LiveShaderStation
            timeSec={timeSec}
            fps={fps}
            visible={liveShaderVisible}
          />
        </div>

        {/* 6. Real vapor.town GLSL Code */}
        <div style={stationShell("glsl_code")}>
          <CodeBlock
            title="water-foundation.ts + ocean-deck.ts"
            language="glsl"
            lines={VAPOR_OCEAN_GLSL_LINES}
            focusRange={codeHighlight}
            focusColor={codeColor}
            fontSize={20}
            width={1420}
          />
        </div>

        {/* 7. Physical Water Optics */}
        <div style={stationShell("optics")}>
          <WaterOpticsDiagram
            timeSec={timeSec}
            fps={fps}
            startSec={getStationStart(NARRATION, "optics")}
            tFresnel={getWordTime(NARRATION, "optics", "fresnel", 148.0)}
            tSss={getWordTime(NARRATION, "optics", "subsurface", 157.0)}
            tGlitter={getWordTime(NARRATION, "optics", "cox-munk", 165.0)}
          />
        </div>

        {/* 8. GPU Optimizations: Distance LOD + fwidth AA + Instancing */}
        <div style={stationShell("optimizations")}>
          <OptimizationPanel
            timeSec={timeSec}
            fps={fps}
            startSec={getStationStart(NARRATION, "optimizations")}
            tLod={getWordTime(NARRATION, "optimizations", "detailatten", 180.0)}
            tAa={getWordTime(NARRATION, "optimizations", "fwidth", 190.0)}
            tArch={getWordTime(NARRATION, "optimizations", "instanced", 199.0)}
          />
        </div>

        {/* 9. Quiet Outro */}
        <div style={stationShell("outro")}>
          <OutroStation timeSec={timeSec} fps={fps} />
        </div>
      </div>

      {/* Top-Anchored Temporal Focus Ribbon Captions */}
      <TemporalCaptions phrases={NARRATION.phrases} />
    </AbsoluteFill>
  );
};
