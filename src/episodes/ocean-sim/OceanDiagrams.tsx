import React from "react";
import { interpolate, spring } from "remotion";
import { NerdIcon } from "../../engine/brand";
import { VAPOR_COLORS, VAPOR_SPRINGS } from "../../engine/tokens";

const OCEAN_CYAN = "#38bdf8";
const OCEAN_TEAL = "#2dd4bf";

// ─── 0. L&D Advance Organizer: 4-Act Breakdown Roadmap ─────────────────────
export const LearningRoadmap: React.FC<{
  timeSec: number;
  fps: number;
  startSec: number;
  tAct1: number;
  tAct2: number;
  tAct3: number;
  tAct4: number;
}> = ({ timeSec, fps, startSec, tAct1, tAct2, tAct3, tAct4 }) => {
  const enter = spring({
    frame: Math.max(0, (timeSec - startSec) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });

  const activeIdx =
    timeSec >= tAct4 + 3.5
      ? -1
      : timeSec >= tAct4 - 0.15
        ? 3
        : timeSec >= tAct3 - 0.15
          ? 2
          : timeSec >= tAct2 - 0.15
            ? 1
            : timeSec >= tAct1 - 0.15
              ? 0
              : -1;

  const prog = interpolate(timeSec, [tAct1, tAct4 + 0.8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const acts = [
    {
      num: "PART 01",
      icon: "branch" as const,
      title: "Wave Physics & History",
      detail: "Gerstner circular orbits, sharp crests, and layered ocean swells.",
      tag: "1802 -> 1999",
      color: OCEAN_CYAN,
      startSec: tAct1,
    },
    {
      num: "PART 02",
      icon: "cpu" as const,
      title: "GPU Shaders & Normals",
      detail: "Vertex vs. fragment parallelism and 3-tap finite-difference normals.",
      tag: "2M pixels / frame",
      color: VAPOR_COLORS.warn,
      startSec: tAct2,
    },
    {
      num: "PART 03",
      icon: "code" as const,
      title: "Live GLSL & Water Optics",
      detail: "Pass-by-pass WebGL breakdown: Fresnel, SSS glow & Cox-Munk glitter.",
      tag: "Real GLSL",
      color: VAPOR_COLORS.accent,
      startSec: tAct3,
    },
    {
      num: "PART 04",
      icon: "shield" as const,
      title: "GPU Optimizations",
      detail: "Distance-LOD branches, fwidth() anti-aliasing, zero textures & instancing.",
      tag: "Locked 60 fps",
      color: VAPOR_COLORS.ok,
      startSec: tAct4,
    },
  ];

  return (
    <div
      style={{
        width: 1760,
        display: "flex",
        flexDirection: "column",
        gap: 36,
        opacity: enter,
      }}
    >
      {/* Top horizontal roadmap connector spine */}
      <div style={{ position: "relative", height: 34 }}>
        <div
          style={{
            position: "absolute",
            top: 16,
            left: 34,
            right: 34,
            height: 3,
            background: "rgba(242, 242, 240, 0.14)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 15,
            left: 34,
            width: `${prog * 95}%`,
            height: 5,
            borderRadius: 3,
            background: `linear-gradient(90deg, ${OCEAN_CYAN}, ${VAPOR_COLORS.accent}, ${VAPOR_COLORS.ok})`,
          }}
        />
        <div
          style={{
            position: "relative",
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: 28,
          }}
        >
          {acts.map((a, idx) => {
            const reached = activeIdx === -1 || idx <= activeIdx;
            return (
              <div key={a.num} style={{ paddingLeft: 22 }}>
                <div
                  style={{
                    width: 26,
                    height: 26,
                    marginTop: 4,
                    borderRadius: "50%",
                    background: "#121212",
                    border: `4.5px solid ${reached ? a.color : "rgba(242,242,240,0.22)"}`,
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* 4 structured L&D act cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: 28,
        }}
      >
        {acts.map((a, idx) => {
          const isCurrent = activeIdx === -1 || activeIdx === idx;
          const pop = spring({
            frame: Math.max(0, (timeSec - (a.startSec - 0.25)) * fps),
            fps,
            config: VAPOR_SPRINGS.editorial,
          });
          const vis = timeSec >= a.startSec - 0.35 ? pop : 0.44;

          return (
            <div
              key={a.num}
              style={{
                borderRadius: 20,
                background: "#151515",
                border: `2px solid ${isCurrent ? a.color : "rgba(242,242,240,0.14)"}`,
                padding: "34px 30px",
                opacity: isCurrent ? Math.max(0.45, vis) : 0.42,
                transform: `translateY(${(1 - Math.min(1, pop)) * 18}px)`,
                boxShadow: isCurrent ? "0 22px 58px rgba(0,0,0,0.5)" : "none",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                minHeight: 460,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span style={{ fontSize: 18, fontWeight: 700, color: a.color, letterSpacing: "0.08em" }}>
                    {a.num}
                  </span>
                  <NerdIcon name={a.icon} size={30} color={a.color} />
                </div>
                <div style={{ fontSize: 32, fontWeight: 700, color: VAPOR_COLORS.inkLight, lineHeight: 1.18 }}>
                  {a.title}
                </div>
                <div style={{ fontSize: 22, lineHeight: 1.48, color: VAPOR_COLORS.inkLightMuted }}>
                  {a.detail}
                </div>
              </div>

              <div
                style={{
                  marginTop: 26,
                  padding: "10px 16px",
                  borderRadius: 10,
                  background: "#101010",
                  border: "1px solid rgba(242,242,240,0.12)",
                  fontSize: 18,
                  fontWeight: 700,
                  color: a.color,
                  alignSelf: "flex-start",
                }}
              >
                {a.tag}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── 1. Wave Physics: Plain Sine vs. Gerstner Trochoid + Multi-Octave Sum ──
export const WavePhysicsDiagram: React.FC<{
  timeSec: number;
  fps: number;
  startSec: number;
  tTrochoid: number;
  tOctaves: number;
}> = ({ timeSec, fps, startSec, tTrochoid, tOctaves }) => {
  const enter = spring({
    frame: Math.max(0, (timeSec - startSec) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });
  const trochPop = spring({
    frame: Math.max(0, (timeSec - tTrochoid) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });
  const octPop = spring({
    frame: Math.max(0, (timeSec - tOctaves) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });

  const phase = timeSec * 2.1;

  // Build plain sine SVG path
  const sinePts: string[] = [];
  for (let i = 0; i <= 90; i++) {
    const u = i / 90;
    const x = 36 + u * 748;
    const y = 132 - Math.sin(u * Math.PI * 4 - phase) * 44;
    sinePts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }

  // Build Gerstner trochoidal wave path + circular orbits
  const trochPts: string[] = [];
  const R = 48;
  for (let i = 0; i <= 120; i++) {
    const u = i / 120;
    const theta = u * Math.PI * 4 - phase;
    const x = 36 + u * 748 - Math.sin(theta) * (R * 0.88);
    const y = 394 - Math.cos(theta) * R;
    trochPts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }

  const orbits = [0.12, 0.28, 0.44, 0.6, 0.76, 0.9];

  // Build vapor.town 4-layer decomposition traces
  const buildWaveTrace = (
    fn: (u: number) => number,
    yBase: number,
    amp: number,
  ): string => {
    const pts: string[] = [];
    for (let i = 0; i <= 110; i++) {
      const u = i / 110;
      const x = 32 + u * 756;
      const y = yBase - fn(u) * amp;
      pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(" ");
  };

  const w1 = (u: number) => {
    const p1 = u * 9.5 - phase * 0.85;
    return Math.pow(0.5 + 0.5 * Math.sin(p1 + 0.52 * Math.sin(p1 * 0.72 + timeSec * 0.4)), 1.65) * 1.4 - 0.55;
  };
  const w2 = (u: number) => Math.sin(u * 17.5 - phase * 1.25) * 0.6;
  const w3 = (u: number) =>
    Math.sin(u * 34 - phase * 1.8 + Math.sin(u * 11 + timeSec) * 0.6) * 0.42;
  const w4 = (u: number) =>
    (Math.sin(u * 68 - phase * 2.5) * 0.5 + Math.cos(u * 102 + phase * 1.9) * 0.35) * 0.3;
  const wSum = (u: number) => w1(u) * 0.62 + w2(u) * 0.34 + w3(u) * 0.24 + w4(u) * 0.2;

  return (
    <div
      style={{
        width: 1760,
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 32,
        opacity: enter,
      }}
    >
      {/* Left panel: Plain Sine vs Gerstner Circular Orbits */}
      <div
        style={{
          borderRadius: 20,
          background: "#151515",
          border: `2px solid ${timeSec >= tTrochoid && timeSec < tOctaves ? OCEAN_CYAN : "rgba(242,242,240,0.14)"}`,
          padding: "30px 32px",
          display: "flex",
          flexDirection: "column",
          gap: 16,
          boxShadow: "0 22px 58px rgba(0,0,0,0.48)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: 28, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
            Sine vs. Gerstner Trochoid
          </span>
          <span style={{ fontSize: 19, color: VAPOR_COLORS.inkLightMuted }}>
            1802 circular orbits
          </span>
        </div>

        <svg width="100%" height={560} viewBox="0 0 820 560">
          {/* Plain sine row */}
          <text x={36} y={48} fill={VAPOR_COLORS.err} fontSize={21} fontWeight={700}>
            PLAIN SINE  y = A·sin(kx - ωt)   [too round]
          </text>
          <line
            x1={36}
            y1={132}
            x2={784}
            y2={132}
            stroke="rgba(242,242,240,0.12)"
            strokeDasharray="5 7"
          />
          <path
            d={sinePts.join(" ")}
            fill="none"
            stroke="rgba(217, 75, 61, 0.85)"
            strokeWidth={4.5}
          />

          {/* Divider */}
          <line x1={28} y1={228} x2={792} y2={228} stroke="rgba(242,242,240,0.1)" />

          {/* Gerstner trochoid row */}
          <g opacity={0.24 + trochPop * 0.76}>
            <text x={36} y={282} fill={OCEAN_CYAN} fontSize={21} fontWeight={700}>
              GERSTNER TROCHOID   [sharp crests + wide troughs]
            </text>
            <line
              x1={36}
              y1={394}
              x2={784}
              y2={394}
              stroke="rgba(56,189,248,0.18)"
              strokeDasharray="5 7"
            />
            {orbits.map((u, i) => {
              const cx = 36 + u * 748;
              const cy = 394;
              const theta = u * Math.PI * 4 - phase;
              const px = cx - Math.sin(theta) * (R * 0.88);
              const py = cy - Math.cos(theta) * R;
              return (
                <g key={i}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={R}
                    fill="none"
                    stroke="rgba(56, 189, 248, 0.28)"
                    strokeWidth={2}
                    strokeDasharray="4 5"
                  />
                  <line
                    x1={cx}
                    y1={cy}
                    x2={px}
                    y2={py}
                    stroke="rgba(232, 93, 42, 0.75)"
                    strokeWidth={2.5}
                  />
                  <circle cx={cx} cy={cy} r={3.5} fill="rgba(242,242,240,0.4)" />
                  <circle cx={px} cy={py} r={8.5} fill={VAPOR_COLORS.accent} />
                </g>
              );
            })}
            <path
              d={trochPts.join(" ")}
              fill="none"
              stroke={OCEAN_CYAN}
              strokeWidth={5}
              strokeLinejoin="round"
            />
            <text x={36} y={524} fill={VAPOR_COLORS.inkLightMuted} fontSize={19}>
              Particles orbit clockwise — crowding at crests, stretching troughs
            </text>
          </g>
        </svg>
      </div>

      {/* Right panel: Multi-Octave Wave Sum */}
      <div
        style={{
          borderRadius: 20,
          background: "#151515",
          border: `2px solid ${timeSec >= tOctaves ? VAPOR_COLORS.ok : "rgba(242,242,240,0.14)"}`,
          padding: "30px 32px",
          display: "flex",
          flexDirection: "column",
          gap: 16,
          opacity: 0.3 + octPop * 0.7,
          boxShadow: "0 22px 58px rgba(0,0,0,0.48)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: 28, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
            oceanWaveHeight() Sum
          </span>
          <span style={{ fontSize: 19, color: OCEAN_TEAL }}>
            4-layer procedural sum
          </span>
        </div>

        <svg width="100%" height={560} viewBox="0 0 820 560">
          {/* Layer 1 */}
          <text x={32} y={40} fill={OCEAN_CYAN} fontSize={19} fontWeight={700}>
            1. Groundswell  pow(0.5 + 0.5·sin(p1 + warp), 1.65)
          </text>
          <path d={buildWaveTrace(w1, 90, 28)} fill="none" stroke={OCEAN_CYAN} strokeWidth={3.5} />

          {/* Layer 2 */}
          <text x={32} y={156} fill={VAPOR_COLORS.warn} fontSize={19} fontWeight={700}>
            2. Oblique secondary cross-swell
          </text>
          <path d={buildWaveTrace(w2, 200, 26)} fill="none" stroke={VAPOR_COLORS.warn} strokeWidth={3} />

          {/* Layer 3 */}
          <text x={32} y={268} fill={VAPOR_COLORS.accent} fontSize={19} fontWeight={700}>
            3. Wind waves + 4. Domain-warped fBm chop (LOD-gated)
          </text>
          <path
            d={buildWaveTrace((u) => w3(u) + w4(u), 314, 26)}
            fill="none"
            stroke={VAPOR_COLORS.accent}
            strokeWidth={2.8}
          />

          {/* Sum divider */}
          <line x1={32} y1={374} x2={788} y2={374} stroke="rgba(242,242,240,0.14)" />
          <text x={32} y={416} fill={OCEAN_TEAL} fontSize={21} fontWeight={700}>
            Σ COMPOSITE PACIFIC SURFACE
          </text>
          <path
            d={buildWaveTrace(wSum, 488, 56)}
            fill="none"
            stroke={OCEAN_TEAL}
            strokeWidth={5}
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
};

// ─── 2. GPU Shader Pipeline + 3-Tap Finite-Difference Normal Stencil ───────
export const GpuPipelineDiagram: React.FC<{
  timeSec: number;
  fps: number;
  startSec: number;
  tVertex: number;
  tFragment: number;
  tNormals: number;
}> = ({ timeSec, fps, startSec, tVertex, tFragment, tNormals }) => {
  const enter = spring({
    frame: Math.max(0, (timeSec - startSec) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });

  const activeStage =
    timeSec >= tNormals ? 3 : timeSec >= tFragment ? 2 : timeSec >= tVertex ? 1 : 0;

  const stages = [
    {
      num: "01",
      title: "Coarse Ocean Grid",
      sub: "Flat triangle mesh (~60×60)",
      color: VAPOR_COLORS.inkLightMuted,
      active: activeStage >= 0,
      highlight: activeStage === 0,
    },
    {
      num: "02",
      title: "Vertex Shader",
      sub: "Lifts mesh corners for silhouette",
      color: VAPOR_COLORS.warn,
      active: activeStage >= 1,
      highlight: activeStage === 1,
    },
    {
      num: "03",
      title: "Fragment Shader",
      sub: "2,073,600 pixels in parallel",
      color: VAPOR_COLORS.accent,
      active: activeStage >= 2,
      highlight: activeStage === 2,
    },
    {
      num: "04",
      title: "3-Tap Normal N",
      sub: "Per-pixel lighting facets",
      color: OCEAN_TEAL,
      active: activeStage >= 3,
      highlight: activeStage === 3,
    },
  ];

  // Live animated finite-difference wave curve
  const waveFn = (x: number) =>
    Math.sin(x * 0.013 - timeSec * 1.8) * 52 +
    Math.sin(x * 0.029 + timeSec * 1.1) * 18;

  const cx = 440;
  const epsPx = 46;
  const hC = waveFn(cx);
  const hX = waveFn(cx + epsPx);
  const slope = (hX - hC) / epsPx;
  const nx = -slope;
  const ny = 1.0;
  const invLen = 1 / Math.hypot(nx, ny);
  const N = { x: nx * invLen, y: ny * invLen };

  const surfPts: string[] = [];
  for (let x = 36; x <= 900; x += 8) {
    const y = 216 - waveFn(x);
    surfPts.push(`${x === 36 ? "M" : "L"}${x},${y.toFixed(1)}`);
  }

  const normalPop = spring({
    frame: Math.max(0, (timeSec - tNormals) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });

  return (
    <div
      style={{
        width: 1760,
        display: "flex",
        flexDirection: "column",
        gap: 30,
        opacity: enter,
      }}
    >
      {/* Top horizontal GPU pipeline */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: 24,
        }}
      >
        {stages.map((s) => (
          <div
            key={s.num}
            style={{
              borderRadius: 18,
              background: "#151515",
              border: `2px solid ${s.highlight ? s.color : "rgba(242,242,240,0.14)"}`,
              padding: "26px 28px",
              opacity: s.active ? 1 : 0.4,
              boxShadow: s.highlight ? "0 18px 48px rgba(0,0,0,0.5)" : "none",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 700, color: s.color }}>
              STAGE {s.num}
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
              {s.title}
            </div>
            <div style={{ fontSize: 20, color: VAPOR_COLORS.inkLightMuted, lineHeight: 1.4 }}>
              {s.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom interactive finite-difference normal visualizer */}
      <div
        style={{
          borderRadius: 20,
          background: "#151515",
          border: `2px solid ${activeStage === 3 ? OCEAN_TEAL : "rgba(242,242,240,0.14)"}`,
          padding: "30px 36px",
          display: "grid",
          gridTemplateColumns: "940px 1fr",
          gap: 36,
          alignItems: "center",
          opacity: 0.35 + normalPop * 0.65,
          boxShadow: "0 22px 60px rgba(0,0,0,0.48)",
        }}
      >
        <svg width={940} height={340} viewBox="0 0 940 340">
          {/* Water body fill */}
          <path
            d={`${surfPts.join(" ")} L900,318 L36,318 Z`}
            fill="rgba(56, 189, 248, 0.1)"
          />
          {/* Surface curve */}
          <path d={surfPts.join(" ")} fill="none" stroke={OCEAN_CYAN} strokeWidth={4.5} />

          {/* Sample vertical guide lines */}
          <line
            x1={cx}
            y1={216 - hC}
            x2={cx}
            y2={302}
            stroke="rgba(242,242,240,0.26)"
            strokeDasharray="5 5"
          />
          <line
            x1={cx + epsPx}
            y1={216 - hX}
            x2={cx + epsPx}
            y2={302}
            stroke="rgba(212,155,39,0.46)"
            strokeDasharray="5 5"
          />

          {/* Tangent chord between hC and hX */}
          <line
            x1={cx}
            y1={216 - hC}
            x2={cx + epsPx}
            y2={216 - hX}
            stroke={VAPOR_COLORS.warn}
            strokeWidth={4}
          />

          {/* Surface normal vector N */}
          <line
            x1={cx}
            y1={216 - hC}
            x2={cx + N.x * 116}
            y2={216 - hC - N.y * 116}
            stroke={OCEAN_TEAL}
            strokeWidth={5.5}
            strokeLinecap="round"
          />
          <circle
            cx={cx + N.x * 116}
            cy={216 - hC - N.y * 116}
            r={8}
            fill={OCEAN_TEAL}
          />
          <text
            x={cx + N.x * 128 + 14}
            y={216 - hC - N.y * 128 + 8}
            fill={OCEAN_TEAL}
            fontSize={24}
            fontWeight={700}
          >
            N ({N.x.toFixed(2)}, {N.y.toFixed(2)})
          </text>

          {/* Sample dots hC and hX */}
          <circle cx={cx} cy={216 - hC} r={9} fill={VAPOR_COLORS.inkLight} />
          <circle cx={cx + epsPx} cy={216 - hX} r={9} fill={VAPOR_COLORS.warn} />

          <text x={cx - 34} y={326} fill={VAPOR_COLORS.inkLight} fontSize={20} fontWeight={700}>
            hC
          </text>
          <text x={cx + epsPx - 10} y={326} fill={VAPOR_COLORS.warn} fontSize={20} fontWeight={700}>
            hX (+ε)
          </text>
        </svg>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 19, fontWeight: 700, color: OCEAN_TEAL, letterSpacing: "0.06em" }}>
            FINITE-DIFFERENCE NORMAL
          </div>
          <div
            style={{
              padding: "20px 24px",
              borderRadius: 14,
              background: "#101010",
              border: "1px solid rgba(242,242,240,0.12)",
              fontSize: 21,
              lineHeight: 1.7,
              color: VAPOR_COLORS.inkLight,
            }}
          >
            <div>
              <span style={{ color: VAPOR_COLORS.warn }}>hC</span> = height(xz)
            </div>
            <div>
              <span style={{ color: VAPOR_COLORS.warn }}>hX</span> = height(xz + vec2(ε, 0))
            </div>
            <div>
              <span style={{ color: VAPOR_COLORS.warn }}>hZ</span> = height(xz + vec2(0, ε))
            </div>
            <div style={{ marginTop: 10, color: OCEAN_TEAL, fontWeight: 700 }}>
              N = normalize(vec3(hC-hX, ε·0.86, hC-hZ))
            </div>
          </div>
          <div style={{ fontSize: 20, color: VAPOR_COLORS.inkLightMuted, lineHeight: 1.45 }}>
            3 height evaluations per pixel tilt fine ripples without subdividing millions of triangles.
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── 3. Water Optics: Fresnel + Subsurface Scattering + Cox-Munk Glitter ──
export const WaterOpticsDiagram: React.FC<{
  timeSec: number;
  fps: number;
  startSec: number;
  tFresnel: number;
  tSss: number;
  tGlitter: number;
}> = ({ timeSec, fps, startSec, tFresnel, tSss, tGlitter }) => {
  const enter = spring({
    frame: Math.max(0, (timeSec - startSec) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });

  const activeIdx =
    timeSec >= tGlitter + 1.5
      ? -1
      : timeSec >= tGlitter
        ? 2
        : timeSec >= tSss
          ? 1
          : timeSec >= tFresnel
            ? 0
            : -1;

  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.2);

  const cards = [
    {
      idx: 0,
      tag: "01  FRESNEL + BEER-LAMBERT",
      title: "Angle-Driven Mirror",
      color: OCEAN_CYAN,
      detail: "Straight down (F₀ = 2%): light enters & red absorbs first. Grazing angle (F → 100%): mirror sky reflection.",
      svg: (
        <svg width="100%" height={290} viewBox="0 0 500 290">
          {/* Water plane */}
          <rect x={16} y={150} width={468} height={124} rx={10} fill="rgba(14, 72, 108, 0.44)" />
          <line x1={16} y1={150} x2={484} y2={150} stroke={OCEAN_CYAN} strokeWidth={3} />

          {/* Steep ray -> penetrates, cleanly right of Beer-Lambert bars */}
          <line x1={212} y1={28} x2={236} y2={150} stroke="#f2f2f0" strokeWidth={3} />
          <line x1={236} y1={150} x2={252} y2={256} stroke={OCEAN_CYAN} strokeWidth={3} strokeDasharray="5 5" />
          <text x={24} y={54} fill="#f2f2f0" fontSize={19} fontWeight={700}>
            Steep: F ≈ 2%
          </text>
          {/* Beer-Lambert depth bars */}
          <rect x={26} y={176} width={30} height={10} rx={4} fill="#d94b3d" />
          <text x={66} y={187} fill="#d94b3d" fontSize={18} fontWeight={700}>R fades 1st</text>
          <rect x={26} y={206} width={68} height={10} rx={4} fill="#2fa36b" />
          <text x={104} y={217} fill="#2fa36b" fontSize={18} fontWeight={700}>G</text>
          <rect x={26} y={236} width={104} height={10} rx={4} fill="#38bdf8" />
          <text x={140} y={247} fill="#38bdf8" fontSize={18} fontWeight={700}>B deep</text>

          {/* Grazing ray -> reflects sky */}
          <line x1={282} y1={94} x2={364} y2={150} stroke={VAPOR_COLORS.warn} strokeWidth={3.5} />
          <line x1={364} y1={150} x2={468} y2={84} stroke={VAPOR_COLORS.accent} strokeWidth={4} />
          <text x={274} y={54} fill={VAPOR_COLORS.accent} fontSize={19} fontWeight={700}>
            Grazing: F → 98%
          </text>
          <circle cx={364} cy={150} r={6} fill={VAPOR_COLORS.accent} />
        </svg>
      ),
    },
    {
      idx: 1,
      tag: "02  SUBSURFACE SCATTERING",
      title: "Backlit Crest Glow",
      color: OCEAN_TEAL,
      detail: "Low sun rays pass straight through thin wave ridges, scattering emerald-turquoise glow toward the viewer.",
      svg: (
        <svg width="100%" height={290} viewBox="0 0 500 290">
          {/* Glowing sun */}
          <circle cx={68} cy={66} r={24 + pulse * 4} fill="rgba(232,93,42,0.28)" />
          <circle cx={68} cy={66} r={14} fill={VAPOR_COLORS.warn} />

          {/* Thin curling wave silhouette */}
          <path
            d="M 16 236 Q 134 228 206 146 Q 250 82 280 96 Q 302 108 320 158 Q 374 226 484 236 L 484 274 L 16 274 Z"
            fill="rgba(14, 72, 108, 0.52)"
            stroke={OCEAN_CYAN}
            strokeWidth={3}
          />
          {/* Translucent turquoise crest glow */}
          <ellipse
            cx={264}
            cy={136}
            rx={44}
            ry={26}
            fill={`rgba(45, 212, 191, ${0.36 + pulse * 0.24})`}
          />
          {/* Sun rays passing through crest to eye */}
          <line x1={88} y1={74} x2={232} y2={132} stroke={VAPOR_COLORS.warn} strokeWidth={3} strokeDasharray="7 5" />
          <line x1={232} y1={132} x2={302} y2={142} stroke={OCEAN_TEAL} strokeWidth={5} />
          <line x1={302} y1={142} x2={458} y2={102} stroke={OCEAN_TEAL} strokeWidth={3.5} />
          <text x={368} y={82} fill={OCEAN_TEAL} fontSize={20} fontWeight={700}>
            sssGlow
          </text>
          <text x={32} y={260} fill={VAPOR_COLORS.inkLightMuted} fontSize={17} fontWeight={600}>
            dot(V, -sunDir + N·0.45)^3.2
          </text>
        </svg>
      ),
    },
    {
      idx: 2,
      tag: "03  COX-MUNK MICROFACETS",
      title: "Sun Glitter Column",
      color: VAPOR_COLORS.warn,
      detail: "Wind tilts thousands of tiny wave slopes with variance σ²; Beckmann lobes scatter sunlight toward the eye.",
      svg: (
        <svg width="100%" height={290} viewBox="0 0 500 290">
          {/* Gaussian slope distribution curve */}
          <path
            d="M 42 114 Q 134 110 184 66 Q 250 12 316 66 Q 366 110 458 114"
            fill="rgba(212, 155, 39, 0.18)"
            stroke={VAPOR_COLORS.warn}
            strokeWidth={3}
          />
          <text x={166} y={136} fill={VAPOR_COLORS.warn} fontSize={18} fontWeight={700}>
            Beckmann σ²(wind)
          </text>

          {/* Microfacets catching sparkles */}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const fx = 58 + i * 64;
            const tilt = Math.sin(timeSec * 3.5 + i * 1.4) * 12;
            const sparkle = Math.pow(Math.max(0, Math.cos(timeSec * 3.5 + i * 1.4)), 4);
            return (
              <g key={i}>
                <line
                  x1={fx - 20}
                  y1={216 - tilt * 0.55}
                  x2={fx + 20}
                  y2={216 + tilt * 0.55}
                  stroke={sparkle > 0.45 ? VAPOR_COLORS.warn : OCEAN_CYAN}
                  strokeWidth={4.5}
                  strokeLinecap="round"
                />
                {sparkle > 0.35 ? (
                  <circle
                    cx={fx}
                    cy={200}
                    r={4 + sparkle * 7}
                    fill={`rgba(255, 208, 120, ${sparkle})`}
                  />
                ) : null}
              </g>
            );
          })}
          <text x={32} y={266} fill={VAPOR_COLORS.inkLightMuted} fontSize={17} fontWeight={600}>
            exp(-tan²θ / σ²) / (π · σ² · cos⁴θ)
          </text>
        </svg>
      ),
    },
  ];

  return (
    <div
      style={{
        width: 1760,
        display: "grid",
        gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
        gap: 28,
        opacity: enter,
      }}
    >
      {cards.map((c) => {
        const isCurrent = activeIdx === -1 || activeIdx === c.idx;
        return (
          <div
            key={c.tag}
            style={{
              borderRadius: 20,
              background: "#151515",
              border: `2px solid ${isCurrent ? c.color : "rgba(242,242,240,0.14)"}`,
              padding: "28px 28px",
              opacity: isCurrent ? 1 : 0.42,
              boxShadow: isCurrent ? "0 22px 58px rgba(0,0,0,0.5)" : "none",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div style={{ fontSize: 17, fontWeight: 700, color: c.color, letterSpacing: "0.06em" }}>
              {c.tag}
            </div>
            <div style={{ fontSize: 30, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
              {c.title}
            </div>
            <div
              style={{
                borderRadius: 14,
                background: "#101010",
                border: "1px solid rgba(242,242,240,0.1)",
                padding: 10,
                display: "flex",
                justifyContent: "center",
              }}
            >
              {c.svg}
            </div>
            <div style={{ fontSize: 20, lineHeight: 1.48, color: VAPOR_COLORS.inkLightMuted }}>
              {c.detail}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ─── 4. GPU Optimization Panel: Live Distance-LOD Graph + 4 Cards ──────────
export const OptimizationPanel: React.FC<{
  timeSec: number;
  fps: number;
  startSec: number;
  tLod: number;
  tAa: number;
  tArch: number;
}> = ({ timeSec, fps, startSec, tLod, tAa, tArch }) => {
  const enter = spring({
    frame: Math.max(0, (timeSec - startSec) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });

  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  // Plot detailAtten(dist) & eps(dist) from 0m to 900m
  const gx0 = 56;
  const gw = 668;
  const gy0 = 74;
  const gh = 390;

  const attenPts: string[] = [];
  const epsPts: string[] = [];
  for (let i = 0; i <= 90; i++) {
    const dist = (i / 90) * 900;
    const x = gx0 + (dist / 900) * gw;
    const atten = 1 - smoothstep(65, 760, dist);
    const epsNorm = smoothstep(48, 640, dist);
    attenPts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${(gy0 + (1 - atten) * gh).toFixed(1)}`);
    epsPts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${(gy0 + (1 - epsNorm) * gh).toFixed(1)}`);
  }

  const scanDist = interpolate(
    (timeSec - startSec) % 10,
    [0, 5, 10],
    [40, 840, 40],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const scanX = gx0 + (scanDist / 900) * gw;
  const scanAtten = 1 - smoothstep(65, 760, scanDist);
  const scanEps = 0.28 + (2.6 - 0.28) * smoothstep(48, 640, scanDist);
  const branchSkipped = scanAtten <= 0.02;

  const activeGroup =
    timeSec >= tArch ? 2 : timeSec >= tAa ? 1 : timeSec >= tLod ? 0 : -1;

  const cards = [
    {
      icon: "cpu" as const,
      title: "Dynamic Branch LOD",
      code: "if (detailAtten > 0.02)",
      detail: "Past 760m, skips 4th wave octave, domain-warped fBm chop & capillary noise.",
      color: VAPOR_COLORS.ok,
      highlight: activeGroup === 0 || activeGroup === -1,
    },
    {
      icon: "shield" as const,
      title: "fwidth() Anti-Aliasing",
      code: "length(fwidth(vWorldPos.xz))",
      detail: "Widens normal step ε and fades sub-pixel rain rings to stop horizon shimmer.",
      color: VAPOR_COLORS.warn,
      highlight: activeGroup === 1 || activeGroup === -1,
    },
    {
      icon: "code" as const,
      title: "Zero-Texture + Instancing",
      code: "InstancedMesh (1 draw call)",
      detail: "Zero ocean texture fetches; coastal trees batched into one GPU draw call.",
      color: OCEAN_CYAN,
      highlight: activeGroup === 2 || activeGroup === -1,
    },
    {
      icon: "terminal" as const,
      title: "QualityTier & DPR Budget",
      code: "low / high · 0.5× software DPR",
      detail: "Automatically scales shader passes & pixel ratio on slower / integrated GPUs.",
      color: VAPOR_COLORS.accent,
      highlight: activeGroup === 2 || activeGroup === -1,
    },
  ];

  return (
    <div
      style={{
        width: 1760,
        display: "grid",
        gridTemplateColumns: "800px 1fr",
        gap: 32,
        alignItems: "stretch",
        opacity: enter,
      }}
    >
      {/* Left: Live Distance-LOD & Adaptive Epsilon Curve Graph */}
      <div
        style={{
          borderRadius: 20,
          background: "#151515",
          border: `2px solid ${activeGroup === 0 || activeGroup === 1 ? VAPOR_COLORS.ok : "rgba(242,242,240,0.14)"}`,
          padding: "28px 30px 24px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          boxShadow: "0 22px 58px rgba(0,0,0,0.48)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 26, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
            Distance-LOD &amp; Normal Step
          </span>
          <span
            style={{
              fontSize: 17,
              fontWeight: 700,
              color: branchSkipped ? VAPOR_COLORS.ok : VAPOR_COLORS.warn,
              padding: "6px 12px",
              borderRadius: 8,
              background: "#101010",
              border: "1px solid rgba(242,242,240,0.14)",
            }}
          >
            {Math.round(scanDist)}m · {branchSkipped ? "fBm SKIPPED" : "FULL DETAIL"}
          </span>
        </div>

        <svg width="100%" height={530} viewBox="0 0 760 530">
          {/* Shaded branch-skip zone (> 760m) */}
          <rect
            x={gx0 + (760 / 900) * gw}
            y={gy0}
            width={((900 - 760) / 900) * gw}
            height={gh}
            fill="rgba(47, 163, 107, 0.16)"
          />
          <text
            x={gx0 + (772 / 900) * gw}
            y={gy0 + 30}
            fill={VAPOR_COLORS.ok}
            fontSize={17}
            fontWeight={700}
          >
            SKIP
          </text>

          {/* Gridlines */}
          {[0, 0.5, 1].map((v) => (
            <line
              key={v}
              x1={gx0}
              y1={gy0 + v * gh}
              x2={gx0 + gw}
              y2={gy0 + v * gh}
              stroke="rgba(242,242,240,0.12)"
              strokeDasharray="5 6"
            />
          ))}

          {/* Axes */}
          <line x1={gx0} y1={gy0} x2={gx0} y2={gy0 + gh} stroke="rgba(242,242,240,0.3)" strokeWidth={2} />
          <line x1={gx0} y1={gy0 + gh} x2={gx0 + gw} y2={gy0 + gh} stroke="rgba(242,242,240,0.3)" strokeWidth={2} />

          {/* Curves */}
          <path d={attenPts.join(" ")} fill="none" stroke={VAPOR_COLORS.ok} strokeWidth={5} />
          <path d={epsPts.join(" ")} fill="none" stroke={VAPOR_COLORS.warn} strokeWidth={4.5} strokeDasharray="10 6" />

          {/* Scanner line */}
          <line
            x1={scanX}
            y1={gy0 - 8}
            x2={scanX}
            y2={gy0 + gh + 8}
            stroke={VAPOR_COLORS.inkLight}
            strokeWidth={2.2}
            strokeDasharray="4 5"
          />
          <circle
            cx={scanX}
            cy={gy0 + (1 - scanAtten) * gh}
            r={8.5}
            fill={VAPOR_COLORS.ok}
          />
          <circle
            cx={scanX}
            cy={gy0 + (1 - (scanEps - 0.28) / (2.6 - 0.28)) * gh}
            r={8.5}
            fill={VAPOR_COLORS.warn}
          />

          {/* Axis labels */}
          <text x={gx0} y={gy0 + gh + 36} fill={VAPOR_COLORS.inkLightMuted} fontSize={18}>0m</text>
          <text x={gx0 + gw * 0.33 - 20} y={gy0 + gh + 36} fill={VAPOR_COLORS.inkLightMuted} fontSize={18}>300m</text>
          <text x={gx0 + gw * 0.67 - 20} y={gy0 + gh + 36} fill={VAPOR_COLORS.inkLightMuted} fontSize={18}>600m</text>
          <text x={gx0 + gw - 48} y={gy0 + gh + 36} fill={VAPOR_COLORS.inkLightMuted} fontSize={18}>900m</text>

          {/* Legend */}
          <text x={gx0} y={42} fill={VAPOR_COLORS.ok} fontSize={20} fontWeight={700}>
            ━━ detailAtten = {scanAtten.toFixed(2)}
          </text>
          <text x={gx0 + 340} y={42} fill={VAPOR_COLORS.warn} fontSize={20} fontWeight={700}>
            ┄┄ eps = {scanEps.toFixed(2)}m
          </text>
        </svg>
      </div>

      {/* Right: 2×2 Concrete Optimization Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 24,
        }}
      >
        {cards.map((c) => (
          <div
            key={c.title}
            style={{
              borderRadius: 18,
              background: "#151515",
              border: `2px solid ${c.highlight ? c.color : "rgba(242,242,240,0.14)"}`,
              padding: "26px 26px",
              opacity: c.highlight ? 1 : 0.44,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: 14,
              boxShadow: c.highlight ? "0 18px 48px rgba(0,0,0,0.45)" : "none",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <NerdIcon name={c.icon} size={28} color={c.color} />
                <span style={{ fontSize: 24, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
                  {c.title}
                </span>
              </div>
              <div
                style={{
                  padding: "9px 14px",
                  borderRadius: 9,
                  background: "#101010",
                  border: "1px solid rgba(242,242,240,0.12)",
                  fontSize: 17,
                  fontWeight: 700,
                  color: c.color,
                }}
              >
                {c.code}
              </div>
            </div>
            <div style={{ fontSize: 19, lineHeight: 1.48, color: VAPOR_COLORS.inkLightMuted }}>
              {c.detail}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── 5. L&D Synthesis & Recap: Unified 4-Stage Mental Model ───────────────
export const PipelineRecap: React.FC<{
  timeSec: number;
  fps: number;
  startSec: number;
  tStep1: number;
  tStep2: number;
  tStep3: number;
  tStep4: number;
  renderPreview: React.ReactNode;
}> = ({
  timeSec,
  fps,
  startSec,
  tStep1,
  tStep2,
  tStep3,
  tStep4,
  renderPreview,
}) => {
  const enter = spring({
    frame: Math.max(0, (timeSec - startSec) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });

  const activeIdx =
    timeSec >= tStep4 + 2.8
      ? -1
      : timeSec >= tStep4 - 0.15
        ? 3
        : timeSec >= tStep3 - 0.15
          ? 2
          : timeSec >= tStep2 - 0.15
            ? 1
            : timeSec >= tStep1 - 0.15
              ? 0
              : -1;

  const rows = [
    {
      num: "01",
      label: "WAVE SHAPE",
      title: "Phase-warped trochoids + multi-octave fBm",
      formula: "pow(0.5 + 0.5·sin(p1 + warp), 1.65)",
      color: OCEAN_CYAN,
    },
    {
      num: "02",
      label: "3D NORMALS",
      title: "Per-pixel 3-tap finite differences in fragment shader",
      formula: "normalize(vec3(hC-hX, ε·0.86, hC-hZ))",
      color: VAPOR_COLORS.warn,
    },
    {
      num: "03",
      label: "WATER OPTICS",
      title: "Rough-sea Fresnel, backlit SSS glow & Cox-Munk glitter",
      formula: "acesFilm(mix(deep + sss, sky, fres) + glitter)",
      color: VAPOR_COLORS.accent,
    },
    {
      num: "04",
      label: "60 FPS SPEED",
      title: "Distance-LOD branches, fwidth() AA & zero textures",
      formula: "if (detailAtten > 0.02) · fwidth(xz)",
      color: VAPOR_COLORS.ok,
    },
  ];

  return (
    <div
      style={{
        width: 1760,
        display: "grid",
        gridTemplateColumns: "1fr 660px",
        gap: 34,
        alignItems: "center",
        opacity: enter,
      }}
    >
      {/* Left: 4 connected synthesis takeaways */}
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {rows.map((r, idx) => {
          const isCur = activeIdx === -1 || activeIdx === idx;
          return (
            <div
              key={r.num}
              style={{
                borderRadius: 18,
                background: "#151515",
                border: `2px solid ${isCur ? r.color : "rgba(242,242,240,0.14)"}`,
                padding: "22px 28px",
                opacity: isCur ? 1 : 0.42,
                boxShadow: isCur ? "0 18px 46px rgba(0,0,0,0.48)" : "none",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 17, fontWeight: 700, color: r.color, letterSpacing: "0.08em" }}>
                  {r.num}  ·  {r.label}
                </span>
                <span style={{ fontSize: 17, fontWeight: 600, color: r.color, opacity: 0.94 }}>
                  {r.formula}
                </span>
              </div>
              <div style={{ fontSize: 25, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
                {r.title}
              </div>
            </div>
          );
        })}
      </div>

      {/* Right: Live completed ocean proving all 4 layers working together */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "center" }}>
        {renderPreview}
        <div
          style={{
            fontSize: 20,
            color: VAPOR_COLORS.inkLightMuted,
            letterSpacing: "0.02em",
          }}
        >
          All 4 layers running live at <strong style={{ color: VAPOR_COLORS.ok }}>60 fps</strong>
        </div>
      </div>
    </div>
  );
};
