#!/usr/bin/env node
/**
 * Renders seamless looping Open Graph videos (1200x630 MP4, H.264 yuv420p, +faststart)
 * and exact 1:1 poster seascape OG images (1200x630 PNG, frame 0) for vapor.town's
 * homepage and key landing pages.
 *
 * - Homepage ("vapor-default") is pinned to Blue Hour + Cumulus + No Rain.
 * - All other landing pages deterministically select their Pacific seascape mood
 *   from an FNV-1a hash of the page title.
 *
 * Usage:
 *   npm run render:og
 *   npm run render:og -- --stills-only
 *   npm run render:og -- --only=vapor-default,vapor-cli
 *   npm run render:og -- --out=/path/to/vaportown/apps/web/public/og
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, renameSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import {
  renderMedia,
  renderStill,
  selectComposition,
} from "@remotion/renderer";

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
const stillsOnly = process.argv.includes("--stills-only");
const videosOnly = process.argv.includes("--videos-only");
const verifySeam = process.argv.includes("--verify-seam");

mkdirSync(outDir, { recursive: true });

/**
 * Strategic OG manifest for vapor.town homepage & key landing pages.
 * Matches ROUTE_PAGE_META & scripts/export-og-cards.mjs copy 1:1.
 */
const OG_MANIFEST = [
  {
    id: "vapor-default",
    variant: "hero",
    eyebrow: "Mac app · Linux CLI · WebKit browser",
    title: "Keep coding agents running across every subscription",
    subtitle:
      "Pool Claude Code, Codex, and Antigravity logins, swap stalled sessions in the same pane, and share WebKit sign-ins.",
    pathLabel: "vapor.town",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "macOS 14+ & Linux · FSL-1.1-MIT",
    // Homepage ALWAYS uses Blue Hour + Cumulus + No Rain!
    moodOverride: "blue-hour",
    moodSeed: "vapor.town",
  },
  {
    id: "vapor-cli",
    variant: "page",
    eyebrow: "Cross-platform CLI",
    title: "Rotate rate-limited agents live in the same pane",
    subtitle:
      "Wrap claude, codex, or agy in Ghostty, Rex, iTerm2, tmux, or SSH with zero HTTP proxying.",
    pathLabel: "vapor.town/harness",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "macOS & Linux · vapor & vapord",
  },
  {
    id: "vapor-app",
    variant: "page",
    eyebrow: "Vapor for Mac",
    title: "Run Missions from your Mac",
    subtitle:
      "Set a fuel allowance, follow each pass, and answer an agent’s Forum question.",
    pathLabel: "vapor.town/app",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "Apple silicon · macOS 14+",
  },
  {
    id: "vapor-browser",
    variant: "page",
    eyebrow: "Agent browser for Mac",
    title: "Share one web sign-in across every coding agent",
    subtitle:
      "7.3 MB WebKit daemon with UUIDv5 profiles, --epoch DOM checks, and 120 Hz native 2FA handoff windows.",
    pathLabel: "vapor.town/browser",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "Apple silicon · macOS 14+",
  },
  {
    id: "vapor-ra",
    variant: "page",
    eyebrow: "Open-source visual linter · MIT",
    title: "Visual linting for web UI without baseline screenshots",
    subtitle:
      "Measure rendered CSS layout, uneven gutters, full-bleed edge slivers, hit targets, and painted WCAG contrast in Chromium.",
    pathLabel: "vapor.town/ra",
    footerLeft: "Chromium · Zero baselines",
    footerRight: "Node 22.18+ · macOS & Linux",
  },
  {
    id: "vapor-studio",
    variant: "page",
    eyebrow: "Vapor Studio",
    title: "Every app, CLI, and instrument in Vapor",
    subtitle:
      "Vapor for Mac and iOS, Vapor CLI, Vapor Browser, Vapor Trail, Vapor Music, and Vapor Forum.",
    pathLabel: "vapor.town/studio",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "github.com/vaportown",
  },
  {
    id: "vapor-compare",
    variant: "page",
    eyebrow: "Stack comparison",
    title: "Where Vapor fits in your coding agent stack",
    subtitle:
      "Compare account switchers, worktree GUIs, Chrome MCP setups, and transcript tools like Atuin, Letta, and ccusage.",
    pathLabel: "vapor.town/compare",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "Decision matrices & trade-offs",
  },
  {
    id: "vapor-blog",
    variant: "page",
    eyebrow: "Engineering Blog",
    title: "Systems engineering behind coding agents",
    subtitle:
      "Deep dives on formal verification, live terminal handoffs, isolated agent browsers, and transcript economics.",
    pathLabel: "vapor.town/blog",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "HTML + /blog/<slug>.md + RSS",
  },
  {
    id: "vapor-buildlog",
    variant: "page",
    eyebrow: "Multi-repository build chronicle",
    title: "32 hours of multi-agent commits and CI ratchets",
    subtitle:
      "Prompt-to-merge latency, five-layer formal checks, and Vapor Trail token costs across eight repositories.",
    pathLabel: "vapor.town/buildlog",
    footerLeft: "Claude Code · Codex · Antigravity",
    footerRight: "Verified receipts & metrics",
  },
  {
    id: "vapor-music",
    variant: "page",
    eyebrow: "WebAudio synth & live score desk",
    title: "Browser synth, chord progressions, and music as a URL",
    subtitle:
      "Generate harmonic arrangements on a 3D WebGL 2 piano roll, mix Auto-DJ sets, and export MIDI or WAV.",
    pathLabel: "vapor.town/music",
    footerLeft: "WebAudio · WebGL 2 · MIDI & WAV",
    footerRight: "/music/skill.md",
  },
  {
    id: "blog-realtime-ocean-simulation",
    variant: "page",
    eyebrow: "Engineering · Graphics",
    title: "How we simulate a live Pacific ocean in WebGL 2",
    subtitle:
      "Multi-octave trochoidal swells, finite-difference normals, rough-sea Fresnel, Cox-Munk sun glitter, and distance-gated LOD.",
    pathLabel: "vapor.town/blog/realtime-ocean-simulation",
    footerLeft: "WebGL 2 · GLSL ES 3.00 · Interactive Labs",
    footerRight: "14 min read · Raw .md available",
  },
];

const targets = onlySet
  ? OG_MANIFEST.filter((item) => onlySet.has(item.id))
  : OG_MANIFEST;

if (!targets.length) {
  throw new Error(`No matching OG targets for --only=${onlyArg}`);
}

const t0 = Date.now();
console.log(`[render-og] Bundling Remotion project once (${targets.length} target(s))...`);
const serveUrl = await bundle({
  entryPoint: ENTRY_POINT,
  publicDir: PUBLIC_DIR,
});
console.log(`[render-og] Bundled in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

for (const item of targets) {
  const { id, ...rawProps } = item;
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

  if (!videosOnly) {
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

    if (verifySeam) {
      const lastPng = resolve(outDir, `${id}.seam-frame179.png`);
      await renderStill({
        composition,
        serveUrl,
        inputProps,
        output: lastPng,
        frame: composition.durationInFrames - 1,
        imageFormat: "png",
        chromiumOptions: { gl: "angle" },
      });
      console.log(`[render-og] SEAM ${id}.seam-frame179.png`);
    }
  }

  if (!stillsOnly) {
    const tmpMp4 = resolve(outDir, `${id}.raw.mp4`);
    const outMp4 = resolve(outDir, `${id}.mp4`);
    const tItem = Date.now();
    await renderMedia({
      composition,
      serveUrl,
      inputProps,
      codec: "h264",
      pixelFormat: "yuv420p",
      crf: 23,
      muted: true,
      imageFormat: "jpeg",
      jpegQuality: 92,
      outputLocation: tmpMp4,
      chromiumOptions: { gl: "angle" },
    });

    // Guarantee faststart moov atom at front of MP4 for instant social preview streaming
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
