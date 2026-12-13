---
name: vapor-video-explainer
description: Produce engaging, narrated 2D+3D Spatial Canvas engineering explainer videos in the Vapor Town style using Remotion, React 19, GLSL/Three.js WebGL, OpenMono Nerd typography, local Qwen3-TTS 1.7B British narration, and Wikimedia Commons documentary media.
---

# Vapor Video Explainer — Production Skill

Use this skill whenever creating or iterating on an animated engineering tutorial video in `vapor-content`.

## 1. Visual & Pedagogical Philosophy

Every video follows **Spatial Canvas + Learning & Development (L&D)** principles:
- **Zero webpage or slide-deck chrome**: Never add fake top navbars, episode header ribbons, bottom chapter scrubbers, repeated section headings, or marketing metric chips.
- **One continuous 2D Spatial Canvas**: Lay out 8–11 conceptual stations on a spacious 2D plane (`2350px` horizontal, `1400px` vertical spacing) and pan/zoom smoothly between them via `computeSpatialCamera()` in `src/engine/SpatialCamera.tsx`.
- **Living Dot-Matrix Backdrop**: Always mount `<LivingDotField />` (`src/engine/LivingDotField.tsx`) behind the spatial canvas so subtle oozing FBM light pools, spiral interference waves, aurora sweeps, and narrative-triggered ripples keep the background alive without ever competing with foreground readability.
- **High-Craft L&D Narrative Arc (Mayer + Ausubel Instructional Design)**:
  1. **Visceral Sizzle Hook** — Open directly on the finished artifact at its absolute peak visual richness (e.g., a live sizzle reel cycling times of day, weather, clouds, or live system states) with a crisp statement of what it is (*"This is a simulation of the ocean."*). Never waste the opening hook explaining where to find it on a website.
  2. **Advance Organizer / Learning Roadmap** — Immediately frame the video as a breakdown of how it was built, previewing the 3–4 connected pillars visually so the viewer holds a clean mental scaffold before diving into technical details.
  3. **Concrete-Before-Abstract Deep Dive** — Ground every concept in real history (with Wikimedia Commons portraits/photos), plain-English intuition, live WebGL2/Three.js pass-by-pass visualization, real production syntax-highlighted code, and concrete engineering optimizations.
  4. **Synthesis & Recap** — Before the sign-off, zoom back out to consolidate all layers into one unified end-to-end mental model alongside the live finished output.
  5. **Spoken-Word Synchronization** — Drive every visual reveal directly off spoken word timestamps (`getWordTime(manifest, stationId, "keyword")`), never hardcoded frame guesses.
- **Top-Anchored Captions**: Always use `<TemporalCaptions />` (`src/engine/TemporalCaptions.tsx`) at the top center (progressive 2-word parafoveal horizon + exact monospace `ch`-calibrated sliding vermilion focus underline + semantic term highlighting).
- **Vapor Brand Tokens**: Strictly use `VAPOR_COLORS` (`#121212` obsidian, `#f2f2f0` ivory, `#e85d2a` vermilion, `#2fa36b` emerald, `#d49b27` amber, `#d94b3d` crimson), self-hosted `OpenMono Nerd` WOFF2 (`useVaporFonts()`), verified `NERD_GLYPHS`, and the quiet Euler Spiral `<VaporMark />` sign-off.
- **Opaque Cards Over Living Dots**: Any foreground card/vault positioned over `<LivingDotField />` must use an opaque dark fill (`#151515`, `#161616`, `#1c1512`, `#1f1414`) so ambient light ripples flow *behind* the card with clean physical depth.
- **Full-Bleed Framing & Mobile-Readable Typography (1920×1080)**:
  - Keep side margins tight (`80px` left/right → **`1760px`** stage width, ~92% of the frame) and vertical safe zone compact (`paddingTop: 158px`, `paddingBottom: 34px` → **`888px`** content height below the top captions).
  - Never use tiny web-sized copy that vanishes on phone YouTube embeds: target **`38px`** captions, **`28–32px`** card titles, **`20–22px`** body copy, **`24–25px`** code blocks, and **`18–21px`** minimum SVG labels/formulas.

## 2. Standard Episode Directory Layout

Create `src/episodes/<episode-id>/` with:
- `script.json` — Stations, cues (`display`, optional `speak` pronunciation override for acronyms like `"T L A plus"` or `"G L S L"`, `pause_before`/`pause_after`), and `semanticTones` map (`accent` | `ok` | `warn` | `err`).
- `media.json` — Wikimedia Commons targets (`id`, `file`, `titles[]`, `width`) whenever mentioning historical figures, papers, hardware, or real-world phenomena.
- `<Episode>Spatial.tsx` — Root Remotion composition wiring `<Audio>`, `<LivingDotField>`, spatial stations, custom SVG/GLSL/Three.js visuals, `<CodeBlock>`, `<EditorialTimeline>`, and `<TemporalCaptions>`.
- Register the `<Composition>` in `src/Root.tsx`.

## Check claims before narration

For an episode that cites a release or model, add the claim to [the content registry](../../cumulus.json). Match a short quote inside each relevant `display` or `speak` field by JSON pointer. Check the station ID with `equals` so a reordered scene calls for review. Include the on-screen example and the generated phrase when they repeat the claim.

<!-- watch[caption.review] -->
For a Vapor release, start [the review procedure](../../AGENTS.md#review-the-poollease-explanation-and-social-cards) with the registry alone before generating narration. After generation, find the matching passages and compare the captions with their sources before rendering. Listen to the audio separately.

## 3. End-to-End Production Workflow

```sh
# 1. Fetch verified Wikimedia Commons portraits & documentary imagery
npm run fetch-media -- --episode=<episode-id>

# 2. Generate authentic young Southern British narration (Qwen3-TTS 1.7B Base + OpenSLR 83 speaker 4310)
#    and millisecond-accurate word timestamps via mlx-whisper (whisper-large-v3-turbo)
npm run narrate -- --episode=<episode-id>

# 3. Synthesize tactile SFX cues + strict TypeScript check
npm run sfx
npm run typecheck

# 4. Visual QA FIRST — render keyframe PNG stills for every station
npm run render -- --episode=<episode-id> --composition=<CompositionId> --stills-only

# 5. Inspect EVERY still PNG visually (check typography, WebGL/GLSL canvas output,
#    portrait cropping, zero overlaps, caption spacing, and verified Nerd glyphs).
#    Fix any issues before exporting video.

# 6. Render final 1080p H.264 + AAC MP4
npm run render -- --episode=<episode-id> --composition=<CompositionId>
```

## 4. Technical Gotchas (Avoid Regressions)

- **Synchronous WebGL in Remotion**: Always initialize `WebGL2RenderingContext` / `THREE.WebGLRenderer` AND execute the frame draw inside `useLayoutEffect` (NOT `useEffect`) with `preserveDrawingBuffer: true` and Chromium `gl: "angle"`, so frame 0 / `renderStill` never captures a blank canvas.
- **Caption Spacing**: Never use `display: "inline-flex"` around bare `" "` text nodes in `TemporalCaptions` — keep `display: "inline-block"` with `whiteSpace: "pre"` so monospace `1ch` spacing and the sliding focus bar stay pixel-exact.
- **British Voice Authenticity**: Always clone a real British studio reference (`public/audio/ref-uk-4310.wav`, auto-fetched by `scripts/narrate.py` from OpenSLR 83) with `Qwen3-TTS-12Hz-1.7B-Base-bf16` rather than text-prompted VoiceDesign (which drifts toward American English).
- **Public Repo Hygiene**: Never commit `out/`, `public/audio/`, `public/media/`, or API keys. Keep Wikimedia Commons attribution metadata in `media.generated.json`.
