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
    eyebrow: "Apps · CLI · Browser",
    title: "Run your coding agents on your own hardware",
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
    eyebrow: "Vapor CLI",
    title: "Keep working in the same terminal pane",
    subtitle: "At a usage limit, start a fresh Claude Code or Codex session with a handoff.",
    pathLabel: "vapor.town/harness",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "macOS · Linux · FSL-1.1-MIT",
    moodOverride: "golden-sunset",
  },
  {
    id: "vapor-app",
    group: "pages",
    variant: "page",
    eyebrow: "Vapor for Mac and iOS",
    title: "Run Missions from your Mac",
    subtitle: "Set a fuel allowance, follow each pass, and answer an agent’s Forum question.",
    pathLabel: "vapor.town/app",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "macOS · iOS · FSL-1.1-MIT",
    moodOverride: "rose-dawn",
  },
  {
    id: "vapor-browser",
    group: "pages",
    variant: "page",
    eyebrow: "Vapor Browser",
    title: "Let coding agents share a browser profile",
    subtitle: "Keep separate WebKit profiles on your Mac. Take over a tab to sign in, then return it to the agent.",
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
    eyebrow: "Vapor Studio",
    title: "Every app, CLI, and instrument in Vapor",
    subtitle: "Run a coding session, inspect its trail, or play a score in the browser.",
    pathLabel: "vapor.town/studio",
    footerLeft: "Apps · TUI · Browser",
    footerRight: "macOS · iOS · Linux",
    moodOverride: "violet-afterglow",
  },
  {
    id: "vapor-compare",
    group: "pages",
    variant: "page",
    eyebrow: "Coding tools",
    title: "Where Vapor fits in your coding agent stack",
    subtitle: "Compare what happens to the checkout, the conversation, and the next turn when a session stops.",
    pathLabel: "vapor.town/compare",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "Compare by workflow",
    moodOverride: "apricot-morning",
  },
  {
    id: "vapor-blog",
    group: "pages",
    variant: "page",
    eyebrow: "Engineering blog",
    title: "How Vapor works",
    subtitle: "Try a terminal handoff, trace a failed test, or change the sound of a synthesizer.",
    pathLabel: "vapor.town/blog",
    footerLeft: "Interactive examples · Markdown",
    footerRight: "vapor.town/blog",
    moodOverride: "amber-dusk",
  },
  {
    id: "vapor-buildlog",
    group: "pages",
    variant: "page",
    eyebrow: "Building Vapor",
    title: "How we measure the work behind Vapor",
    subtitle: "Compare daily token counts, code changes, and pull requests across projects.",
    pathLabel: "vapor.town/buildlog",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "Activity and usage",
    moodOverride: "pacific-gale",
  },
  {
    id: "vapor-music",
    group: "pages",
    variant: "page",
    eyebrow: "Vapor Music",
    title: "A sequencer you can share in a link",
    subtitle: "Build a track in your browser. Send the score to someone who can change the tempo, rhythm, or sound.",
    pathLabel: "vapor.town/music",
    footerLeft: "Web Audio · WebGL 2",
    footerRight: "MIDI · WAV · Score",
    moodOverride: "moonlit-bio",
  },
  {
    id: "vapor-tools",
    group: "pages",
    variant: "page",
    eyebrow: "Coding agent tools",
    title: "Estimate the cost of a coding session",
    subtitle: "Change the mix of input, output, and cached tokens. Test a workload against your own usage limits.",
    pathLabel: "vapor.town/tools",
    footerLeft: "Calculators and configuration tools",
    footerRight: "Examples in Markdown",
    moodOverride: "tropical-lagoon",
  },
  {
    id: "vapor-models",
    group: "pages",
    variant: "page",
    eyebrow: "Model pricing",
    title: "Compare the price of the same request",
    subtitle: "Check how fresh input, cache reads, cache writes, and output affect a monthly estimate.",
    pathLabel: "vapor.town/models",
    footerLeft: "Claude · GPT · Gemini · DeepSeek",
    footerRight: "Rates and worked examples",
    moodOverride: "indigo-moonrise",
  },
  {
    id: "vapor-templates",
    group: "pages",
    variant: "page",
    eyebrow: "Project instructions",
    title: "AGENTS.md, CLAUDE.md, and SKILL.md templates",
    subtitle: "Start with one repository rule, one test command, or one skill. Try it on a small change.",
    pathLabel: "vapor.town/templates",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "Examples in Markdown",
    moodOverride: "rose-dawn",
  },
  {
    id: "vapor-directory",
    group: "pages",
    variant: "page",
    eyebrow: "Site directory",
    title: "Find a Vapor guide, comparison, or tool",
    subtitle: "Browse the product docs, engineering articles, model prices, and music tutorials in one place.",
    pathLabel: "vapor.town/directory",
    footerLeft: "Apps · TUI · Browser",
    footerRight: "HTML · Markdown",
    moodOverride: "cerulean-midday",
  },
  {
    id: "blog-realtime-ocean-simulation",
    group: "pages",
    variant: "page",
    eyebrow: "Engineering · Graphics",
    title: "How to render sunlight on ocean waves in WebGL 2 and WebGPU",
    subtitle: "Change the viewing angle and surface roughness to see why distant water reflects the sky.",
    pathLabel: "vapor.town/blog/realtime-ocean-simulation",
    footerLeft: "WebGL 2 · WebGPU",
    footerRight: "7 min read · Markdown",
    moodOverride: "tropical-lagoon",
  },
  {
    id: "blog-electronic-music-synthesis",
    group: "pages",
    variant: "page",
    eyebrow: "Engineering · Audio",
    title: "How a synthesizer changes the sound of one note",
    subtitle: "Play an A at 220 Hz. Hear what changes when you switch oscillators, close a filter, or add a second tone.",
    pathLabel: "vapor.town/blog/electronic-music-synthesis",
    footerLeft: "Web Audio · Four listening experiments",
    footerRight: "5 min read · Markdown",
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
