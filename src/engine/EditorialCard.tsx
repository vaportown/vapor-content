import React from "react";
import { Img, interpolate, spring, staticFile } from "remotion";
import { VAPOR_COLORS, VAPOR_SPRINGS } from "./tokens";

export interface TimelineMilestone {
  readonly year: string;
  readonly title: string;
  readonly detail: string;
  readonly color: string;
  readonly image: string;
  readonly objectPosition?: string;
  readonly startSec: number;
}

/**
 * Reusable editorial history timeline with Wikimedia portrait / documentary
 * cards styled in Vapor's monochrome-to-color Ken Burns treatment.
 */
export const EditorialTimeline: React.FC<{
  milestones: readonly TimelineMilestone[];
  timeSec: number;
  fps: number;
  width?: number;
}> = ({ milestones, timeSec, fps, width = 1760 }) => {
  const firstT = milestones[0]?.startSec ?? 0;
  const lastT = milestones[milestones.length - 1]?.startSec ?? 1;

  const lineProg = interpolate(timeSec, [firstT, lastT + 0.6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const cols = milestones.length;

  return (
    <div style={{ width, display: "flex", flexDirection: "column", gap: 40 }}>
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
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gap: 28,
          }}
        >
          {milestones.map((m) => {
            const pop = spring({
              frame: Math.max(0, (timeSec - (m.startSec - 0.15)) * fps),
              fps,
              config: VAPOR_SPRINGS.snappy,
            });
            return (
              <div
                key={m.year}
                style={{ display: "flex", justifyContent: "flex-start", paddingLeft: 18 }}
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

      {/* Editorial portrait / photo cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gap: 28,
        }}
      >
        {milestones.map((m, idx) => {
          const pop = spring({
            frame: Math.max(0, (timeSec - (m.startSec - 0.15)) * fps),
            fps,
            config: VAPOR_SPRINGS.editorial,
          });
          const nextT = milestones[idx + 1]?.startSec ?? Infinity;
          const isCurrent =
            timeSec >= lastT + 1.8 ||
            (timeSec >= m.startSec - 0.15 && timeSec < nextT - 0.15);

          const kenBurns = interpolate(timeSec, [m.startSec, m.startSec + 7.5], [1.0, 1.07], {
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
              <div
                style={{
                  position: "relative",
                  height: 310,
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
                    objectPosition: m.objectPosition ?? "50% 35%",
                    transform: `scale(${kenBurns})`,
                    filter: isCurrent
                      ? "grayscale(28%) contrast(1.08) brightness(0.96)"
                      : "grayscale(100%) contrast(1.12) brightness(0.76)",
                  }}
                />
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
                    left: 22,
                    bottom: 12,
                    fontSize: 48,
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
                  padding: "18px 26px 28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 700, color: VAPOR_COLORS.inkLight, lineHeight: 1.2 }}>
                  {m.title}
                </div>
                <div
                  style={{
                    fontSize: 21,
                    lineHeight: 1.46,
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
