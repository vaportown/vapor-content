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

const HOMEPAGE_FOOTER = "macOS · iOS · Linux · FSL-1.1-MIT";

const MOOD_ENUM = z.enum([
  "auto",
  "blue-hour",
  "golden-sunset",
  "cerulean-midday",
  "rose-dawn",
  "amber-dusk",
  "moonlit-bio",
  "silver-clearing",
  "tropical-lagoon",
  "indigo-moonrise",
  "apricot-morning",
  "pacific-gale",
  "violet-afterglow",
]);

export const ogSeascapeSchema = z.object({
  /**
   * "hero": full-bleed airy Vapor Euler Spiral + VAPOR centerpiece (homepage & reusable scene loops)
   * "page": full-bleed airy page-title banner (flagship landing pages & essays)
   * "backdrop": pure full-bleed seascape with atmospheric readability scrim only (for compositing 100+ static OG PNGs)
   */
  variant: z.enum(["hero", "page", "backdrop"]).default("hero"),
  eyebrow: z.string().default("Apps · CLI · Browser"),
  title: z.string().default("Run your coding agents on your own hardware"),
  subtitle: z
    .string()
    .default(
      "Start Claude Code, Codex, or Antigravity on your Mac or Linux host. Follow the work from a paired device.",
    ),
  pathLabel: z.string().default("vapor.town"),
  footerLeft: z.string().default("Claude Code · Codex · Antigravity"),
  footerRight: z.string().default(HOMEPAGE_FOOTER),
  /** Optional explicit mood override ("auto" hashes title/slug; homepage pins "blue-hour"). */
  moodOverride: MOOD_ENUM.default("auto"),
  /** Optional custom seed string for deterministic mood selection (empty string defaults to title). */
  moodSeed: z.string().default(""),
});

export type OgSeascapeProps = z.infer<typeof ogSeascapeSchema>;

export const DEFAULT_HOMEPAGE_OG_PROPS: OgSeascapeProps = {
  variant: "hero",
  eyebrow: "Apps · CLI · Browser",
  title: "Run your coding agents on your own hardware",
  subtitle:
    "Start Claude Code, Codex, or Antigravity on your Mac or Linux host. Follow the work from a paired device.",
  pathLabel: "vapor.town",
  footerLeft: "Claude Code · Codex · Antigravity",
  footerRight: HOMEPAGE_FOOTER,
  moodOverride: "blue-hour",
  moodSeed: "vapor.town",
};

/**
 * Airy, full-bleed Open Graph Seascape Banner Composition (1200x630).
 * Zero outer border boxes, zero distracting dots — pure Pacific seascape + crisp Vapor typography.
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
  const isBackdrop = variant === "backdrop";

  const titleFontSize =
    title.length > 56 ? 42 : title.length > 42 ? 46 : 52;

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

      {/* 2. Atmospheric cinema scrim: keeps sky, cumulus & ocean alive while ensuring crisp text readability */}
      <AbsoluteFill
        style={{
          background: isHero
            ? `radial-gradient(ellipse 74% 66% at 50% 48%, rgba(${mood.scrimRgb}, 0.44) 0%, rgba(${mood.scrimRgb}, 0.14) 62%, rgba(${mood.scrimRgb}, 0.50) 100%),
               linear-gradient(180deg, rgba(${mood.scrimRgb}, 0.22) 0%, rgba(${mood.scrimRgb}, 0.10) 36%, rgba(${mood.scrimRgb}, 0.36) 70%, rgba(${mood.scrimRgb}, 0.72) 100%)`
            : `linear-gradient(102deg, rgba(${mood.scrimRgb}, 0.74) 0%, rgba(${mood.scrimRgb}, 0.54) 50%, rgba(${mood.scrimRgb}, 0.18) 84%, rgba(${mood.scrimRgb}, 0.12) 100%),
               linear-gradient(180deg, rgba(${mood.scrimRgb}, 0.26) 0%, rgba(${mood.scrimRgb}, 0.08) 36%, rgba(${mood.scrimRgb}, 0.28) 72%, rgba(${mood.scrimRgb}, 0.70) 100%)`,
        }}
      />

      {isBackdrop ? null : isHero ? (
        /* ── AIRY FULL-BLEED HERO LOCKUP (Homepage & Reusable Scene Loops) ── */
        <AbsoluteFill
          style={{
            padding: "46px 56px 42px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                padding: "7px 16px",
                borderRadius: 999,
                background: `rgba(${mood.scrimRgb}, 0.42)`,
                border: "1px solid rgba(242, 242, 240, 0.14)",
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: "0.04em",
                color: "rgba(245, 245, 242, 0.94)",
              }}
            >
              {eyebrow}
            </div>

            <div
              style={{
                padding: "7px 16px",
                borderRadius: 999,
                background: `rgba(${mood.scrimRgb}, 0.42)`,
                border: "1px solid rgba(242, 242, 240, 0.14)",
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: "0.04em",
                color: "rgba(245, 245, 242, 0.90)",
              }}
            >
              {pathLabel}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 28,
                filter: "drop-shadow(0 12px 32px rgba(4, 8, 18, 0.68))",
              }}
            >
              <VaporMark
                size={122}
                color="#f7f7f4"
                maskIdPrefix="og-hero-mark"
              />
              <span
                style={{
                  fontSize: 104,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  lineHeight: 1,
                  color: "#f7f7f4",
                  textShadow: "0 6px 32px rgba(4, 8, 18, 0.65)",
                }}
              >
                VAPOR
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: 17,
            }}
          >
            <span
              style={{
                color: "rgba(242, 242, 240, 0.86)",
                textShadow: "0 2px 12px rgba(4, 8, 18, 0.90)",
              }}
            >
              {footerLeft}
            </span>
            <span
              style={{
                fontWeight: 700,
                color: "#f5f5f2",
                textShadow: "0 2px 12px rgba(4, 8, 18, 0.90)",
              }}
            >
              {footerRight}
            </span>
          </div>
        </AbsoluteFill>
      ) : (
        /* ── AIRY FULL-BLEED LANDING / ESSAY BANNER (Zero Border Box, Zero Orange Dot) ── */
        <AbsoluteFill
          style={{
            padding: "46px 56px 42px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          {/* Quiet floating top bar */}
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
                gap: 14,
                filter: "drop-shadow(0 4px 14px rgba(4, 8, 18, 0.62))",
              }}
            >
              <VaporMark
                size={46}
                color="#f7f7f4"
                maskIdPrefix="og-page-mark"
              />
              <span
                style={{
                  fontSize: 24,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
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
                background: `rgba(${mood.scrimRgb}, 0.44)`,
                border: "1px solid rgba(242, 242, 240, 0.16)",
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: "0.02em",
                color: "rgba(245, 245, 242, 0.92)",
              }}
            >
              {pathLabel}
            </div>
          </div>

          {/* Spacious focal headline + quiet eyebrow pill */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 16,
              maxWidth: 920,
            }}
          >
            <div
              style={{
                padding: "5px 14px",
                borderRadius: 999,
                background: `rgba(${mood.scrimRgb}, 0.44)`,
                border: "1px solid rgba(242, 242, 240, 0.16)",
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: "0.04em",
                color: "rgba(245, 245, 242, 0.90)",
              }}
            >
              {eyebrow}
            </div>

            <div
              style={{
                fontSize: titleFontSize,
                textWrap: "balance",
                fontWeight: 700,
                lineHeight: 1.14,
                letterSpacing: "-0.015em",
                color: "#f8f8f5",
                textShadow: "0 4px 26px rgba(4, 8, 18, 0.80)",
              }}
            >
              {title}
            </div>

            {subtitle ? (
              <div
                style={{
                  fontSize: 21,
                  lineHeight: 1.4,
                  maxWidth: 820,
                  textWrap: "balance",
                  color: "rgba(245, 245, 242, 0.86)",
                  textShadow: "0 2px 16px rgba(4, 8, 18, 0.88)",
                }}
              >
                {subtitle}
              </div>
            ) : null}
          </div>

          {/* Quiet floating bottom rail */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: 17,
            }}
          >
            <span
              style={{
                color: "rgba(242, 242, 240, 0.86)",
                textShadow: "0 2px 12px rgba(4, 8, 18, 0.90)",
              }}
            >
              {footerLeft}
            </span>
            <span
              style={{
                fontWeight: 700,
                color: "#f5f5f2",
                textShadow: "0 2px 12px rgba(4, 8, 18, 0.90)",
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
