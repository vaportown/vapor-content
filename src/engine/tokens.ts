/**
 * Canonical Vapor Town design tokens — synced 1:1 with
 * apps/web/public/styles/vapor-foundation.css and apps/web/src/styles/vapor.css.
 */

export const VAPOR_FONT_FAMILY =
  '"OpenMono Nerd", ui-monospace, SFMono-Regular, Menlo, Monaco, monospace';

export const VAPOR_COLORS = {
  // Surfaces
  page: "#c4c4c1",
  dark: "#232323",
  black: "#121212",
  cardDark: "#1c1c1c",
  cardSubDark: "#232323",
  codeDark: "#0e0e0e",
  paper: "#ededeb",
  light: "#e2e2df",

  // Inks
  inkLight: "#f2f2f0",
  inkLightMuted: "rgba(242, 242, 240, 0.72)",
  inkLightSubtle: "rgba(242, 242, 240, 0.48)",
  inkDark: "#141414",
  inkDarkMuted: "rgba(20, 20, 20, 0.68)",
  inkDarkSubtle: "rgba(20, 20, 20, 0.45)",

  // Rules & Guides
  ruleOnDark: "rgba(242, 242, 240, 0.14)",
  ruleOnDarkStrong: "rgba(242, 242, 240, 0.24)",
  ruleOnLight: "rgba(20, 20, 20, 0.14)",
  ruleOnLightStrong: "rgba(20, 20, 20, 0.24)",
  guideOnDark: "rgba(242, 242, 240, 0.045)",
  guideOnLight: "rgba(20, 20, 20, 0.05)",

  // Semantic accents
  accent: "#e85d2a",
  accentSoft: "rgba(232, 93, 42, 0.16)",
  accentBorder: "rgba(232, 93, 42, 0.48)",
  accentInk: "#121212",

  ok: "#2fa36b",
  okSoft: "rgba(47, 163, 107, 0.16)",
  warn: "#d49b27",
  warnSoft: "rgba(212, 155, 39, 0.16)",
  err: "#d94b3d",
  errSoft: "rgba(217, 75, 61, 0.16)",

  // Inline code wine tint (from vapor-foundation.css)
  codeInkOnLight: "#7c2636",
  codeInkOnDark: "#d39aa4",
} as const;

export type SignalTone = "accent" | "ok" | "warn" | "err" | "muted";

export function toneColor(tone: SignalTone, onDark = true): string {
  switch (tone) {
    case "accent":
      return VAPOR_COLORS.accent;
    case "ok":
      return VAPOR_COLORS.ok;
    case "warn":
      return VAPOR_COLORS.warn;
    case "err":
      return VAPOR_COLORS.err;
    case "muted":
      return onDark ? VAPOR_COLORS.inkLightMuted : VAPOR_COLORS.inkDarkMuted;
  }
}

export function toneSoftBg(tone: SignalTone): string {
  switch (tone) {
    case "accent":
      return VAPOR_COLORS.accentSoft;
    case "ok":
      return VAPOR_COLORS.okSoft;
    case "warn":
      return VAPOR_COLORS.warnSoft;
    case "err":
      return VAPOR_COLORS.errSoft;
    case "muted":
      return "rgba(242, 242, 240, 0.06)";
  }
}

export type SurfaceMode = "black" | "dark" | "paper" | "light";

export interface SurfacePalette {
  readonly bg: string;
  readonly fg: string;
  readonly muted: string;
  readonly subtle: string;
  readonly rule: string;
  readonly ruleStrong: string;
  readonly guide: string;
  readonly surfaceSub: string;
  readonly cardBg: string;
  readonly codeBg: string;
  readonly codeFg: string;
  readonly codeAccent: string;
  readonly isDark: boolean;
}

export const SURFACES: Record<SurfaceMode, SurfacePalette> = {
  black: {
    bg: VAPOR_COLORS.black,
    fg: VAPOR_COLORS.inkLight,
    muted: VAPOR_COLORS.inkLightMuted,
    subtle: VAPOR_COLORS.inkLightSubtle,
    rule: VAPOR_COLORS.ruleOnDark,
    ruleStrong: VAPOR_COLORS.ruleOnDarkStrong,
    guide: VAPOR_COLORS.guideOnDark,
    surfaceSub: "rgba(255, 255, 255, 0.045)",
    cardBg: "#1a1a1a",
    codeBg: "#0b0b0b",
    codeFg: VAPOR_COLORS.inkLight,
    codeAccent: VAPOR_COLORS.codeInkOnDark,
    isDark: true,
  },
  dark: {
    bg: VAPOR_COLORS.dark,
    fg: VAPOR_COLORS.inkLight,
    muted: VAPOR_COLORS.inkLightMuted,
    subtle: VAPOR_COLORS.inkLightSubtle,
    rule: VAPOR_COLORS.ruleOnDark,
    ruleStrong: VAPOR_COLORS.ruleOnDarkStrong,
    guide: VAPOR_COLORS.guideOnDark,
    surfaceSub: "rgba(255, 255, 255, 0.05)",
    cardBg: "#1b1b1b",
    codeBg: "#121212",
    codeFg: VAPOR_COLORS.inkLight,
    codeAccent: VAPOR_COLORS.codeInkOnDark,
    isDark: true,
  },
  paper: {
    bg: VAPOR_COLORS.paper,
    fg: VAPOR_COLORS.inkDark,
    muted: VAPOR_COLORS.inkDarkMuted,
    subtle: VAPOR_COLORS.inkDarkSubtle,
    rule: VAPOR_COLORS.ruleOnLight,
    ruleStrong: VAPOR_COLORS.ruleOnLightStrong,
    guide: VAPOR_COLORS.guideOnLight,
    surfaceSub: "rgba(20, 20, 20, 0.04)",
    cardBg: "#f5f5f3",
    codeBg: "#161616",
    codeFg: VAPOR_COLORS.inkLight,
    codeAccent: VAPOR_COLORS.codeInkOnLight,
    isDark: false,
  },
  light: {
    bg: VAPOR_COLORS.light,
    fg: VAPOR_COLORS.inkDark,
    muted: VAPOR_COLORS.inkDarkMuted,
    subtle: VAPOR_COLORS.inkDarkSubtle,
    rule: VAPOR_COLORS.ruleOnLight,
    ruleStrong: VAPOR_COLORS.ruleOnLightStrong,
    guide: VAPOR_COLORS.guideOnLight,
    surfaceSub: "rgba(20, 20, 20, 0.048)",
    cardBg: "#ecece9",
    codeBg: "#161616",
    codeFg: VAPOR_COLORS.inkLight,
    codeAccent: VAPOR_COLORS.codeInkOnLight,
    isDark: false,
  },
};

/** Calibrated Swiss-mechanical spring configs (crisp, never floaty). */
export const VAPOR_SPRINGS = {
  snappy: { damping: 24, stiffness: 260, mass: 0.7 },
  editorial: { damping: 28, stiffness: 180, mass: 0.9 },
  punchy: { damping: 18, stiffness: 320, mass: 0.6 },
  calm: { damping: 32, stiffness: 130, mass: 1.0 },
} as const;

export type VideoFormatId = "youtube-16x9" | "shorts-9x16" | "square-1x1";

export interface VideoFormatSpec {
  readonly id: VideoFormatId;
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly fps: number;
  readonly isPortrait: boolean;
}

export const VIDEO_FORMATS: Record<VideoFormatId, VideoFormatSpec> = {
  "youtube-16x9": {
    id: "youtube-16x9",
    label: "YouTube 16:9 (1080p)",
    width: 1920,
    height: 1080,
    fps: 30,
    isPortrait: false,
  },
  "shorts-9x16": {
    id: "shorts-9x16",
    label: "Shorts / Reels / TikTok 9:16",
    width: 1080,
    height: 1920,
    fps: 30,
    isPortrait: true,
  },
  "square-1x1": {
    id: "square-1x1",
    label: "Social Feed 1:1",
    width: 1080,
    height: 1080,
    fps: 30,
    isPortrait: false,
  },
};
