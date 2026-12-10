/**
 * Deterministic seascape mood selection for Vapor Open Graph videos & images.
 *
 * - Homepage ("/") is pinned to the signature "blue-hour" mood:
 *   peak Chappuis cobalt twilight, sculpted cumulus clouds, calm Pacific swells, zero rain.
 * - Landing pages & blog posts deterministically hash their title/slug into
 *   a curated pool of photogenic Pacific seascape moods (all rain-free and tuned
 *   for crisp contrast behind Vapor typography).
 */

export type SeascapeMoodId =
  | "blue-hour"
  | "golden-hour"
  | "dawn-rose"
  | "midday-pacific"
  | "crescent-dusk"
  | "coastal-clearing";

export interface SeascapeMoodPreset {
  readonly id: SeascapeMoodId;
  readonly label: string;
  /** Solar elevation in shader space (-0.22 midnight .. -0.025 blue hour .. 0.06 golden .. 0.38 midday) */
  readonly sunElevation: number;
  /** Horizontal solar azimuth offset (-0.55..0.55) */
  readonly sunAzimuth: number;
  /** Wind/chop intensity (0.72 calm .. 1.18 brisk) */
  readonly windStrength: number;
  /** Cumulus cloud coverage (0.25..0.68) */
  readonly cloudCover: number;
  /** Cumulus sculptural loft / puffiness (0.6..1.35) */
  readonly cloudSculpt: number;
  /** Rain amount (0.0 for all clean OG presets) */
  readonly rain: number;
  /** Storm darkening (0.0..0.35) */
  readonly storm: number;
  /** Subtle bioluminescent crest glow at twilight/dusk (0.0..0.55) */
  readonly bioluminescence: number;
  /** Blue-hour cobalt Chappuis boost (0.0..1.0) */
  readonly blueHourBoost: number;
  /** Horizon warmth tint multiplier */
  readonly horizonWarmth: number;
  /** Scrim base RGB for harmonious readable gradient behind typography */
  readonly scrimRgb: string;
  /** Accent highlight tint for subtle hairline/rule accents */
  readonly rimTint: string;
}

export const SEASCAPE_MOODS: Readonly<Record<SeascapeMoodId, SeascapeMoodPreset>> = {
  "blue-hour": {
    id: "blue-hour",
    label: "Blue Hour · Cumulus",
    sunElevation: -0.022,
    sunAzimuth: 0.14,
    windStrength: 0.84,
    cloudCover: 0.54,
    cloudSculpt: 1.24,
    rain: 0.0,
    storm: 0.0,
    bioluminescence: 0.08,
    blueHourBoost: 1.0,
    horizonWarmth: 0.88,
    scrimRgb: "7, 13, 28",
    rimTint: "rgba(148, 188, 255, 0.34)",
  },
  "golden-hour": {
    id: "golden-hour",
    label: "Golden Hour · Trade Cumulus",
    sunElevation: 0.064,
    sunAzimuth: 0.18,
    windStrength: 0.92,
    cloudCover: 0.48,
    cloudSculpt: 1.18,
    rain: 0.0,
    storm: 0.0,
    bioluminescence: 0.0,
    blueHourBoost: 0.0,
    horizonWarmth: 1.15,
    scrimRgb: "16, 13, 18",
    rimTint: "rgba(248, 178, 114, 0.34)",
  },
  "dawn-rose": {
    id: "dawn-rose",
    label: "First Light · Rose Cumulus",
    sunElevation: 0.022,
    sunAzimuth: -0.22,
    windStrength: 0.78,
    cloudCover: 0.44,
    cloudSculpt: 1.12,
    rain: 0.0,
    storm: 0.0,
    bioluminescence: 0.0,
    blueHourBoost: 0.38,
    horizonWarmth: 1.04,
    scrimRgb: "15, 13, 24",
    rimTint: "rgba(236, 166, 168, 0.32)",
  },
  "midday-pacific": {
    id: "midday-pacific",
    label: "Pacific Midday · Fair Cumulus",
    sunElevation: 0.34,
    sunAzimuth: 0.16,
    windStrength: 0.98,
    cloudCover: 0.46,
    cloudSculpt: 1.26,
    rain: 0.0,
    storm: 0.0,
    bioluminescence: 0.0,
    blueHourBoost: 0.0,
    horizonWarmth: 0.6,
    scrimRgb: "8, 18, 32",
    rimTint: "rgba(156, 214, 248, 0.36)",
  },
  "crescent-dusk": {
    id: "crescent-dusk",
    label: "Crescent Dusk · Bioluminescence",
    sunElevation: -0.095,
    sunAzimuth: -0.14,
    windStrength: 0.86,
    cloudCover: 0.42,
    cloudSculpt: 1.08,
    rain: 0.0,
    storm: 0.0,
    bioluminescence: 0.48,
    blueHourBoost: 0.72,
    horizonWarmth: 0.42,
    scrimRgb: "6, 11, 22",
    rimTint: "rgba(126, 206, 242, 0.32)",
  },
  "coastal-clearing": {
    id: "coastal-clearing",
    label: "Coastal Clearing · Silver Swell",
    sunElevation: 0.145,
    sunAzimuth: -0.18,
    windStrength: 1.06,
    cloudCover: 0.62,
    cloudSculpt: 1.32,
    rain: 0.0,
    storm: 0.18,
    bioluminescence: 0.0,
    blueHourBoost: 0.25,
    horizonWarmth: 0.75,
    scrimRgb: "10, 15, 22",
    rimTint: "rgba(182, 206, 228, 0.32)",
  },
};

const DETERMINISTIC_POOL: readonly SeascapeMoodId[] = [
  "blue-hour",
  "golden-hour",
  "dawn-rose",
  "midday-pacific",
  "crescent-dusk",
  "coastal-clearing",
];

/**
 * Standard 32-bit FNV-1a hash for deterministic title -> seascape mood mapping.
 */
export function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  const normalized = input.trim().toLowerCase();
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/**
 * Picks a deterministic seascape mood preset from a page title or path,
 * with explicit override support (e.g. homepage always uses "blue-hour").
 */
export function pickSeascapeMood(
  seed: string,
  overrideMood?: SeascapeMoodId,
): SeascapeMoodPreset {
  if (overrideMood && SEASCAPE_MOODS[overrideMood]) {
    return SEASCAPE_MOODS[overrideMood];
  }
  const h = fnv1a32(seed);
  const moodId =
    DETERMINISTIC_POOL[h % DETERMINISTIC_POOL.length] ?? "blue-hour";
  return SEASCAPE_MOODS[moodId];
}

/**
 * Derives a deterministic subtle camera/wave phase offset in [0, 1) from a seed
 * so even two pages sharing the same mood preset have unique cloud & swell framing.
 */
export function pickSeascapeSeedOffset(seed: string): number {
  const h = fnv1a32(`${seed}::phase`);
  return (h % 1000) / 1000;
}
