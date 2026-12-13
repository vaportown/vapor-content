import { deepStrictEqual } from "node:assert";
import { anthropic, internalAnthropic, internalOpenAI, openAI, otherReleases,
  sonnets } from "../src/episodes/perplexity/measurements.ts";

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
  const index = second("Anthropic: top released models").filter(([, name]) => /^3\.[567] Sonnet$/.test(name));
  deepStrictEqual(index, sonnets.map(([date, name, , value]) => [date, name, value]));
  return { openAI: rows.length, anthropic: anthropic.length + otherReleases.length + internalAnthropic.length,
    capabilities: index.length };
}
