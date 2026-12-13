// Deterministic statistics used by Consumer Pulse. No randomness, no AI.

export function wilson(successes: number, n: number, z = 1.96) {
  if (n === 0) return { p: null as number | null, lo: null as number | null, hi: null as number | null };
  const p = successes / n;
  const d = 1 + (z * z) / n;
  const c = p + (z * z) / (2 * n);
  const m = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return { p, lo: Math.max(0, (c - m) / d), hi: Math.min(1, (c + m) / d) };
}

// Newcombe hybrid score interval for a difference of two proportions (pB - pA).
export function diffCI(xA: number, nA: number, xB: number, nB: number) {
  if (!nA || !nB) return null;
  const a = wilson(xA, nA);
  const b = wilson(xB, nB);
  const d = xB / nB - xA / nA;
  const lo = d - Math.sqrt((xB / nB - (b.lo as number)) ** 2 + ((a.hi as number) - xA / nA) ** 2);
  const hi = d + Math.sqrt(((b.hi as number) - xB / nB) ** 2 + (xA / nA - (a.lo as number)) ** 2);
  return { d, lo, hi };
}

export function median(xs: number[]) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export const MIN_PER_ARM = 30;

export function readout(nA: number, nB: number, ci: { lo: number; hi: number } | null) {
  if (!nA && !nB) return 'No completed responses yet.';
  if (Math.min(nA, nB) < MIN_PER_ARM)
    return `Too early to read: fewer than ${MIN_PER_ARM} completed responses in at least one version (a minimum for reporting, not proof). Treat any gap as directional only.`;
  if (!ci) return 'Not enough data.';
  if (ci.lo > 0) return 'Version B was chosen more often, and the 95% range of the gap stays above zero in this sample. Check the gap is big enough to matter commercially, and remember this is a simulated choice from a convenience sample.';
  if (ci.hi < 0) return 'Version A was chosen more often, and the 95% range of the gap stays below zero in this sample. Check the gap is big enough to matter commercially, and remember this is a simulated choice from a convenience sample.';
  return 'No reliable winner: the 95% range of the gap includes zero. This could be too few shoppers, versions that are too similar, or a genuine tie.';
}
