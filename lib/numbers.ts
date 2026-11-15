/**
 * Number helpers shared by both calculators.
 *
 * Floating point turns 18/20*100 into 90.00000000000001 and a weighted sum that is exactly 91 on paper into
 * 90.99999999999999. Every comparison against a grade boundary goes through `clean()` first, so a score that is 91
 * on paper is graded as 91, and display goes through `floorTo()`, so a figure is never shown higher than it is.
 */

/** Removes floating-point noise below 1e-9 (far smaller than any real mark, credit or grade point). */
export function clean(x: number): number {
  const r = Math.round(x * 1e9) / 1e9;
  return Object.is(r, -0) ? 0 : r;
}

/** Rounds down to `dp` decimals after removing noise. 90.996 -> 90.99, never 91.00. */
export function floorTo(x: number, dp = 2): number {
  const f = 10 ** dp;
  return clean(Math.floor(clean(x) * f + 1e-7) / f);
}

/** Rounds up to `dp` decimals after removing noise. Used for "you need at least" figures. */
export function ceilTo(x: number, dp = 2): number {
  const f = 10 ** dp;
  return clean(Math.ceil(clean(x) * f - 1e-7) / f);
}

/** Formats with exactly `dp` decimals, without rounding up (the value must already be floored or ceiled). */
export function fixed(x: number, dp = 2): string {
  return clean(x).toFixed(dp);
}

/**
 * Parses what a person typed into a number field. Accepts "18", "18.5", ".5", "18." and surrounding spaces.
 * Rejects negatives, exponents, commas and anything else, returning NaN, so bad input is reported, never guessed.
 * Empty input returns null.
 */
export function parseInput(raw: string): number | null {
  const s = raw.trim();
  if (s === '') return null;
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return Number.NaN;
  return Number(s);
}
