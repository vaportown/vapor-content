---
name: vapor-video-explainer
description: Write, score, animate, and verify narrated engineering, maths, and science films in vapor-content. Use for new episodes, retakes, and work on the shared Remotion engine.
---

# Produce a Vapor explainer

Start with a question the viewer can answer by watching something change. In [sun-path](../../src/episodes/sun-path/) the water goes flat and a column of flashes becomes a single disc. In [absolute-shtuka](../../src/episodes/absolute-shtuka/) the viewer tests a sum, follows its primes onto clocks, and checks how two teams tackled the same conjecture.

Use the four-chapter `sun-path` as the smallest complete scored example. Keep the spatial camera for a tour where the viewer needs to remember where things are. The two formats share fonts, narration, and rendering. Their framing and caption placement differ.

Use [the drawing guide](GRAPHICS.md) to look up a study, place a figure, direct a reveal, work from shader references, or add an original effect to the gallery. Start with `npm run graphics -- <subject>`.

Choose a renderer per shot. Draft timing in the live edit. For a change of focus, reflected detail, or a CPU-only shot, inspect [the C++ example](GRAPHICS.md#choose-a-renderer). Render a small set of matched frames before committing to a sequence. Keep the spoken cue, camera, and subject coordinates in one place. Composite the type, captions, and sound in the editor.

## Write for the ear and the eye

1. Sketch three frames before writing prose. Show the puzzle, the operation that changes it, and the result. Decide what the audience should be able to predict on a second viewing.
2. Put the object in frame zero. Start the voice on an observation or an invitation to look. Omit a logo intro, a table of contents, a presenter greeting, and a claim that the subject is important.
3. Give one cue one job. Try saying it aloud in a breath. Let the picture carry names, exact notation, and counts when the ear needs the explanation. Let the captions preserve the spoken thought.
4. Let the viewer try something before naming the concept. Work one numerical example all the way through. Change one condition to show why it matters. Keep landmarks fixed during the change. Give the result a beat before the next question.
5. Bring the opening object back at the end. State the answer or the precise limit of the evidence. Give conjecture a conditional verb and a visual cue. Leave room for the final consonant, the score to resolve, and a small Vapor mark.

### Test the story against the viewer’s question

- Write the question in the viewer’s words. Watch the first 20 seconds with the sound off. Show the object of the question and enough context to make a prediction. With sound on, give one answer early and say why the rest of the film matters. Cut a preamble, analogy, or second example if the answer would survive without it.
- In `sources.json`, copy the `story` shape from [Perplexity](../../src/episodes/perplexity/sources.json). Write `question`, then set `id` to a cue and `shot` to the action a viewer can check for each of `evidence`, `finding`, `test`, `limit`, and `payoff`. Anchor the first two in cited evidence. A prediction belongs under `hypothesis`. Keep one unresolved point visible when the data run out.
- Run `npm run check-film -- --episode=perplexity --metadata-only` with the film ID. The report follows the recorded voice. Review the opening if evidence arrives after five seconds or the first finding takes more than 25 seconds or a quarter of the film. Check that the payoff lands in the final 30 percent. These are review prompts. The check rejects broken references and missing evidence.
- Check each change of shot against the narration. Give the eye time to find the point before moving the camera. Let the voice call out a consequence while the picture carries the numbers. Cut repeated setup before speeding up a take. Repeat the musical figure for a replay, change a note at the reversal, and clear space around the answer.
- End with a decision, experiment, or open question that follows from the evidence. Rewatch the first and last lines together. A viewer should be able to say what changed their mind and what they would check next.

### Build the evidence alongside the script

- Read the primary release, source code, or paper. Save the date and an immutable revision or checksum where one exists. Check the exact word, count, units, and scope the viewer will see. A missing file establishes only what that download contains.
- In `sources.json`, set `reviewed`, a `chapters` title for each station ID, `references` mapping keys to `[title, httpsURL]`, and `credits`. Write an ordered `notes` entry for each group of cues with `kind`, `cues`, `references`, and `text`. Cover each cue once. The text becomes a timestamped viewing note.
- Use `record` for primary evidence, `report` for attributed claims, `model` for simplifications, `example` for a worked case, `caution` for a limit, `question` for a prompt, and `hypothesis` for speculation. Cite records, reports, models, and cautions. Mark reconstructions on screen. Compute diagram values from the example and test the result.
- Run `npm run check-film -- --episode=sun-path --metadata-only` with the new ID after narration and scoring. If the words changed, compare both the displayed and spoken script against the sources before recording the printed `storySha256`. The digest tracks cue order, identity, and words. It ignores manual line wraps and performance choices.

### Explain a result that could change a field

1. Lead with a question about the consequence. Give the viewer a provisional answer in the opening, with a source on screen. In [Absolute shtuka](../../src/episodes/absolute-shtuka/Race.tsx), two dates and one equation raise the possibility that two teams found the same tool. A mathematician’s reading of the paper gives the first answer.
2. Choose the smallest example that can explain both the idea and the stakes. Give the audience a prediction to make. Here, a cube plus three lands on a power of two. Doubling the side shows why a statement about sums would limit how often that can happen. Let the viewer try a larger search in [the companion](../../scripts/shtuka-lab.html).
3. Keep one quantity visible as the picture changes. The three numbers in that sum become three gaps, then pairs of marks on clocks. Say where the picture stops working. The clocks explain divisibility. A separate drawing shows the bundles and the exceptional points in the theory for curves.
4. Separate an announcement, a formal statement, a proposed method, a proof, and an independent check. Look for a separate solution before interpreting a placeholder. Link both files. Explain what the check actually tests. For predictions of wider impact, name a future result that would change your confidence.
5. Put the calculation in a module that the film and companion both run. Test it against another way of getting the answer. Keep an exact comparison at a threshold even when the display rounds. Try a tie, an empty sample, and the first input beyond the example. Give the reader a way to reproduce each claim.

For PDF excerpts, pin the edition and digest, then measure the source in points from the top left. See [the two crops](../../src/episodes/absolute-shtuka/figures.ts). Check the original caption and nearby qualifications. Place the page number, author, and credit beside the excerpt. Point to the original in the notes.

```sh
npm run figures -- --episode=absolute-shtuka --capture
npm run figures -- --episode=absolute-shtuka
npm run shtuka
node --test scripts/abc.test.mjs scripts/sums.test.mjs
```

Use Poppler’s `pdftoppm` for the capture. Inspect both PNGs and the camera moves at final size. If the source changes, preserve the old folder, review the new source, and update the digest, crop, references, and any marks tied to its coordinates together.

### Compare two measurements

1. Start with the tempting comparison. Name the measured object, the axis, the unit, the sample, and the checkpoint behind each value. Check what a date means. Mark the missing information and explain which conclusion depends on it.
2. Show each author’s original figure at reading size with dates, units, and credit. Verify labels before redrawing. Keep the legend visible until you explain the marks. For a close-up use [SourceCamera](../../src/engine/SourceCamera.tsx) with a fixed aspect ratio, crop in source pixels, and marks on a separate layer. Inspect the start, middle, and end of a zoom.
3. Return to the primary figures. Show a comparison that survives the differences. Draw steps for records and dots for observations. Keep the points above the record. Use separate scales for incompatible units and distinguish internal checkpoints. Name the experiment that could settle the opening question, then show a task the measurement leaves open.
4. Let the viewer change one assumption. In [Perplexity](../../src/episodes/perplexity/Race.tsx), count the striped point and run the same interval again. Use [the same calculation](../../src/episodes/perplexity/measurements.ts) in the companion. Show the date rule, absolute change, elapsed months, denominators, and settings. Test ties, changed endpoints, and missing values. Check an independent task where the ranking could reverse. Separate progress per month, output per second, and time per successful task.

For this episode, save the source HTML of [OpenAI’s article](https://openai.com/index/perplexity-and-intelligence/) as `pachocki.html` and [Anthropic’s response](https://www.anthropic.com/research/measuring-capabilities-pacing-frontier) as `kaplan.html` in a temporary directory. Use the response bodies with the chart data. Compare the chart labels before recording support for `perplexity.loss`.

```sh
npm run figures -- --episode=perplexity --capture
npm run figures -- --episode=perplexity
npm run perplexity -- --verify=/path/to/articles --figures
node --test scripts/perplexity.test.mjs
```

Use `--capture` once. Keep the ignored PNGs and their receipt together. To repeat, move the old directory aside first. Use a public article, confirm credits, and keep a substitute image’s attribution and added annotations visible. The chart with green shading is [METR’s light version](https://metr.org/blog/2026-11-24-interpreting-a-recent-acceleration-in-pretraining-loss/). If a source layout changes, inspect the new figure and update [the anchors](../../src/episodes/perplexity/figures.ts) and camera moves together. Verify the offline lab at phone width, including zoom and reset. Run `npm run perplexity` for the edition without screenshots.

## Check claims before narration

For an episode that cites a release or model, add the claim to [the content registry](../../cumulus.json). Match a short quote inside each relevant `display` or `speak` field by JSON pointer. Check the station ID with `equals` so a reordered scene calls for review. Include the on-screen example and the generated phrase when they repeat the claim. Pair a breaking example with a nearby control. See `shtuka.archive` for a small source extract.

<!-- watch[caption.review] -->
Use Cumulus 0.16 or later. For each generated phrase you quote, watch its ordered words as a source. For example, `"pointer":"/phrases/13/words","each":"/text"` follows the words in phrase 13 across timing edits. Pair a word change with a `startSec` edit. Run `node --test scripts/review-content.mjs` to compare each list with its displayed cue and test a caption move. When a word triggers a code highlight, check the preceding phrase too. In `tla101`, “specification” comes before the identifier `Spec`.

<!-- watch[caption.review] -->
Trace the phrase list into the caption renderer. Filter out a station in a fixture and check that the affected cues lose approval. Seek to a frame within each reviewed word. Inspect the resulting captions and diagram labels on screen.

<!-- watch[caption.review] -->
For a Vapor release, start [the review procedure](../../AGENTS.md#review-the-poollease-explanation-and-social-cards) with the registry alone before generating narration. After generation, find the matching passages and compare the captions with their sources before rendering. Listen to the audio separately.

## Direct the voice

Write `src/episodes/<id>/script.json` with `episode`, `title`, `fps` (usually 30), and `stations`. Each station has a unique ID, a `pause_before` in seconds, a representative `preview` anchored to a cue plus a signed offset in seconds, and ordered `cues`. Cue IDs are unique across the episode. Keep IDs stable across retakes.

```json
{
  "id": "tilt",
  "pause_before": 0.14,
  "preview": { "cue": "twice", "offset": 1.09 },
  "cues": [
    { "id": "tilt", "display": "I'll tilt it by ten degrees.\nWatch the reflected ray.", "pause_after": 0.59 },
    { "id": "twice", "display": "It turns through twenty.", "speed": 0.94, "pause_after": 1.15 }
  ]
}
```

- Use `display` for conventional spelling. Add `speak` for pronunciations, numerals, and acronyms. Match the meaning. Line breaks in `display` can specify exact caption groups without changing the spoken line.
- Start with natural punctuation. Try 0.25 to 0.55 seconds between thoughts, about a second after a reveal, and longer for a demonstration. Time a pause by doing what you ask the viewer to do. Include at least a second without speech at the tail for the fade.
- Run a local audition before changing a difficult line. Listen for clipped breaths, extra words, pace, stress, and names. Compare `expected` and `heard` in `out/takes/<id>/index.json` after a full run. Whisper provides estimated word positions. Always listen to the recording.
- Select a take with `"take": 2` in the cue. A small `speed` change uses pitch-preserving time stretch. Rephrase or rerecord if it sounds strained. A new pronunciation, model, reference recording, seed, or take number gets a new cache entry. Changing pauses and line breaks reuses the recording.
- Use an authorized reference. The default is OpenSLR 83 speaker 4310. Credit the recording and the generated voice in the notes. For a different voice, pass `--ref-audio` and `--ref-text` together and update the credit.

```sh
npm run narrate -- --episode=sun-path --audition=twice --take=2
npm run narrate -- --episode=sun-path
```

## Compose against the recording

In `soundtrack.json`, define the episode, title, Vapor Music settings, instruments, speech and music targets, `liftDb`, and the arrangement for each station. Give every station a `tempo` and `music` phrase or `"silence": true`. The scorer fits whole bars to the recorded duration and prints the resulting tempo.

- Write a short motif and give it a reason to return. Change its harmony, register, density, or instrument when the argument changes. Protect the voice with space in the arrangement. Avoid a new downbeat on every sentence.
- Begin near −16.5 LUFS for speech and −34 LUFS for the music bed, with a 7 to 8 dB lift in long pauses. Tune `levelDb` by ear per station. The envelope uses the whole take, including breaths. Listen in stereo and in mono at low volume. Check that every word survives on a small speaker.
- Use `startAt` and `endBefore` with cue IDs to clear space for sound as evidence. Define a listening example with `after`, `hz`, and `pattern` (`chord` or `separate`). Draw the waveform using `score.generated.json` tone events and `component` from `sound.ts`. Include the sound in the accessible subtitles.
- Give a repeated operation a sound when its rhythm helps the eye follow. In `soundtrack.json`, a `strikes` entry such as `{"cue":"block","word":"middle","note":69,"x":0.5,"levelDb":-30}` places a pitched tap on a spoken word. Use a MIDI note from 36 to 84, a horizontal fraction from 0 to 1, and a level from −55 to −24 dB. Set `occurrence` for a repeated word. Leave 0.86 seconds for the decay. Listen for masking at the attack and avoid the listening gaps.
- When water bridges two ideas, try a short wash in `soundtrack.json`. Give `shore` a `from` cue, an `until` cue, a `seed`, a quiet `lufs` value such as −36, and a `crests` array of `{cue, word, x}`. A repeated word needs a one-based `occurrence`. Use each generated crest’s time and horizontal fraction for the visible ripple. End the wash before a listening example. See [the score](../../src/episodes/absolute-shtuka/soundtrack.json) and [the matching pulses](../../src/episodes/absolute-shtuka/AbsoluteShtukaSpatial.tsx).
- Run `npm run score -- --episode=sun-path` after each narration or soundtrack change. Compare the voice, stereo score, and mix WAVs in `public/audio/`. The composition plays only the mix. Use the score’s per-frame stereo energy sparingly for light or movement.

## Stage a scored film

1. Import the two generated manifests in `clock.ts` and create `editClock(cut)`. Use `beat("tilt", "ten")` to anchor a motion to a word. Give a one-based occurrence for a repeated word. Use `cue(id).clipEndSec` for the end of a take. A failed lookup means the shot needs attention.
2. Build each scene as a React component receiving `{time, energy}`. Both the camera and the subject must support a seek to any frame. Derive motion from absolute time, seeded inputs, and the recorded clock. Avoid wall clocks and accumulated state.
3. Call `editorialFilm({cut, music, scenes, pulses})` once at module scope. Each station ID maps to `{picture, background}`. Supply backdrop settings, a function of the shot, or `"paper"` with a `<Paper/>` layer in the picture. The wrapper loads fonts, mounts the mix, resolves the station, draws the atmosphere, adds captions, and fades out.
4. Register the ID and composition name in `films` in [catalog.ts](../../src/episodes/catalog.ts). In `performances` in [Root.tsx](../../src/Root.tsx), import the narration JSON for the frame count and fps, and load the film with `lazyComponent`. That keeps the other films available between a retake and its rescore. The same catalog feeds the renderer, Forum frame reader, and tests.

### Frame the idea

- Design for a 1920 × 1080 frame and check it at phone width. Start with one focal point. Use one comparison, one graph, or one full-frame subject. Give technical labels enough separation from the action. Leave out page navigation, ribbons, decorative counters, permanent logos, and progress bars.
- Use `Display` in Newsreader for a short thought, `Label` in OpenMono Nerd for measured values, and `SplitEditorialScene` when a short thought needs an adjacent object. Try 100 to 140 px for major type and 32 to 44 px for essential labels. Let the drawing reach the edge. Reserve the lower 192 px for captions.
- Use warm copper for the change and ice for the reference, with dark teal and oxide on paper. Repeat the distinction with a label, shape, or direction. Keep the reference still as long as the viewer needs it.
- Give standalone SVGs and canvases an explicit position above the backdrop. `Layer` controls entrances and exits. Set `duration={0}` for a cut, or adjust `fadeIn` and `fadeOut` separately. The incoming layer owns the exact cut frame. Keep a WebGL child mounted with `keepCanvas`. Use `handoff` when two labels share a baseline. With `const change = handoff(ease(time, start, .5))`, apply `change.outgoing` to both old readings and `change.incoming` to the next question. Two complementary opacities put both messages on screen at once. Inspect the midpoint and two frames on either side, including the transition from two columns to one sentence.
- Keep the full caption line stable while the active word changes colour. Limit a line to 42 characters. Aim for at least 0.8 seconds and at most 24 characters per second. Break at a clause and keep articles with their nouns. Read captions over the brightest and darkest frames.

### Use weather and depth deliberately

- Reserve full light for a shot where the air or water matters. Try `intensity: 1, hold: 0, print: .02` for an open lens and `intensity: .2, hold: .94, print: .83` under type. Change the grade with the argument. Limit reactions to important events.
- In `AsciiFluidBackdrop` a seeded volume stores density and light transport. Camera rays sample that volume through moving turbulence. The sea reflects the same sky using wave normals. `waveMix: 0` gives a mirror. An explicit `sun` position adds glints. Use top-left frame fractions for `centre`, `sun`, and ripple coordinates. Keep a pulse in the water and trigger it on a named beat.
- Inspect `atmosphere` for the silhouette, luminous edges, shadow detail, changing parallax, ripple foreshortening, and the shift into ASCII. Inspect `sun-path` for reflection continuity and temporal aliasing. Check the actual encoded motion.
- For licensed stills add `media.json`, run `npm run fetch-media -- --episode=<id>`, and preserve `media.generated.json`. Run `npm run depth -- --episode=<id>` for local Depth Anything V2 maps. Check for silhouette smearing and depth inversion. Use `DepthAsciiStage` with matching `imagePath` and `depthPath` or supply a stable `paint` function returning colour and depth canvases. Try `pure-ascii` for structure and `photo-ascii-blend` when surface detail matters.
- Draw WebGL in a layout effect with `preserveDrawingBuffer`. Hold the capture through font, texture, and shader setup. Dispose resources on unmount. Use `print.ts` for shared passes. The render script selects versioned Chrome for Testing and ANGLE.

## Inspect before delivery

```sh
npm run typecheck
npm run check-film -- --episode=sun-path
npm run render -- --episode=sun-path --stills-only --frames=0,210,555,921,1656
```

Open **every station PNG** in `out/stills/`. Choose previews where the idea is legible. Check the [cover](GRAPHICS.md#compose-the-cover) at full size and thumbnail size. Also inspect frame zero, cuts, peak motion, the busiest frame, and the ending. Watch for clipped labels, missing glyphs, a hidden plot, a flat sky, and foreground motion that competes with speech. Fix and rerender before export.

Use FFmpeg with libx264 and ffprobe. The scored renderer inspects batches of lossless frames before encoding. It recaptures suspect frames at their original times, stops if a caption loses contrast, and reports transient changes for inspection. A scrolling file list can trigger the same test as a dropped tile. Inspect the range in motion and compare frames on both sides. Do not substitute a neighbouring frame for a missing word.

Read the `Inspect type` lines in the render log. After the fonts load, the renderer checks the visible part of each text run for collisions and text outside the frame. It reports frame numbers in order, including a one-frame clash between moving labels. Look at the named frames and their neighbours. A deliberate mask can hide part of a label. The browser cannot measure words painted into a canvas, photo, or source excerpt this way. Check those on screen.

Check the entire frame for repeated sky, clipped type, and seams. The renderer retries posters and scored frames that repeat a patch in two dimensions. The movie check also decodes the finished picture. If a check flags repetition, inspect that frame and both neighbours before publishing a replacement. Intentional periodic artwork can trigger this check. Watch the closing mark through the fade. The reel, standalone signature, and three scored edits check the symbol and the address separately.

For vector shots that lose tiles on seeks, set `redraw: true` on `editorialFilm`. On a shot with live WebGL, set `keepCanvas: true` on the scene and keep the live graphic in its own `Layer` with `keepCanvas`. Put type on a separate full-size `Layer` that repaints on each seek. A disappearing number can last several frames and escape the flash check. For a critical reading over a dark field, register a planner in `printChecks` in `scripts/film-print.mjs`. Follow [the opening charts](../../src/episodes/perplexity/opening.ts). Anchor each sampling rectangle to the edit in 1920 × 1080 coordinates and keep it inside the type, away from moving highlights. Measure the fraction of the area above the luma threshold on both PNG and H.264. Leave room for the shortest label and skip the black midpoint of a dissolve. Test a missing layer, two consecutive failures, and out-of-order frames. Coverage cannot verify spelling or arithmetic.

```sh
npm run render -- --episode=sun-path --videos-only
npm run check-film -- --episode=sun-path --video --review
node scripts/scene-frame.mjs 555 --forum --episode=sun-path
```

Open `out/SunPath-16x9.review.html` beside the master. Select a chapter and click a line to compare the claim with its evidence. Switch to Voice to judge the read, then Score to hear the space left for the words. Return to Film at the same point to check their balance. The two timeline rows show recording intervals and score energy. Use Motion to find flagged changes and the arrows to inspect individual frames. Regenerate the page with the MP4. It uses the local WAVs and station PNGs.

Use **Loop line** to compare a read with the score under it. Listen for the start of the first consonant, the last word, and any sound that answers the line. Switch between Film, Voice, and Score inside the loop. A chapter jump or frame step clears it.

If the episode has `sources.story`, play the five stops against the question above them. At Opening, point to the evidence. At Answer, say what you learned in one sentence. At Test, predict the change before the reveal. At Limits, name a conclusion the evidence cannot support. At Payoff, ask what you would do or look for next. Try this with the sound off. If the picture depends on a definition or an axis that arrives later, move the missing information forward.

Watch the finished MP4 with sound. Inspect any transient frame and both neighbours. Verify the first and last syllables, transitions, stereo image, true peak, caption readability, chapter starts, WebVTT, and source notes. Listen once with the picture hidden. Watch the explanation muted. Use the [repository checks](../../AGENTS.md) before committing. Keep `out/`, `public/audio/`, `public/media/`, credentials, and private inputs out of Git.

### Assemble a review set

Run `npm run films -- --episode=perplexity` to link a checked film, its activity, and the available studies. Repeat `--episode` to choose more films. For a highlight, put the cue ID and link text in [films.mjs](../../scripts/films.mjs). The player follows the take’s recorded start. Rebuild a changed activity with its episode command. For two renders of one shot, [compare the editions](GRAPHICS.md#compare-the-same-shot) before packaging.

Use `npm run films -- --zip` for all scored films. Follow the [extraction instructions](../../README.md#assemble-a-review-set). In a fresh folder, try each highlight, check a source note, and switch audio during a line. The package includes the voice and score stems. Share only with people who should have those recordings.

## Maintain a spatial tour

For `ocean-sim`, `synth-101`, and `tla101`, keep their station layouts, `SpatialCamera`, `LivingDotField`, and top `TemporalCaptions` with the preserved monospace spaces and semantic tones. Leave room above the artwork for the caption ribbon. Keep any cards opaque over the moving field. Follow that episode’s media, narration, and sound setup. Use the same stills review and render commands with its own ID. The scored-film checks apply to episodes in `films`.
