import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { studioPage } from "./studio-page.mjs";
import { films } from "../src/episodes/catalog.ts";
import * as sums from "../src/episodes/absolute-shtuka/sums.ts";
import sources from "../src/episodes/absolute-shtuka/sources.json" with { type: "json" };

// The page and the film run the same integer test, including strict ties.
export function shtukaPage() {
  return studioPage("shtuka-lab.html", {
    references: sources.references, reviewed: sources.reviewed,
  }, { SUMS: Object.values(sums).map(fn => fn.toString()).join("\n") });
}

if (import.meta.main) {
  const dir = resolve(import.meta.dirname, "../out");
  const path = resolve(dir, films["absolute-shtuka"] + ".lab.html");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path, shtukaPage());
  console.log("[shtuka] Wrote " + path);
}
