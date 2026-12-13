// Node reads the same IDs as Remotion without importing React or WebGL.
export const films = {
  "absolute-shtuka": "AbsoluteShtuka-16x9",
  "sun-path": "SunPath-16x9",
  perplexity: "Perplexity-16x9",
} as const;

export const narrated = {
  ...films,
  "ocean-sim": "OceanSim-DeepDive-16x9",
  "synth-101": "Synth101-DeepDive-16x9",
  tla101: "TLA-101-Comprehensive-16x9",
} as const;

export const previews = {
  studies: "VaporStudies-16x9",
  atmosphere: "Atmosphere-16x9",
} as const;

export const compositions = new Map(Object.entries({ ...narrated, ...previews }));

// A cover has its own composition. Break the title into typographic runs
// and check them against the script before publishing.
export const coverText = {
  "absolute-shtuka": ["The missing definition of", "an absolute", "shtuka"],
  "sun-path": ["Why the sun", "draws a path", "on", "water"],
  perplexity: ["Who’s ahead on the", "perplexity", "charts?"],
} as const satisfies Partial<Record<keyof typeof films, readonly string[]>>;

export type CoverEpisode = keyof typeof coverText;
export const coverId = (episode: CoverEpisode) => films[episode] + "-Cover";
