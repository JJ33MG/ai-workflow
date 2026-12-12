// Synthetic journal samples for the learning trader tests.
import type { Sample } from "../src/lib/copytradePatterns.js";

/** Deterministic noise. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
}
const T0 = Date.UTC(2026, 9, 1);
/** Hyperliquid trades every 2 hours: in good form a trader wins 75% (+4%), else 40% (−1%). `flipAt`: after it, good form loses. */
export function makeSamples(n: number, seed = 1, flipAt = Infinity): Sample[] {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => {
    const openedAt = new Date(T0 + i * 2 * 3600_000);
    const good = r() < 0.4;
    const flipped = i >= flipAt;
    const win = r() < (good && !flipped ? 0.75 : good ? 0.2 : 0.4);
    const ret = win ? 0.04 + r() * 0.02 : -0.03 - r() * 0.02;
    return { ret, openedAt, closedAt: new Date(openedAt.getTime() + 3600_000), trader: `t${i % 7}`, f: { market: "hyperliquid", vorm: good ? "goed" : "gemiddeld", hour: r() < 0.5 ? "nacht" : "middag", side: r() < 0.5 ? "long" : "short" } };
  });
}

