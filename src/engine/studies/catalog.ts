// Node, Remotion, and the local gallery share these shot lengths, frame
// samples and IDs. Keep this module free of React and browser dependencies.
type Entry = {
  id: string;
  title: string;
  format: "figure" | "field" | "closing";
  seconds: number;
  poster: number;
  purpose: string;
  direction: string;
  tags: string;
  file: string;
  references: readonly string[];
};

export const studies = [
  {
    id: "sun-path", title: "A path of light", format: "field", seconds: 6, poster: 3.6,
    purpose: "Break a single reflection into a track of sunlight.",
    direction: "Start with a mirror. Raise waveMix after the first second and keep the sun fixed. Leave the horizon free of text.",
    tags: "ocean water sun glitter sea pacific optics reflection wave golden hour",
    file: "src/engine/sky/sea.ts",
    references: ["showcases/examples/example-ocean", "shader-art-coding/water-quality", "cpp/98"],
  },
  {
    id: "filaments", title: "A knot of light", format: "figure", seconds: 5, poster: 1.7,
    purpose: "Give a name to an object the audience has yet to meet.",
    direction: "Place the title to the left. Let a highlight travel around the torus before the cut. The knot serves as a visual metaphor.",
    tags: "math geometry silk thread cloth ribbon torus knot particles twist loop title",
    file: "src/engine/Filaments.tsx",
    references: ["fibres/03_silk_membrane", "fibres/05_glass_fibre_bundle", "shader-art-coding/rendering-pipeline"],
  },
  {
    id: "armillary", title: "Eight prime rings", format: "figure", seconds: 6, poster: 4.9,
    purpose: "Bring separate counting systems into a single instrument.",
    direction: "Each ring has a prime number of major divisions. Use a clock diagram for the arithmetic. Leave the brass and enamel for the synthesis.",
    tags: "math arithmetic brass metal orbit astronomy globe prime instrument depth map parallax clock mechanical engraving ascii C++ macro lens",
    file: "src/engine/studies/armillary.ts",
    references: ["cpp/613", "cpp/1", "showcases/examples/example-patinated-brass", "metals/07_engine_turned_perlon_guilloche", "shader-art-coding/material-sampling"],
  },
  {
    id: "cloudbank", title: "Cloud in profile", format: "field", seconds: 6, poster: 2.8,
    purpose: "Let a sunlit cloud carry the pause between chapters.",
    direction: "Set centre and zoom for the silhouette before adjusting dusk. Drift the camera a fraction of the frame. Keep the seed fixed.",
    tags: "sky cumulus cloud light volume atmospheric fog vapor weather cloud lab fbm",
    file: "src/engine/sky/cloud.ts",
    references: ["cloud-lab", "volumes/01_backlit_cumulus", "volumes/20_second_scatter_cloud", "showcases/examples/example-volumetric-clouds"],
  },
  {
    id: "glitter", title: "Glitter from above", format: "figure", seconds: 4, poster: 1.3,
    purpose: "Show how moving facets can form a steady patch of light.",
    direction: "Label this a simulation. Pair with one measured quantity or a change in viewing angle.",
    tags: "ocean water simulation facets sunlight glitter glints wind light aerial",
    file: "src/engine/studies/Glints.tsx",
    references: ["liquids/02_expanding_capillary_wave_packet", "shader-art-coding/water-quality"],
  },
  {
    id: "sea-fan", title: "A branching sea fan", format: "figure", seconds: 5, poster: 2.4,
    purpose: "Turn one line of inquiry into many possible directions.",
    direction: "Start half a second before the key phrase. Allow two seconds for the branches to open. Use a labelled tree for measured counts.",
    tags: "sea coral fan growth polyp tree branch fractal depth particles biology nature network discovery",
    file: "src/engine/studies/SeaFan.tsx",
    references: ["growth/04_leaf_vein_branching", "materials/13_coral", "fungi_marine/07_sea_anemone_tentacle_crown"],
  },
  {
    id: "night-tide", title: "Night tide", format: "field", seconds: 6, poster: 2.3,
    purpose: "Answer a spoken word with a spreading ripple.",
    direction: "The first ripple starts at 0.55 seconds. Set hold and focus in AsciiFluidBackdrop when placing type on the water.",
    tags: "vapor cloud ocean pacific sky water wave swell weather sea dusk night ripple ascii atmospheric terminal glyph reflection",
    file: "src/engine/AsciiFluidBackdrop.tsx",
    references: ["liquids/02_expanding_capillary_wave_packet", "fluids/09_two_wave_sources_in_a_basin", "cpp/503", "shader-art-coding/noise-use-cases"],
  },
  {
    id: "jelly", title: "Glass bell", format: "figure", seconds: 6, poster: 2.6,
    purpose: "Trace a pulse from a translucent bell to trailing threads.",
    direction: "Use the drifting figure for rhythm and propulsion. Let one contraction finish before the cut. This is a stylised marine study.",
    tags: "jellyfish ocean glass translucent marine sea biology bioluminescence wave motion pulse tentacles",
    file: "src/engine/studies/Jelly.tsx",
    references: ["fungi_marine/06_translucent_moon_jellyfish_bell", "showcases/examples/example-comb-jelly", "shader-art-coding/subject-routing"],
  },
  {
    id: "corona", title: "A ring of fire", format: "figure", seconds: 6, poster: 2.6,
    purpose: "Hold a short number in the dark centre of a moving halo.",
    direction: "Keep the number fixed while the strands move. Use the halo as a frame. Its size and brightness carry no data.",
    tags: "sun light eclipse gold copper plasma filaments particles crown solar prominence glow number",
    file: "src/engine/studies/Corona.tsx",
    references: ["astronomy/02_solar_prominence_at_the_limb", "showcases/noise/fn-055-curlNoise"],
  },
  {
    id: "signature", title: "The three wisps", format: "closing", seconds: 3.5, poster: .86,
    purpose: "Resolve the final movement into the Vapor mark.",
    direction: "Start after the last sentence. Let the particles meet, hold the vector artwork for a second, then fade the entire frame.",
    tags: "vapor brand signature logo mark outro close particles smoke vortex typographic spiral wisps",
    file: "src/engine/studies/Signature.tsx",
    references: ["astronomy/10_two_galaxies_passing", "showcases/noise/fn-055-curlNoise", "shader-art-coding/composition-and-debugging"],
  },
] as const satisfies readonly Entry[];

export type StudyId = typeof studies[number]["id"];
export const studyFps = 30;
export const macroPoster = .6;
let end = 0;
export const studyShots = studies.map(entry => {
  const start = end;
  end += Math.round(entry.seconds * studyFps);
  return { ...entry, start, end, frame: start + Math.round(entry.poster * studyFps) };
});
export const studyLength = end;

export function studyFrame(id: string, at?: number) {
  const shot = studyShots.find(s => s.id === id);
  if (!shot) throw new Error("Unknown Vapor study " + id);
  if (at === undefined) return shot.frame;
  if (!(at >= 0 && at < shot.seconds)) throw new Error("Pick a time within the shot in seconds.");
  return Math.min(shot.end - 1, shot.start + Math.round(at * studyFps));
}
