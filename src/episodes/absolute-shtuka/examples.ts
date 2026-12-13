export function factors(n: number) {
  const primes = [];
  for (let p = 2; p * p <= n; p++) {
    while (n % p === 0) {
      primes.push(p);
      n /= p;
    }
  }
  if (n > 1) primes.push(n);
  return primes;
}

export function addition(a: number, b: number) {
  const values = [a, b, a + b];
  const groups = values.map(factors);
  const primes = [...new Set(groups.flat())].sort((x, y) => x - y);
  const product = primes.reduce((x, y) => x * y, 1);
  return { values, groups, primes, product };
}

export const original = addition(3, 125);
export const doubled = addition(6, 250);
export const power = 1.01;
export const polynomial = (x: number) => x * x - 1;

export const left = [[2, 3], [1, 4]];
export const right = [[1, 4], [3, 2]];
export const products = left.map(row => right[0]!.map((_, col) =>
  row.reduce((sum, n, k) => sum + n * right[k]![col]!, 0)));
