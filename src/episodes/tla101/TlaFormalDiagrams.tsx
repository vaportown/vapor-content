import React from "react";
import { Img, interpolate, spring, staticFile } from "remotion";
import { NerdIcon } from "../../engine/brand";
import { VAPOR_COLORS, VAPOR_SPRINGS } from "../../engine/tokens";

/* ============================================================================
   1. HISTORY TIMELINE (1977 -> 1994 -> 1999 -> 2014 -> Vapor)
   ============================================================================ */
export const TlaHistoryTimeline: React.FC<{
  timeSec: number;
  fps: number;
  t1977: number;
  t1994: number;
  t1999: number;
  t2014: number;
}> = ({ timeSec, fps, t1977, t1994, t1999, t2014 }) => {
  const milestones = [
    {
      year: "1977",
      title: "Amir Pnueli",
      detail: "Introduces temporal logic for reasoning about concurrent programs.",
      color: VAPOR_COLORS.inkLight,
      image: "media/amir-pnueli.jpg",
      objectPosition: "58% 18%",
      t: t1977,
    },
    {
      year: "1994",
      title: "Leslie Lamport",
      detail: "Publishes TLA — The Temporal Logic of Actions (Turing Award, 2013).",
      color: VAPOR_COLORS.accent,
      image: "media/leslie-lamport.jpg",
      objectPosition: "50% 24%",
      t: t1994,
    },
    {
      year: "1999",
      title: "TLC Model Checker",
      detail: "Exhaustive state-space search turns TLA+ specs into runnable verifiers.",
      color: VAPOR_COLORS.warn,
      image: "media/early-computer.jpg",
      objectPosition: "50% 50%",
      t: t1999,
    },
    {
      year: "2014",
      title: "AWS Proof Paper",
      detail: "Catches a 35-step DynamoDB bug before launch; S3 & EBS adopt TLA+.",
      color: VAPOR_COLORS.ok,
      image: "media/server-datacenter.jpg",
      objectPosition: "50% 45%",
      t: t2014,
    },
  ] as const;

  const lineProg = interpolate(timeSec, [t1977, t2014 + 0.6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        width: 1520,
        display: "flex",
        flexDirection: "column",
        gap: 44,
      }}
    >
      {/* Horizontal timeline spine */}
      <div style={{ position: "relative", height: 34 }}>
        <div
          style={{
            position: "absolute",
            top: 16,
            left: 30,
            right: 30,
            height: 2,
            background: "rgba(242, 242, 240, 0.14)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 15,
            left: 30,
            width: `${lineProg * 96}%`,
            height: 4,
            borderRadius: 2,
            background: VAPOR_COLORS.accent,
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
          {milestones.map((m) => {
            const pop = spring({
              frame: Math.max(0, (timeSec - (m.t - 0.15)) * fps),
              fps,
              config: VAPOR_SPRINGS.snappy,
            });
            return (
              <div
                key={m.year}
                style={{
                  display: "flex",
                  justifyContent: "flex-start",
                  paddingLeft: 18,
                }}
              >
                <div
                  style={{
                    width: 24,
                    height: 24,
                    marginTop: 5,
                    borderRadius: "50%",
                    background: "#121212",
                    border: `4px solid ${m.color}`,
                    transform: `scale(${pop})`,
                    opacity: pop,
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Milestone cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: 28,
        }}
      >
        {milestones.map((m, idx) => {
          const pop = spring({
            frame: Math.max(0, (timeSec - (m.t - 0.15)) * fps),
            fps,
            config: VAPOR_SPRINGS.editorial,
          });
          const nextT = milestones[idx + 1]?.t ?? Infinity;
          const isCurrent =
            timeSec >= t2014 + 1.8 || (timeSec >= m.t - 0.15 && timeSec < nextT - 0.15);

          const kenBurns = interpolate(timeSec, [m.t, m.t + 7.5], [1.0, 1.07], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });

          return (
            <div
              key={m.year}
              style={{
                borderRadius: 16,
                background: "#161616",
                border: `1.5px solid ${isCurrent ? m.color : "rgba(242, 242, 240, 0.14)"}`,
                opacity: pop * (isCurrent ? 1 : 0.44),
                transform: `translateY(${(1 - pop) * 26}px)`,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                boxShadow: isCurrent ? "0 20px 54px rgba(0,0,0,0.45)" : "none",
              }}
            >
              {/* Editorial portrait / archival photography header */}
              <div
                style={{
                  position: "relative",
                  height: 230,
                  overflow: "hidden",
                  background: "#101010",
                }}
              >
                <Img
                  src={staticFile(m.image)}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: m.objectPosition,
                    transform: `scale(${kenBurns})`,
                    filter: isCurrent
                      ? "grayscale(30%) contrast(1.08) brightness(0.96)"
                      : "grayscale(100%) contrast(1.12) brightness(0.76)",
                  }}
                />
                {/* Seamless dark gradient into card body */}
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background:
                      "linear-gradient(180deg, rgba(18,18,18,0.06) 35%, rgba(22,22,22,0.96) 100%)",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: 20,
                    bottom: 10,
                    fontSize: 40,
                    fontWeight: 700,
                    color: m.color,
                    letterSpacing: "-0.03em",
                    lineHeight: 1,
                    textShadow: "0 2px 12px rgba(0,0,0,0.75)",
                  }}
                >
                  {m.year}
                </div>
              </div>

              <div
                style={{
                  padding: "14px 24px 24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div
                  style={{
                    fontSize: 23,
                    fontWeight: 700,
                    color: VAPOR_COLORS.inkLight,
                  }}
                >
                  {m.title}
                </div>
                <div
                  style={{
                    fontSize: 17,
                    lineHeight: 1.48,
                    color: VAPOR_COLORS.inkLightMuted,
                  }}
                >
                  {m.detail}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   2. CANONICAL LAMPORT BEHAVIOR TRACE: s0 --(Action)--> s1 --(Action)--> s2
   ============================================================================ */
export const TlaBehaviorTrace: React.FC<{
  timeSec: number;
  fps: number;
  tBehavior: number;
  tSnapshot: number;
  tPrime: number;
}> = ({ timeSec, fps, tBehavior, tSnapshot, tPrime }) => {
  const states = [
    {
      id: "s0",
      label: "s₀  (Init)",
      vars: [
        { k: "now", v: "0", changed: false },
        { k: "next_token", v: "1", changed: false },
        { k: "leases", v: "{}", changed: false },
      ],
      t: tBehavior - 0.1,
    },
    {
      id: "s1",
      label: "s₁",
      action: "AcquireLease(s1)",
      formula: "next_token' = 2",
      vars: [
        { k: "now", v: "0", changed: false },
        { k: "next_token", v: "2", changed: true },
        { k: "leases", v: "{tok=1}", changed: true },
      ],
      t: tSnapshot - 0.1,
    },
    {
      id: "s2",
      label: "s₂",
      action: "TickAndExpire",
      formula: "now' = now + 1",
      vars: [
        { k: "now", v: "1", changed: true },
        { k: "next_token", v: "2", changed: false },
        { k: "leases", v: "{tok=1}", changed: false },
      ],
      t: tPrime - 0.1,
    },
  ] as const;

  const primeFocus = spring({
    frame: Math.max(0, (timeSec - (tPrime - 0.1)) * fps),
    fps,
    config: VAPOR_SPRINGS.snappy,
  });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 44,
      }}
    >
      {/* Sequence of states s0 -> s1 -> s2 */}
      <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
        {states.map((st, idx) => {
          const pop = spring({
            frame: Math.max(0, (timeSec - st.t) * fps),
            fps,
            config: VAPOR_SPRINGS.editorial,
          });
          return (
            <React.Fragment key={st.id}>
              {idx > 0 && (
                <div
                  style={{
                    width: 230,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 10,
                    opacity: pop,
                  }}
                >
                  <span
                    style={{
                      fontSize: 17,
                      fontWeight: 700,
                      color: VAPOR_COLORS.accent,
                    }}
                  >
                    {"action" in st ? st.action : ""}
                  </span>
                  <svg width={210} height={24} viewBox="0 0 210 24">
                    <line
                      x1={8}
                      y1={12}
                      x2={196}
                      y2={12}
                      stroke={VAPOR_COLORS.accent}
                      strokeWidth={3}
                    />
                    <polygon points="188,5 204,12 188,19" fill={VAPOR_COLORS.accent} />
                  </svg>
                  <span
                    style={{
                      fontSize: 16,
                      fontWeight: 700,
                      color: "#f0a07a",
                      opacity: idx === 1 ? Math.max(0.45, primeFocus) : primeFocus,
                    }}
                  >
                    {"formula" in st ? st.formula : ""}
                  </span>
                </div>
              )}

              {/* Canonical TLA+ state variable assignment box */}
              <div
                style={{
                  width: 340,
                  borderRadius: 14,
                  background: "#161616",
                  border: `2px solid ${idx === 0 ? "rgba(242,242,240,0.35)" : VAPOR_COLORS.ok}`,
                  overflow: "hidden",
                  opacity: pop,
                  transform: `translateY(${(1 - pop) * 24}px)`,
                }}
              >
                <div
                  style={{
                    padding: "12px 20px",
                    background: "#1e1e1e",
                    borderBottom: "1px solid rgba(242,242,240,0.12)",
                    fontSize: 20,
                    fontWeight: 700,
                    color: idx === 0 ? VAPOR_COLORS.inkLight : VAPOR_COLORS.ok,
                  }}
                >
                  {st.label}
                </div>
                <div
                  style={{
                    padding: "18px 20px",
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                  }}
                >
                  {st.vars.map((v) => (
                    <div
                      key={v.k}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 20,
                        padding: "5px 10px",
                        borderRadius: 6,
                        background: v.changed
                          ? "rgba(232, 93, 42, 0.14)"
                          : "transparent",
                      }}
                    >
                      <span style={{ color: VAPOR_COLORS.inkLightMuted }}>
                        {v.k}
                      </span>
                      <span
                        style={{
                          fontWeight: 700,
                          color: v.changed
                            ? VAPOR_COLORS.accent
                            : VAPOR_COLORS.inkLight,
                        }}
                      >
                        {v.v}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Primed variable intuition pill */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 20,
          padding: "16px 30px",
          borderRadius: 12,
          background: "#181412",
          border: `1.5px solid ${VAPOR_COLORS.accent}`,
          opacity: primeFocus,
          transform: `translateY(${(1 - primeFocus) * 14}px)`,
          fontSize: 23,
        }}
      >
        <span style={{ fontWeight: 700, color: "#f0a07a" }}>next_token'</span>
        <span style={{ color: VAPOR_COLORS.warn }}>=</span>
        <span style={{ color: VAPOR_COLORS.inkLight }}>next_token + 1</span>
        <span style={{ color: "rgba(242,242,240,0.3)" }}>|</span>
        <span style={{ fontSize: 19, color: VAPOR_COLORS.inkLightMuted }}>
          prime (') = value in the next state
        </span>
      </div>
    </div>
  );
};

/* ============================================================================
   3. CANONICAL TLA+ STATE-TRANSITION AUTOMATON (Vapor PoolLease)
   ============================================================================ */
export const TlaStateMachineDiagram: React.FC<{
  timeSec: number;
  fps: number;
  tStart: number;
  tAcquire: number;
  tStale: number;
}> = ({ timeSec, fps, tStart, tAcquire, tStale }) => {
  const s1 = spring({
    frame: Math.max(0, (timeSec - tStart) * fps),
    fps,
    config: VAPOR_SPRINGS.editorial,
  });
  const s2 = spring({
    frame: Math.max(0, (timeSec - (tAcquire - 0.1)) * fps),
    fps,
    config: VAPOR_SPRINGS.snappy,
  });
  const s3 = spring({
    frame: Math.max(0, (timeSec - (tStale - 0.1)) * fps),
    fps,
    config: VAPOR_SPRINGS.punchy,
  });

  return (
    <svg width={1500} height={600} viewBox="0 0 1500 600" style={{ overflow: "visible" }}>
      <defs>
        <marker
          id="sm-arr-accent"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill={VAPOR_COLORS.accent} />
        </marker>
        <marker
          id="sm-arr-ok"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill={VAPOR_COLORS.ok} />
        </marker>
        <marker
          id="sm-arr-warn"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill={VAPOR_COLORS.warn} />
        </marker>
        <marker
          id="sm-arr-err"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill={VAPOR_COLORS.err} />
        </marker>
      </defs>

      {/* Initial entry arrow into Ready */}
      <g opacity={s1}>
        <circle cx={60} cy={270} r={8} fill={VAPOR_COLORS.inkLight} />
        <line
          x1={68}
          y1={270}
          x2={148}
          y2={270}
          stroke={VAPOR_COLORS.inkLight}
          strokeWidth={2.5}
        />
        <text x={108} y={248} textAnchor="middle" fill={VAPOR_COLORS.inkLightMuted} fontSize={18}>
          Init
        </text>
      </g>

      {/* State 1: Ready */}
      <g opacity={s1} transform="translate(155, 200)">
        <rect
          width={270}
          height={140}
          rx={24}
          fill="#161616"
          stroke={VAPOR_COLORS.inkLight}
          strokeWidth={2.5}
        />
        <text x={135} y={56} textAnchor="middle" fill={VAPOR_COLORS.inkLight} fontSize={28} fontWeight={700}>
          Ready
        </text>
        <text x={135} y={96} textAnchor="middle" fill={VAPOR_COLORS.inkLightMuted} fontSize={18}>
          leases = {"{}"}
        </text>
      </g>

      {/* Transition: Ready -> Leased (AcquireLease) */}
      <g opacity={s2}>
        <path
          d="M 425 245 Q 570 195 708 245"
          fill="none"
          stroke={VAPOR_COLORS.accent}
          strokeWidth={3}
          markerEnd="url(#sm-arr-accent)"
        />
        <text x={568} y={168} textAnchor="middle" fill={VAPOR_COLORS.accent} fontSize={21} fontWeight={700}>
          AcquireLease(s, a)
        </text>
        <text x={568} y={196} textAnchor="middle" fill={VAPOR_COLORS.inkLightMuted} fontSize={16}>
          [readiness[a]="ready"]
        </text>
      </g>

      {/* State 2: Leased */}
      <g opacity={s2} transform="translate(715, 195)">
        <rect
          width={310}
          height={150}
          rx={24}
          fill="#151b18"
          stroke={VAPOR_COLORS.ok}
          strokeWidth={3}
        />
        <text x={155} y={56} textAnchor="middle" fill={VAPOR_COLORS.ok} fontSize={30} fontWeight={700}>
          Leased
        </text>
        <text x={155} y={94} textAnchor="middle" fill={VAPOR_COLORS.inkLight} fontSize={18}>
          tok = 1 · TTL active
        </text>
        <text x={155} y={122} textAnchor="middle" fill={VAPOR_COLORS.inkLightMuted} fontSize={16}>
          NoDoubleLease ✓
        </text>
      </g>

      {/* Self-loop: RenewLease(tok) on top of Leased */}
      <g opacity={s2}>
        <path
          d="M 805 195 C 795 85, 945 85, 935 188"
          fill="none"
          stroke={VAPOR_COLORS.ok}
          strokeWidth={2.5}
          markerEnd="url(#sm-arr-ok)"
        />
        <text x={870} y={76} textAnchor="middle" fill={VAPOR_COLORS.ok} fontSize={20} fontWeight={700}>
          RenewLease(tok)
        </text>
        <text x={870} y={102} textAnchor="middle" fill={VAPOR_COLORS.inkLightMuted} fontSize={16}>
          [expires_at &gt; now] / expires_at' = now + TTL
        </text>
      </g>

      {/* Transition: Leased -> Expired (TickAndExpire) */}
      <g opacity={s2}>
        <line
          x1={1025}
          y1={270}
          x2={1210}
          y2={270}
          stroke={VAPOR_COLORS.warn}
          strokeWidth={3}
          markerEnd="url(#sm-arr-warn)"
        />
        <text x={1118} y={242} textAnchor="middle" fill={VAPOR_COLORS.warn} fontSize={19} fontWeight={700}>
          TickAndExpire
        </text>
        <text x={1118} y={298} textAnchor="middle" fill={VAPOR_COLORS.inkLightMuted} fontSize={16}>
          now' &gt;= expires_at
        </text>
      </g>

      {/* State 3: Reaped / Released */}
      <g opacity={s2} transform="translate(1218, 200)">
        <rect
          width={245}
          height={140}
          rx={24}
          fill="#1b1812"
          stroke={VAPOR_COLORS.warn}
          strokeWidth={2.5}
        />
        <text x={122} y={58} textAnchor="middle" fill={VAPOR_COLORS.warn} fontSize={26} fontWeight={700}>
          Reaped
        </text>
        <text x={122} y={96} textAnchor="middle" fill={VAPOR_COLORS.inkLightMuted} fontSize={17}>
          leases' = leases \ exp
        </text>
      </g>

      {/* Return arc: ReleaseLease -> Ready */}
      <g opacity={s2}>
        <path
          d="M 715 315 Q 570 385 432 315"
          fill="none"
          stroke="rgba(242,242,240,0.42)"
          strokeWidth={2}
          strokeDasharray="8 6"
          markerEnd="url(#sm-arr-warn)"
        />
        <text x={570} y={382} textAnchor="middle" fill={VAPOR_COLORS.inkLightMuted} fontSize={17}>
          ReleaseLease(tok)
        </text>
      </g>

      {/* Guarded Stale Token Rejection box at bottom */}
      <g opacity={s3} transform={`translate(450, 445) scale(${0.92 + s3 * 0.08})`}>
        <rect
          width={620}
          height={102}
          rx={14}
          fill="#1d1414"
          stroke={VAPOR_COLORS.err}
          strokeWidth={2.5}
        />
        <text x={310} y={42} textAnchor="middle" fill={VAPOR_COLORS.err} fontSize={23} fontWeight={700}>
          RejectStaleToken(tok &lt; next_token)
        </text>
        <text x={310} y={76} textAnchor="middle" fill={VAPOR_COLORS.inkLight} fontSize={19}>
          blocked on sight · UNCHANGED vars (zero mutation)
        </text>
      </g>
    </svg>
  );
};

/* ============================================================================
   4. PRACTICAL VERIFICATION STACK (TLA+ + Trace Validation + DST + Unit Tests)
   ============================================================================ */
export const TlaPracticeStack: React.FC<{
  timeSec: number;
  fps: number;
  tTop: number;
  tUnit: number;
  tSim: number;
  tTrace: number;
}> = ({ timeSec, fps, tTop, tUnit, tSim, tTrace }) => {
  const layers = [
    {
      badge: "PROTOCOL DESIGN · CI",
      title: "TLA+ Specifications & TLC",
      detail: "specs/PoolLease.tla · Exhaustive multi-host state-space proof",
      glyph: "shield" as const,
      color: VAPOR_COLORS.accent,
      t: tTop,
    },
    {
      badge: "SPEC <-> CODE BRIDGE",
      title: "Trace Validation (validate_trace.py)",
      detail: "Checks real Rust JSONL traces against TLA+ actions so code never drifts",
      glyph: "sync" as const,
      color: VAPOR_COLORS.ok,
      t: tTrace,
    },
    {
      badge: "SEEDED CHAOS · RUST",
      title: "Deterministic Simulation (vapor-sim)",
      detail: "Fault-injected replays across dropped packets, crashes & clock skew",
      glyph: "cpu" as const,
      color: VAPOR_COLORS.warn,
      t: tSim,
    },
    {
      badge: "INNER LOOP · <5s",
      title: "Unit & Property Tests (cargo test + proptest)",
      detail: "Fast local checks on parsers, edge cases & invariants on every edit",
      glyph: "terminal" as const,
      color: VAPOR_COLORS.inkLight,
      t: tUnit,
    },
  ];

  return (
    <div
      style={{
        width: 1320,
        display: "flex",
        flexDirection: "column",
        gap: 22,
      }}
    >
      {layers.map((l) => {
        const pop = spring({
          frame: Math.max(0, (timeSec - (l.t - 0.15)) * fps),
          fps,
          config: VAPOR_SPRINGS.editorial,
        });
        return (
          <div
            key={l.title}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "24px 32px",
              borderRadius: 14,
              background: "#161616",
              border: `1.5px solid ${l.color}`,
              borderLeft: `6px solid ${l.color}`,
              opacity: pop,
              transform: `translateY(${(1 - pop) * 22}px)`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
              <NerdIcon name={l.glyph} size={32} color={l.color} />
              <div>
                <div
                  style={{
                    fontSize: 27,
                    fontWeight: 700,
                    color: VAPOR_COLORS.inkLight,
                  }}
                >
                  {l.title}
                </div>
                <div
                  style={{
                    fontSize: 19,
                    color: VAPOR_COLORS.inkLightMuted,
                    marginTop: 5,
                  }}
                >
                  {l.detail}
                </div>
              </div>
            </div>
            <span
              style={{
                padding: "6px 14px",
                borderRadius: 7,
                background: "#1f1f1f",
                border: `1px solid ${l.color}`,
                color: l.color,
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: "0.08em",
                whiteSpace: "nowrap",
              }}
            >
              {l.badge}
            </span>
          </div>
        );
      })}
    </div>
  );
};

/* ============================================================================
   5. ADVANCED TLA+ TEASER GRID (Liveness, Fairness, Refinement, PlusCal/Apalache)
   ============================================================================ */
export const TlaAdvancedGrid: React.FC<{
  timeSec: number;
  fps: number;
  tLiveness: number;
  tRefinement: number;
}> = ({ timeSec, fps, tLiveness, tRefinement }) => {
  const cards = [
    {
      formula: "<>P   ·   P ~> Q",
      title: "Liveness Properties",
      detail: "Prove good things eventually happen — e.g. every stalled session recovers.",
      color: VAPOR_COLORS.ok,
      t: tLiveness - 0.15,
    },
    {
      formula: "WF_vars(A)   ·   SF_vars(A)",
      title: "Weak & Strong Fairness",
      detail: "Rule out degenerate infinite stuttering so liveness proofs actually hold.",
      color: VAPOR_COLORS.warn,
      t: tLiveness + 0.55,
    },
    {
      formula: "ConcreteSpec => AbstractSpec",
      title: "Refinement Mappings",
      detail: "Prove an optimized distributed protocol faithfully implements a simple spec.",
      color: VAPOR_COLORS.accent,
      t: tRefinement - 0.15,
    },
    {
      formula: "PlusCal   ·   Apalache",
      title: "Modern Ecosystem",
      detail: "Write imperative algorithms in PlusCal or verify symbolically with Z3.",
      color: VAPOR_COLORS.inkLight,
      t: tRefinement + 1.4,
    },
  ];

  return (
    <div
      style={{
        width: 1460,
        display: "grid",
        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
        gap: 30,
      }}
    >
      {cards.map((c) => {
        const pop = spring({
          frame: Math.max(0, (timeSec - c.t) * fps),
          fps,
          config: VAPOR_SPRINGS.editorial,
        });
        return (
          <div
            key={c.title}
            style={{
              padding: "32px 34px",
              borderRadius: 16,
              background: "#161616",
              border: `1.5px solid ${c.color}`,
              opacity: pop,
              transform: `translateY(${(1 - pop) * 24}px)`,
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: c.color,
                letterSpacing: "-0.01em",
              }}
            >
              {c.formula}
            </div>
            <div
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: VAPOR_COLORS.inkLight,
              }}
            >
              {c.title}
            </div>
            <div
              style={{
                fontSize: 20,
                lineHeight: 1.5,
                color: VAPOR_COLORS.inkLightMuted,
              }}
            >
              {c.detail}
            </div>
          </div>
        );
      })}
    </div>
  );
};
