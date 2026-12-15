# Draw a Vapor study

Find a picture for the operation the viewer needs to see. Search the subject and the material separately. A coral fan can suggest branching, a diagram can show exactly how many branches survive a test, and the two can share a silhouette.

```sh
npm run graphics -- branch
npm run graphics -- --kind=study coral
npm run graphics -- --kind=showcase brass
npm run graphics -- --kind=guide water
npm run --silent graphics -- --kind=vapor --json
```

Search words match together. Use `--list` to see every hit. Each Vapor result has a stable ID, a purpose, staging directions, related reference IDs, a component snippet, and a render command in the JSON. The same search runs in the offline viewer.

## Choose one movement

| What the shot needs | Study | What to hold still |
| :--- | :--- | :--- |
| A mirror breaks into a trail of light | `sun-path` | The horizon and the sun |
| A new name needs an image | `filaments` | The baseline while light travels the knot |
| Several systems meet in one object | `armillary` | The blue globe as the brass rings turn |
| A break between two ideas | `cloudbank` | The seed and the direction of light |
| Many flashes form one patch | `glitter` | The camera looking down |
| One possibility becomes many | `sea-fan` | The root as the tips open |
| A word has a visible echo | `night-tide` | The horizon as the rings expand |
| A pulse propagates through a body | `jelly` | The camera through one contraction |
| A number is about to change meaning | `corona` | The type at the centre as the filaments move |
| The last word has landed | `signature` | The final vector mark |

Start with the silhouette at phone size. Add a second scale of motion only when it helps explain the first. In the armillary, changing reflections reveal the engraved divisions. In the jellyfish, the bell contracts before the threads respond. On the sea, a small patch of slopes glitters while the path of light holds its direction.

A corona can frame a number in its dark centre. Its halo carries no magnitude. Use a divided arc or a measured plot to show a quantity. In [the chart opening](../../src/episodes/perplexity/Dates.tsx), the camera moves over the original figure. Keep annotations on the source coordinates as the scales and labels move.

Use a large figure for a question, analogy, or moment of recognition. Measure with axes, captions, and a computed drawing. In [Clocks](../../src/episodes/absolute-shtuka/Clocks.tsx), marks at 0, 3, and 128 meet on clocks with two, three, and five positions. On the clock with seven positions, all three stay apart. Then [Primes](../../src/episodes/absolute-shtuka/Primes.tsx) brings the rings together. Each ring carries a prime count of major marks. The object illustrates a goal. Keep the question mark when the claim is open.

## Put the picture on the clock

Pass a local time in seconds. Subtract an onset from the film time so the drawing starts in the right place after a retake. The [coda](../../src/episodes/absolute-shtuka/Coda.tsx) lets the branches begin opening just before the voice arrives.

```tsx
import { Study } from "../../engine/studies/Study";
import { Layer } from "../../engine/Scene";
import { Display, SplitEditorialScene } from "../../engine/SplitEditorialScene";
import { beat } from "./clock";

export function Branches({ time, energy }: { time: number; energy: number }) {
  const start = beat("explosion") - .48;
  return (
    <Layer time={time} from={start} to={beat("hypothesis") - .21} duration={0} keepCanvas>
      <SplitEditorialScene art={<Study id="sea-fan" time={time - start} energy={energy} />}>
        <Display size={124}>A Cambrian<br /><i>explosion?</i></Display>
      </SplitEditorialScene>
    </Layer>
  );
}
```

- **Figures** fit the art slot. Set `artSide="left"` to reverse the composition. Pull the large type away from the bright edge. Use Newsreader italic on the word doing the work, OpenMono Nerd for values, and one line of captions below the action.
- **Fields** fill 1920 × 1080. Let a field occupy the screen by itself. When it needs to change with the narration, put the settings in the scene’s `background` function. See [Sun Path](../../src/episodes/sun-path/SunPath.tsx) for the transition from water to a diagram and back. Avoid drawing two full skies.
- **The closing mark** uses the [canonical paths](../../src/engine/mark.ts). Give it 3.5 seconds with no new narration. Allow the three strands to settle, then hold the vector artwork through the fade. Preserve the gaps between the wisps.

## Light, texture, and type

1. Work in silhouette, then midtones, then highlights. Reserve the brightest few points for the change. Use ice for the reference and copper for the active element. Repeat that meaning with position or shape. On warm paper use deep teal and oxide.
2. Use `seed` for a cloud’s shape, `centre` and `zoom` for its framing, and `dusk` for its light. Keep a recognisable crown, a dark underside, and some open sky. Make the reflection turn with the sky. Increase `waveMix` from zero while keeping the camera fixed to inspect the optics.
3. Bring up the ASCII texture where the silhouette survives. Try `cellPx={8.8}` and `print={.83}` for night water. Leave brighter daylight near `.02`. Use `hold` and `focus` to lower contrast behind the text. Judge glyph density in the encoded clip at full size and half size.
4. Spend full brightness on a reveal. Give the cloud time to move without numbers competing for attention. Tie a ripple to a named word. Keep the ring below the horizon, check the near and far arcs, and leave room for the wash to die away. Check both the sound and the reflected light at the same frame.
5. Preserve the darkest parts of an image. Apply glow to light sources before tone mapping. Keep the caption band separate from glow, camera movement, and texture. Listen with the picture hidden and watch the shot muted.
6. In a listening example, let the amplitude drive movement and use [`toneFocus`](../../src/engine/sound.ts) to pass light between notes. A brief silence makes a poor cue to darken the entire diagram. Watch the frames on both sides of each attack.

## Compose the cover

Pick one picture the viewer will recognise in the film. Freeze an instant when its shape reads across the room. Keep the brightest point outside the lettering. The knot in [Covers.tsx](../../src/episodes/Covers.tsx) has a bright crossing and an open centre. The light on the water runs to the right of the last word. Both leave the upper left for the three wisps.

Split the exact script title into `coverText` runs in [catalog.ts](../../src/episodes/catalog.ts). Add a component under the same episode ID in `covers`. Pass a sky, an optional figure, and the typeset runs to `Cover`. Keep one phrase in italics and check the spaces between letters. Use `--stills-only` to render the cover beside the chapter previews. Compare the full PNG and a 300-pixel thumbnail. Keep the closing mark, scale labels, and narration cues in the film.

## Take a still or clip into an edit

```sh
npm run graphics -- --gallery
# Open out/VaporGraphics.html and inspect every poster.
npm run graphics -- --gallery --motion
npm run graphics -- --render=night-tide --at=2.3
npm run graphics -- --render=signature --alpha
# Check the cutout on ink and paper before exporting motion.
npm run graphics -- --render=signature --alpha --motion
```

The gallery embeds the type, stills, and optional 960 × 540 motion previews for local viewing. The full reel and the individual exports are 1920 × 1080 at 30 fps, silent, with zero music energy. An episode may add a score response. The viewer’s clip command exports the whole shot. The still command uses the selected frame, timed from the beginning of that shot.

Use the original PNG under `out/stills/` for a still. For motion, use the H.264 MP4 under `out/` or export a figure or the mark with `--alpha` for a ProRes 4444 MOV. Allow disk space for the latter. Composite a frame over both a dark and a light colour. Check the recesses in the brass, thin strands, and distant particles. A solid black rectangle, fringe, or loss of faint detail means the alpha needs work. Full-frame fields always include their sky and water.

## Choose a renderer

Make the choice on a pair of frames, one at reading size and one at the closest approach. Keep the camera, time, and subject pose fixed while comparing treatments.

| What must the viewer see? | Start with | What to check |
| --- | --- | --- |
| A precise count, label, or changing equation | React, SVG, or Canvas | Match the number to data and keep type out of textures. |
| A surface that follows an edit, light, or a new word time | WebGL or Three.js | Scrub both ways. Check the silhouette and the speed of highlights. |
| A reflection inside another object, a change of focus, or an isolated shot on a CPU host | C++ and FFmpeg | Trace a few full-size frames. Inspect edges, highlights, lens blur, and cost per second of footage. |
| A film with narration, moving type, and one expensive object | C++ cutout in the Remotion edit | Compare the first and last visible frames and one frame at the middle of the move. Check the full edit with its final audio. |

Use standalone C++ for a continuous shot that owns its camera and has no need for the browser. It can carry a silent film. For a sequence with dialogue or changing graphics, preserve the editorial clock. Measure wall time and optical detail on the target machine. A wider aperture, more coverage samples, and a larger subject can make two six-second shots cost very different amounts.

### Compare the rings

The live relief and C++ ray tracer read [one pose](../../src/engine/studies/rings.ts) per time sample. The studio views agree on the eight radii, axes, spin, and major divisions. The live shader adds glyphs and depth displacement. The CPU traces the inlay, a reflected ray, and partial pixel coverage. The close-up tracks a stone on the outer ring through a sampled aperture, then pulls back to the studio camera. Both C++ views meet at 4.59 seconds.

```sh
npm run graphics -- --render=armillary --at=4.9
npm run graphics -- --render=armillary --cpp --at=4.9
npm run graphics -- --render=armillary --cpp --macro --at=0.6
npm run graphics -- --render=armillary --cpp --alpha
npm run graphics -- --gallery --cpp
# Inspect the cutout on paper and ink. Inspect all the posters.
npm run graphics -- --render=armillary --cpp --alpha --motion
npm run graphics -- --gallery --cpp --motion
```

Open `out/VaporGraphics.html#armillary`. Scrub the instrument, pause, and switch between WebGL and C++ studio. From the poster, C++ close-up jumps to the stone. The copy buttons use the selected view and frame. A transparent export writes a separate PNG or ProRes 4444 clip. For the gallery comparisons and the hybrid film, the browser uses the same setup as any other episode.

### Put a C++ object in the film

Prepare the [two source excerpts](../../README.md#find-a-rare-sum), voice, and score for `absolute-shtuka`. Render the alternate edit with its own file stem. The sample frame numbers belong to the checked-in performance. After a retake, pick new samples around the cue named `all`.

```sh
npm run render -- --episode=absolute-shtuka --plate=armillary --stills-only --frames=4015,4016,4024,4160,4326,4388,4389
# Inspect each chapter and both ends of the shot.
npm run render -- --episode=absolute-shtuka --plate=armillary --videos-only
npm run check-film -- --episode=absolute-shtuka --composition=AbsoluteShtuka-16x9-armillary-cpp --video --review
```

The [shot plan](../../src/episodes/absolute-shtuka/plate.ts) subtracts the start in seconds from each absolute frame time. Keep the fractional offset when a word lands between frames. The [driver](../../scripts/native-plate.mjs) compiles only the in-tree source and stages 910 × 910 straight-alpha PNGs by absolute frame in a temporary bundle. Stills request only the poses they use. The film requests every visible pose. Remotion reads the images directly, so a seek cannot sample an adjacent frame of a compressed clip. The editor adds the ocean, type, and soundtrack. Omitting `--plate` keeps the live shader and its own output files.

### Compare the same shot

Render both full cuts. Run `check-film --video --review` for each. Use the same recording, score, and script. Pack the shot into one offline page with the original frame numbers.

```sh
npm run compare -- --episode=absolute-shtuka --plate=armillary
```

Open `out/AbsoluteShtuka-16x9-armillary-compare.html`. Drag the dividing line across a bevel, then choose **Side by side**. Pause on a reflection and step in both directions. In WebGL, inspect the glyphs and parallax. In C++, follow the neighbouring ring in the brass. Judge the shot at playback speed as well as on a paused frame. Check the frames where the shot enters and leaves the edit in both full films.

The compositor puts both 1920 × 1080 pictures in one 3840 × 1080 H.264 frame. Both views seek together and play a single copy of the audio. The command checks each review against the exported movie, checks the chapters and notes, and compares the encoded audio before trimming. It takes the crop from the same artwork slot as the film. A re-encode can change fine grain. Check the source MP4s when comparing individual pixels.

### Read the C++ references

Search `npm run graphics -- --kind=cpp watch` or `npm run graphics -- --kind=film night`. The [film list](https://github.com/petergpt/cpp-3d-styles/tree/839fc738a85513fc7bd14fb36076029e3d6ac89f/films) is useful for camera continuity. The [wet enamel example](https://github.com/petergpt/cpp-3d-styles/blob/839fc738a85513fc7bd14fb36076029e3d6ac89f/examples/wet-enamel/README.md) and watch photography study 613 informed the material and lens tests. Look up source by the variant in the index. Recipe 613 points to 154a. The recipe number alone cannot locate the source directory. The commands run Vapor code. Inspect a reference, its license, and the film credits before reusing material.

To refresh the [C++ index](../../scripts/cpp-references.mjs), pin a revision and save its full recursive GitHub tree as `tree.json`, `skills/code-to-video-cpp/library/index.sqlite` as `index.sqlite`, and the READMEs from `films/` and `films/night-shift/` as `films.md` and `night-shift.md` in one temporary directory. Compare `scripts/cpp-styles.LICENSE` with the upstream license. Run `node scripts/cpp-references.mjs <directory>`. It verifies the input blobs against the tree, opens SQLite read-only, and checks the paths. Review the diff and run `node --test scripts/graphic-references.test.mjs scripts/graphics.test.mjs scripts/native-plate.test.mjs`.

## Develop a new study

1. Search the [collection](../../scripts/graphic-references.mjs) before drawing. Browse [GLSL Studies](https://github.com/gokayfem/glsl-studies/tree/1dd7db63d48a661fd8d94471dfb5574ec6803c52) for individual techniques and showcases, [Shader Skills](https://github.com/gokayfem/shader-skills/tree/c6b9cbd0deab5a3ccc1bdc62285e6c07d9669e60/skills/shader-art-coding) for construction guidance, and [Cloud Lab](https://github.com/lovisdotio/cloud-lab/tree/f248776f42401642afb877dee238faee870b957b) for cloud lighting. The index stores paths. Following a source or preview link opens the upstream site. Check each source, license, credits, and third-party notices before using material. Record influences and required credits in the episode’s `sources.json`.
2. Sketch the action in three frames. Choose one property that can be verified. A mirror preserves the sun’s horizontal position, the ring count can be read at rest, and a drawn tone has the frequency the viewer hears. Write a small test when the picture makes a quantitative claim.
3. Use [Plot](../../src/engine/Plot.tsx) for curves, [Exposure](../../src/engine/studies/Exposure.tsx) for accumulated light from seeded points, or [relief](../../src/engine/studies/relief.ts) for simultaneous colour and depth targets. A relief shader outputs the silhouette in the colour texture’s alpha channel and the nearest surfaces in white in the second target. Use `sourceAlpha` for a cutout. Pass the gallery’s `transparent` prop through if the material needs a separate alpha treatment.
4. Add an ID and directions to [the catalog](../../src/engine/studies/catalog.ts) and a component to [Study](../../src/engine/studies/Study.tsx). Pick a unique lowercase ID, a length of whole frames, a local poster time inside the shot, and reference IDs returned by the search. Keep the catalog independent of React so agents and CI can read it with Node alone.
5. Render the poster, an earlier frame, and the poster again. Check that a backwards seek preserves shape and light. Inspect the contact sheet and cutout, then watch the clip. Run `npm run typecheck` and `node --test scripts/graphics.test.mjs scripts/graphic-references.test.mjs`. Refresh the documented counts if the collection changes.

For an upstream refresh, update the pinned revisions in `scripts/graphic-references.mjs`. Save the corresponding recursive GitHub trees as `glsl.tree.json`, `skills.tree.json`, and `cloud.tree.json` alongside the pinned `glsl-studies-README.md` in a temporary directory. Pass that directory to `node scripts/graphic-references.mjs`. Inspect the path diff and released preview links, resolve any renamed references, and check the upstream terms again.

## Draw a decision or a state transition

Use the [Vapor drawing guide](https://github.com/vaportown/vapor-diagrams/blob/main/DIAGRAMS.md) and [Diagram](../../src/engine/Diagram.tsx) for process diagrams. Start with one event, keep the shared path in view, and reveal each transition when the narrator names it. A viewer who pauses at the end should be able to trace the entire example. Keep the caption band free.

The [lease example](../../diagrams/pool-lease.json) gives the acquire, renew, expire, and stale-token paths separate cues. Regenerate its SVG from the content checkout with a sibling clone of Vapor Diagrams.

```sh
node ../vapor-diagrams/src/cli.ts export diagrams/pool-lease.json --out public/diagrams/pool-lease.svg --adaptive
npm run render -- --episode=tla101 --stills-only --frames=3200,3320,3375,3450,3625
```

Pass the SVG basename, canvas dimensions, accessible description, and cue opacities to `Diagram`. Set `theme="light"` on paper. Use the dark default on the spatial stage. Check that a late token has no active lease before labeling it stale.
