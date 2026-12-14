// Raise both sides to the hundredth power so a tie never rounds up to a hit.
export function isHit(c: number, rad: number, hundredths: number) {
  if (!Number.isInteger(c) || c < 2 || c > 1000 || !Number.isSafeInteger(rad) || rad < 2 ||
      !Number.isInteger(hundredths) || hundredths < 100 || hundredths > 150) {
    throw new RangeError("Use a total from 2 to 1000, a radical of at least 2, and 100 to 150 hundredths.");
  }
  return c > rad && BigInt(c) ** 100n > BigInt(rad) ** BigInt(hundredths);
}

export type SumRow = {
  a: number; b: number; c: number;
  rad: number; primes: number[]; maxHundredths: number;
};

export function sumSweep(limit = 128) {
  if (!Number.isInteger(limit) || limit < 2 || limit > 1000) {
    throw new RangeError("Choose a whole number from 2 to 1000.");
  }
  const factors = Array.from({ length: limit + 1 }, (): number[] => []);
  for (let p = 2; p <= limit; p++) {
    if (factors[p]!.length) continue;
    for (let n = p; n <= limit; n += p) factors[n]!.push(p);
  }

  const rows: SumRow[] = [];
  const steps = [101, 110, 120, 130, 140, 150].map(hundredths => ({ hundredths, count: 0 }));
  for (let c = 2; c <= limit; c++) {
    for (let a = 1; 2 * a <= c; a++) {
      const b = c - a;
      if (factors[a]!.some(p => b % p === 0)) continue;
      // Coprime summands make all three lists disjoint.
      const primes = [...factors[a]!, ...factors[b]!, ...factors[c]!].sort((x, y) => x - y);
      const rad = primes.reduce((product, p) => product * p, 1);
      // Only rows with c > rad need any large powers. Store 99 for no hits.
      let maxHundredths = 99;
      while (maxHundredths < 150 && isHit(c, rad, maxHundredths + 1)) maxHundredths++;
      rows.push({ a, b, c, rad, primes, maxHundredths });
      for (const step of steps) {
        if (maxHundredths < step.hundredths) break;
        step.count++;
      }
    }
  }
  return { rows, steps };
}

// A collision on the clock means p divides the gap between two of [0, a, c].
export function primeClock(a: number, c: number, p: number) {
  if (!Number.isInteger(c) || c < 2 || c > 1000 || !Number.isInteger(a) || a < 1 || a >= c) {
    throw new RangeError("Choose positive summands with a total of at most 1000.");
  }
  let x = c, y = a;
  while (y) [x, y] = [y, x % y];
  if (x !== 1) throw new RangeError("Choose summands with no shared prime.");
  if (!Number.isInteger(p) || p < 2 || p > 1000) throw new RangeError("Choose a prime from 2 to 1000.");
  for (let d = 2; d * d <= p; d++) {
    if (p % d === 0) throw new RangeError("Choose a prime from 2 to 1000.");
  }
  const residues = [0, a % p, c % p] as const;
  const pair: [number, number] | null = residues[1] === 0 ? [0, 1] :
    residues[2] === 0 ? [0, 2] : residues[1] === residues[2] ? [1, 2] : null;
  return { residues, pair };
}

export function cutoffSeed() {
  // https://github.com/openai/math/blob/0a7d702ba75db81ba09de7600adeefcd637588c1/lean/ComparatorChallenges/EffectiveABC.lean#L19-L31
  // At delta = 1/100, 1/eta = 100 + 2. This counts decimal digits in the first power of two.
  const exponent = 64000 * (100 + 2);
  return { exponent, digits: Math.floor(exponent * Math.log10(2)) + 1 };
}

// The first and last 36 digits of W. Check against the whole integer in
// the tests so the browser never formats two million digits for one frame.
export function seedPreview() {
  return { first: "648178272845217485903400712594218184", last: "095669900288935746445133941493989376" };
}
