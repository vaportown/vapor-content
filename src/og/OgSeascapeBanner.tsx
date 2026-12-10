import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { VaporMark } from "../engine/brand";
import { useVaporFonts } from "../engine/fonts";
import { VAPOR_COLORS, VAPOR_FONT_FAMILY } from "../engine/tokens";
import {
  pickSeascapeMood,
  pickSeascapeSeedOffset,
  type SeascapeMoodId,
} from "./seascapeMood";
import { SeamlessOceanShader } from "./SeamlessOceanShader";

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
export const OG_FPS = 30;
/** 6.0-second exact seamless loop (180 frames @ 30fps) */
export const OG_LOOP_FRAMES = 180;

export const ogSeascapeSchema = z.object({
  /** "hero" for vapor.town homepage (prominent centered Vapor icon + VAPOR + tagline); "page" for landing/blog cards */
  variant: z.enum(["hero", "page"]).default("hero"),
  eyebrow: z.string().default("Mac app · Linux CLI · WebKit browser"),
  title: z.string().default("Keep coding agents running across every subscription"),
  subtitle: z
    .string()
    .default(
      "Pool Claude Code, Codex, and Antigravity logins, swap stalled sessions in the same pane, and share WebKit sign-ins.",
    ),
  pathLabel: z.string().default("vapor.town"),
  footerLeft: z.string().default("Claude Code · Codex · Antigravity"),
  footerRight: z.string().default("macOS 14+ & Linux · FSL-1.1-MIT"),
  /** Optional explicit mood override ("auto" hashes title/slug; homepage pins "blue-hour"). */
  moodOverride: z
    .enum([
      "auto",
      "blue-hour",
      "golden-hour",
      "dawn-rose",
      "midday-pacific",
      "crescent-dusk",
      "coastal-clearing",
    ])
    .default("auto"),
  /** Optional custom seed string for deterministic mood selection (empty string defaults to title). */
  moodSeed: z.string().default(""),
});

export type OgSeascapeProps = z.infer<typeof ogSeascapeSchema>;

export const DEFAULT_HOMEPAGE_OG_PROPS: OgSeascapeProps = {
  variant: "hero",
  eyebrow: "Mac app · Linux CLI · WebKit browser",
  title: "Keep coding agents running across every subscription",
  subtitle:
    "Pool Claude Code, Codex, and Antigravity logins, swap stalled sessions in the same pane, and share WebKit sign-ins.",
  pathLabel: "vapor.town",
  footerLeft: "Claude Code · Codex · Antigravity",
  footerRight: "macOS 14+ & Linux · FSL-1.1-MIT",
  moodOverride: "blue-hour",
  moodSeed: "vapor.town",
};

/**
 * Strategic Open Graph Seascape Banner Composition (1200x630).
 * Renders BOTH:
 * - Seamless looping og:video MP4 (6.0s @ 30fps, H.264 yuv420p)
 * - Exact 1:1 matching poster og:image PNG (frame 0)
 *
 * Typography and branding remain rock-steady across the loop so the seascape
 * rolls serenely behind crisp Vapor Town typography with zero poster-to-video jump.
 */
export const OgSeascapeBanner: React.FC<OgSeascapeProps> = ({
  variant = "hero",
  eyebrow,
  title,
  subtitle,
  pathLabel,
  footerLeft,
  footerRight,
  moodOverride,
  moodSeed,
}) => {
  useVaporFonts();
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();

  const loopT = (frame % durationInFrames) / durationInFrames;
  const seed = moodSeed && moodSeed.length > 0 ? moodSeed : title;
  const resolvedOverride =
    moodOverride && moodOverride !== "auto"
      ? (moodOverride as SeascapeMoodId)
      : undefined;
  const mood = pickSeascapeMood(seed, resolvedOverride);
  const seedOffset =
    resolvedOverride === "blue-hour" && pathLabel === "vapor.town"
      ? 0.14
      : pickSeascapeSeedOffset(seed);

  const isHero = variant === "hero";

  // Adaptive title sizing for landing pages so 1..3 lines stay crisp at social thumbnail scale
  const titleFontSize =
    title.length > 56 ? 40 : title.length > 44 ? 44 : 48;

  return (
    <AbsoluteFill
      style={{
        width,
        height,
        overflow: "hidden",
        backgroundColor: "#0a1222",
        fontFamily: VAPOR_FONT_FAMILY,
        color: VAPOR_COLORS.inkLight,
      }}
    >
      {/* 1. Full-bleed seamless-looping Pacific seascape */}
      <SeamlessOceanShader
        width={width}
        height={height}
        loopT={loopT}
        mood={mood}
        seedOffset={seedOffset}
      />

      {/* 2. Atmospheric cinema scrim: keeps sky, cumulus & ocean alive while guaranteeing AAA text contrast */}
      <AbsoluteFill
        style={{
          background: isHero
            ? `radial-gradient(ellipse 76% 68% at 50% 48%, rgba(${mood.scrimRgb}, 0.50) 0%, rgba(${mood.scrimRgb}, 0.18) 62%, rgba(${mood.scrimRgb}, 0.56) 100%),
               linear-gradient(180deg, rgba(${mood.scrimRgb}, 0.24) 0%, rgba(${mood.scrimRgb}, 0.14) 36%, rgba(${mood.scrimRgb}, 0.44) 68%, rgba(${mood.scrimRgb}, 0.78) 100%)`
            : `linear-gradient(104deg, rgba(${mood.scrimRgb}, 0.80) 0%, rgba(${mood.scrimRgb}, 0.64) 48%, rgba(${mood.scrimRgb}, 0.24) 84%, rgba(${mood.scrimRgb}, 0.18) 100%),
               linear-gradient(180deg, rgba(${mood.scrimRgb}, 0.36) 0%, rgba(${mood.scrimRgb}, 0.10) 34%, rgba(${mood.scrimRgb}, 0.32) 72%, rgba(${mood.scrimRgb}, 0.76) 100%)`,
        }}
      />

      {/* 3. Subtle architectural perimeter hairline frame */}
      <div
        style={{
          position: "absolute",
          inset: 28,
          borderRadius: 16,
          border: `1px solid ${mood.rimTint}`,
          boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.14)",
          pointerEvents: "none",
        }}
      />

      {isHero ? (
        /* ── HOMEPAGE HERO LOCKUP (Blue Hour · Cumulus · No Rain) ── */
        <AbsoluteFill
          style={{
            padding: "50px 64px 48px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          {/* Top quiet utility bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 16px",
                borderRadius: 999,
                background: `rgba(${mood.scrimRgb}, 0.52)`,
                border: "1px solid rgba(242, 242, 240, 0.18)",
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: "0.04em",
                color: "#f2f2f0",
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  backgroundColor: VAPOR_COLORS.accent,
                  boxShadow: "0 0 10px rgba(232, 93, 42, 0.85)",
                }}
              />
              {eyebrow}
            </div>

            <div
              style={{
                padding: "8px 16px",
                borderRadius: 999,
                background: `rgba(${mood.scrimRgb}, 0.52)`,
                border: "1px solid rgba(242, 242, 240, 0.18)",
                fontSize: 17,
                fontWeight: 700,
                letterSpacing: "0.04em",
                color: "rgba(242, 242, 240, 0.92)",
              }}
            >
              {pathLabel}
            </div>
          </div>

          {/* Monumental Vapor Euler Spiral + VAPOR wordmark + crisp 1-line positioning */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
              gap: 20,
              marginTop: -6,
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 24,
                filter: "drop-shadow(0 10px 28px rgba(4, 8, 18, 0.65))",
              }}
            >
              <VaporMark
                size={112}
                color="#f7f7f4"
                maskIdPrefix="og-hero-mark"
              />
              <span
                style={{
                  fontSize: 94,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  lineHeight: 1,
                  color: "#f7f7f4",
                  textShadow: "0 6px 28px rgba(4, 8, 18, 0.62)",
                }}
              >
                VAPOR
              </span>
            </div>

            <div
              style={{
                maxWidth: 920,
                fontSize: 28,
                fontWeight: 700,
                lineHeight: 1.32,
                letterSpacing: "-0.01em",
                color: "#f5f5f2",
                textShadow: "0 3px 18px rgba(4, 8, 18, 0.82)",
              }}
            >
              {title}
            </div>
          </div>

          {/* Bottom bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: 18,
              borderTop: "1px solid rgba(242, 242, 240, 0.18)",
              fontSize: 18,
            }}
          >
            <span
              style={{
                color: "rgba(242, 242, 240, 0.84)",
                textShadow: "0 2px 10px rgba(4, 8, 18, 0.85)",
              }}
            >
              {footerLeft}
            </span>
            <span
              style={{
                fontWeight: 700,
                color: "#f2f2f0",
                textShadow: "0 2px 10px rgba(4, 8, 18, 0.85)",
              }}
            >
              {footerRight}
            </span>
          </div>
        </AbsoluteFill>
      ) : (
        /* ── KEY LANDING / ESSAY CARD OVER DETERMINISTIC SEASCAPE ── */
        <AbsoluteFill
          style={{
            padding: "52px 66px 48px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          {/* Top brand header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingBottom: 20,
              borderBottom: "1px solid rgba(242, 242, 240, 0.18)",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 14,
                filter: "drop-shadow(0 4px 12px rgba(4, 8, 18, 0.55))",
              }}
            >
              <VaporMark
                size={46}
                color="#f7f7f4"
                maskIdPrefix="og-page-mark"
              />
              <span
                style={{
                  fontSize: 25,
                  fontWeight: 700,
                  letterSpacing: "0.12em",
                  color: "#f7f7f4",
                }}
              >
                VAPOR
              </span>
            </div>

            <div
              style={{
                padding: "7px 16px",
                borderRadius: 999,
                background: `rgba(${mood.scrimRgb}, 0.56)`,
                border: "1px solid rgba(242, 242, 240, 0.2)",
                fontSize: 17,
                fontWeight: 700,
                letterSpacing: "0.02em",
                color: "rgba(242, 242, 240, 0.94)",
              }}
            >
              {pathLabel}
            </div>
          </div>

          {/* Center headline & subtitle block */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 18,
              maxWidth: 940,
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                fontSize: 19,
                fontWeight: 700,
                letterSpacing: "0.03em",
                color: "#ff7e4d",
                textShadow: "0 2px 12px rgba(4, 8, 18, 0.85)",
              }}
            >
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 999,
                  backgroundColor: VAPOR_COLORS.accent,
                  boxShadow: "0 0 10px rgba(232, 93, 42, 0.85)",
                }}
              />
              {eyebrow}
            </div>

            <div
              style={{
                fontSize: titleFontSize,
                fontWeight: 700,
                lineHeight: 1.16,
                letterSpacing: "-0.015em",
                color: "#f7f7f4",
                textShadow: "0 4px 24px rgba(4, 8, 18, 0.78)",
              }}
            >
              {title}
            </div>

            <div
              style={{
                fontSize: 22,
                lineHeight: 1.42,
                maxWidth: 860,
                color: "rgba(244, 244, 240, 0.90)",
                textShadow: "0 2px 16px rgba(4, 8, 18, 0.88)",
              }}
            >
              {subtitle}
            </div>
          </div>

          {/* Bottom bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: 18,
              borderTop: "1px solid rgba(242, 242, 240, 0.18)",
              fontSize: 18,
            }}
          >
            <span
              style={{
                color: "rgba(242, 242, 240, 0.84)",
                textShadow: "0 2px 10px rgba(4, 8, 18, 0.85)",
              }}
            >
              {footerLeft}
            </span>
            <span
              style={{
                fontWeight: 700,
                color: "#f4f4f0",
                textShadow: "0 2px 10px rgba(4, 8, 18, 0.85)",
              }}
            >
              {footerRight}
            </span>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
