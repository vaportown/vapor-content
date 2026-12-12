#!/usr/bin/env node
/**
 * Renders:
 *  1. Flagship vapor.town landing & tutorial OG banners (PNG + 6s looping MP4)
 *  2. 12 varied reusable looping Pacific seascape scene MP4s (`scene-<mood>.mp4`)
 *     for deterministic og:video assignment across all 200+ site routes
 *  3. 12 pure seascape backdrop PNGs (`backdrop-<mood>.png`) for compositing
 *     all 100+ static OG image cards in `scripts/export-og-cards.mjs`
 *
 * Usage:
 *   npm run render:og
 *   npm run render:og -- --stills-only
 *   npm run render:og -- --list --only=vapor-vlint
 *   npm run render:og -- --videos-only
 *   npm run render:og -- --group=pages|scenes|backdrops
 *   npm run render:og -- --only=vapor-default,vapor-cli
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, renameSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const ENTRY_POINT = resolve(REPO_ROOT, "src/index.ts");
const PUBLIC_DIR = resolve(REPO_ROOT, "public");
const COMPOSITION_ID = "OgSeascape-1200x630";

function argVal(prefix) {
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : null;
}

const outDir = resolve(argVal("--out=") ?? resolve(REPO_ROOT, "out/og"));
const onlyArg = argVal("--only=");
const onlySet = onlyArg ? new Set(onlyArg.split(",").map((s) => s.trim())) : null;
const groupArg = argVal("--group=");
const stillsOnly = process.argv.includes("--stills-only");
const videosOnly = process.argv.includes("--videos-only");

const SCENE_IDS = [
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
 * 16 flagship landing & tutorial pages (spread intentionally across all 12 Pacific scenes,
 * with homepage "/" ALWAYS pinned to Blue Hour + Cumulus + No Rain).
 */
const PAGE_MANIFEST = [
  {
    id: "vapor-default",
    group: "pages",
    variant: "hero",
    eyebrow: "Apps · TUI · Browser",
    title: "Keep coding agents running across every subscription",
    subtitle: "",
    pathLabel: "vapor.town",
    footerLeft: "Claude Code · Codex · Antigravity",
    moodOverride: "blue-hour",
    moodSeed: "vapor.town",
  },
  {
    id: "vapor-cli",
    group: "pages",
    variant: "page",
    eyebrow: "Cross-platform TUI & CLI",
    title: "Rotate rate-limited agents live in the same pane",
    subtitle: "Wrap claude, codex, or agy in Ghostty, Rex, iTerm2, tmux, or SSH.",
    pathLabel: "vapor.town/harness",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "macOS · Linux · FSL-1.1-MIT",
    moodOverride: "golden-sunset",
  },
  {
    id: "vapor-app",
    group: "pages",
    variant: "page",
    eyebrow: "Vapor for Mac & iOS",
    title: "Run Missions from your Mac",
    subtitle: "Set a fuel allowance, follow each pass, and answer Forum questions from iPhone.",
    pathLabel: "vapor.town/app",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "macOS · iOS · FSL-1.1-MIT",
    moodOverride: "rose-dawn",
  },
  {
    id: "vapor-browser",
    group: "pages",
    variant: "page",
    eyebrow: "Agent Browser",
    title: "Share one web sign-in across every coding agent",
    subtitle: "Isolated WebKit profiles, --epoch DOM checks, and native 2FA handoff.",
    pathLabel: "vapor.town/browser",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "macOS · FSL-1.1-MIT",
    moodOverride: "cerulean-midday",
  },
  {
    id: "vapor-vlint",
    group: "pages",
    variant: "page",
    eyebrow: "vlint · Visual linter",
    title: "Visual linting for web UI without baseline screenshots",
    subtitle: "Catch CSS overflow, uneven gutters, edge slivers, and contrast defects in Chromium.",
    pathLabel: "vapor.town/vlint",
    footerLeft: "Chromium · Zero baselines",
    footerRight: "macOS · Linux · MIT",
    moodOverride: "silver-clearing",
  },
  {
    id: "vapor-studio",
    group: "pages",
    variant: "page",
    eyebrow: "Vapor Suite",
    title: "Every app, CLI, and instrument in Vapor",
    subtitle: "Mac & iOS apps, CLI, Browser, Trail, Music, and Forum in one cohesive stack.",
    pathLabel: "vapor.town/studio",
    footerLeft: "Apps · TUI · Browser",
    footerRight: "macOS · iOS · Linux",
    moodOverride: "violet-afterglow",
  },
  {
    id: "vapor-compare",
    group: "pages",
    variant: "page",
    eyebrow: "Stack Comparison",
    title: "Where Vapor fits in your coding agent stack",
    subtitle: "Compare account switchers, worktree GUIs, agent browsers, and transcript tools.",
    pathLabel: "vapor.town/compare",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "Matrices & trade-offs",
    moodOverride: "apricot-morning",
  },
  {
    id: "vapor-blog",
    group: "pages",
    variant: "page",
    eyebrow: "Engineering Blog",
    title: "Systems engineering behind coding agents",
    subtitle: "Formal verification, live terminal handoffs, ocean shaders, and DSP synthesis.",
    pathLabel: "vapor.town/blog",
    footerLeft: "Interactive labs · Raw .md",
    footerRight: "vapor.town/blog",
    moodOverride: "amber-dusk",
  },
  {
    id: "vapor-buildlog",
    group: "pages",
    variant: "page",
    eyebrow: "Build Chronicle",
    title: "32 hours of multi-agent commits and CI ratchets",
    subtitle: "Prompt-to-merge latency, five-layer formal checks, and priced token receipts.",
    pathLabel: "vapor.town/buildlog",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "Verified receipts & metrics",
    moodOverride: "pacific-gale",
  },
  {
    id: "vapor-music",
    group: "pages",
    variant: "page",
    eyebrow: "WebAudio Synth & Score Desk",
    title: "Browser synth, chord progressions, and music as a URL",
    subtitle: "Compose on a 3D WebGL 2 piano roll, mix Auto-DJ sets, and export MIDI or WAV.",
    pathLabel: "vapor.town/music",
    footerLeft: "WebAudio · WebGL 2 · MIDI & WAV",
    footerRight: "Open Source · /music/skill.md",
    moodOverride: "moonlit-bio",
  },
  {
    id: "vapor-tools",
    group: "pages",
    variant: "page",
    eyebrow: "Interactive Engineering Tools",
    title: "Calculators for agent token costs and quotas",
    subtitle: "Model four-bucket prompt cache pricing, plan ceilings, and MCP schema overhead.",
    pathLabel: "vapor.town/tools",
    footerLeft: "Interactive calculators",
    footerRight: "HTML + Raw .md",
    moodOverride: "tropical-lagoon",
  },
  {
    id: "vapor-models",
    group: "pages",
    variant: "page",
    eyebrow: "Token Economics Directory",
    title: "Coding model prompt-cache rates and break-even",
    subtitle: "Compare four-bucket input, cache-write, cache-read, and output pricing.",
    pathLabel: "vapor.town/models",
    footerLeft: "Claude · Codex · Gemini",
    footerRight: "Interactive simulators + .md",
    moodOverride: "indigo-moonrise",
  },
  {
    id: "vapor-templates",
    group: "pages",
    variant: "page",
    eyebrow: "Portable Stack Blueprints",
    title: "AGENTS.md, CLAUDE.md, and SKILL.md templates",
    subtitle: "Repository instructions under 800 tokens, hook guardrails, and on-demand skills.",
    pathLabel: "vapor.town/templates",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "FSL-1.1-MIT · curl .md",
    moodOverride: "rose-dawn",
  },
  {
    id: "vapor-directory",
    group: "pages",
    variant: "page",
    eyebrow: "Site Directory",
    title: "Every Vapor app, calculator, blueprint, and guide",
    subtitle: "Complete HTML and Markdown index across docs, models, comparisons, and labs.",
    pathLabel: "vapor.town/directory",
    footerLeft: "Apps · TUI · Browser",
    footerRight: "HTML hub + /directory.md",
    moodOverride: "cerulean-midday",
  },
  {
    id: "blog-realtime-ocean-simulation",
    group: "pages",
    variant: "page",
    eyebrow: "Engineering · Graphics",
    title: "How we simulate a live Pacific ocean in WebGL 2",
    subtitle: "Trochoidal swells, adaptive normals, rough-sea Fresnel, Cox-Munk glitter, and LOD.",
    pathLabel: "vapor.town/blog/realtime-ocean-simulation",
    footerLeft: "WebGL 2 · WebGPU · Interactive Labs",
    footerRight: "14 min read · Raw .md",
    moodOverride: "tropical-lagoon",
  },
  {
    id: "blog-electronic-music-synthesis",
    group: "pages",
    variant: "page",
    eyebrow: "Interactive Tutorial · DSP",
    title: "How electronic synthesizers turn math into music",
    subtitle: "Fourier harmonics, PolyBLEP oscillators, TPT filters, ADSR envelopes, and FM.",
    pathLabel: "vapor.town/blog/electronic-music-synthesis",
    footerLeft: "WebAudio · Live Playable Labs",
    footerRight: "12 min read · Raw .md",
    moodOverride: "moonlit-bio",
  },
];

/**
 * 12 reusable looping seascape scene MP4s (clean airy Vapor hero over 12 distinct Pacific moods)
 * assigned deterministically to every subpage (/docs/*, /blog/*, /tools/*, /compare/*, /vocab/*, etc.).
 */
const SCENE_MANIFEST = SCENE_IDS.map((moodId) => ({
  id: `scene-${moodId}`,
  group: "scenes",
  videoOnlyItem: true,
  variant: "hero",
  eyebrow: "Apps · TUI · Browser",
  title: "Vapor",
  subtitle: "",
  pathLabel: "vapor.town",
  footerLeft: "Claude Code · Codex · Antigravity",
  moodOverride: moodId,
  moodSeed: `scene::${moodId}`,
}));

/**
 * 12 pure seascape backdrop PNGs (frame 0, atmospheric scrim, zero text)
 * used by `scripts/export-og-cards.mjs` to composite 100+ static OG cards onto matching seascapes!
 */
const BACKDROP_MANIFEST = SCENE_IDS.map((moodId) => ({
  id: `backdrop-${moodId}`,
  group: "backdrops",
  stillOnlyItem: true,
  variant: "backdrop",
  eyebrow: "",
  title: "",
  subtitle: "",
  pathLabel: "",
  footerLeft: "",
  footerRight: "",
  moodOverride: moodId,
  moodSeed: `scene::${moodId}`,
}));

const ALL_ITEMS = [...PAGE_MANIFEST, ...SCENE_MANIFEST, ...BACKDROP_MANIFEST];

// Preserve filenames for callers that explicitly request the previous ID.
if (onlySet?.has("vapor-ra")) {
  const vlint = PAGE_MANIFEST.find((item) => item.id === "vapor-vlint");
  ALL_ITEMS.push({ ...vlint, id: "vapor-ra" });
}

const targets = ALL_ITEMS.filter((item) => {
  if (groupArg && item.group !== groupArg) return false;
  if (onlySet && !onlySet.has(item.id)) return false;
  return true;
});

if (!targets.length) {
  throw new Error(`No matching OG targets (group=${groupArg}, only=${onlyArg})`);
}

// List the exact manifest entries without requiring Remotion or a browser.
if (process.argv.includes("--list")) {
  await new Promise((done) => process.stdout.write(JSON.stringify(targets, null, 2) + "\n", done));
  process.exit(0);
}

const { bundle } = await import("@remotion/bundler");
const { renderMedia, renderStill, selectComposition } = await import("@remotion/renderer");
mkdirSync(outDir, { recursive: true });

const t0 = Date.now();
console.log(`[render-og] Bundling Remotion project once (${targets.length} target(s))...`);
const serveUrl = await bundle({
  entryPoint: ENTRY_POINT,
  publicDir: PUBLIC_DIR,
});
console.log(`[render-og] Bundled in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

for (const item of targets) {
  const { id, group: _g, stillOnlyItem, videoOnlyItem, ...rawProps } = item;
  const inputProps = {
    moodOverride: "auto",
    moodSeed: "",
    ...rawProps,
  };
  const composition = await selectComposition({
    serveUrl,
    id: COMPOSITION_ID,
    inputProps,
  });

  if (!videosOnly && !videoOnlyItem) {
    const outPng = resolve(outDir, `${id}.png`);
    await renderStill({
      composition,
      serveUrl,
      inputProps,
      output: outPng,
      frame: 0,
      imageFormat: "png",
      chromiumOptions: { gl: "angle" },
    });
    const kb = (statSync(outPng).size / 1024).toFixed(0);
    console.log(`[render-og] PNG  ${id}.png (${kb} KB)`);
  }

  if (!stillsOnly && !stillOnlyItem) {
    const tmpMp4 = resolve(outDir, `${id}.raw.mp4`);
    const outMp4 = resolve(outDir, `${id}.mp4`);
    const tItem = Date.now();
    await renderMedia({
      composition,
      serveUrl,
      inputProps,
      codec: "h264",
      pixelFormat: "yuv420p",
      crf: 24,
      muted: true,
      imageFormat: "jpeg",
      jpegQuality: 90,
      outputLocation: tmpMp4,
      chromiumOptions: { gl: "angle" },
    });

    try {
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-loglevel",
          "error",
          "-i",
          tmpMp4,
          "-c",
          "copy",
          "-movflags",
          "+faststart",
          outMp4,
        ],
        { stdio: "inherit" },
      );
      execFileSync("rm", ["-f", tmpMp4]);
    } catch {
      renameSync(tmpMp4, outMp4);
    }

    const kb = (statSync(outMp4).size / 1024).toFixed(0);
    const sec = ((Date.now() - tItem) / 1000).toFixed(1);
    console.log(`[render-og] MP4  ${id}.mp4 (${kb} KB, ${sec}s)`);
  }
}

console.log(`\n[render-og] Completed ${targets.length} target(s) in ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${outDir}`);
