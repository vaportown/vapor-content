// One published observation. Extra coordinates (for example, a score on a
// second axis) travel with the source row. Never interpolate missing months.
export type Observation = readonly [month: string, label: string, value: number, ...extra: unknown[]];
export type Direction = "lower" | "higher";

export function monthNumber(month: string): number {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new RangeError("Expected a year and month, got " + month);
  return Number(month.slice(0,4)) * 12 + Number(month.slice(-2)) - 1;
}

// Resolve the cohort first. A private result or a different benchmark may
// change the answer and belongs in a separate calculation.
export function leader<T extends Observation>(rows: readonly T[], at: string, better: Direction): T {
  const cutoff = monthNumber(at);
  let best: T | undefined;
  for (const row of rows) {
    if (!Number.isFinite(row[2])) throw new RangeError("Missing value for " + row[1]);
    if (monthNumber(row[0]) > cutoff) continue;
    if (!best || (better === "higher" ? row[2] > best[2] : row[2] < best[2]) ||
        (row[2] === best[2] && row[0] < best[0])) best = row;
  }
  if (!best) throw new RangeError("No eligible observation by " + at);
  return best;
}

export function period<T extends Observation>(rows: readonly T[], from: string, to: string, better: Direction) {
  const months = monthNumber(to) - monthNumber(from);
  if (months <= 0) throw new RangeError("Expected two increasing month ends.");
  const start = leader(rows, from, better);
  const end = leader(rows, to, better);
  const change = (end[2] - start[2]) * (better === "higher" ? 1 : -1);
  return { start, end, change, months, perMonth: change / months };
}
