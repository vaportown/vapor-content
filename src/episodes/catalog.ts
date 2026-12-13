// Node reads the same IDs as Remotion without importing React or WebGL.
export const films = {
  "absolute-shtuka": "AbsoluteShtuka-16x9",
  "sun-path": "SunPath-16x9",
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
