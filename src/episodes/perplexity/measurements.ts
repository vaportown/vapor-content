import { period } from "../../engine/observations.ts";
import { scorePath } from "../../engine/prediction.ts";

// Use each author's own chart labels and month convention. The private
// evaluations have no common y axis. See the sources and scope in sources.json.
export type Point = readonly [month: string, model: string, loss: number, aeci?: number];
export const openAI: readonly Point[] = [
  ["2022-03", "GPT-3.5", .986],
  ["2023-03", "GPT-4", .913],
  ["2023-11", "GPT-4 Turbo", .909],
  ["2024-05", "GPT-4o / o1", .904],
  ["2025-02", "GPT-4.5", .876],
  ["2025-04", "GPT-4.1 / o3", .902],
  ["2025-08", "GPT-5 / 5.1", .893],
  ["2025-12", "GPT-5.2", .888],
  ["2026-02", "GPT-5.3-Codex / 5.4", .871],
  ["2026-04", "GPT-5.5", .848],
  ["2026-07", "GPT-5.6 Sol", .828],
  ["2026-09", "GPT-6 Astra", .783],
  ["2026-11", "GPT-6.2 Astra", .761],
];

// Use the series labelled "Released, lowest loss so far" in Kaplan Fig. 1.
// The three AECI readings are the point labels from Fig. 2.
export const anthropic: readonly Point[] = [
  ["2023-03", "Claude 1", .313],
  ["2023-07", "Claude 2", .308],
  ["2024-02", "Claude 3 Opus", .295],
  ["2024-06", "3.5 Sonnet", .279, 130.0],
  ["2024-10", "3.6 Sonnet", .279, 132.9],
  ["2025-02", "3.7 Sonnet", .279, 140.5],
  ["2025-05", "Opus 4", .269],
  ["2025-07", "Opus 4.1", .269],
  ["2025-11", "Opus 4.5", .264],
  ["2026-01", "Opus 4.6", .264],
  ["2026-04", "Mythos Preview", .250],
  ["2026-06", "Fable 5", .250],
  ["2026-08", "Fable 5.1", .248],
  ["2026-09", "Opus 5.5", .243],
  ["2026-09", "Fable 5.2", .237],
];
export const sonnets = anthropic.filter(point => point[3] !== undefined);

// The companion can also show the other series in the original figures.
// An internal checkpoint is never a step in the released-model frontier.
export const otherReleases: readonly Point[] = [
  ["2025-09", "Sonnet 4.5", .270],
  ["2026-04", "Opus 4.7", .259],
  ["2026-05", "Opus 4.8", .258],
  ["2026-07", "Opus 5", .255],
];
export const internalOpenAI: readonly Point[] = [
  ["2026-11", "Internal model", .732],
];
export const internalAnthropic: readonly Point[] = [
  ["2026-08", "Internal model Aug 2026", .238],
  ["2026-09", "Internal model Sep 2026", .231],
  ["2026-11", "Internal model Nov 2026", .225],
];

// Kaplan, Figure 2. The time series for tasks is separate from Figure 1.
// For example, GPT-4 has a June label here and a March label in the loss plot.
export const gptIndex: readonly Point[] = [
  ["2023-06", "GPT-4", 120.2],
  ["2023-11", "GPT-4 Turbo", 123.3],
  ["2024-05", "GPT-4o", 127.3],
  ["2024-09", "o1-preview", 134.4],
  ["2024-12", "o1", 142.5],
  ["2025-04", "o3", 148.8],
  ["2025-08", "GPT-5", 151.6],
  ["2025-12", "GPT-5.2", 156.4],
  ["2026-03", "GPT-5.4", 160.2],
  ["2026-04", "GPT-5.5", 162.6],
  ["2026-07", "GPT-5.6 Sol", 165.8],
  ["2026-09", "GPT-6 Astra", 173.6],
  ["2026-11", "GPT-6.2 Astra", 176.4],
];
export const claudeIndex: readonly Point[] = [
  ["2023-07", "Claude 2", 117.0],
  ["2024-02", "Claude 3 Opus", 124.2],
  ["2024-06", "3.5 Sonnet", 130.0],
  ["2024-10", "3.6 Sonnet", 132.9],
  ["2025-02", "3.7 Sonnet", 140.5],
  ["2025-05", "Opus 4", 143.5],
  ["2025-09", "Sonnet 4.5", 148.0],
  ["2025-11", "Opus 4.5", 151.8],
  ["2026-01", "Opus 4.6", 157.6],
  ["2026-04", "Opus 4.7", 161.1],
  ["2026-05", "Opus 4.8", 164.4],
  ["2026-06", "Fable 5", 169.9],
  ["2026-07", "Opus 5", 170.7],
  ["2026-08", "Fable 5.1", 174.6],
  ["2026-09", "Opus 5.5", 177.4],
  ["2026-09", "Fable 5.2", 179.4],
];
export const outsideLine: readonly Point[] = [
  ["2025-07", "Opus 4.1 (no thinking)", 139.4],
  ["2026-04", "Mythos Preview", 168.0],
];
export const privateIndex: readonly Point[] = [
  ["2026-08", "Internal model Aug 2026", 175.8],
  ["2026-09", "Internal model Sep 2026", 181.8],
  ["2026-11", "Internal model Nov 2026", 186.3],
];

// Every interval is a pair of month-end snapshots, including months with
// no release. The endpoint of a line is not necessarily the last new low.
export function windowReading(from: string, to: string, includeOther: boolean) {
  const index = includeOther ? [...claudeIndex, ...outsideLine] : claudeIndex;
  return {
    from, to, includeOther,
    openAI: { loss: period(openAI, from, to, "lower"), index: period(gptIndex, from, to, "higher") },
    anthropic: { loss: period([...anthropic, ...otherReleases], from, to, "lower"),
      index: period(index, from, to, "higher") },
  };
}
export const solid = windowReading("2026-04", "2026-09", false);
export const preview = windowReading("2026-04", "2026-09", true);
export const before = windowReading("2024-11", "2025-11", true);
export const after = windowReading("2025-11", "2026-11", true);

// Kaplan Figure 3 adds a score that doesn't appear on Figure 2's lines.
// Use OpenAI's three places on the horizontal axis. A point on the drawing
// is not a claim that two runs used the same weights.
export const pairs = [
  { label: "GPT-4o", loss: .904, score: 127.3 },
  { label: "o1", loss: .904, score: 142.5 },
  { label: "GPT-4.5", loss: .876, score: 136.8 },
  { label: "o3", loss: .902, score: 148.8 },
] as const;
export const proposedLimit = .890; // A hypothetical rule for the demonstration.

// December 13, 2026 snapshots. Epoch's independent ECI and the weighted
// tasks in Artificial Analysis are two distinct evaluations.
export const comparison = [
  { name: "Fable 5.2", release: "2026-11-09", epoch: 172, rebuild: 99, strategy: 15,
    output: 109, tokens: 274000, minutes: 41.9, setting: "Max, Default Fallback" },
  { name: "GPT-6.2 Astra", release: "2026-11-17", epoch: 171, rebuild: 68, strategy: 41,
    output: 40, tokens: 41000, minutes: 17.1, setting: "Max" },
] as const;
export const releaseDays = (Date.parse(comparison[1].release) - Date.parse(comparison[0].release)) / 86400000;

// The lab keeps the optional exercise separate from the observed numbers.
export const pieces = ["sun", "light"];
export const odds = [2, 8];
export const target = pieces.join("");
export const split = scorePath(pieces, odds.map(n => 1 / n));
export const whole = scorePath([target], [2 ** -split.total]);

// Time within each panel is proportional to calendar months. Draw a step
// only on a new low. The dots keep the non-record releases visible.
export function lossTrack(points: readonly Point[]) {
  const month = (s: string) => Number(s.slice(0, 4)) * 12 + Number(s.slice(5, 7));
  const first = month(points[0]![0]);
  const last = month(points.at(-1)![0]);
  const hi = Math.max(...points.map(p => p[2]));
  const lo = Math.min(...points.map(p => p[2]));
  let best = hi;
  return points.map(([date, model, loss]) => {
    best = Math.min(loss, best);
    return {
      date, model, loss, best, x: (month(date) - first) / Math.max(1, last - first),
      y: hi === lo ? .5 : (hi - loss) / (hi - lo),
      recordY: hi === lo ? .5 : (hi - best) / (hi - lo),
    };
  });
}
