import React from "react";
import { interpolate, spring } from "remotion";
import { NerdIcon } from "../../engine/brand";
import { VAPOR_COLORS, VAPOR_SPRINGS } from "../../engine/tokens";

const OCEAN_CYAN = "#38bdf8";
const OCEAN_TEAL = "#2dd4bf";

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
    const x = 40 + u * 640;
    const y = 104 - Math.sin(u * Math.PI * 4 - phase) * 32;
    sinePts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }

  // Build Gerstner trochoidal wave path + circular orbits
  const trochPts: string[] = [];
  const R = 36;
  for (let i = 0; i <= 120; i++) {
    const u = i / 120;
    const theta = u * Math.PI * 4 - phase;
    const x = 40 + u * 640 - Math.sin(theta) * (R * 0.88);
    const y = 296 - Math.cos(theta) * R;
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
      const x = 36 + u * 648;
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
        width: 1520,
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 32,
        opacity: enter,
      }}
    >
      {/* Left panel: Plain Sine vs Gerstner Circular Orbits */}
      <div
        style={{
          borderRadius: 18,
          background: "#151515",
          border: `1.5px solid ${timeSec >= tTrochoid && timeSec < tOctaves ? OCEAN_CYAN : "rgba(242,242,240,0.14)"}`,
          padding: "28px 30px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
          boxShadow: "0 20px 56px rgba(0,0,0,0.45)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
            Sine vs. Gerstner Trochoid
          </span>
          <span style={{ fontSize: 15, color: VAPOR_COLORS.inkLightMuted }}>
            1802 circular orbits
          </span>
        </div>

        <svg width={720} height={410} viewBox="0 0 720 410">
          {/* Plain sine row */}
          <text x={40} y={42} fill={VAPOR_COLORS.err} fontSize={16} fontWeight={700}>
            PLAIN SINE  y = A·sin(kx - ωt)   [too round &amp; plastic]
          </text>
          <line
            x1={40}
            y1={104}
            x2={680}
            y2={104}
            stroke="rgba(242,242,240,0.12)"
            strokeDasharray="4 6"
          />
          <path
            d={sinePts.join(" ")}
            fill="none"
            stroke="rgba(217, 75, 61, 0.78)"
            strokeWidth={3.5}
          />

          {/* Divider */}
          <line x1={30} y1={174} x2={690} y2={174} stroke="rgba(242,242,240,0.09)" />

          {/* Gerstner trochoid row */}
          <g opacity={0.22 + trochPop * 0.78}>
            <text x={40} y={214} fill={OCEAN_CYAN} fontSize={16} fontWeight={700}>
              GERSTNER TROCHOID   [sharp crests + wide troughs]
            </text>
            <line
              x1={40}
              y1={296}
              x2={680}
              y2={296}
              stroke="rgba(56,189,248,0.16)"
              strokeDasharray="4 6"
            />
            {/* Circular particle orbits */}
            {orbits.map((u, i) => {
              const cx = 40 + u * 640;
              const cy = 296;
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
                    stroke="rgba(56, 189, 248, 0.24)"
                    strokeWidth={1.6}
                    strokeDasharray="3 4"
                  />
                  <line
                    x1={cx}
                    y1={cy}
                    x2={px}
                    y2={py}
                    stroke="rgba(232, 93, 42, 0.65)"
                    strokeWidth={2}
                  />
                  <circle cx={cx} cy={cy} r={3} fill="rgba(242,242,240,0.35)" />
                  <circle cx={px} cy={py} r={6.5} fill={VAPOR_COLORS.accent} />
                </g>
              );
            })}
            <path
              d={trochPts.join(" ")}
              fill="none"
              stroke={OCEAN_CYAN}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            <text x={40} y={386} fill={VAPOR_COLORS.inkLightMuted} fontSize={15}>
              Particles orbit clockwise — crowding at crests, stretching across troughs
            </text>
          </g>
        </svg>
      </div>

      {/* Right panel: vapor.town Multi-Octave Wave Sum */}
      <div
        style={{
          borderRadius: 18,
          background: "#151515",
          border: `1.5px solid ${timeSec >= tOctaves ? VAPOR_COLORS.ok : "rgba(242,242,240,0.14)"}`,
          padding: "28px 30px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
          opacity: 0.3 + octPop * 0.7,
          boxShadow: "0 20px 56px rgba(0,0,0,0.45)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
            oceanWaveHeight() Sum
          </span>
          <span style={{ fontSize: 15, color: OCEAN_TEAL }}>
            vapor.town multi-octave
          </span>
        </div>

        <svg width={720} height={410} viewBox="0 0 720 410">
          {/* Layer 1 */}
          <text x={36} y={30} fill={OCEAN_CYAN} fontSize={14} fontWeight={600}>
            1. Primary Pacific groundswell  pow(0.5 + 0.5·sin(p1 + warp), 1.65)
          </text>
          <path d={buildWaveTrace(w1, 66, 22)} fill="none" stroke={OCEAN_CYAN} strokeWidth={2.8} />

          {/* Layer 2 */}
          <text x={36} y={114} fill={VAPOR_COLORS.warn} fontSize={14} fontWeight={600}>
            2. Oblique secondary cross-swell
          </text>
          <path d={buildWaveTrace(w2, 146, 20)} fill="none" stroke={VAPOR_COLORS.warn} strokeWidth={2.4} />

          {/* Layer 3 */}
          <text x={36} y={192} fill={VAPOR_COLORS.accent} fontSize={14} fontWeight={600}>
            3. Mid-scale wind waves + 4. Domain-warped fBm chop (LOD-gated)
          </text>
          <path
            d={buildWaveTrace((u) => w3(u) + w4(u), 226, 20)}
            fill="none"
            stroke={VAPOR_COLORS.accent}
            strokeWidth={2.2}
          />

          {/* Sum divider */}
          <line x1={36} y1={270} x2={684} y2={270} stroke="rgba(242,242,240,0.14)" />
          <text x={36} y={302} fill={OCEAN_TEAL} fontSize={16} fontWeight={700}>
            Σ COMPOSITE PACIFIC SURFACE
          </text>
          <path
            d={buildWaveTrace(wSum, 354, 42)}
            fill="none"
            stroke={OCEAN_TEAL}
            strokeWidth={4}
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
    Math.sin(x * 0.014 - timeSec * 1.8) * 38 +
    Math.sin(x * 0.031 + timeSec * 1.1) * 14;

  const cx = 420;
  const epsPx = 36;
  const hC = waveFn(cx);
  const hX = waveFn(cx + epsPx);
  const slope = (hX - hC) / epsPx;
  const nx = -slope;
  const ny = 1.0;
  const invLen = 1 / Math.hypot(nx, ny);
  const N = { x: nx * invLen, y: ny * invLen };

  const surfPts: string[] = [];
  for (let x = 40; x <= 800; x += 8) {
    const y = 148 - waveFn(x);
    surfPts.push(`${x === 40 ? "M" : "L"}${x},${y.toFixed(1)}`);
  }

  const normalPop = spring({
    frame: Math.max(0, (timeSec - tNormals) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });

  return (
    <div
      style={{
        width: 1520,
        display: "flex",
        flexDirection: "column",
        gap: 28,
        opacity: enter,
      }}
    >
      {/* Top horizontal GPU pipeline */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: 22,
        }}
      >
        {stages.map((s) => (
          <div
            key={s.num}
            style={{
              borderRadius: 16,
              background: "#151515",
              border: `2px solid ${s.highlight ? s.color : "rgba(242,242,240,0.14)"}`,
              padding: "22px 24px",
              opacity: s.active ? 1 : 0.38,
              boxShadow: s.highlight ? "0 18px 46px rgba(0,0,0,0.5)" : "none",
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div style={{ fontSize: 15, fontWeight: 700, color: s.color }}>
              STAGE {s.num}
            </div>
            <div style={{ fontSize: 23, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
              {s.title}
            </div>
            <div style={{ fontSize: 16, color: VAPOR_COLORS.inkLightMuted, lineHeight: 1.4 }}>
              {s.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom interactive finite-difference normal visualizer */}
      <div
        style={{
          borderRadius: 18,
          background: "#151515",
          border: `1.5px solid ${activeStage === 3 ? OCEAN_TEAL : "rgba(242,242,240,0.14)"}`,
          padding: "26px 32px",
          display: "grid",
          gridTemplateColumns: "840px 1fr",
          gap: 32,
          alignItems: "center",
          opacity: 0.35 + normalPop * 0.65,
          boxShadow: "0 22px 60px rgba(0,0,0,0.48)",
        }}
      >
        <svg width={840} height={240} viewBox="0 0 840 240">
          {/* Water body fill */}
          <path
            d={`${surfPts.join(" ")} L800,230 L40,230 Z`}
            fill="rgba(56, 189, 248, 0.09)"
          />
          {/* Surface curve */}
          <path d={surfPts.join(" ")} fill="none" stroke={OCEAN_CYAN} strokeWidth={3.5} />

          {/* Sample vertical guide lines */}
          <line
            x1={cx}
            y1={148 - hC}
            x2={cx}
            y2={215}
            stroke="rgba(242,242,240,0.22)"
            strokeDasharray="4 4"
          />
          <line
            x1={cx + epsPx}
            y1={148 - hX}
            x2={cx + epsPx}
            y2={215}
            stroke="rgba(212,155,39,0.4)"
            strokeDasharray="4 4"
          />

          {/* Tangent chord between hC and hX */}
          <line
            x1={cx}
            y1={148 - hC}
            x2={cx + epsPx}
            y2={148 - hX}
            stroke={VAPOR_COLORS.warn}
            strokeWidth={3}
          />

          {/* Surface normal vector N */}
          <line
            x1={cx}
            y1={148 - hC}
            x2={cx + N.x * 84}
            y2={148 - hC - N.y * 84}
            stroke={OCEAN_TEAL}
            strokeWidth={4.5}
            strokeLinecap="round"
          />
          <circle
            cx={cx + N.x * 84}
            cy={148 - hC - N.y * 84}
            r={6}
            fill={OCEAN_TEAL}
          />
          <text
            x={cx + N.x * 96 + 10}
            y={148 - hC - N.y * 84 + 5}
            fill={OCEAN_TEAL}
            fontSize={19}
            fontWeight={700}
          >
            N ({N.x.toFixed(2)}, {N.y.toFixed(2)})
          </text>

          {/* Sample dots hC and hX */}
          <circle cx={cx} cy={148 - hC} r={7} fill={VAPOR_COLORS.inkLight} />
          <circle cx={cx + epsPx} cy={148 - hX} r={7} fill={VAPOR_COLORS.warn} />

          <text x={cx - 32} y={228} fill={VAPOR_COLORS.inkLight} fontSize={15} fontWeight={700}>
            hC
          </text>
          <text x={cx + epsPx - 8} y={228} fill={VAPOR_COLORS.warn} fontSize={15} fontWeight={700}>
            hX (+ε)
          </text>
        </svg>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: OCEAN_TEAL, letterSpacing: "0.06em" }}>
            FINITE-DIFFERENCE NORMAL
          </div>
          <div
            style={{
              padding: "16px 18px",
              borderRadius: 12,
              background: "#101010",
              border: "1px solid rgba(242,242,240,0.12)",
              fontSize: 17,
              lineHeight: 1.65,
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
            <div style={{ marginTop: 8, color: OCEAN_TEAL, fontWeight: 700 }}>
              N = normalize(vec3(hC-hX, ε·0.86, hC-hZ))
            </div>
          </div>
          <div style={{ fontSize: 16, color: VAPOR_COLORS.inkLightMuted, lineHeight: 1.45 }}>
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
        <svg width={420} height={210} viewBox="0 0 420 210">
          {/* Water plane */}
          <rect x={16} y={112} width={388} height={86} rx={8} fill="rgba(14, 72, 108, 0.42)" />
          <line x1={16} y1={112} x2={404} y2={112} stroke={OCEAN_CYAN} strokeWidth={2.5} />

          {/* Steep ray -> penetrates, RGB absorption bars */}
          <line x1={146} y1={24} x2={166} y2={112} stroke="#f2f2f0" strokeWidth={2.5} />
          <line x1={166} y1={112} x2={178} y2={184} stroke={OCEAN_CYAN} strokeWidth={2.5} strokeDasharray="4 4" />
          <text x={28} y={42} fill="#f2f2f0" fontSize={13} fontWeight={700}>
            Steep: F ≈ 2%
          </text>
          {/* Beer-Lambert depth bars */}
          <rect x={28} y={132} width={22} height={7} rx={3} fill="#d94b3d" />
          <text x={56} y={140} fill="#d94b3d" fontSize={12}>R fades 1st</text>
          <rect x={28} y={150} width={52} height={7} rx={3} fill="#2fa36b" />
          <text x={86} y={158} fill="#2fa36b" fontSize={12}>G</text>
          <rect x={28} y={168} width={76} height={7} rx={3} fill="#38bdf8" />
          <text x={110} y={176} fill="#38bdf8" fontSize={12}>B deep</text>

          {/* Grazing ray -> reflects sky */}
          <line x1={210} y1={66} x2={292} y2={112} stroke={VAPOR_COLORS.warn} strokeWidth={3} />
          <line x1={292} y1={112} x2={382} y2={60} stroke={VAPOR_COLORS.accent} strokeWidth={3.5} />
          <text x={238} y={42} fill={VAPOR_COLORS.accent} fontSize={13} fontWeight={700}>
            Grazing: F → 98%
          </text>
          <circle cx={292} cy={112} r={5} fill={VAPOR_COLORS.accent} />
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
        <svg width={420} height={210} viewBox="0 0 420 210">
          {/* Glowing sun */}
          <circle cx={58} cy={52} r={18 + pulse * 3} fill="rgba(232,93,42,0.28)" />
          <circle cx={58} cy={52} r={11} fill={VAPOR_COLORS.warn} />

          {/* Thin curling wave silhouette */}
          <path
            d="M 16 178 Q 115 172 175 112 Q 212 64 236 74 Q 254 84 268 122 Q 312 170 404 178 L 404 198 L 16 198 Z"
            fill="rgba(14, 72, 108, 0.5)"
            stroke={OCEAN_CYAN}
            strokeWidth={2.5}
          />
          {/* Translucent turquoise crest glow */}
          <ellipse
            cx={224}
            cy={102}
            rx={34}
            ry={20}
            fill={`rgba(45, 212, 191, ${0.34 + pulse * 0.24})`}
          />
          {/* Sun rays passing through crest to eye */}
          <line x1={74} y1={58} x2={196} y2={98} stroke={VAPOR_COLORS.warn} strokeWidth={2.5} strokeDasharray="6 4" />
          <line x1={196} y1={98} x2={252} y2={106} stroke={OCEAN_TEAL} strokeWidth={4} />
          <line x1={252} y1={106} x2={376} y2={78} stroke={OCEAN_TEAL} strokeWidth={2.8} />
          <text x={324} y={64} fill={OCEAN_TEAL} fontSize={13} fontWeight={700}>
            sssGlow
          </text>
          <text x={30} y={190} fill={VAPOR_COLORS.inkLightMuted} fontSize={12}>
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
      detail: "Wind tilts thousands of tiny wave slopes with variance σ²; Beckmann lobes scatter sunlight along the view axis.",
      svg: (
        <svg width={420} height={210} viewBox="0 0 420 210">
          {/* Gaussian slope distribution curve */}
          <path
            d="M 40 82 Q 115 80 155 48 Q 210 8 265 48 Q 305 80 380 82"
            fill="rgba(212, 155, 39, 0.16)"
            stroke={VAPOR_COLORS.warn}
            strokeWidth={2.5}
          />
          <text x={156} y={96} fill={VAPOR_COLORS.warn} fontSize={12} fontWeight={700}>
            Beckmann σ²(wind)
          </text>

          {/* Microfacets catching sparkles */}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const fx = 52 + i * 52;
            const tilt = Math.sin(timeSec * 3.5 + i * 1.4) * 10;
            const sparkle = Math.pow(Math.max(0, Math.cos(timeSec * 3.5 + i * 1.4)), 4);
            return (
              <g key={i}>
                <line
                  x1={fx - 16}
                  y1={164 - tilt * 0.5}
                  x2={fx + 16}
                  y2={164 + tilt * 0.5}
                  stroke={sparkle > 0.45 ? VAPOR_COLORS.warn : OCEAN_CYAN}
                  strokeWidth={3.5}
                  strokeLinecap="round"
                />
                {sparkle > 0.35 ? (
                  <circle
                    cx={fx}
                    cy={152}
                    r={3 + sparkle * 6}
                    fill={`rgba(255, 208, 120, ${sparkle})`}
                  />
                ) : null}
              </g>
            );
          })}
          <text x={36} y={194} fill={VAPOR_COLORS.inkLightMuted} fontSize={12}>
            exp(-tan²θ / σ²) / (π · σ² · cos⁴θ)
          </text>
        </svg>
      ),
    },
  ];

  return (
    <div
      style={{
        width: 1540,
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
              borderRadius: 18,
              background: "#151515",
              border: `1.5px solid ${isCurrent ? c.color : "rgba(242,242,240,0.14)"}`,
              padding: "24px 26px",
              opacity: isCurrent ? 1 : 0.42,
              boxShadow: isCurrent ? "0 20px 56px rgba(0,0,0,0.48)" : "none",
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: c.color, letterSpacing: "0.06em" }}>
              {c.tag}
            </div>
            <div style={{ fontSize: 25, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
              {c.title}
            </div>
            <div
              style={{
                borderRadius: 12,
                background: "#101010",
                border: "1px solid rgba(242,242,240,0.1)",
                padding: 8,
                display: "flex",
                justifyContent: "center",
              }}
            >
              {c.svg}
            </div>
            <div style={{ fontSize: 16, lineHeight: 1.5, color: VAPOR_COLORS.inkLightMuted }}>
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
  const gx0 = 64;
  const gw = 580;
  const gy0 = 56;
  const gh = 264;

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

  // Animated distance scanner moving across 40m .. 850m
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
      detail: "Zero ocean texture fetches; coastal conifers batched into one GPU draw call.",
      color: OCEAN_CYAN,
      highlight: activeGroup === 2 || activeGroup === -1,
    },
    {
      icon: "terminal" as const,
      title: "QualityTier & DPR Budget",
      code: "low / high  ·  0.5× software DPR",
      detail: "Automatically scales shader passes & pixel ratio for integrated / software GPUs.",
      color: VAPOR_COLORS.accent,
      highlight: activeGroup === 2 || activeGroup === -1,
    },
  ];

  return (
    <div
      style={{
        width: 1540,
        display: "grid",
        gridTemplateColumns: "690px 1fr",
        gap: 30,
        alignItems: "stretch",
        opacity: enter,
      }}
    >
      {/* Left: Live Distance-LOD & Adaptive Epsilon Curve Graph */}
      <div
        style={{
          borderRadius: 18,
          background: "#151515",
          border: `1.5px solid ${activeGroup === 0 || activeGroup === 1 ? VAPOR_COLORS.ok : "rgba(242,242,240,0.14)"}`,
          padding: "26px 26px 22px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          boxShadow: "0 20px 56px rgba(0,0,0,0.48)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 21, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
            Distance-LOD &amp; Normal Step
          </span>
          <span
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: branchSkipped ? VAPOR_COLORS.ok : VAPOR_COLORS.warn,
              padding: "4px 10px",
              borderRadius: 7,
              background: "#101010",
              border: "1px solid rgba(242,242,240,0.14)",
            }}
          >
            {Math.round(scanDist)}m · {branchSkipped ? "fBm SKIPPED" : "FULL DETAIL"}
          </span>
        </div>

        <svg width={656} height={378} viewBox="0 0 656 378">
          {/* Shaded branch-skip zone (> 760m) */}
          <rect
            x={gx0 + (760 / 900) * gw}
            y={gy0}
            width={((900 - 760) / 900) * gw}
            height={gh}
            fill="rgba(47, 163, 107, 0.14)"
          />
          <text
            x={gx0 + (770 / 900) * gw}
            y={gy0 + 22}
            fill={VAPOR_COLORS.ok}
            fontSize={12}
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
              stroke="rgba(242,242,240,0.1)"
              strokeDasharray="4 5"
            />
          ))}

          {/* Axes */}
          <line x1={gx0} y1={gy0} x2={gx0} y2={gy0 + gh} stroke="rgba(242,242,240,0.28)" />
          <line x1={gx0} y1={gy0 + gh} x2={gx0 + gw} y2={gy0 + gh} stroke="rgba(242,242,240,0.28)" />

          {/* Curves */}
          <path d={attenPts.join(" ")} fill="none" stroke={VAPOR_COLORS.ok} strokeWidth={4} />
          <path d={epsPts.join(" ")} fill="none" stroke={VAPOR_COLORS.warn} strokeWidth={3.5} strokeDasharray="8 5" />

          {/* Scanner line */}
          <line
            x1={scanX}
            y1={gy0 - 6}
            x2={scanX}
            y2={gy0 + gh + 6}
            stroke={VAPOR_COLORS.inkLight}
            strokeWidth={1.8}
            strokeDasharray="3 4"
          />
          <circle
            cx={scanX}
            cy={gy0 + (1 - scanAtten) * gh}
            r={6.5}
            fill={VAPOR_COLORS.ok}
          />
          <circle
            cx={scanX}
            cy={gy0 + (1 - (scanEps - 0.28) / (2.6 - 0.28)) * gh}
            r={6.5}
            fill={VAPOR_COLORS.warn}
          />

          {/* Axis labels */}
          <text x={gx0} y={gy0 + gh + 26} fill={VAPOR_COLORS.inkLightMuted} fontSize={13}>0m</text>
          <text x={gx0 + gw * 0.33} y={gy0 + gh + 26} fill={VAPOR_COLORS.inkLightMuted} fontSize={13}>300m</text>
          <text x={gx0 + gw * 0.67} y={gy0 + gh + 26} fill={VAPOR_COLORS.inkLightMuted} fontSize={13}>600m</text>
          <text x={gx0 + gw - 36} y={gy0 + gh + 26} fill={VAPOR_COLORS.inkLightMuted} fontSize={13}>900m</text>

          {/* Legend */}
          <text x={gx0} y={32} fill={VAPOR_COLORS.ok} fontSize={14} fontWeight={700}>
            ━━ detailAtten = {scanAtten.toFixed(2)}
          </text>
          <text x={gx0 + 260} y={32} fill={VAPOR_COLORS.warn} fontSize={14} fontWeight={700}>
            ┄┄ eps = {scanEps.toFixed(2)}m
          </text>
        </svg>
      </div>

      {/* Right: 2×2 Concrete Optimization Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 20,
        }}
      >
        {cards.map((c) => (
          <div
            key={c.title}
            style={{
              borderRadius: 16,
              background: "#151515",
              border: `1.5px solid ${c.highlight ? c.color : "rgba(242,242,240,0.14)"}`,
              padding: "22px 22px",
              opacity: c.highlight ? 1 : 0.44,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              boxShadow: c.highlight ? "0 18px 46px rgba(0,0,0,0.45)" : "none",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <NerdIcon name={c.icon} size={22} color={c.color} />
              <span style={{ fontSize: 20, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
                {c.title}
              </span>
            </div>
            <div
              style={{
                padding: "7px 11px",
                borderRadius: 8,
                background: "#101010",
                border: "1px solid rgba(242,242,240,0.1)",
                fontSize: 14,
                fontWeight: 600,
                color: c.color,
              }}
            >
              {c.code}
            </div>
            <div style={{ fontSize: 15, lineHeight: 1.48, color: VAPOR_COLORS.inkLightMuted }}>
              {c.detail}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
