import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import {
  VAPOR_COLORS,
  VAPOR_FONT_FAMILY,
  toneColor,
  type SignalTone,
} from "./tokens";

export interface TimedWord {
  readonly text: string;
  readonly startSec: number;
  readonly endSec: number;
  readonly tone?: SignalTone;
}

export interface TimedPhrase {
  readonly stationId: string;
  readonly text: string;
  readonly startSec: number;
  readonly endSec: number;
  readonly words: readonly TimedWord[];
}

/**
 * Temporal Focus Ribbon — Top-anchored, zero-clutter progressive-context captions.
 *
 * Designed around cognitive reading ergonomics & Mayer's Signaling Principle:
 * - Anchored cleanly at the top center (never collides with YouTube's bottom HUD).
 * - Single calm monospace line (OpenMono Nerd) — zero heavy box or dense wall of text.
 * - Already-spoken words settle at 58% ink (retaining syntactic context).
 * - The exact word being spoken lifts cleanly at 100% ink (or semantic diagram color)
 *   with a precision-gliding vermilion focus bar calibrated in exact `ch` units.
 * - A gentle 2-word parafoveal preview horizon (34% -> 16%) guides the eye naturally
 *   without revealing the rest of the sentence prematurely.
 */
export const TemporalCaptions: React.FC<{
  phrases: readonly TimedPhrase[];
  portrait?: boolean;
}> = ({ phrases, portrait = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeSec = frame / fps;

  // Find active phrase (hold briefly 0.32s after phrase ends so the final word settles cleanly)
  const HOLD_TAIL = 0.32;
  const LEAD_IN = 0.14;

  let activePhrase: TimedPhrase | null = null;
  for (let i = 0; i < phrases.length; i++) {
    const p = phrases[i]!;
    const nextStart = phrases[i + 1]?.startSec ?? Infinity;
    const effectiveEnd = Math.min(p.endSec + HOLD_TAIL, nextStart - 0.08);
    if (timeSec >= p.startSec - LEAD_IN && timeSec <= effectiveEnd) {
      activePhrase = p;
      break;
    }
  }

  if (!activePhrase || activePhrase.words.length === 0) return null;

  const words = activePhrase.words;

  // Phrase-level smooth enter / exit
  const phraseEnter = interpolate(
    timeSec,
    [activePhrase.startSec - LEAD_IN, activePhrase.startSec + 0.12],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const phraseExit = interpolate(
    timeSec,
    [activePhrase.endSec + 0.08, activePhrase.endSec + HOLD_TAIL],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const phraseOpacity = Math.min(phraseEnter, phraseExit);
  const phraseY = (1 - phraseEnter) * 10 - (1 - phraseExit) * 6;

  // Determine active word index & smooth fractional progress
  let activeIdx = 0;
  let isSpeakingNow = false;
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    if (timeSec >= w.startSec) {
      activeIdx = i;
      if (timeSec <= w.endSec + 0.06) {
        isSpeakingNow = true;
      }
    }
  }

  const activeWord = words[activeIdx]!;
  const wordLocalFrame = Math.max(0, (timeSec - activeWord.startSec) * fps);
  const glide = spring({
    frame: wordLocalFrame,
    fps,
    config: { damping: 24, stiffness: 320, mass: 0.55 },
  });

  // Compute exact monospace character offsets for every word in this phrase
  const offsets: { startCh: number; lenCh: number }[] = [];
  let cursorCh = 0;
  for (let i = 0; i < words.length; i++) {
    const len = words[i]!.text.length;
    offsets.push({ startCh: cursorCh, lenCh: len });
    cursorCh += len + 1; // +1 for single space
  }
  const totalCh = Math.max(1, cursorCh - 1);

  const curMetric = offsets[activeIdx]!;
  const prevMetric = offsets[Math.max(0, activeIdx - 1)]!;

  // Smoothly interpolate focus underline from previous word to current word
  const barStartCh =
    prevMetric.startCh + (curMetric.startCh - prevMetric.startCh) * glide;
  const barWidthCh =
    prevMetric.lenCh + (curMetric.lenCh - prevMetric.lenCh) * glide;

  // Gentle horizontal centering pan ONLY if phrase exceeds comfortable single-line width
  const fontSize = portrait ? 27 : 28;
  const maxVisibleCh = portrait ? 34 : 66;
  let scrollShiftCh = 0;
  if (totalCh > maxVisibleCh) {
    const activeCenterCh = barStartCh + barWidthCh / 2;
    const rawShift = activeCenterCh - maxVisibleCh / 2;
    scrollShiftCh = Math.max(0, Math.min(totalCh - maxVisibleCh, rawShift));
  }

  const activeAccent = activeWord.tone
    ? toneColor(activeWord.tone, true)
    : VAPOR_COLORS.accent;

  return (
    <div
      style={{
        position: "absolute",
        top: portrait ? 68 : 40,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        zIndex: 40,
        opacity: phraseOpacity,
        transform: `translateY(${phraseY}px)`,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          maxWidth: portrait ? 940 : 1560,
          padding: "0 24px",
        }}
      >
        {/* Minimal acoustic presence dot */}
        <div
          style={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            background: activeAccent,
            opacity: isSpeakingNow ? 0.95 : 0.3,
            transform: `scale(${isSpeakingNow ? 1 + (1 - glide) * 0.45 : 0.85})`,
            flexShrink: 0,
            marginBottom: 4,
          }}
        />

        {/* Clipping viewport with soft edge feathering when long phrases glide */}
        <div
          style={{
            overflow: "hidden",
            position: "relative",
            paddingBottom: 10,
            maxWidth: `${maxVisibleCh}ch`,
            fontFamily: VAPOR_FONT_FAMILY,
            fontSize,
            lineHeight: 1.35,
            WebkitMaskImage:
              totalCh > maxVisibleCh
                ? "linear-gradient(90deg, transparent 0%, black 6%, black 94%, transparent 100%)"
                : undefined,
            maskImage:
              totalCh > maxVisibleCh
                ? "linear-gradient(90deg, transparent 0%, black 6%, black 94%, transparent 100%)"
                : undefined,
          }}
        >
          <div
            style={{
              position: "relative",
              display: "inline-block",
              whiteSpace: "pre",
              transform: `translateX(${-scrollShiftCh}ch)`,
            }}
          >
            {words.map((w, idx) => {
              const delta = idx - activeIdx;
              const isCurrent = delta === 0 && timeSec >= w.startSec - 0.04;
              const isPast = delta < 0;

              // Progressive parafoveal context curve:
              // past: 56% | current: 100% | +1: 34% | +2: 16% | +3+: 5%
              let opacity = 0.05;
              if (isCurrent) {
                opacity = 1;
              } else if (isPast) {
                opacity = 0.56;
              } else if (delta === 1) {
                opacity = 0.34;
              } else if (delta === 2) {
                opacity = 0.16;
              }

              const liftY = isCurrent ? -2 * glide : 0;
              const semanticColor = w.tone
                ? toneColor(w.tone, true)
                : VAPOR_COLORS.inkLight;
              const color = isCurrent
                ? semanticColor
                : isPast && w.tone
                  ? semanticColor
                  : VAPOR_COLORS.inkLight;

              return (
                <React.Fragment key={`${idx}-${w.text}`}>
                  <span
                    style={{
                      display: "inline-block",
                      opacity,
                      color,
                      fontWeight: isCurrent || Boolean(w.tone) ? 700 : 400,
                      transform: `translateY(${liftY}px)`,
                    }}
                  >
                    {w.text}
                  </span>
                  {idx < words.length - 1 ? " " : ""}
                </React.Fragment>
              );
            })}

            {/* Precision monospace-calibrated sliding focus underline */}
            <div
              style={{
                position: "absolute",
                bottom: -6,
                left: `${barStartCh}ch`,
                width: `${barWidthCh}ch`,
                height: 2.5,
                borderRadius: 2,
                background: activeAccent,
                opacity: timeSec >= words[0]!.startSec - 0.04 ? 0.95 : 0,
              }}
            />

            {/* Whisper-quiet hairline baseline */}
            <div
              style={{
                position: "absolute",
                bottom: -6,
                left: 0,
                right: 0,
                height: 1,
                background: "rgba(242, 242, 240, 0.1)",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
