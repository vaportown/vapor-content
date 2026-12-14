# vapor-content

Make a narrated explainer with a local voice, original score, and animated diagrams. Remotion draws each shot from the recorded words and the score. Start with the [production guide](skills/vapor-video-explainer/SKILL.md) or inspect a finished edit with Node 24.

```sh
npm run check-film -- --episode=sun-path --metadata-only
node scripts/scene-frame.mjs 555 --forum --episode=sun-path
```

The metadata check reads the tracked script, recording times, references, and score. It runs without dependencies, audio, or a GPU.

## Try the perplexity lesson

Compare Fable 5.2 and GPT-6.2 Astra in [Anthropic’s charts](https://www.anthropic.com/research/measuring-capabilities-pacing-frontier). Change the start date or count Mythos Preview and watch the gap in points gained change. Node 24 builds an offline page from the film’s [measurements](src/episodes/perplexity/measurements.ts).

```sh
npm run perplexity
npm run check-film -- --episode=perplexity --metadata-only
```

Open `out/Perplexity-16x9.lab.html`. Try **Last 12 months** to compare gains with the previous year. Inspect the [OpenAI](https://openai.com/index/perplexity-and-intelligence/) and Anthropic loss curves separately. Move the proposed cutoff, check tasks and runtime, or split the word “sunlight” to see how the unit changes a score.

After `npm ci`, capture the illustrated edition once. The five figures stay under `public/media/perplexity/`. Keep the folder with the film. [METR](https://metr.org/blog/2026-11-24-interpreting-a-recent-acceleration-in-pretraining-loss/) supplies the light version of OpenAI’s chart with green shading. The other captures come from Anthropic and [Epoch AI](https://epoch.ai/models/gpt-6-2-astra).

```sh
npm run figures -- --episode=perplexity --capture
npm run figures -- --episode=perplexity
npm run perplexity -- --figures
```

The second command verifies the local images without a browser. The film also runs this check. The final command includes enlargements in the offline page. If a source changes, follow [the figure review](skills/vapor-video-explainer/SKILL.md#compare-two-measurements).

## Find a rare sum

Try the search in [Absolute shtuka](src/episodes/absolute-shtuka/). The page and the film use the [same integer calculation](src/episodes/absolute-shtuka/sums.ts). Node 24 builds the page offline.

```sh
npm run shtuka
npm run check-film -- --episode=absolute-shtuka --metadata-only
```

Open `out/AbsoluteShtuka-16x9.lab.html`. Set the power to 1.30 and extend the search from 128 to 1,000. Two more hits appear. Pick one and check which marks coincide on each prime clock. Under **Teams**, compare a theorem in the challenge file with the corresponding proof.

For the film, install Poppler’s `pdftoppm` and capture two excerpts from the [abc manuscript](https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-abc-conjecture-December-11-2026/paper.pdf) before rendering.

```sh
npm run figures -- --episode=absolute-shtuka --capture
npm run figures -- --episode=absolute-shtuka
```

The first command verifies the PDF digest and crops pages 1 and 7. The second checks the local images. Keep the receipt with the PNGs under `public/media/absolute-shtuka/`.

## Find a graphic

Search the [Vapor studies](src/engine/studies/catalog.ts) by subject, material, or movement. The offline index also covers 653 [GLSL studies](https://github.com/gokayfem/glsl-studies), 347 showcases, 22 [Shader Skills guides](https://github.com/gokayfem/shader-skills/tree/main/skills/shader-art-coding), [Cloud Lab](https://github.com/lovisdotio/cloud-lab), and 630 styles and 15 films from [C++ 3D Styles](https://github.com/petergpt/cpp-3d-styles). Node 24 runs the search without installing dependencies.

```sh
npm run graphics -- cloud
npm run graphics -- --kind=guide water
npm run graphics -- --kind=cpp watch
npm run graphics -- --kind=film sea
npm run --silent graphics -- --kind=vapor brass --json
```

After `npm ci`, make an offline viewer with `npm run graphics -- --gallery`. Open `out/VaporGraphics.html` and inspect the ten posters. Add `--motion` to render `out/VaporStudies-16x9.mp4` and embed the clips in the viewer. Scrub a clip, copy the exact still command, or copy the React component. Only the Vapor studies render locally. The other collections open at their sources.

```sh
npm run graphics -- --render=night-tide --at=2.3
npm run graphics -- --render=sea-fan --alpha
# Inspect the PNG on a light and a dark background before rendering the clip.
npm run graphics -- --render=sea-fan --alpha --motion
```

Stills go to `out/stills/` and clips go to `out/`. Time starts at zero in each study. Fields fill the frame. Figures and the closing mark support transparent PNG and ProRes 4444 MOV with `--alpha`. Omit it for a PNG or H.264 MP4 on the gallery background. See [the drawing guide](skills/vapor-video-explainer/GRAPHICS.md) for placement, lighting, and new studies.

### Render a camera move in C++

Follow one engraved stone out to the full instrument. These commands compile [the Vapor ray tracer](native/armillary.cpp) with `c++` (C++17 and threads) and encode its frames with FFmpeg. The standalone shot needs neither Chrome nor a GPU. The compiler is optional for other work.

```sh
npm run graphics -- --render=armillary --cpp --macro --at=0.6
npm run graphics -- --render=armillary --cpp --macro --motion
```

Watch `out/VaporStudies-16x9-armillary-cpp-macro.mp4`. Omit `--macro` for the studio camera. Add `--cpp` to the gallery command to compare both with WebGL. See [choosing a renderer](skills/vapor-video-explainer/GRAPHICS.md#choose-a-renderer) for transparent exports and a full episode with a C++ shot.

## Render a film

Use Node 24 or later, npm, Git, FFmpeg with libx264 and ffprobe, uv, and Apple Silicon for local MLX narration. The first run fetches the voice models, a reference recording, and Remotion’s versioned Chrome for Testing. Use a machine with WebGL 2 support.

```sh
npm ci
npm run narrate -- --episode=sun-path
npm run score -- --episode=sun-path
npm run typecheck
npm run check-film -- --episode=sun-path
npm run render -- --episode=sun-path --stills-only --frames=0,210,555,921
```

Listen to the recording and mix in `public/audio/`. Inspect each station PNG under `out/stills/`. The extra frame numbers are zero-based. The stills command also draws [the cover](src/episodes/Covers.tsx) at `out/stills/SunPath-16x9-cover.png`. Check that the title and reflected path both read at thumbnail size.

For a retake, run `npm run narrate -- --episode=sun-path --audition=twice --take=2`. Listen in `out/takes/sun-path/`. Set the chosen take on that cue in `script.json`, then rerun narration, scoring, and stills.

```sh
npm run render -- --episode=sun-path --videos-only
npm run check-film -- --episode=sun-path --video
```

Open `out/SunPath-16x9.mp4`. The player can jump between chapters. The matching `.en.vtt` and `.notes.md` files carry the timed captions, sources, and credits. The video check decodes the picture and soundtrack, compares previews and audio with the edit, measures loudness and peak, and flags low caption contrast and single-frame flashes. Inspect flagged frames and their neighbours.

Add `--review` to the video check for a local player that links each spoken line to its evidence. Switch between the film, voice, and score at the same point. Use the motion menu to inspect flagged frames and the arrows to step through them.

```sh
npm run check-film -- --episode=absolute-shtuka --video --review
```

Open `out/AbsoluteShtuka-16x9.review.html` in a browser. Keep it beside the MP4 with the previews in `out/stills/` and the WAVs in `public/audio/`. The page reads those files locally. Generate a fresh page after each export.

Use **Loop line** to hear the selected phrase again. For a film with a recorded question, jump between **Opening**, **Answer**, **Test**, **Limits**, and **Payoff**. Each stop shows the intended picture and the evidence for the spoken line.

## Assemble a review set

Open `out/VaporFilms.html` to play a film, review a line, or jump to the highlight. Each highlight follows a named cue through retakes. The index links to the activities and motion studies it finds beside your films.

```sh
npm run check-film -- --episode=sun-path --video --review
npm run films -- --episode=sun-path
npm run films -- --episode=sun-path --zip
```

Repeat `--episode` for more films. Omit it for the full set. Render the cover, chapter stills, and MP4 for each film. Generate its review page after the last export. If a page refers to an older cut, run the matching check again before packing. The ZIP command uses `zip` and `unzip`. It includes the listening tracks, notes, captions, and selected media. The portable set leaves the second full-length C++ cut on the editing machine. It includes the [shot comparison](skills/vapor-video-explainer/GRAPHICS.md#compare-the-same-shot) when available. Source links open online.

Extract `out/VaporFilmReview.zip` and open `VaporFilms.html` at the top of the extracted folder. Keep `out/` and `public/` next to it. To check the extracted files, run `shasum -a 256 -c SHA256SUMS` in that folder.

## Engine modules

| Module | Role |
| :--- | :--- |
| `EditorialFilm.tsx` and `edit.ts` | Bind a scored film to its station, cue, and word times, including repeated words |
| `AsciiFluidBackdrop.tsx` and `sky/` | Light a procedural cloud volume, reflect it in animated water, and add optional ASCII, glints, and ripples |
| `studies/Study.tsx` | Mount a named figure, field, or closing mark on the local shot clock |
| `DepthAsciiStage.tsx` | Render an image pair or generate colour and depth together with parallax and an OpenMono glyph atlas |
| `Scene.tsx`, `Plot.tsx`, and `SplitEditorialScene.tsx` | Position layers, trace curves, and pair a subject with a short line of type |
| `TerminalCaptions.tsx` | Keep a clause in view while the spoken word changes colour |
| `CountingCube.tsx` | Assemble a cube one unit at a time, add three units, or separate the eight octants |
| `sound.ts`, `shore.ts`, and `strikes.ts` | Reserve speech intervals, pan notes to moving objects, tie surf to words, and measure stereo energy per frame |
| `SourceCamera.tsx` and `crop.ts` | Move across a source image with annotations anchored to its original coordinates |
| `observations.ts` | Find a month-end record and compare gains across two calendar dates |
| `prediction.ts` | Calculate surprise, perplexity, and bits per UTF-8 byte for a sequence of conditional probabilities |
| `SpatialCamera.tsx` | Continuous 2D infinite canvas with damped spring camera pans, transit pull-back zoom, and ambient mood interpolation |
| `LivingDotField.tsx` | Custom GLSL WebGL2 micro-LED dot-matrix shader (oozing FBM pools, counter-rotating spiral interference, aurora sweeps, narrative-synced ripples) |
| `TemporalCaptions.tsx` | Top-anchored **Temporal Focus Ribbon** captions with 2-word parafoveal preview horizon and exact monospace `ch`-calibrated sliding focus underline |
| `CodeBlock.tsx` | Multi-language syntax highlighter (`TLA+`, `GLSL`, `TypeScript`, `Rust`) with `OpenMono Nerd` ligatures and live line-range spotlighting |
| `EditorialCard.tsx` | Wikimedia Commons portrait & documentary photography timeline with Vapor monochrome-to-color Ken Burns treatment |
| `StateSpace3D.tsx` | Deterministic Three.js WebGL 3D state-space lattice with 3D-projected vector HUD labels |
| `timing.ts` | Spoken-word timestamp lookup (`getStationStart`, `getWordTime`) locking every visual beat to the exact spoken syllable |

## Episodes

- [sun-path](src/episodes/sun-path/) follows a reflected ray from a tilted mirror to a moving sea. Use this four-chapter example for the next scored film.
- [absolute-shtuka](src/episodes/absolute-shtuka/) asks whether two teams used the same tool to tackle abc. Test [a small case](#find-a-rare-sum), follow the three gaps onto prime clocks, and compare the published evidence.
- [perplexity](src/episodes/perplexity/) tracks two labs’ release dates, loss, task scores, and speed. Render with `--episode=perplexity` for `out/Perplexity-16x9.mp4`. Try [the companion](#try-the-perplexity-lesson) without rendering.
- [atmosphere](src/engine/AtmosphereStudy.tsx) is a silent 14-second lighting study. Run `npm run render -- --episode=atmosphere --stills-only --frames=0,84,300`, inspect the images, then render with `--videos-only`. The procedural sky draws inspiration from [Cloud Lab](https://github.com/lovisdotio/cloud-lab).

### Spatial tours

1. **`tla101`** (`TLA-101-Comprehensive-16x9`) introduces TLA+ with an abbreviated example from `vapor/specs/PoolLease.tla`. It follows a state transition, explores the state space in 3D, and shows how CI validates traces.

2. **`ocean-sim`** (`OceanSim-DeepDive-16x9`) — Deep dive into how `vapor.town` simulates a live diurnal 3D Pacific ocean in the browser: history (Gerstner 1802 → Cox & Munk 1954 → Tessendorf 1999), GPU vertex/fragment shaders, live real-time GLSL WebGL2 ocean visualizer morphing across height/normals/Fresnel/beauty passes, real `water-foundation.ts` & `ocean-deck.ts` GLSL code, and high-level + low-level GPU optimization techniques.

3. **`synth-101`** (`Synth101-DeepDive-16x9`) explores sound synthesis.

To render the ocean tour, fetch its documentary media first.

```sh
npm run fetch-media -- --episode=ocean-sim
npm run narrate -- --episode=ocean-sim
npm run render -- --episode=ocean-sim --stills-only
# Inspect the station PNGs before exporting.
npm run render -- --episode=ocean-sim --videos-only
```

Preview the compositions in Remotion Studio.

```sh
npm run studio
```

## Check a caption against its source

<!-- claim[caption.review] -->
Use [Cumulus](https://github.com/vaportown/cumulus) 0.11 or later to [trace a Vapor release](AGENTS.md#review-the-poollease-explanation-and-social-cards) before generating narration. With [Vapor](https://github.com/vaportown/vapor) at `../vapor` and the generated captions in place, inspect the initial state of the lease model. The first command prints the caption, speech input, generated phrase, and on-screen code.

```sh
cumulus chunks tla101.pool.init --repo vapor=../vapor --jsonl
cumulus check --repo vapor=../vapor --require-reviews --summary
cumulus test --repo vapor=../vapor
```

## Author a film

Follow [the production guide](skills/vapor-video-explainer/SKILL.md) for script structure, source review, performance, composition, lighting, and export. Register the new film in [catalog.ts](src/episodes/catalog.ts) and [Root.tsx](src/Root.tsx). The [repository checks](AGENTS.md) cover every registered film.

## License

[FSL-1.1-MIT](LICENSE). The self-hosted typefaces include the [OpenMono Nerd license](public/fonts/OFL.txt) and [Newsreader license](public/fonts/newsreader/OFL.txt). Each scored film credits its audio, reference recording, and visual sources in `sources.json` and the exported notes.

## Inspect a diagram frame

Read the explorer diagram in the TLA+ episode from a terminal with Node 24 or later. Frame numbers are zero-based in the 30 fps episode. The text and JSON use the same narration times, callouts, explored-state count and invariant status as the WebGL view. A frame outside the station returns its identity and mounting state.

```sh
node scripts/scene-frame.mjs 4037
node scripts/scene-frame.mjs 4037 --json
node --test scripts/scene-frame.test.mjs
```

A saved link to a published frame also needs the content revision. This episode's callouts describe its illustrative trace. The checked model and proof artifacts live in the core repository.

### Share an episode frame in Forum

Use the same zero-based frame number as Remotion Studio. The command writes one complete `vapor-view-v1` block to standard output. Paste it into a Forum post to share the episode, position, station and caption cue. The TLA+ explorer also includes its illustrated invariant and trace at frames where the diagram is mounted.

```sh
node scripts/scene-frame.mjs 4037 --forum
node scripts/scene-frame.mjs 100 --forum --episode=ocean-sim
node scripts/scene-frame.mjs 260 --forum --episode=synth-101
```

The card captures a single frame. Include the content repository revision when someone needs to reproduce the same moment after an episode changes. Readers with structured-post support can choose **Show source** to see the exact post.

### Scrub the recorded explorer

Open a self-contained interactive chart from the TLA+ episode. The slider follows the original composition clock. Arrow keys move one frame at a time. The explored-state count, invariant and callouts follow that frame. The page reads the recording offline.

```sh
node scripts/explorer-panel.mjs --html > explorer.html
node scripts/explorer-panel.mjs --plugin > explorer.ts
node --test scripts/explorer-panel.test.mjs
```

The second command emits the same panel as a Vapor workspace plugin. Its page requires the existing `workspace.pages` and `web.surface` permissions. Package and approve it through the normal plugin installation flow. Its sibling result card remains readable on text-only surfaces. The example uses recorded data, with no host query, background timer or network permission.
