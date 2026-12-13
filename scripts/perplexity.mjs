import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { verifyFigures } from "./figures.mjs";
import { studioPage } from "./studio-page.mjs";
import { films } from "../src/episodes/catalog.ts";
import { scorePath } from "../src/engine/prediction.ts";
import { monthNumber, period, leader } from "../src/engine/observations.ts";
import { anthropic, claudeIndex, comparison, gptIndex, internalAnthropic, internalOpenAI, lossTrack, odds, openAI, pairs, proposedLimit,
  otherReleases, outsideLine, pieces, privateIndex, sonnets, windowReading } from "../src/episodes/perplexity/measurements.ts";
import sources from "../src/episodes/perplexity/sources.json" with { type: "json" };

// A toy distribution over the letters in an ASCII word. For each scored
// chunk, assign equal conditional surprise to each letter. Regroup them at
// any boundaries without changing the probability of the complete path.
export function wordPaths(chunks, denominators, cuts, other) {
  if (chunks.length !== denominators.length || !chunks.length ||
      Array.from(chunks).some(t => typeof t !== "string" || !/^[a-z]+$/.test(t)) ||
      Array.from(denominators).some(n => !Number.isFinite(n) || n < 1)) {
    throw new RangeError("Give each piece of the word a valid denominator.");
  }
  const word = chunks.join("");
  const ends = [...new Set(cuts)].sort((a, b) => a - b);
  if (ends.some(i => !Number.isInteger(i) || i <= 0 || i >= word.length)) {
    throw new RangeError("Put each boundary between two letters.");
  }
  const costs = chunks.flatMap((s, i) => Array(s.length).fill(Math.log2(denominators[i]) / s.length));
  let start = 0;
  const probabilities = [];
  const tokens = [...ends, word.length].map(end => {
    const bits = costs.slice(start, end).reduce((a, b) => a + b, 0);
    probabilities.push(2 ** -bits);
    const token = word.slice(start, end);
    start = end;
    return token;
  });
  const joint = denominators.reduce((a, b) => a * b, 1);
  return {
    tokens, joint, probabilities, a: scorePath(tokens, probabilities),
    b: scorePath([word], [1 / (other ?? joint)]),
  };
}

export function expandedTrack(released, internal) {
  const rows = [...released, ...internal].sort(([a], [b]) => a.localeCompare(b));
  let best;
  return lossTrack(rows).map((point, i) => {
    const privatePoint = internal.includes(rows[i]);
    if (!privatePoint && (!best || point.loss < best.loss)) best = point;
    return { ...point, internal: privatePoint, best: best?.loss, recordY: best?.y };
  });
}

export function labPage({ figures = false } = {}) {
  let captures;
  if (figures) {
    verifyFigures("perplexity");
    captures = Object.fromEntries(["openai","loss","index","scatter","epoch"].map(name => [name,
      "data:image/png;base64," + readFileSync(resolve(import.meta.dirname,
        "../public/media/perplexity", name + ".png")).toString("base64")]));
  }
  return studioPage("perplexity-lab.html", {
    references: sources.references, pieces, odds, sonnets, pairs, proposedLimit, captures,
    anthropic, claudeIndex, comparison, gptIndex, openAI, otherReleases, outsideLine, privateIndex,
    charts: [lossTrack(openAI), lossTrack(anthropic)],
    expanded: [expandedTrack(openAI, internalOpenAI),
      expandedTrack([...anthropic, ...otherReleases], internalAnthropic)],
  }, { SCORE: scorePath.toString(), PATHS: wordPaths.toString(),
    OBSERVATIONS: [monthNumber, leader, period, windowReading].map(f => f.toString()).join("\n") });
}

if (import.meta.main) {
  const { values: { verify, figures } } = parseArgs({ options: {
    verify: { type: "string" }, figures: { type: "boolean" },
  } });
  if (verify !== undefined) {
    const { verifyPoints } = await import("./perplexity-sources.mjs");
    const load = name => readFileSync(resolve(verify, name + ".html"), "utf8");
    const counts = verifyPoints(load("pachocki"), load("kaplan"));
    console.log("[perplexity] Matched chart labels", counts);
  }
  const dir = resolve(import.meta.dirname, "../out");
  const path = resolve(dir, films.perplexity + ".lab.html");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path, labPage({ figures }));
  console.log("[perplexity] Wrote " + path);
}
