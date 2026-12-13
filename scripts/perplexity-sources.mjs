import { deepStrictEqual } from "node:assert";
import { anthropic, claudeIndex, gptIndex, internalAnthropic, internalOpenAI, openAI, otherReleases,
  outsideLine, pairs, privateIndex, sonnets } from "../src/episodes/perplexity/measurements.ts";

// Read the two saved articles as data. A change to the page format or
// membership of a series needs inspection before updating the episode.
export function verifyPoints(pachocki, kaplan) {
  const source = pachocki.replaceAll('\\"', '"');
  const start = source.indexOf('"datasets":{"points":');
  const stop = source.indexOf('],"guides"', start);
  if (start < 0 || stop < 0) throw new Error("Missing OpenAI chart data.");
  const rows = JSON.parse(source.slice(start + '"datasets":{"points":'.length, stop + 1));
  const first = series => rows.filter(row => row.series === series)
    .map(({ month, model, value }) => [month, model, value]);
  deepStrictEqual(first("Released models"), openAI);
  deepStrictEqual(first("Internal model"), internalOpenAI);
  deepStrictEqual(rows.length, openAI.length + internalOpenAI.length);

  const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  const points = [...kaplan.matchAll(/aria-label="([^"]+?) · ([^"]+?): ([0-9.]+) ([A-Za-z]+) (\d{4})"/g)];
  const second = series => points.filter(([, name]) => name === series)
    .map(([, , name, value, month, year]) =>
      [year + "-" + String(1 + months.indexOf(month)).padStart(2, "0"), name, Number(value)]);
  deepStrictEqual(second("Released, lowest loss so far"), anthropic.map(p => p.slice(0, 3)));
  deepStrictEqual(second("Other released models"), otherReleases);
  deepStrictEqual(second("Internal models"), internalAnthropic);
  const series = [
    ["OpenAI: top released models", gptIndex], ["Anthropic: top released models", claudeIndex],
    ["Anthropic: other released models", outsideLine], ["Anthropic: internal models", privateIndex],
  ];
  for (const [name, values] of series) deepStrictEqual(second(name), values);
  const index = claudeIndex.filter(([, name]) => /^3\.[567] Sonnet$/.test(name));
  deepStrictEqual(index, sonnets.map(([date, name, , value]) => [date, name, value]));
  const scatter = [...kaplan.matchAll(/aria-label="[^"]+? · ([^"]+?): ([0-9.]+) ([0-9.]+)"/g)];
  for (const {label, loss, score} of pairs) {
    const entry = scatter.filter(([, name]) => name === label);
    deepStrictEqual(entry.map(([, , y, x]) => [Number(y), Number(x)]), [[score, Number(loss.toFixed(2))]]);
    deepStrictEqual(openAI.filter(([, name]) => name.split(" / ").includes(label)).map(p => p[2]), [loss]);
  }
  return { openAI: rows.length, anthropic: anthropic.length + otherReleases.length + internalAnthropic.length,
    capabilities: series.reduce((n, [, rows]) => n + rows.length, 0), pairs: pairs.length };
}
