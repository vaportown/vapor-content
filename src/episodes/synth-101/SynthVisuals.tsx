import React, { useLayoutEffect, useMemo, useRef } from "react";
import { interpolate, spring } from "remotion";
import {
  envelopeCurve,
  harmonics,
  oscilloscope,
  svfResponse,
} from "vapor-music/analyze";
import {
  clamp,
  pulseWave,
  sawWave,
  sine,
  svf,
  tau,
  triWave,
} from "vapor-music/dsp";
import { NerdIcon } from "../../engine/brand";
import { VAPOR_COLORS, VAPOR_SPRINGS } from "../../engine/tokens";
import synthTracks from "./synth-tracks.generated.json";

const SYNTH_CYAN = "#38bdf8";
const SYNTH_TEAL = "#2dd4bf";
const SYNTH_VIOLET = "#a78bfa";
const RATE = 44100;

// Helper to synthesize a short deterministic mono buffer directly via vapor-music/dsp
function synthBuffer(
  fn: (phase: number, step: number, i: number) => number,
  hz = 220,
  seconds = 0.14,
): Float32Array {
  const n = Math.ceil(RATE * seconds);
  const out = new Float32Array(n);
  const step = hz / RATE;
  let phase = 0;
  for (let i = 0; i < n; i++) {
    out[i] = fn(phase, step, i);
    phase += step;
    if (phase >= 1) phase -= 1;
  }
  return out;
}

// ─── 1. Hook Sizzle Visualizer: Live Oscilloscope + Log Spectrum ──────────
export const SynthHookVisualizer: React.FC<{
  timeSec: number;
  fps: number;
  tAcid: number;
  tFm: number;
  tGroove: number;
}> = ({ timeSec, fps, tAcid, tFm, tGroove }) => {
  const enter = spring({
    frame: Math.max(0, timeSec * fps),
    fps,
    config: VAPOR_SPRINGS.calm,
  });

  const frames = synthTracks.hook.scopes.length;
  const idx = Math.max(0, Math.min(frames - 1, Math.floor(timeSec * synthTracks.fps)));
  const scope = synthTracks.hook.scopes[idx]!;
  const spec = synthTracks.hook.specs[idx]!;

  const activeRegime =
    timeSec >= tGroove - 0.2
      ? 3
      : timeSec >= tFm - 0.2
        ? 2
        : timeSec >= tAcid - 0.2
          ? 1
          : 0;

  const regimes = [
    {
      name: "Analog Saw Pad",
      hud: "UNISON SAW PAD  ·  DETUNED POLYBLEP + SVF",
      color: VAPOR_COLORS.accent,
    },
    {
      name: "Resonant Acid Sweep",
      hud: "SUBTRACTIVE ACID  ·  TPT SVF RESONANCE = 0.78",
      color: VAPOR_COLORS.warn,
    },
    {
      name: "FM Electric Keys",
      hud: "FM PHASE MODULATION  ·  RATIOS 1:2 & 1:2.76",
      color: SYNTH_CYAN,
    },
    {
      name: "Full Electronic Groove",
      hud: "VAPOR-MUSIC MIXER  ·  ZERO AUDIO SAMPLES",
      color: VAPOR_COLORS.ok,
    },
  ];
  const cur = regimes[activeRegime]!;

  // Build SVG oscilloscope polyline from actual vapor-music rising-edge triggered samples
  const w = 1700;
  const scopePts = scope
    .map((v, i) => {
      const x = 36 + (i / (scope.length - 1)) * (w - 72);
      const y = 172 - clamp(v, -1, 1) * 124;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div
      style={{
        width: 1760,
        display: "flex",
        flexDirection: "column",
        gap: 20,
        opacity: enter,
      }}
    >
      <div
        style={{
          position: "relative",
          width: 1760,
          height: 676,
          borderRadius: 20,
          background: "#131315",
          border: `2px solid ${cur.color}`,
          boxShadow: "0 28px 80px rgba(0, 0, 0, 0.58)",
          padding: "24px 30px",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <svg width="100%" height={610} viewBox="0 0 1700 610">
          {/* Subtle grid */}
          {[68, 172, 276].map((y) => (
            <line
              key={y}
              x1={36}
              y1={y}
              x2={1664}
              y2={y}
              stroke="rgba(242,242,240,0.09)"
              strokeDasharray="5 7"
            />
          ))}
          <text x={36} y={32} fill={cur.color} fontSize={20} fontWeight={700} letterSpacing="0.06em">
            LIVE OSCILLOSCOPE  ·  vapor-music/analyze.oscilloscope()
          </text>

          {/* Soft glow behind waveform */}
          <path
            d={scopePts}
            fill="none"
            stroke={cur.color}
            strokeWidth={11}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.18}
          />
          <path
            d={scopePts}
            fill="none"
            stroke={cur.color}
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Divider */}
          <line x1={36} y1={326} x2={1664} y2={326} stroke="rgba(242,242,240,0.12)" />

          <text x={36} y={362} fill={VAPOR_COLORS.inkLightMuted} fontSize={19} fontWeight={700} letterSpacing="0.06em">
            REAL-TIME LOG-FREQUENCY SPECTRUM  (50 Hz → 12 kHz)
          </text>

          {/* 44-band real FFT spectrum bars */}
          {spec.map((val, i) => {
            const barW = (1628 - (spec.length - 1) * 7) / spec.length;
            const x = 36 + i * (barW + 7);
            const maxH = 200;
            const h = Math.max(6, val * maxH);
            const y = 588 - h;
            const barColor =
              val > 0.72
                ? cur.color
                : val > 0.35
                  ? SYNTH_CYAN
                  : "rgba(242,242,240,0.28)";
            return (
              <g key={i}>
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={h}
                  rx={4}
                  fill={barColor}
                  opacity={0.88}
                />
              </g>
            );
          })}
        </svg>

        <div
          style={{
            position: "absolute",
            right: 28,
            top: 22,
            padding: "9px 18px",
            borderRadius: 10,
            background: "rgba(18, 18, 18, 0.9)",
            border: `1px solid ${cur.color}`,
            fontSize: 18,
            fontWeight: 700,
            color: VAPOR_COLORS.inkLight,
          }}
        >
          {cur.hud}
        </div>
      </div>

      {/* 4-regime sizzle strip */}
      <div
        style={{
          width: 1760,
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: 20,
        }}
      >
        {regimes.map((r, i) => {
          const isCur = i === activeRegime;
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

// ─── 2. L&D 4-Act Roadmap ──────────────────────────────────────────────────
export const SynthRoadmap: React.FC<{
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
      title: "Sound & Harmonics",
      detail: "Fourier series, overtones, and why Sine, Square, and Sawtooth sound distinct.",
      tag: "1822 -> 1973",
      color: SYNTH_CYAN,
      startSec: tAct1,
    },
    {
      num: "PART 02",
      icon: "cpu" as const,
      title: "Subtractive Synthesis",
      detail: "Sculpting rich waveforms with resonant SVF filters and ADSR envelopes.",
      tag: "PolyBLEP + SVF",
      color: VAPOR_COLORS.warn,
      startSec: tAct2,
    },
    {
      num: "PART 03",
      icon: "sync" as const,
      title: "FM & Sidebands",
      detail: "Audio-rate phase modulation for glassy electric pianos and bronze bells.",
      tag: "sin(φ + β·sin(rφ))",
      color: SYNTH_VIOLET,
      startSec: tAct3,
    },
    {
      num: "PART 04",
      icon: "code" as const,
      title: "Real-Time DSP Code",
      detail: "Inside vapor-music: zero-dependency JS synths, anti-aliasing & live mixes.",
      tag: "14x real-time",
      color: VAPOR_COLORS.ok,
      startSec: tAct4,
    },
  ];

  return (
    <div style={{ width: 1760, display: "flex", flexDirection: "column", gap: 36, opacity: enter }}>
      <div style={{ position: "relative", height: 34 }}>
        <div
          style={{
            position: "absolute",
            top: 16,
            left: 34,
            right: 34,
            height: 3,
            background: "rgba(242,242,240,0.14)",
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
            background: `linear-gradient(90deg, ${SYNTH_CYAN}, ${VAPOR_COLORS.accent}, ${VAPOR_COLORS.ok})`,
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
          {acts.map((a, idx) => (
            <div key={a.num} style={{ paddingLeft: 22 }}>
              <div
                style={{
                  width: 26,
                  height: 26,
                  marginTop: 4,
                  borderRadius: "50%",
                  background: "#121212",
                  border: `4.5px solid ${activeIdx === -1 || idx <= activeIdx ? a.color : "rgba(242,242,240,0.22)"}`,
                }}
              />
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 28 }}>
        {acts.map((a, idx) => {
          const isCurrent = activeIdx === -1 || activeIdx === idx;
          const pop = spring({
            frame: Math.max(0, (timeSec - (a.startSec - 0.25)) * fps),
            fps,
            config: VAPOR_SPRINGS.editorial,
          });
          return (
            <div
              key={a.num}
              style={{
                borderRadius: 20,
                background: "#151515",
                border: `2px solid ${isCurrent ? a.color : "rgba(242,242,240,0.14)"}`,
                padding: "34px 30px",
                opacity: isCurrent ? Math.max(0.45, pop) : 0.42,
                transform: `translateY(${(1 - Math.min(1, pop)) * 18}px)`,
                boxShadow: isCurrent ? "0 22px 58px rgba(0,0,0,0.5)" : "none",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                minHeight: 460,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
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

// ─── 3. Core Waveforms & Harmonics (Computed via vapor-music/dsp + analyze) ─
export const WaveformsHarmonicsLab: React.FC<{
  timeSec: number;
  fps: number;
  startSec: number;
  tSine: number;
  tSquare: number;
  tSaw: number;
}> = ({ timeSec, fps, startSec, tSine, tSquare, tSaw }) => {
  const enter = spring({
    frame: Math.max(0, (timeSec - startSec) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });

  // Compute all 4 authentic PolyBLEP waveforms + exact harmonic bars once via vapor-music
  const waveData = useMemo(() => {
    const hz = 220;
    const specs = [
      {
        id: "sine",
        name: "Sine",
        formula: "1 partial only",
        desc: "Pure fundamental — smooth & hollow",
        color: VAPOR_COLORS.ok,
        fn: (p: number) => sine(p),
      },
      {
        id: "tri",
        name: "Triangle",
        formula: "Odd harmonics (1/k²)",
        desc: "Soft flute-like upper rolloff",
        color: SYNTH_CYAN,
        fn: (p: number) => triWave(p),
      },
      {
        id: "square",
        name: "Square",
        formula: "Odd harmonics (1/k)",
        desc: "Punchy hollow buzz (clarinet / 8-bit)",
        color: VAPOR_COLORS.warn,
        fn: (p: number, s: number) => pulseWave(p, s, 0.5),
      },
      {
        id: "saw",
        name: "Sawtooth",
        formula: "All harmonics (1/k)",
        desc: "Bright & brassy — prime subtractive clay",
        color: VAPOR_COLORS.accent,
        fn: (p: number, s: number) => sawWave(p, s),
      },
    ];
    return specs.map((sp) => {
      const buf = synthBuffer(sp.fn, hz, 0.25);
      const sc = oscilloscope(buf, RATE, { fundamentalHz: hz, cycles: 2, count: 120 });
      const hm = harmonics(buf, RATE, hz, { count: 10 });
      return { ...sp, scope: sc.samples, partials: hm.partials };
    });
  }, []);

  const activeIdx =
    timeSec >= tSaw + 3.8
      ? -1
      : timeSec >= tSaw - 0.15
        ? 3
        : timeSec >= tSquare - 0.15
          ? 2
          : timeSec >= tSine + 2.8
            ? 1
            : timeSec >= tSine - 0.15
              ? 0
              : -1;

  return (
    <div
      style={{
        width: 1760,
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 28,
        opacity: enter,
      }}
    >
      {waveData.map((w, idx) => {
        const isCur = activeIdx === -1 || activeIdx === idx;
        const pts = Array.from(w.scope)
          .map((v, i) => {
            const x = 18 + (i / (w.scope.length - 1)) * 374;
            const y = 96 - clamp(v, -1, 1) * 68;
            return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(" ");

        return (
          <div
            key={w.id}
            style={{
              borderRadius: 20,
              background: "#151515",
              border: `2px solid ${isCur ? w.color : "rgba(242,242,240,0.14)"}`,
              padding: "24px 28px",
              opacity: isCur ? 1 : 0.4,
              boxShadow: isCur ? "0 20px 56px rgba(0,0,0,0.5)" : "none",
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <span style={{ fontSize: 30, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
                {w.name}
              </span>
              <span style={{ fontSize: 19, fontWeight: 700, color: w.color }}>{w.formula}</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "410px 1fr", gap: 20, alignItems: "center" }}>
              {/* Waveform scope */}
              <svg width={410} height={192} viewBox="0 0 410 192" style={{ background: "#101010", borderRadius: 12 }}>
                <line x1={16} y1={96} x2={394} y2={96} stroke="rgba(242,242,240,0.12)" strokeDasharray="4 6" />
                <path d={pts} fill="none" stroke={w.color} strokeWidth={4.2} strokeLinejoin="round" />
              </svg>

              {/* Exact harmonic bar chart */}
              <svg width="100%" height={192} viewBox="0 0 380 192" style={{ background: "#101010", borderRadius: 12 }}>
                <text x={18} y={26} fill={VAPOR_COLORS.inkLightMuted} fontSize={15} fontWeight={700}>
                  HARMONICS 1f .. 10f
                </text>
                {w.partials.map((p, k) => {
                  const bw = 26;
                  const x = 18 + k * 35;
                  const bh = Math.max(4, p.amplitude * 116);
                  const y = 160 - bh;
                  return (
                    <g key={p.harmonic}>
                      <rect x={x} y={y} width={bw} height={bh} rx={4} fill={p.amplitude > 0.04 ? w.color : "rgba(242,242,240,0.12)"} />
                      <text x={x + 6} y={181} fill={VAPOR_COLORS.inkLightMuted} fontSize={14}>
                        {p.harmonic}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div style={{ fontSize: 20, color: VAPOR_COLORS.inkLightMuted }}>{w.desc}</div>
          </div>
        );
      })}
    </div>
  );
};

// ─── 4. Subtractive Synthesis: Live SVF Bode Curve + Filtered Waveform ────
export const SubtractiveFilterLab: React.FC<{
  timeSec: number;
  fps: number;
  startSec: number;
  tCutoff: number;
  tRes: number;
}> = ({ timeSec, fps, startSec, tCutoff, tRes }) => {
  const enter = spring({
    frame: Math.max(0, (timeSec - startSec) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });

  // Animate cutoff sweeping down -> up and resonance rising as narrator speaks
  const sweepT = Math.max(0, timeSec - startSec);
  const cutoffHz =
    timeSec < tCutoff
      ? 4200
      : Math.round(
          260 *
            Math.pow(
              22,
              0.5 + 0.5 * Math.cos(((timeSec - tCutoff) * 0.9) % (Math.PI * 2)),
            ),
        );
  const resonance = interpolate(timeSec, [tRes - 0.4, tRes + 1.4], [0.15, 0.82], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Compute exact vapor-music TPT SVF Bode curve + run real PolyBLEP sawtooth through svf()!
  const bode = svfResponse(cutoffHz, resonance, RATE, {
    mode: "low",
    points: 120,
    low: 40,
    high: 16000,
  });

  const hz = 146.83; // D3
  const filteredBuf = synthBuffer(
    (() => {
      const f = svf(RATE);
      f.set(cutoffHz, resonance);
      return (p: number, s: number) => f.run(sawWave(p, s) * 0.55);
    })(),
    hz,
    0.18,
  );
  const sc = oscilloscope(filteredBuf, RATE, { fundamentalHz: hz, cycles: 2.5, count: 140 });
  const hm = harmonics(filteredBuf, RATE, hz, { count: 12 });

  // Plot Bode curve in SVG (log-X 40Hz..16kHz, dB-Y -42..+18 dB)
  const gx0 = 66, gw = 840, gy0 = 46, gh = 400;
  const xForHz = (f: number) =>
    gx0 + (Math.log2(clamp(f, 40, 16000) / 40) / Math.log2(16000 / 40)) * gw;
  const yForDb = (db: number) => gy0 + ((18 - clamp(db, -42, 18)) / 60) * gh;

  const bodePath = Array.from(bode.frequencies)
    .map((f, i) => `${i === 0 ? "M" : "L"}${xForHz(f).toFixed(1)},${yForDb(bode.magnitudesDb[i]!).toFixed(1)}`)
    .join(" ");

  const scopePts = Array.from(sc.samples)
    .map((v, i) => {
      const x = 24 + (i / (sc.samples.length - 1)) * 652;
      const y = 136 - clamp(v * 1.15, -1, 1) * 98;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  void sweepT;

  return (
    <div
      style={{
        width: 1760,
        display: "grid",
        gridTemplateColumns: "960px 1fr",
        gap: 30,
        opacity: enter,
      }}
    >
      {/* Left: Exact vapor-music SVF Bode Frequency Response + Harmonics */}
      <div
        style={{
          borderRadius: 20,
          background: "#151515",
          border: `2px solid ${timeSec >= tRes ? VAPOR_COLORS.accent : VAPOR_COLORS.warn}`,
          padding: "28px 28px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
          boxShadow: "0 22px 58px rgba(0,0,0,0.5)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 28, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
            Zero-Delay SVF Lowpass Response
          </span>
          <span
            style={{
              fontSize: 19,
              fontWeight: 700,
              color: VAPOR_COLORS.warn,
              padding: "6px 14px",
              borderRadius: 9,
              background: "#101010",
            }}
          >
            fc = {cutoffHz} Hz · Q = {resonance.toFixed(2)}
          </span>
        </div>

        <svg width="100%" height={500} viewBox="0 0 940 500">
          {/* 0 dB reference line */}
          <line x1={gx0} y1={yForDb(0)} x2={gx0 + gw} y2={yForDb(0)} stroke="rgba(242,242,240,0.22)" strokeDasharray="6 6" />
          <text x={16} y={yForDb(0) + 6} fill={VAPOR_COLORS.inkLightMuted} fontSize={16}>0 dB</text>
          <text x={8} y={yForDb(-24) + 6} fill={VAPOR_COLORS.inkLightMuted} fontSize={16}>-24</text>

          {/* Filtered harmonic sticks overlaid directly at their true log frequencies! */}
          {hm.partials.map((p) => {
            const x = xForHz(p.hz);
            const topY = yForDb(clamp(p.db, -42, 6));
            return (
              <line
                key={p.harmonic}
                x1={x}
                y1={gy0 + gh}
                x2={x}
                y2={topY}
                stroke={SYNTH_CYAN}
                strokeWidth={9}
                strokeLinecap="round"
                opacity={0.72}
              />
            );
          })}

          {/* Cutoff vertical guide */}
          <line
            x1={xForHz(cutoffHz)}
            y1={gy0}
            x2={xForHz(cutoffHz)}
            y2={gy0 + gh}
            stroke={VAPOR_COLORS.accent}
            strokeWidth={2.5}
            strokeDasharray="6 6"
          />

          {/* Shaded response fill + crisp curve */}
          <path
            d={`${bodePath} L${gx0 + gw},${gy0 + gh} L${gx0},${gy0 + gh} Z`}
            fill="rgba(212, 155, 39, 0.12)"
          />
          <path d={bodePath} fill="none" stroke={VAPOR_COLORS.warn} strokeWidth={5} />

          {/* Freq labels */}
          {[100, 500, 1000, 4000, 12000].map((f) => (
            <text key={f} x={xForHz(f) - 22} y={gy0 + gh + 32} fill={VAPOR_COLORS.inkLightMuted} fontSize={17}>
              {f >= 1000 ? `${f / 1000}k` : `${f}`}Hz
            </text>
          ))}
        </svg>
      </div>

      {/* Right: Real Filtered Oscilloscope Output */}
      <div
        style={{
          borderRadius: 20,
          background: "#151515",
          border: "2px solid rgba(242,242,240,0.14)",
          padding: "28px 28px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: 18,
          boxShadow: "0 22px 58px rgba(0,0,0,0.5)",
        }}
      >
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, color: SYNTH_CYAN, letterSpacing: "0.06em" }}>
            FILTERED SAWTOOTH OUTPUT
          </div>
          <div style={{ fontSize: 28, fontWeight: 700, color: VAPOR_COLORS.inkLight, marginTop: 6 }}>
            Sharp Edges → Smooth Curves
          </div>
        </div>

        <svg width="100%" height={272} viewBox="0 0 700 272" style={{ background: "#101010", borderRadius: 14 }}>
          <line x1={20} y1={136} x2={680} y2={136} stroke="rgba(242,242,240,0.12)" strokeDasharray="4 6" />
          <path d={scopePts} fill="none" stroke={SYNTH_CYAN} strokeWidth={4.5} strokeLinejoin="round" />
        </svg>

        <div style={{ fontSize: 21, lineHeight: 1.5, color: VAPOR_COLORS.inkLightMuted }}>
          Every harmonic above <strong style={{ color: VAPOR_COLORS.warn }}>fc</strong> rolls off at{" "}
          <strong style={{ color: VAPOR_COLORS.inkLight }}>−12 dB/oct</strong>, while{" "}
          <strong style={{ color: VAPOR_COLORS.accent }}>resonance</strong> boosts the cutoff peak into a ringing vocal squelch.
        </div>
      </div>
    </div>
  );
};

// ─── 5. ADSR Envelope Curves (Powered by vapor-music/analyze.envelopeCurve) ─
export const AdsrEnvelopeLab: React.FC<{
  timeSec: number;
  fps: number;
  startSec: number;
  tFilterEnv: number;
}> = ({ timeSec, fps, startSec, tFilterEnv }) => {
  const enter = spring({
    frame: Math.max(0, (timeSec - startSec) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });

  const presets = useMemo(
    () => [
      {
        name: "Percussive Pluck",
        target: "Volume + Filter",
        spec: { a: 0.006, d: 0.22, s: 0.08, r: 0.16 },
        held: 0.55,
        color: VAPOR_COLORS.accent,
        desc: "Instant 6 ms attack, fast exponential decay — guitars, basses, and synth stabs.",
      },
      {
        name: "Lush Analog Pad",
        target: "Volume Envelope",
        spec: { a: 0.34, d: 0.3, s: 0.76, r: 0.48 },
        held: 0.85,
        color: SYNTH_CYAN,
        desc: "Slow cinematic swell, high sustain, and a long ambient release tail.",
      },
      {
        name: "Swelling Synth Brass",
        target: "Filter Cutoff Env",
        spec: { a: 0.09, d: 0.28, s: 0.45, r: 0.22 },
        held: 0.72,
        color: VAPOR_COLORS.warn,
        desc: "Opens the lowpass filter on note onset, then settles to a warm brassy sustain.",
      },
    ].map((p) => ({
      ...p,
      curve: envelopeCurve(p.spec, p.held, { points: 140, totalSec: 1.45 }),
    })),
    [],
  );

  const cycleT = ((timeSec - startSec) * 0.45) % 1.45;
  const focusBrass = timeSec >= tFilterEnv - 0.2;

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
      {presets.map((p, idx) => {
        const isHi = !focusBrass || idx === 2;
        const pts = Array.from(p.curve.levels)
          .map((lv, i) => {
            const x = 24 + (i / (p.curve.levels.length - 1)) * 452;
            const y = 244 - lv * 196;
            return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(" ");
        const curIdx = Math.min(
          p.curve.levels.length - 1,
          Math.max(0, Math.floor((cycleT / 1.45) * (p.curve.levels.length - 1))),
        );
        const dotX = 24 + (curIdx / (p.curve.levels.length - 1)) * 452;
        const dotY = 244 - p.curve.levels[curIdx]! * 196;
        const holdX = 24 + (p.held / 1.45) * 452;

        return (
          <div
            key={p.name}
            style={{
              borderRadius: 20,
              background: "#151515",
              border: `2px solid ${isHi ? p.color : "rgba(242,242,240,0.14)"}`,
              padding: "28px 28px",
              opacity: isHi ? 1 : 0.42,
              boxShadow: isHi ? "0 22px 58px rgba(0,0,0,0.5)" : "none",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div style={{ fontSize: 17, fontWeight: 700, color: p.color, letterSpacing: "0.06em" }}>
              {p.target.toUpperCase()}
            </div>
            <div style={{ fontSize: 30, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
              {p.name}
            </div>

            <svg width="100%" height={272} viewBox="0 0 500 272" style={{ background: "#101010", borderRadius: 14 }}>
              <line x1={holdX} y1={24} x2={holdX} y2={248} stroke="rgba(242,242,240,0.22)" strokeDasharray="5 5" />
              <text x={holdX + 8} y={42} fill={VAPOR_COLORS.inkLightMuted} fontSize={15}>key-off</text>
              <path d={`${pts} L476,244 L24,244 Z`} fill={p.color} opacity={0.14} />
              <path d={pts} fill="none" stroke={p.color} strokeWidth={4.5} strokeLinejoin="round" />
              <circle cx={dotX} cy={dotY} r={8.5} fill={VAPOR_COLORS.inkLight} stroke={p.color} strokeWidth={3} />
              <text x={24} y={266} fill={VAPOR_COLORS.inkLightMuted} fontSize={16}>
                A:{Math.round(p.spec.a * 1000)}ms  D:{Math.round(p.spec.d * 1000)}ms  S:{Math.round(p.spec.s * 100)}%  R:{Math.round(p.spec.r * 1000)}ms
              </text>
            </svg>

            <div style={{ fontSize: 20, lineHeight: 1.48, color: VAPOR_COLORS.inkLightMuted }}>
              {p.desc}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ─── 6. FM Synthesis & Sidebands (Live Phase Modulation + Harmonics) ───────
export const FmSynthesisLab: React.FC<{
  timeSec: number;
  fps: number;
  startSec: number;
  tIndex: number;
  tRatios: number;
}> = ({ timeSec, fps, startSec, tIndex, tRatios }) => {
  const enter = spring({
    frame: Math.max(0, (timeSec - startSec) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });

  const isBell = timeSec >= tRatios + 2.2;
  const ratio = isBell ? 2.76 : 2.0;
  const beta =
    timeSec < tIndex
      ? 0.3
      : 0.25 + 4.2 * (0.5 - 0.5 * Math.cos(((timeSec - tIndex) * 0.95) % (Math.PI * 2)));

  const hz = 220;
  const fmBuf = synthBuffer(
    (p) => sine(p + (beta / tau) * sine(p * ratio)),
    hz,
    0.2,
  );
  const sc = oscilloscope(fmBuf, RATE, { fundamentalHz: hz, cycles: 2.5, count: 150 });
  const hm = harmonics(fmBuf, RATE, hz, { count: 14 });

  const scopePts = Array.from(sc.samples)
    .map((v, i) => {
      const x = 28 + (i / (sc.samples.length - 1)) * 756;
      const y = 175 - clamp(v, -1, 1) * 128;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const accent = isBell ? VAPOR_COLORS.warn : SYNTH_VIOLET;

  return (
    <div
      style={{
        width: 1760,
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 30,
        opacity: enter,
      }}
    >
      {/* Left: Live Phase-Modulated Waveform */}
      <div
        style={{
          borderRadius: 20,
          background: "#151515",
          border: `2px solid ${accent}`,
          padding: "28px 30px",
          display: "flex",
          flexDirection: "column",
          gap: 18,
          boxShadow: "0 22px 58px rgba(0,0,0,0.5)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 28, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
            {isBell ? "Inharmonic Bell (1 : 2.76)" : "Electric Piano (1 : 2.00)"}
          </span>
          <span
            style={{
              fontSize: 20,
              fontWeight: 700,
              color: accent,
              padding: "6px 14px",
              borderRadius: 9,
              background: "#101010",
            }}
          >
            Index β = {beta.toFixed(2)}
          </span>
        </div>

        <svg width="100%" height={350} viewBox="0 0 812 350" style={{ background: "#101010", borderRadius: 14 }}>
          <line x1={24} y1={175} x2={788} y2={175} stroke="rgba(242,242,240,0.12)" strokeDasharray="5 6" />
          <path d={scopePts} fill="none" stroke={accent} strokeWidth={4.8} strokeLinejoin="round" />
        </svg>

        <div
          style={{
            padding: "14px 18px",
            borderRadius: 12,
            background: "#101010",
            fontSize: 21,
            fontWeight: 700,
            color: accent,
          }}
        >
          y(t) = sin(2π·fc·t + β · sin(2π·{ratio.toFixed(2)}·fc·t))
        </div>
      </div>

      {/* Right: Bessel Sideband Spectrum */}
      <div
        style={{
          borderRadius: 20,
          background: "#151515",
          border: "2px solid rgba(242,242,240,0.14)",
          padding: "28px 30px",
          display: "flex",
          flexDirection: "column",
          gap: 18,
          boxShadow: "0 22px 58px rgba(0,0,0,0.5)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 28, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
            FM Sideband Spectrum
          </span>
          <span style={{ fontSize: 19, color: VAPOR_COLORS.inkLightMuted }}>
            fc ± k·fm
          </span>
        </div>

        <svg width="100%" height={350} viewBox="0 0 812 350" style={{ background: "#101010", borderRadius: 14 }}>
          {hm.partials.map((p, k) => {
            const bw = 38;
            const x = 32 + k * 54;
            const bh = Math.max(6, p.amplitude * 255);
            const y = 304 - bh;
            return (
              <g key={p.harmonic}>
                <rect
                  x={x}
                  y={y}
                  width={bw}
                  height={bh}
                  rx={5}
                  fill={p.amplitude > 0.08 ? accent : "rgba(242,242,240,0.14)"}
                />
                <text x={x + 8} y={334} fill={VAPOR_COLORS.inkLightMuted} fontSize={16}>
                  {p.harmonic}f
                </text>
              </g>
            );
          })}
        </svg>

        <div style={{ fontSize: 20, lineHeight: 1.48, color: VAPOR_COLORS.inkLightMuted }}>
          Two pure sine oscillators generate an entire symphony of harmonics—integer ratios stay musical, non-integer ratios ring metallic.
        </div>
      </div>
    </div>
  );
};

// ─── 7. Full Multi-Track Vapor Music Spectrogram + Stems ──────────────────
export const LiveSpectrogramView: React.FC<{
  timeSec: number;
  fps: number;
  startSec: number;
}> = ({ timeSec, fps, startSec }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const enter = spring({
    frame: Math.max(0, (timeSec - startSec) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });

  const localSec = Math.max(0, timeSec - startSec);
  const dur = synthTracks.fullMix.durationSec;
  const playFrac = clamp((localSec % dur) / dur, 0, 1);

  const specFrames = synthTracks.fullMix.specs;
  const specIdx = Math.min(
    specFrames.length - 1,
    Math.max(0, Math.floor((localSec % dur) * synthTracks.fps)),
  );
  const liveSpec = specFrames[specIdx]!;

  // Draw the authentic vapor-music spectrogram heatmap synchronously in useLayoutEffect
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const { columns, rows, data } = synthTracks.fullMix.spectrogram;
    const cellW = W / columns;
    const cellH = H / rows;

    ctx.fillStyle = "#101012";
    ctx.fillRect(0, 0, W, H);

    for (let r = 0; r < rows; r++) {
      const y = H - (r + 1) * cellH;
      for (let c = 0; c < columns; c++) {
        const v = data[r * columns + c] ?? 0;
        if (v < 0.06) continue;
        // Obsidian -> Ocean Cyan -> Vermilion -> Warm Ivory palette
        const red = Math.round(v < 0.5 ? v * 2 * 56 : 56 + (v - 0.5) * 2 * 188);
        const grn = Math.round(v < 0.5 ? v * 2 * 180 : 180 - (v - 0.5) * 2 * 70);
        const blu = Math.round(v < 0.5 ? 60 + v * 2 * 185 : 245 - (v - 0.5) * 2 * 195);
        ctx.fillStyle = `rgb(${red},${grn},${blu})`;
        ctx.fillRect(c * cellW, y, Math.ceil(cellW), Math.ceil(cellH));
      }
    }

    // Dim future region slightly behind playhead
    const px = playFrac * W;
    ctx.fillStyle = "rgba(18, 18, 18, 0.45)";
    ctx.fillRect(px, 0, W - px, H);

    // Bright vermilion playhead line
    ctx.strokeStyle = "#e85d2a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, H);
    ctx.stroke();
  }, [playFrac]);

  const stems = [
    { name: "drums: k909", role: "Synthesized kick, snare & hats", color: VAPOR_COLORS.accent },
    { name: "bass: contour", role: "Filtered VA sub + sawtooth", color: VAPOR_COLORS.warn },
    { name: "keys: dx", role: "2-operator FM electric keys", color: SYNTH_VIOLET },
    { name: "pad: warm", role: "Detuned unison saw + SVF sweep", color: SYNTH_CYAN },
  ];

  return (
    <div style={{ width: 1760, display: "flex", flexDirection: "column", gap: 22, opacity: enter }}>
      <div
        style={{
          borderRadius: 20,
          background: "#151515",
          border: `2px solid ${VAPOR_COLORS.ok}`,
          padding: "24px 28px",
          display: "grid",
          gridTemplateColumns: "1200px 1fr",
          gap: 28,
          boxShadow: "0 24px 64px rgba(0,0,0,0.52)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: VAPOR_COLORS.inkLight }}>
              Live Spectrogram  ·  v19.Synth-101-Demo (120 BPM · D Dorian)
            </span>
            <span style={{ fontSize: 18, color: VAPOR_COLORS.ok, fontWeight: 700 }}>
              45 Hz → 12 kHz
            </span>
          </div>
          <canvas
            ref={canvasRef}
            width={1200}
            height={420}
            style={{ width: 1200, height: 420, borderRadius: 12, display: "block" }}
          />
        </div>

        {/* Live 36-band stereo spectrum beside spectrogram */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: SYNTH_CYAN }}>
            LIVE SPECTRUM
          </span>
          <svg width="100%" height={420} viewBox="0 0 470 420" style={{ background: "#101012", borderRadius: 12 }}>
            {liveSpec.map((v, i) => {
              const barH = 8.5;
              const y = 402 - i * 11;
              const bw = Math.max(6, v * 430);
              return (
                <rect
                  key={i}
                  x={18}
                  y={y}
                  width={bw}
                  height={barH}
                  rx={3}
                  fill={v > 0.7 ? VAPOR_COLORS.accent : v > 0.35 ? SYNTH_CYAN : VAPOR_COLORS.ok}
                  opacity={0.9}
                />
              );
            })}
          </svg>
        </div>
      </div>

      {/* 4 active synth stems */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 20 }}>
        {stems.map((s) => (
          <div
            key={s.name}
            style={{
              borderRadius: 14,
              background: "#151515",
              border: `1.5px solid ${s.color}`,
              padding: "16px 20px",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div style={{ fontSize: 20, fontWeight: 700, color: s.color }}>{s.name}</div>
            <div style={{ fontSize: 17, color: VAPOR_COLORS.inkLightMuted }}>{s.role}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── 8. L&D Synthesis & Recap ──────────────────────────────────────────────
export const SynthRecap: React.FC<{
  timeSec: number;
  fps: number;
  startSec: number;
  tStep1: number;
  tStep2: number;
  tStep3: number;
  tStep4: number;
}> = ({ timeSec, fps, startSec, tStep1, tStep2, tStep3, tStep4 }) => {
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

  const frames = synthTracks.hook.scopes.length;
  const idx = Math.floor((timeSec * 30) % frames);
  const scope = synthTracks.hook.scopes[idx]!;
  const spec = synthTracks.hook.specs[idx]!;

  const scopePts = scope
    .map((v, i) => {
      const x = 24 + (i / (scope.length - 1)) * 580;
      const y = 148 - clamp(v, -1, 1) * 102;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const rows = [
    {
      num: "01",
      label: "OSCILLATORS",
      title: "PolyBLEP sawtooth, pulse & sine waves with zero aliasing",
      formula: "sawWave(phase, step) - blep()",
      color: SYNTH_CYAN,
    },
    {
      num: "02",
      label: "RESONANT FILTER",
      title: "Zero-delay trapezoidal SVF sculpts upper harmonics",
      formula: "svf(rate).set(cutoff, res)",
      color: VAPOR_COLORS.warn,
    },
    {
      num: "03",
      label: "MOTION & FM",
      title: "ADSR envelopes + audio-rate FM phase sidebands",
      formula: "sin(φ + β·sin(rφ)) · adsr(t)",
      color: SYNTH_VIOLET,
    },
    {
      num: "04",
      label: "ZERO-DEP DSP",
      title: "Plain JavaScript renders full mixes at 14× real-time",
      formula: "vapor-music · render(score)",
      color: VAPOR_COLORS.ok,
    },
  ];

  return (
    <div
      style={{
        width: 1760,
        display: "grid",
        gridTemplateColumns: "1fr 640px",
        gap: 32,
        alignItems: "center",
        opacity: enter,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {rows.map((r, i) => {
          const isCur = activeIdx === -1 || activeIdx === i;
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
                <span style={{ fontSize: 17, fontWeight: 600, color: r.color }}>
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

      {/* Live mini synth analyzer proving all 4 layers working together */}
      <div
        style={{
          borderRadius: 20,
          background: "#131315",
          border: `2px solid ${VAPOR_COLORS.ok}`,
          padding: 22,
          display: "flex",
          flexDirection: "column",
          gap: 16,
          boxShadow: "0 24px 64px rgba(0,0,0,0.55)",
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 700, color: VAPOR_COLORS.ok, letterSpacing: "0.06em" }}>
          LIVE SYNTH ENGINE  ·  VAPOR-MUSIC
        </div>
        <svg width="100%" height={290} viewBox="0 0 628 290" style={{ background: "#0f0f11", borderRadius: 12 }}>
          <line x1={20} y1={148} x2={608} y2={148} stroke="rgba(242,242,240,0.12)" strokeDasharray="4 6" />
          <path d={scopePts} fill="none" stroke={SYNTH_TEAL} strokeWidth={4.5} strokeLinejoin="round" />
        </svg>
        <svg width="100%" height={150} viewBox="0 0 628 150" style={{ background: "#0f0f11", borderRadius: 12 }}>
          {spec.slice(0, 36).map((v, i) => {
            const x = 18 + i * 16.5;
            const h = Math.max(5, v * 120);
            return (
              <rect
                key={i}
                x={x}
                y={136 - h}
                width={12}
                height={h}
                rx={3}
                fill={v > 0.65 ? VAPOR_COLORS.accent : SYNTH_CYAN}
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
};
