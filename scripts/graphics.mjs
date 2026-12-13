#!/usr/bin/env node
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { compositions } from "../src/episodes/catalog.ts";
import { macroPoster, studyShots, studyFrame } from "../src/engine/studies/catalog.ts";
import { references } from "./graphic-references.mjs";

const native = studyShots.map(shot => ({
  ...shot, kind: "vapor", category: shot.format,
  source: "https://github.com/vaportown/vapor-content/blob/main/" + shot.file,
  snippet: 'import { Study } from "../../engine/studies/Study";\n\n<Study id="' + shot.id + '" time={time} energy={energy} />',
  command: "npm run graphics -- --render=" + shot.id,
}));
export const library = [...native, ...references];

// This function also runs in the offline viewer.
export function searchGraphics(items, query, kind) {
  const clean = s => s.normalize("NFKD").toLowerCase().replace(/\p{Mark}/gu, "")
    .replace(/c\+\+/g, "cpp").replace(/[^a-z0-9]+/g, " ").trim();
  const words = clean(query).split(/ +/).filter(Boolean);
  const score = entry => {
    if (kind && entry.kind !== kind) return -1;
    const name = clean(entry.title);
    const subjects = clean([entry.id, entry.title, entry.tags, entry.category, entry.kind].join(" "));
    const text = clean([subjects, entry.purpose, entry.direction].join(" "));
    if (!words.every(w => text.includes(w))) return -1;
    return (entry.id === query ? 100 : 0) + (entry.kind === "vapor" ? 8 : 0)
      + words.reduce((s, w) => s + (name.includes(w) ? 3 : subjects.includes(w) ? 2 : 1), 0);
  };
  return items.map(entry => ({ entry, score: score(entry) })).filter(x => x.score >= 0)
    .sort((a,b) => b.score - a.score).map(x => x.entry);
}

export function graphicOptions(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: {
    kind: { type: "string" }, json: { type: "boolean" }, list: { type: "boolean" },
    gallery: { type: "boolean" }, motion: { type: "boolean" }, render: { type: "string" },
    cpp: { type: "boolean" }, macro: { type: "boolean" },
    at: { type: "string" }, alpha: { type: "boolean" }, help: { type: "boolean", short: "h" },
  } });
  const { render, gallery, motion, kind, json, list, help, alpha = false, cpp = false, macro = false } = values;
  if (cpp && !gallery && render !== "armillary") throw new Error("Use --cpp with --render=armillary or --gallery.");
  if (macro && (!cpp || !render)) throw new Error("Use --macro with --render=armillary --cpp.");
  if (kind !== undefined && !library.some(row => row.kind === kind)) throw new Error("Unknown collection " + kind);
  if (motion && !gallery && !render) throw new Error("Pass --motion with --gallery or --render=<id>.");
  if (alpha && !render) throw new Error("Choose a single figure or closing with --alpha.");
  if (render !== undefined && gallery) throw new Error("Choose a single study or the full gallery.");
  if ((render !== undefined || gallery) && (positionals.length || kind || json || list)) {
    throw new Error("Search and render in separate commands.");
  }
  if (values.at !== undefined && (!render || motion || !/^(?:\d+\.?\d*|\.\d+)$/.test(values.at))) {
    throw new Error("Use --at=1.5 with --render=<id>.");
  }
  const query = positionals.join(" ");
  const previews = new Map();
  let artwork;
  if (render !== undefined) {
    const frame = studyFrame(render, values.at === undefined ? undefined : Number(values.at));
    const shot = studyShots.find(s => s.id === render);
    if (alpha && shot.format === "field") throw new Error("The selected field covers the full frame.");
    const name = render + (cpp ? "-cpp" : "") + (macro ? "-macro" : "") + (alpha ? "-alpha" : "");
    const suffix = values.at === undefined ? "" : "-frame-" + String(frame - shot.start).padStart(6,"0");
    previews.set(frame, new Set([name + suffix]));
    artwork = { name, alpha, macro, shot, frameRange: [shot.start, shot.end - 1] };
  }
  if (gallery) for (const s of studyShots) previews.set(s.frame, new Set([s.id]));
  return { query, kind, json, list, gallery, motion, help, previews, artwork, cpp };
}

const usage = `npm run graphics -- cloud
npm run graphics -- --kind=study caustic --json
npm run graphics -- --kind=cpp watch
npm run graphics -- --kind=film night
npm run graphics -- --render=sea-fan --at=2.4
npm run graphics -- --render=armillary --cpp --at=1
npm run graphics -- --render=armillary --cpp --macro --motion
npm run graphics -- --render=signature --alpha
npm run graphics -- --render=signature --alpha --motion
npm run graphics -- --gallery
npm run graphics -- --gallery --motion --cpp

Search terms match together. Use --list for every match.
Choose --kind=vapor, study, showcase, cpp, film, guide, or lab.
Only Vapor studies render. References open at the source.
Use --at for a PNG in local seconds, --motion for the whole shot,
and --alpha on a figure or closing for transparent PNG or ProRes 4444.`;

async function main(args) {
  const options = graphicOptions(args);
  const { query, kind, json, list, gallery, motion, help, previews, artwork, cpp } = options;
  if (help) return console.log(usage);
  if (cpp) {
    const { renderNative } = await import("./native-plate.mjs");
    if (!gallery) return renderNative(options);
    for (const extra of [[], ["--macro"]]) {
      const base = ["--render=armillary", "--cpp", ...extra];
      const shot = graphicOptions(base);
      if (shot.artwork.macro) {
        for (const [frame, labels] of graphicOptions([...base, "--at=" + macroPoster]).previews) {
          shot.previews.set(frame, labels);
        }
      }
      await renderNative({ ...shot, motion });
    }
  }
  if (previews.size) {
    const { renderEpisode } = await import("./render-episode.mjs");
    const id = compositions.get("studies");
    await renderEpisode({ episode: "studies", id, frames: [], stills: true, video: !!motion, previews, artwork });
    if (gallery) {
      const { writeGallery } = await import("./graphic-gallery.mjs");
      writeGallery({ library, searchGraphics, motion, id, cpp });
    }
    return;
  }
  const found = searchGraphics(library, query, kind);
  if (json) return console.log(JSON.stringify(found, null, 2));
  const limit = list ? found.length : query || kind ? 16 : native.length;
  for (const entry of found.slice(0, limit)) {
    console.log(entry.kind, "·", entry.title, "·", entry.id);
    console.log("  " + (entry.purpose ?? entry.source));
    if (entry.kind === "vapor" && query) console.log("  " + entry.command);
    if (entry.preview) console.log("  Preview", entry.preview);
    if (entry.code) console.log("  C++ · " + entry.variant, entry.code);
  }
  console.log(Math.min(limit, found.length), "of", found.length, "entries");
  if (!args.length) console.log("\n" + usage);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await main(process.argv.slice(2));
}
