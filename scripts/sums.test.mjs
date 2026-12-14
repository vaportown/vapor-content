import assert from "node:assert/strict";
import test from "node:test";
import { Script } from "node:vm";
import { shtukaPage } from "./shtuka.mjs";
import * as sums from "../src/episodes/absolute-shtuka/sums.ts";

const { sumSweep, isHit, primeClock, cutoffSeed } = sums;

test("the sweep has eight hits at 1.01, one at 1.3, and none at 1.5", () => {
  const { rows, steps } = sumSweep();
  assert.equal(rows.length, 2511);
  assert.deepEqual(steps.map(s => s.hundredths), [101, 110, 120, 130, 140, 150]);
  assert.deepEqual(steps.map(s => s.count), [8, 5, 3, 1, 1, 0]);
  assert.deepEqual(rows.filter(r => r.maxHundredths >= 101).map(r => [r.a, r.b, r.c]), [
    [1, 8, 9], [5, 27, 32], [1, 48, 49], [1, 63, 64],
    [1, 80, 81], [32, 49, 81], [4, 121, 125], [3, 125, 128],
  ]);
  assert.deepEqual(rows.filter(r => r.maxHundredths >= 140), [
    { a: 3, b: 125, c: 128, rad: 30, primes: [2, 3, 5], maxHundredths: 142 },
  ]);
  assert.equal(isHit(8, 4, 149), true);
  assert.equal(isHit(8, 4, 150), false); // 8 = 4^(3/2)
  assert.equal(isHit(2, 2, 100), false);
});

// Factor the whole product by trial division, independent of the sieve.
function distinct(n) {
  const result = [];
  for (let d = 2; d * d <= n; d++) {
    if (n % d) continue;
    result.push(d);
    while (n % d === 0) n /= d;
  }
  if (n > 1) result.push(n);
  return result;
}

test("every coprime pair through 1000 occurs once with the right primes and threshold", () => {
  const { rows, steps } = sumSweep(1000);
  assert.equal(rows.length, 152096);
  assert.deepEqual(steps.map(s => s.count), [29, 14, 8, 3, 1, 0]);
  let i = 0;
  for (let c = 2; c <= 1000; c++) {
    for (let b = c - 1; b >= c / 2; b--) {
      const a = c - b;
      let x = a, y = b;
      while (y) [x, y] = [y, x % y];
      if (x !== 1) continue;
      const primes = distinct(a * b * c);
      const rad = primes.reduce((r, p) => r * p, 1);
      const row = rows[i++];
      assert.deepEqual([row.a, row.b, row.c, row.rad, row.primes], [a, b, c, rad, primes]);
      // Check all 51 slider positions for every film row and every larger candidate.
      if (c > 128 && c <= rad) {
        assert.equal(row.maxHundredths, 99);
        continue;
      }
      const total = BigInt(c) ** 100n;
      let target = BigInt(rad) ** 100n;
      for (let e = 100; e <= 150; e++, target *= BigInt(rad)) {
        assert.equal(row.maxHundredths >= e, total > target);
        assert.equal(isHit(c, rad, e), total > target);
      }
    }
  }
  assert.equal(i, rows.length);
});

test("the clock collisions recover every film row's distinct prime factors", () => {
  assert.deepEqual([2, 3, 5, 7].map(p => primeClock(3, 128, p)), [
    { residues: [0, 1, 0], pair: [0, 2] }, { residues: [0, 0, 2], pair: [0, 1] },
    { residues: [0, 3, 3], pair: [1, 2] }, { residues: [0, 3, 2], pair: null },
  ]);
  const primes = Array.from({ length: 127 }, (_, i) => i + 2).filter(n => distinct(n)[0] === n);
  for (const row of sumSweep().rows) {
    assert.deepEqual(primes.filter(p => primeClock(row.a, row.c, p).pair), row.primes);
  }
});

test("the first power in the Lean cutoff lies between consecutive decimal places", () => {
  const { exponent, digits } = cutoffSeed();
  assert.equal(exponent, 6528000);
  assert.equal(digits, 1965124);
  const power = 1n << BigInt(exponent);
  const lower = 10n ** BigInt(digits - 1);
  assert(lower <= power && power < 10n * lower);
  const all = power.toString();
  assert.deepEqual(sums.seedPreview(), {first:all.slice(0,36), last:all.slice(-36)});
});

test("reject invalid totals, exponents, shared factors, and composite clocks", () => {
  for (const n of [1, 1001, 9.5, NaN, Infinity, "128", null]) {
    assert.throws(() => sumSweep(n), RangeError);
    assert.throws(() => isHit(n, 30, 101), RangeError);
    assert.throws(() => primeClock(1, 128, n), RangeError);
  }
  for (const e of [99, 151, 101.5, NaN, "101"]) assert.throws(() => isHit(128, 30, e), RangeError);
  for (const r of [0, 1, 2.5, NaN, 2 ** 53]) assert.throws(() => isHit(128, r, 101), RangeError);
  for (const args of [[0, 128, 7], [1, 1001, 5], [6, 256, 3], [3, 128, 49], [3, 3, 2]]) {
    assert.throws(() => primeClock(...args), RangeError);
  }
});

test("the companion embeds each calculation, the article links, and the licensed fonts", () => {
  const source = Object.values(sums).map(fn => fn.toString()).join("\n");
  const html = shtukaPage();
  assert(!/@@[A-Z]+@@|<script[^>]*src=|<link |<img /.test(html));
  const data = JSON.parse(html.match(/id="data">(.*?)<\/script>/s)[1]);
  assert(data.licenses.some(s => s.includes("newsreader/OFL.txt")));
  for (const [, key] of html.matchAll(/data-ref="([^"]+)"/g)) {
    assert.equal(new URL(data.references[key][1]).protocol, "https:");
  }
  const script = html.split("<script>")[1].split("</script>")[0];
  new Script(script);
  assert(script.includes(source));
  const offline = new Script(source + "\nJSON.stringify([sumSweep(), primeClock(3,128,5), cutoffSeed()])");
  assert.equal(offline.runInNewContext(), JSON.stringify([sumSweep(), primeClock(3, 128, 5), cutoffSeed()]));
});
