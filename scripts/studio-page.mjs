import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { markPaths } from "../src/engine/mark.ts";

const project = resolve(import.meta.dirname, "..");
const font = name => readFileSync(resolve(project, "public/fonts", name));

// Local review files travel with the Vapor typefaces and all of their
// notices. Escape authored text before it can close the JSON script tag.
export function studioPage(template, { fps, ...data }, extra = {}) {
  const icons = readdirSync(resolve(project, "public/fonts/licenses")).filter(f => f.endsWith(".txt")).sort();
  const licenses = ["OFL.txt", "NERD-FONTS.md", ...icons.map(f => "licenses/" + f), "newsreader/OFL.txt"]
    .map(file => file + "\n\n" + font(file).toString());
  const json = JSON.stringify({ ...data, licenses, fps })
    .replaceAll("<", "\\u003c");
  const slots = {
    MONO: font("OpenMonoNerd-Regular.woff2").toString("base64"),
    ROMAN: font("newsreader/Newsreader-normal-latin.woff2").toString("base64"),
    ITALIC: font("newsreader/Newsreader-italic-latin.woff2").toString("base64"),
    LEFT: markPaths.left, CENTRE: markPaths.middle, RIGHT: markPaths.right, KNOCKOUT: markPaths.knockout,
    ...extra, DATA: json,
  };
  return readFileSync(new URL(template, import.meta.url), "utf8")
    .replace(/@@([A-Z]+)@@/g, (_, key) => {
      if (!Object.hasOwn(slots, key)) throw new Error("Missing template value " + key);
      return slots[key];
    });
}
