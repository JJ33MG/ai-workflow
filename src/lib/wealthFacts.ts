// One figure of the investment agent: never without its source, its period and the day we read it (sections 3.12 and 25.16).
export interface WFact { value: number | string | boolean | object; unit: string; period: string; publisher: string; url: string; accessed: string; published?: string | null; /** the page itself was opened; otherwise seen in search results */ opened: boolean; kind: "reported" | "estimate" | "forecast"; url2?: string | null; value2?: number | string | boolean | object | null; text?: string | null; /** read by code at the central bank, index maker or exchange itself: needs no second look */ direct?: boolean }

const num = (v: unknown) => (typeof v === "number" ? v : null);
/** Two independent sites saying the same; for figures within 2%. */
export function sure(f: WFact): "two" | "one" | "contradiction" {
  if (f.direct) return "two";
  if (!f.url2) return "one";
  const a = num(f.value), b = num(f.value2);
  return a == null || b == null ? "two" : Math.abs(a - b) <= Math.max(Math.abs(a), Math.abs(b)) * 0.02 + 1e-9 ? "two" : "contradiction";
}
export const ageDays = (f: WFact, now: Date) => (now.getTime() - Date.parse(f.accessed)) / 86_400_000;

/** The figures that decide, which may change, and how long each stays fresh. */
const DAYS: [RegExp, number][] = [[/^market:/, 35], [/^tax:/, 120], [/^broker:/, 120], [/^etf:/, 120]];
const WORTH: [RegExp, number][] = [[/^etf:.*\|ter_pct$/, 3], [/^tax:CZ\|/, 3], [/^tax:(BE|INT)\|/, 2], [/^broker:.*\|(etf_trade|fx_fee|custody|inactivity|protection)/, 2], [/^market:now\|(?!msci_)(?!.*(?:price|level|close_|return_|drawdown|below_peak|market_cap|max_supply|transition_end))/, 2]];
/** Read by code every week (agents/wealthRefresh.ts): never paid for. */
const FREE = /^market:now\|(?:fed\.policy_rate|ecb\.(?:deposit|main)|inflation\.(?:euro_area|czech\.hicp|belgium\.hicp|germany\.hicp)|yield(?:10y\.(?:us|euro_area_aaa)|3m\.us|10y_real\.us|7y)|fx\.eur|unemployment\.us|money\.)/;
export const freshDays = (asset: string) => DAYS.find(([re]) => re.test(asset))?.[1] ?? 180;
export const worth = (asset: string, field: string) => WORTH.find(([re]) => re.test(`${asset}|${field}`))?.[1] ?? 0;
export interface Weak { asset: string; field: string; why: "contradiction" | "one source" | "old" }
/** What to look up next: disagreement first, then one source, then what is too old; a figure tried lately rests. */
export function weakest(facts: Record<string, Record<string, WFact>>, tried: { asset: string; field: string; at: string }[], now: Date): Weak | null {
  const rests = new Set(tried.filter((t) => now.getTime() - Date.parse(t.at) < 45 * 86_400_000).map((t) => `${t.asset}|${t.field}`));
  let best: (Weak & { rank: number }) | null = null;
  for (const [asset, fs] of Object.entries(facts)) for (const [field, f] of Object.entries(fs)) {
    const w = worth(asset, field); if (!w || FREE.test(`${asset}|${field}`) || rests.has(`${asset}|${field}`) || typeof f.value === "object") continue;
    const s = sure(f), old = ageDays(f, now) / freshDays(asset), why = s === "contradiction" ? "contradiction" : old > 1 ? "old" : s === "one" ? "one source" : null;
    if (!why) continue;
    const rank = w * (why === "contradiction" ? 3 : why === "one source" ? 2 : 1 + Math.min(2, old - 1)) ;
    if (!best || rank > best.rank) best = { asset, field, why, rank };
  }
  return best && { asset: best.asset, field: best.field, why: best.why };
}
/** How much of what decides stands on two sources and is fresh. */
export function readyPct(facts: Record<string, Record<string, WFact>>, now: Date) {
  let of = 0, ok = 0, n = 0, good = 0;
  for (const [asset, fs] of Object.entries(facts)) for (const [field, f] of Object.entries(fs)) { const w = worth(asset, field); if (!w || typeof f.value === "object") continue; of += w; n++; if (sure(f) === "two" && ageDays(f, now) <= freshDays(asset)) { ok += w; good++; } }
  return { pct: of ? Math.round((ok / of) * 100) : 0, sure: good, of: n };
}
