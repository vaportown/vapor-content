// Score a specified token path. The probabilities are conditional on the
// prefix and all earlier pieces. Spaces and punctuation count when supplied.
// Keep this function self-contained so a lesson can reuse it offline.
export function scorePath(tokens: readonly string[], probabilities: readonly number[]) {
  if (!tokens.length || tokens.length !== probabilities.length ||
      Array.from(tokens).some(t => typeof t !== "string" || !t) ||
      Array.from(probabilities).some(p => !Number.isFinite(p) || p <= 0 || p > 1)) {
    throw new RangeError("Supply one probability in (0, 1] for each nonempty token.");
  }
  const bytes = new TextEncoder().encode(tokens.join("")).length;
  const bits = probabilities.map(p => p === 1 ? 0 : -Math.log2(p));
  // Sum in the log domain. A long sequence can underflow if we multiply first.
  const total = bits.reduce((sum, n) => sum + n, 0);
  const loss = total / tokens.length;
  return { tokens: tokens.length, bytes, bits, total, loss, perplexity: 2 ** loss, perByte: total / bytes };
}
