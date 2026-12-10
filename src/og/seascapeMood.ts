/**
 * Deterministic 12-scene Pacific seascape mood library for Vapor Open Graph videos & images.
 *
 * - Homepage ("/") is ALWAYS pinned to the flagship "blue-hour" mood:
 *   Chappuis cobalt twilight, sculpted cumulus clouds, calm Pacific swells, zero rain.
 * - Every other landing page, docs guide, tool, comparison, and blog essay deterministically
 *   maps its title/route via FNV-1a into these 12 distinct Pacific scenes.
 */

export type SeascapeMoodId =
  | "blue-hour"
  | "golden-sunset"
  | "cerulean-midday"
  | "rose-dawn"
  | "amber-dusk"
  | "moonlit-bio"
  | "silver-clearing"
  | "tropical-lagoon"
  | "indigo-moonrise"
  | "apricot-morning"
  | "pacific-gale"
  | "violet-afterglow";

export interface SeascapeMoodPreset {
  readonly id: SeascapeMoodId;
  readonly label: string;
  /** Solar elevation (-0.22 midnight .. -0.025 blue hour .. 0.06 golden .. 0.48 high noon) */
  readonly sunElevation: number;
  /** Horizontal solar azimuth (-0.42 left .. +0.42 right) */
  readonly sunAzimuth: number;
  /** Wind/chop intensity (0.70 calm .. 1.35 brisk gale) */
  readonly windStrength: number;
  /** Swell travel angle in radians (varies wave orientation across scenes) */
  readonly waveAngle: number;
  /** Cumulus cloud coverage (0.24..0.68) */
  readonly cloudCover: number;
  /** Cumulus sculptural loft (0.7..1.35) */
  readonly cloudSculpt: number;
  /** Storm atmospheric darkening (0.0..0.30; zero rain on clean OG banners) */
  readonly storm: number;
  /** Bioluminescent wave crest intensity (0.0..0.95) */
  readonly bioluminescence: number;
  /** Chappuis ozone cobalt blue-hour boost (0.0..1.0) */
  readonly blueHourBoost: number;
  /** Horizon warmth multiplier (0.4..1.35) */
  readonly horizonWarmth: number;
  /** Emerald/turquoise water scattering boost (0.0..1.0) */
  readonly waterTealBoost: number;
  /** Subtle violet-magenta twilight sky tint (0.0..1.0) */
  readonly violetSkyBoost: number;
  /** Scrim base RGB for harmonious readable contrast behind Vapor typography */
  readonly scrimRgb: string;
}

export const SEASCAPE_MOODS: Readonly<Record<SeascapeMoodId, SeascapeMoodPreset>> = {
  "blue-hour": {
    id: "blue-hour",
    label: "Blue Hour · Cumulus",
    sunElevation: -0.022,
    sunAzimuth: 0.14,
    windStrength: 0.84,
    waveAngle: 0.33,
    cloudCover: 0.54,
    cloudSculpt: 1.24,
    storm: 0.0,
    bioluminescence: 0.08,
    blueHourBoost: 1.0,
    horizonWarmth: 0.88,
    waterTealBoost: 0.15,
    violetSkyBoost: 0.12,
    scrimRgb: "7, 13, 28",
  },
  "golden-sunset": {
    id: "golden-sunset",
    label: "Golden Hour · Trade Cumulus",
    sunElevation: 0.056,
    sunAzimuth: 0.28,
    windStrength: 0.94,
    waveAngle: -0.28,
    cloudCover: 0.48,
    cloudSculpt: 1.22,
    storm: 0.0,
    bioluminescence: 0.0,
    blueHourBoost: 0.0,
    horizonWarmth: 1.28,
    waterTealBoost: 0.72,
    violetSkyBoost: 0.08,
    scrimRgb: "18, 13, 18",
  },
  "cerulean-midday": {
    id: "cerulean-midday",
    label: "Pacific Midday · Trade Winds",
    sunElevation: 0.40,
    sunAzimuth: 0.18,
    windStrength: 1.04,
    waveAngle: 0.52,
    cloudCover: 0.48,
    cloudSculpt: 1.32,
    storm: 0.0,
    bioluminescence: 0.0,
    blueHourBoost: 0.0,
    horizonWarmth: 0.58,
    waterTealBoost: 0.65,
    violetSkyBoost: 0.0,
    scrimRgb: "7, 19, 36",
  },
  "rose-dawn": {
    id: "rose-dawn",
    label: "First Light · Rose Alpenglow",
    sunElevation: 0.024,
    sunAzimuth: -0.32,
    windStrength: 0.76,
    waveAngle: -0.44,
    cloudCover: 0.44,
    cloudSculpt: 1.12,
    storm: 0.0,
    bioluminescence: 0.0,
    blueHourBoost: 0.36,
    horizonWarmth: 1.12,
    waterTealBoost: 0.35,
    violetSkyBoost: 0.48,
    scrimRgb: "17, 13, 26",
  },
  "amber-dusk": {
    id: "amber-dusk",
    label: "Copper Dusk · Sculpted Cumulus",
    sunElevation: -0.008,
    sunAzimuth: 0.34,
    windStrength: 0.90,
    waveAngle: 0.18,
    cloudCover: 0.58,
    cloudSculpt: 1.26,
    storm: 0.04,
    bioluminescence: 0.0,
    blueHourBoost: 0.28,
    horizonWarmth: 1.32,
    waterTealBoost: 0.25,
    violetSkyBoost: 0.34,
    scrimRgb: "18, 12, 22",
  },
  "moonlit-bio": {
    id: "moonlit-bio",
    label: "Starry Midnight · Bioluminescence",
    sunElevation: -0.185,
    sunAzimuth: -0.14,
    windStrength: 0.92,
    waveAngle: -0.16,
    cloudCover: 0.26,
    cloudSculpt: 1.0,
    storm: 0.0,
    bioluminescence: 0.92,
    blueHourBoost: 0.22,
    horizonWarmth: 0.25,
    waterTealBoost: 0.45,
    violetSkyBoost: 0.06,
    scrimRgb: "4, 9, 20",
  },
  "silver-clearing": {
    id: "silver-clearing",
    label: "Coastal Clearing · Silver Swell",
    sunElevation: 0.16,
    sunAzimuth: -0.24,
    windStrength: 1.12,
    waveAngle: 0.62,
    cloudCover: 0.64,
    cloudSculpt: 1.34,
    storm: 0.24,
    bioluminescence: 0.0,
    blueHourBoost: 0.22,
    horizonWarmth: 0.68,
    waterTealBoost: 0.30,
    violetSkyBoost: 0.0,
    scrimRgb: "10, 15, 22",
  },
  "tropical-lagoon": {
    id: "tropical-lagoon",
    label: "High Noon · Emerald Reef",
    sunElevation: 0.48,
    sunAzimuth: -0.16,
    windStrength: 0.88,
    waveAngle: -0.52,
    cloudCover: 0.32,
    cloudSculpt: 1.28,
    storm: 0.0,
    bioluminescence: 0.0,
    blueHourBoost: 0.0,
    horizonWarmth: 0.52,
    waterTealBoost: 1.0,
    violetSkyBoost: 0.0,
    scrimRgb: "5, 22, 34",
  },
  "indigo-moonrise": {
    id: "indigo-moonrise",
    label: "Velvet Moonrise · Twilight Swell",
    sunElevation: -0.105,
    sunAzimuth: 0.22,
    windStrength: 0.80,
    waveAngle: 0.42,
    cloudCover: 0.38,
    cloudSculpt: 1.08,
    storm: 0.0,
    bioluminescence: 0.36,
    blueHourBoost: 0.68,
    horizonWarmth: 0.44,
    waterTealBoost: 0.20,
    violetSkyBoost: 0.32,
    scrimRgb: "6, 11, 24",
  },
  "apricot-morning": {
    id: "apricot-morning",
    label: "Golden Morning · Glassy Swell",
    sunElevation: 0.115,
    sunAzimuth: -0.28,
    windStrength: 0.72,
    waveAngle: -0.10,
    cloudCover: 0.36,
    cloudSculpt: 1.14,
    storm: 0.0,
    bioluminescence: 0.0,
    blueHourBoost: 0.0,
    horizonWarmth: 1.14,
    waterTealBoost: 0.55,
    violetSkyBoost: 0.10,
    scrimRgb: "15, 16, 22",
  },
  "pacific-gale": {
    id: "pacific-gale",
    label: "Deep Swell · Trade Gale",
    sunElevation: 0.22,
    sunAzimuth: 0.24,
    windStrength: 1.34,
    waveAngle: -0.60,
    cloudCover: 0.66,
    cloudSculpt: 1.35,
    storm: 0.18,
    bioluminescence: 0.0,
    blueHourBoost: 0.10,
    horizonWarmth: 0.76,
    waterTealBoost: 0.62,
    violetSkyBoost: 0.0,
    scrimRgb: "8, 16, 26",
  },
  "violet-afterglow": {
    id: "violet-afterglow",
    label: "Violet Afterglow · Calm Sea",
    sunElevation: -0.044,
    sunAzimuth: -0.26,
    windStrength: 0.74,
    waveAngle: 0.10,
    cloudCover: 0.46,
    cloudSculpt: 1.18,
    storm: 0.0,
    bioluminescence: 0.12,
    blueHourBoost: 0.72,
    horizonWarmth: 0.96,
    waterTealBoost: 0.12,
    violetSkyBoost: 0.88,
    scrimRgb: "14, 10, 28",
  },
};

export const SEASCAPE_SCENE_IDS: readonly SeascapeMoodId[] = [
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
  const moodId = SEASCAPE_SCENE_IDS[h % SEASCAPE_SCENE_IDS.length] ?? "blue-hour";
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
