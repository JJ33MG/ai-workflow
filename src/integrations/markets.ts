// Prices and company figures for the investment agent: Yahoo's chart (prices, dividends, splits) and the SEC's companyfacts (what
// companies filed themselves). Read-only, no account, no key. Nothing about the investor is ever sent.
import { inflateSync } from "node:zlib";
const UA = "Mozilla/5.0 (compatible; InvestmentResearch/1.0)";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function json(url: string, get: typeof fetch, pauseMs = 1500): Promise<unknown> {
  for (let n = 1; ; n++) {
    const r = await get(url, { headers: { "user-agent": UA, accept: "application/json", "accept-language": "en" }, signal: AbortSignal.timeout(45_000) }).catch((e: Error) => e);
    if (!(r instanceof Error) && r.ok) return r.json();
    const why = r instanceof Error ? r.message : `HTTP ${r.status}`;
    if (n === 3 || (!(r instanceof Error) && (r.status === 404 || r.status === 403))) throw new Error(why);
    await sleep(n * pauseMs);
  }
}

export interface Price { value: number; currency: string; at: string }
export interface Chart { symbol: string; name: string; price: Price; prevClose: number | null; days: { t: number; close: number; adj: number }[]; splits: { t: number; ratio: number }[]; dividends: { t: number; amount: number }[]; high52: number | null; low52: number | null }
export function parseChart(raw: unknown): Chart {
  const x = (raw as { chart?: { result?: Record<string, any>[]; error?: { description?: string } } }).chart, r = x?.result?.[0];
  if (!r?.meta || !(r.meta.regularMarketPrice > 0)) throw new Error(x?.error?.description ?? "geen koers");
  const close: (number | null)[] = r.indicators?.quote?.[0]?.close ?? [], adj: (number | null)[] = r.indicators?.adjclose?.[0]?.adjclose ?? close;
  // London quotes in pence ("GBp"): a price that is a hundred times too high is the kind of mistake nobody sees.
  const k = r.meta.currency === "GBp" ? 0.01 : 1;
  return { symbol: r.meta.symbol, name: r.meta.longName ?? r.meta.shortName ?? r.meta.symbol, price: { value: r.meta.regularMarketPrice * k, currency: k === 1 ? r.meta.currency : "GBP", at: new Date(r.meta.regularMarketTime * 1000).toISOString() },
    prevClose: null, high52: r.meta.fiftyTwoWeekHigh ? r.meta.fiftyTwoWeekHigh * k : null, low52: r.meta.fiftyTwoWeekLow ? r.meta.fiftyTwoWeekLow * k : null,
    days: ((r.timestamp ?? []) as number[]).flatMap((t, i) => (close[i]! > 0 && adj[i]! > 0 ? [{ t, close: close[i]! * k, adj: adj[i]! * k }] : [])),
    splits: Object.values((r.events?.splits ?? {}) as Record<string, { date: number; numerator: number; denominator: number }>).map((s) => ({ t: s.date, ratio: s.numerator / s.denominator })),
    dividends: Object.values((r.events?.dividends ?? {}) as Record<string, { date: number; amount: number }>).map((d) => ({ t: d.date, amount: d.amount * k })) };
}
export async function chart(symbol: string, o: { interval?: "1d" | "1mo"; range?: string } = {}, get: typeof fetch = fetch, pauseMs?: number): Promise<Chart> {
  const span = o.range ? `range=${o.range}` : `period1=0&period2=${Math.floor(Date.now() / 1000)}`;
  return parseChart(await json(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?${span}&interval=${o.interval ?? "1d"}&events=div%2Csplit`, get, pauseMs));
}
/** Month -> last close with dividends put back. Yahoo stamps a month at its first midnight in the exchange's own summer or winter time, so two days are added before reading the month. */
export function monthly(c: Chart, now = new Date()): Record<string, number> {
  const out: Record<string, number> = {}, running = now.toISOString().slice(0, 7);
  for (const d of c.days) { const m = new Date((d.t + 2 * 86_400) * 1000).toISOString().slice(0, 7); if (m < running) out[m] = d.adj; }
  return out;
}
/** The same from daily bars: for contracts Yahoo leaves out every month that starts on a Sunday. */
export function monthEnds(c: Chart, now = new Date()): Record<string, number> { const out: Record<string, number> = {}, running = now.toISOString().slice(0, 7); for (const d of c.days) { const m = new Date(d.t * 1000).toISOString().slice(0, 7); if (m < running) out[m] = d.adj; } return out; }
/** The same series in euro; `perEur` is how much of the currency one euro buys. */
export const inEuro = (s: Record<string, number>, perEur: Record<string, number>) => Object.fromEntries(Object.entries(s).flatMap(([m, v]) => (perEur[m] > 0 ? [[m, v / perEur[m]]] : [])));

export const companyFacts = (cik: number, get: typeof fetch = fetch, pauseMs?: number) => json(`https://data.sec.gov/api/xbrl/companyfacts/CIK${String(cik).padStart(10, "0")}.json`, get, pauseMs);

// ---------- official figures, read straight from who makes them (weekly, free) ----------
const page = async (url: string, get: typeof fetch) => { const r = await get(url, { headers: { "user-agent": UA, "accept-language": "en" }, signal: AbortSignal.timeout(45_000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r; };
export interface Obs { period: string; value: number }
/** One series in CSV: the two columns are found by name (ECB) or by place (FRED). An empty cell is no figure. */
export function parseSeries(csv: string): Obs[] {
  const [head, ...rows] = csv.trim().split(/\r?\n/).map((l) => l.split(",")), p = Math.max(0, head.indexOf("TIME_PERIOD")), v = head.indexOf("OBS_VALUE") >= 0 ? head.indexOf("OBS_VALUE") : 1;
  return rows.flatMap((r) => (r[v]?.trim() && r[v] !== "." && Number.isFinite(Number(r[v])) ? [{ period: r[p], value: Number(r[v]) }] : []));
}
export const ecbUrl = (key: string) => `https://data-api.ecb.europa.eu/service/data/${key}?lastNObservations=1&format=csvdata&detail=dataonly`;
export const fredUrl = (id: string, from: string) => `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${from}`;
export async function series(url: string, get: typeof fetch = fetch): Promise<Obs> { const o = parseSeries(await (await page(url, get)).text()).at(-1); if (!o) throw new Error("geen cijfer"); return o; }

/** The lines of text in a PDF made by a fact-sheet generator: each font brings its own table from drawn shape to letter. */
export function pdfLines(b: Buffer): string[] {
  const s = b.toString("latin1"), at = new Map<number, number>(); for (const m of s.matchAll(/(?:^|[\r\n])(\d+) 0 obj\b/g)) at.set(+m[1], m.index + m[0].length);
  const head = (n: number) => { const a = at.get(n); if (a == null) return ""; const ends = [s.indexOf("endobj", a), s.indexOf("stream", a)].filter((x) => x >= 0); return ends.length ? s.slice(a, Math.min(...ends)) : ""; };
  const stream = (n: number) => { const h = head(n), a = (at.get(n) ?? 0) + h.length; if (s.slice(a, a + 6) !== "stream") return ""; const from = a + 6 + (s[a + 6] === "\r" ? 2 : 1), to = s.indexOf("endstream", from); try { return /FlateDecode/.test(h) ? inflateSync(b.subarray(from, to)).toString("latin1") : s.slice(from, to); } catch { return ""; } };
  const hex = (x: string) => String.fromCharCode(...(x.match(/.{4}/g) ?? []).map((y) => parseInt(y, 16))), fonts = new Map<string, Record<number, string>>();
  for (const n of at.keys()) for (const m of head(n).matchAll(/\/(F\d+) (\d+) 0 R/g)) {
    const t = /\/ToUnicode (\d+) 0 R/.exec(head(+m[2])); if (!t || fonts.has(m[1])) continue;
    const map: Record<number, string> = {}, c = stream(+t[1]);
    for (const r of c.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) for (const x of r[1].matchAll(/<(\w+)>\s*<(\w+)>/g)) map[parseInt(x[1], 16)] = hex(x[2]);
    for (const r of c.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) for (const x of r[1].matchAll(/<(\w+)>\s*<(\w+)>\s*(?:<(\w+)>|\[([^\]]*)\])/g)) { const lo = parseInt(x[1], 16); if (x[3]) for (let i = lo; i <= parseInt(x[2], 16); i++) map[i] = String.fromCharCode(parseInt(x[3], 16) + i - lo); else [...x[4].matchAll(/<(\w+)>/g)].forEach((y, j) => { map[lo + j] = hex(y[1]); }); }
    fonts.set(m[1], map);
  }
  const out: string[] = [];
  for (const n of at.keys()) { if (/FontFile|Length1|\/Image/.test(head(n))) continue; const d = stream(n); if (!/\bT[jJ]\b/.test(d)) continue;
    for (const t of d.matchAll(/BT([\s\S]*?)ET/g)) { let f: Record<number, string> = {}, line = ""; for (const x of t[1].matchAll(/\/(F\d+) [\d.]+ Tf|<([0-9A-Fa-f]+)>/g)) if (x[1]) f = fonts.get(x[1]) ?? {}; else line += (x[2].match(/.{4}/g) ?? []).map((h) => f[parseInt(h, 16)] ?? "").join(""); if (line.trim()) out.push(line.trim()); } }
  return out;
}
export interface MsciRow { name: string; asOf: string; figures: Record<string, number> }
const COL: [RegExp, string][] = [[/^1 Yr$/, "ret_1y"], [/^YTD$/, "ret_ytd"], [/^3 Yr$/, "ret_3y_ann"], [/^5 Yr$/, "ret_5y_ann"], [/^10 Yr$/, "ret_10y_ann"]], BASE = ["div_yield", "trailing_pe", "forward_pe", "price_to_book"], MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
/** Returns and valuation of every index on an MSCI fact sheet. The number of columns must fit exactly; otherwise it says nothing. */
export function parseMsci(lines: string[]): MsciRow[] {
  const p = lines.findIndex((l) => /^INDEX PERFORMANCE/.test(l)), f = lines.findIndex((l, i) => i > p && /^FUNDAMENTALS/.test(l)), end = lines.findIndex((l, i) => i > f && /^INDEX RISK/.test(l)); if (p < 0 || f < 0 || end < 0) throw new Error("onbekend factsheet");
  const date = /\((\w{3}) (\d{1,2}), (\d{4})\)/.exec(lines[f]); if (!date) throw new Error("geen datum op het factsheet");
  const asOf = `${date[3]}-${String(MON.indexOf(date[1].toUpperCase()) + 1).padStart(2, "0")}-${date[2].padStart(2, "0")}`, val = (x: string) => (/^-?[\d,]*\.?\d+$/.test(x) ? Number(x.replace(/,/g, "")) : /^(na|n\/a|-)$/i.test(x) ? null : undefined);
  const perf = lines.slice(p + 1, f), first = perf.findIndex((l) => /^MSCI /.test(l)), cols = perf.slice(0, first).filter((l) => /^(\d+ (Mo|Yr)|YTD|Since.*)$/.test(l));
  const names: string[] = [], rows: (number | null)[][] = []; for (const l of perf.slice(first)) { const v = val(l); if (v === undefined) { names.push(l); rows.push([]); } else rows.at(-1)?.push(v); }
  const base = lines.slice(f + 1, end).map(val).filter((v) => v !== undefined) as (number | null)[], heads = lines.slice(f + 1, end).filter((l) => /^(Div Yld|P\/E|P\/E Fwd|P\/BV)/.test(l)).length;
  if (heads !== 4 || base.length !== names.length * 4 || rows.some((r) => r.length !== cols.length)) throw new Error("het factsheet is anders opgebouwd");
  return names.map((name, i) => ({ name, asOf, figures: Object.fromEntries([...cols.flatMap((c, k) => { const id = COL.find(([re]) => re.test(c))?.[1]; return id && rows[i][k] != null ? [[id, rows[i][k]!]] : []; }), ...BASE.flatMap((id, k) => (base[i * 4 + k] != null ? [[id, base[i * 4 + k]!]] : []))]) }));
}
export const msci = async (url: string, get: typeof fetch = fetch) => parseMsci(pdfLines(Buffer.from(await (await page(url, get)).arrayBuffer())));

/** What a fund's page shows: cost, size, holdings. Only what is really there. */
export function parseFundPage(html: string): { asOf: string; figures: Record<string, number | boolean | { name: string; weight_pct: number }[]> } {
  const clean = (x: string) => x.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim(), all = (id: string) => [...html.matchAll(new RegExp(`data-testid="${id}"[^>]*>([\\s\\S]*?)</(?:span|a|td|div)>`, "g"))].map((m) => clean(m[1])), one = (id: string) => all(id)[0] ?? "";
  const n = (x: string) => { const m = /-?\d[\d,]*(?:\.\d+)?/.exec(x); return m ? Number(m[0].replace(/,/g, "")) : null; }, pair = (a: string, b: string) => { const k = all(a), v = all(b).map(n); return k.length && k.length === v.length && v.every((x) => x != null) ? k.map((name, i) => ({ name, weight_pct: v[i]! })) : null; };
  const date = /(\d{2})\/(\d{2})\/(\d{4})/.exec(one("tl_etf-holdings_reference-date")), figures: Record<string, number | boolean | { name: string; weight_pct: number }[]> = {}, put = (k: string, v: number | boolean | { name: string; weight_pct: number }[] | null) => { if (v != null) figures[k] = v; };
  put("ter_pct", n(one("tl_etf-basics_value_ter"))); put("holdings", n(one("tl_etf-holdings_top-holdings_count"))); put("top10_weight_pct", n(one("tl_etf-holdings_top-holdings_weight")));
  const size = /EUR\s*([\d,]+)\s*m/.exec(clean(html.slice(html.indexOf('data-testid="etf-basics_label_fund-size"')).slice(0, 900))); put("aum_eur_m", size ? n(size[1]) : null);
  put("top10", pair("tl_etf-holdings_top-holdings_link_name", "tl_etf-holdings_top-holdings_value_percentage")); put("countries", pair("tl_etf-holdings_countries_value_name", "tl_etf-holdings_countries_value_percentage")); put("sectors", pair("tl_etf-holdings_sectors_value_name", "tl_etf-holdings_sectors_value_percentage"));
  return { asOf: date ? `${date[3]}-${date[2]}-${date[1]}` : "", figures };
}
export const fundPage = async (isin: string, get: typeof fetch = fetch) => parseFundPage(await (await page(`https://www.justetf.com/en/etf-profile.html?isin=${isin}`, get)).text());
