#!/usr/bin/env node
/**
 * Generalized Wikimedia Commons media fetcher for vapor-content episodes.
 *
 * Usage:
 *   npm run fetch-media -- --episode=ocean-sim
 *   npm run fetch-media -- --episode=tla101
 *
 * Reads src/episodes/<episode>/media.json and downloads verified thumbnails
 * into public/media/<episode>/ while writing attribution metadata to
 * src/episodes/<episode>/media.generated.json.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const epArg = process.argv.find((a) => a.startsWith("--episode="));
const episode = epArg ? epArg.slice("--episode=".length) : null;

if (!episode) {
  console.error("Usage: node scripts/fetch-media.mjs --episode=<id>");
  process.exit(1);
}

const EP_DIR = resolve(REPO_ROOT, "src/episodes", episode);
const SPEC_PATH = resolve(EP_DIR, "media.json");
const MEDIA_DIR = resolve(REPO_ROOT, "public/media", episode);
const OUT_MANIFEST = resolve(EP_DIR, "media.generated.json");

if (!existsSync(SPEC_PATH)) {
  console.log(`[fetch-media] No media.json for episode '${episode}', skipping.`);
  process.exit(0);
}

const targets = JSON.parse(readFileSync(SPEC_PATH, "utf8"));
mkdirSync(MEDIA_DIR, { recursive: true });

const USER_AGENT =
  "VaporContent/0.1 (https://github.com/vaportown/vapor-content; educational explainer pipeline)";

function stripHtml(raw) {
  return String(raw ?? "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function queryCommons(title, width) {
  const params = new URLSearchParams({
    action: "query",
    titles: title,
    prop: "imageinfo",
    iiprop: "url|extmetadata|mime|size",
    iiurlwidth: String(width),
    format: "json",
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
    headers: { "User-Agent": USER_AGENT },
  });
  if (!res.ok) throw new Error(`Commons API HTTP ${res.status} for ${title}`);
  const data = await res.json();
  const pages = Object.values(data?.query?.pages ?? {});
  const page = pages[0];
  const info = page?.imageinfo?.[0];
  if (!info) return null;
  return {
    title: page.title,
    url: info.thumburl || info.url,
    license: stripHtml(
      info.extmetadata?.LicenseShortName?.value || "CC / Public Domain",
    ),
    artist: stripHtml(info.extmetadata?.Artist?.value || "Wikimedia Commons"),
    descriptionUrl: info.descriptionurl || "",
  };
}

const manifest = {};

for (const item of targets) {
  const outPath = resolve(MEDIA_DIR, item.file);
  let resolved = null;
  for (const title of item.titles) {
    resolved = await queryCommons(title, item.width ?? 720);
    if (resolved) break;
  }
  if (!resolved) {
    throw new Error(`Could not resolve Wikimedia Commons image for '${item.id}'`);
  }

  if (!existsSync(outPath)) {
    const imgRes = await fetch(resolved.url, {
      headers: { "User-Agent": USER_AGENT },
    });
    if (!imgRes.ok) {
      throw new Error(`Download failed (${imgRes.status}): ${resolved.url}`);
    }
    const buf = Buffer.from(await imgRes.arrayBuffer());
    writeFileSync(outPath, buf);
    console.log(
      `[fetch-media] ${episode}/${item.file} (${(buf.length / 1024).toFixed(1)} KB) <- ${resolved.title}`,
    );
  } else {
    console.log(`[fetch-media] Cached ${episode}/${item.file}`);
  }

  manifest[item.id] = {
    path: `media/${episode}/${item.file}`,
    sourceTitle: resolved.title,
    license: resolved.license,
    artist: resolved.artist,
    url: resolved.descriptionUrl,
  };
}

writeFileSync(OUT_MANIFEST, JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log(`[fetch-media] Wrote attribution manifest -> ${OUT_MANIFEST}`);
