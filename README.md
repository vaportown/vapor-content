# vapor-content

Open-source **Spatial Canvas video engine**, agent skill, and episode library for [Vapor Town](https://vapor.town) engineering explainers.

Built on **Remotion 4**, **React 19**, **TypeScript**, **Three.js / GLSL WebGL2**, self-hosted **OpenMono Nerd** typography, **Wikimedia Commons** documentary media, and on-device **Qwen3-TTS 1.7B + `mlx-whisper`** narration on Apple Silicon.

## Core Engine (`src/engine/`)

| Module | Role |
| :--- | :--- |
| `SpatialCamera.tsx` | Continuous 2D infinite canvas with damped spring camera pans, transit pull-back zoom, and ambient mood interpolation |
| `LivingDotField.tsx` | Custom GLSL WebGL2 micro-LED dot-matrix shader (oozing FBM pools, counter-rotating spiral interference, aurora sweeps, narrative-synced ripples) |
| `TemporalCaptions.tsx` | Top-anchored **Temporal Focus Ribbon** captions with 2-word parafoveal preview horizon and exact monospace `ch`-calibrated sliding focus underline |
| `CodeBlock.tsx` | Multi-language syntax highlighter (`TLA+`, `GLSL`, `TypeScript`, `Rust`) with `OpenMono Nerd` ligatures and live line-range spotlighting |
| `EditorialCard.tsx` | Wikimedia Commons portrait & documentary photography timeline with Vapor monochrome-to-color Ken Burns treatment |
| `StateSpace3D.tsx` | Deterministic Three.js WebGL 3D state-space lattice with 3D-projected vector HUD labels |
| `timing.ts` | Spoken-word timestamp lookup (`getStationStart`, `getWordTime`) locking every visual beat to the exact spoken syllable |

## Episodes (`src/episodes/`)

1. **`tla101`** (`TLA-101-Comprehensive-16x9`) introduces TLA+ with an abbreviated example from `vapor/specs/PoolLease.tla`. It follows a state transition, explores the state space in 3D, and shows how CI validates traces.

2. **`ocean-sim`** (`OceanSim-DeepDive-16x9`) — Deep dive into how `vapor.town` simulates a live diurnal 3D Pacific ocean in the browser: history (Gerstner 1802 → Cox & Munk 1954 → Tessendorf 1999), GPU vertex/fragment shaders, live real-time GLSL WebGL2 ocean visualizer morphing across height/normals/Fresnel/beauty passes, real `water-foundation.ts` & `ocean-deck.ts` GLSL code, and high-level + low-level GPU optimization techniques.

## Quick Start

```sh
npm install
npm run fetch-media -- --episode=ocean-sim
npm run narrate -- --episode=ocean-sim
npm run render -- --episode=ocean-sim --composition=OceanSim-DeepDive-16x9
```

Interactive preview in Remotion Studio:

```sh
npm run studio
```

## Check a caption against its source

<!-- claim[caption.review] -->
Use [Cumulus](https://github.com/vaportown/cumulus) 0.9 or later to [trace a Vapor release](AGENTS.md#review-the-poollease-explanation-and-social-cards) before generating narration. With [Vapor](https://github.com/vaportown/vapor) at `../vapor` and the generated captions in place, inspect the initial state of the lease model. The first command prints the caption, speech input, generated phrase, and on-screen code.

```sh
cumulus chunks tla101.pool.init --repo vapor=../vapor --jsonl
cumulus check --repo vapor=../vapor --require-reviews --summary
cumulus test --repo vapor=../vapor
```

## Agent Skill

Reusable authoring instructions live in [skills/vapor-video-explainer/SKILL.md](skills/vapor-video-explainer/SKILL.md) and [AGENTS.md](AGENTS.md).

## License

[FSL-1.1-MIT](LICENSE) · Self-hosted `OpenMono Nerd` fonts under SIL OFL 1.1 (`public/fonts/OFL.txt`).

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
