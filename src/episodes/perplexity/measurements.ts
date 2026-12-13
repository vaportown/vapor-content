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
