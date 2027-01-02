// Phase 3 (Jarne, 2 Jan): districts. They are compared with each other inside one city; what no district figure says comes
// from the city. Pure: no model scores. Also turns the researchers' files of phases 3 to 13 into facts.
import { type Category, type Confidence, type Country, type Fact, type TextFact, type Verdict, UNREAD, WEIGHTS, CATEGORY_NL, dealModel, factProblem } from "./vastgoed.js";
import type { City, ScoredCity } from "./vastgoedCity.js";
import { type RawFact, type RawText, toFact } from "./vastgoedCityBuild.js";
import { type Market, NORMAL_M2, WORTH_NET, dealIn, marketOf } from "./vastgoedPlan.js";

export const KIND_NL = { premium: "Dure buurt", affordable: "Betaalbaar", undervalued: "Goedkoper dan je zou verwachten", regeneration: "Wordt vernieuwd", emerging: "In opkomst", high_demand: "Veel huurders", oversupply: "Te veel woningen", avoid: "Liever niet" } as const;
export type Kind = keyof typeof KIND_NL;
export interface Area { id: string; city: string; name: string; kind: Kind; facts: Record<string, Fact | null>; texts: Record<string, TextFact> }

const good = (a: Area, k: string) => { const f = a.facts[k]; return f && !factProblem(k, f) ? f : null; };
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const nl = (x: number, d = 1) => x.toLocaleString("nl-BE", { maximumFractionDigits: d });
const INDEX = ["price_m2", "price_flat_sold", "price_flat_2bed"] as const;
const priceOf = (a: Area, k: string) => { const f = good(a, k); return f ? Math.max(f.value, f.value2 ?? f.value) : null; };
/** Against the middle district, on the same kind of price; a kind only three or more districts have says something. */
function indexOf(a: Area, all: Area[]): { index: number; fact: Fact } | null {
  for (const k of INDEX) { const p = priceOf(a, k), list = all.map((x) => priceOf(x, k)).filter((x): x is number => x != null), mid = median(list); if (p != null && mid && list.length >= 3) return { index: p / mid, fact: a.facts[k]! }; }
  return null;
}
const median = (x: number[]) => { const s = [...x].sort((a, b) => a - b), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };

/** Districts mostly have asking prices and cities sold ones: only the relation between districts is used. Rent moves half as much as price (our assumption). */
export function areaMarket(a: Area, all: Area[], m: Market): Market & { rentKnown: boolean; indexPct: number | null } {
  const index = indexOf(a, all)?.index ?? null;
  const price = index == null ? m.price : m.price * index, rf = good(a, "rent_m2_month"), y = good(a, "gross_yield_pct"), low = (f: Fact) => Math.min(f.value, f.value2 ?? f.value);
  // Adverts of one district are few: a rent far above the city counts for at most 15% more, or as much more as its homes cost.
  const most = m.rent * Math.max(1.15, index ?? 1), rent = rf ? Math.min(low(rf), most) : y ? Math.min((price * low(y)) / 1200, most) : m.rent * (1 + ((index ?? 1) - 1) * 0.5);
  return { ...m, id: a.id, name: a.name, price, rent, rentKnown: !!(rf || y), indexPct: index == null ? null : index * 100 };
}

/** What the sort of district adds or takes from the city's own points; only work that is paid for counts as renewal. */
const SHIFT: Partial<Record<Kind, Partial<Record<Category, number>>>> = {
  regeneration: { appreciation: 0.15 }, emerging: { appreciation: 0.1 }, high_demand: { demand: 0.2, exit: 0.1 }, premium: { exit: 0.1, demand: 0.05 }, undervalued: { value: 0.1 }, oversupply: { demand: -0.3, appreciation: -0.15, exit: -0.2 }, avoid: { demand: -0.3, risk: -0.4, exit: -0.3 },
};
export interface ScoredArea { id: string; city: string; name: string; kind: Kind; score: number | null; confidence: Confidence; verdict: Verdict; netAfterTaxPct: number | null; indexPct: number | null; rentKnown: boolean; parts: { id: Category; name: string; weight: number; points: number; why: string }[] }
export function scoreArea(a: Area, all: Area[], city: City, land: Country, from: ScoredCity): ScoredArea {
  const m = marketOf(city, land), x = m && areaMarket(a, all, m), base = { id: a.id, city: a.city, name: a.name, kind: a.kind, parts: [] as ScoredArea["parts"] };
  if (!m || !x || x.indexPct == null || from.score == null) return { ...base, score: null, confidence: "Insufficient", verdict: "Requires further research", netAfterTaxPct: null, indexPct: x?.indexPct ?? null, rentKnown: x?.rentKnown ?? false };
  const net = dealModel(dealIn(x, NORMAL_M2 * x.price)).netYieldPct * (1 - x.rentTaxPct / 100), shift = SHIFT[a.kind] ?? {};
  const parts = (Object.keys(WEIGHTS) as Category[]).map((id) => {
    const weight = WEIGHTS[id], c = from.categories.find((k) => k.id === id)!, own = c.points == null ? 0.5 : c.points / weight, s = shift[id] ?? 0;
    const [got, why] = id === "rent" ? [(net - 0.5) / 4, `naar schatting ${nl(net)}% na belasting${x.rentKnown ? "" : "; huur geschat uit de stad"}`]
      : id === "value" ? [(150 - x.indexPct!) / 90 + s, `prijs ${nl(x.indexPct!, 0)} tegenover 100 voor de middelste wijk`]
      : [own + s, s ? `zoals de stad, ${s > 0 ? "iets beter" : "slechter"}: ${KIND_NL[a.kind].toLowerCase()}` : "zoals de stad"];
    return { id, name: CATEGORY_NL[id], weight, points: clamp(got as number) * weight, why: why as string };
  });
  const score = parts.reduce((n, p) => n + p.points, 0), p = indexOf(a, all)!.fact, read = !p.note?.includes(UNREAD);
  const confidence: Confidence = x.rentKnown && p.url2 && from.confidence !== "Low" ? (read ? "High" : "Medium") : "Low";
  const verdict: Verdict = a.kind === "avoid" ? "Reject" : confidence === "Low" ? "Requires further research" : score >= 58 && net >= WORTH_NET ? "Potential investment candidate" : score >= 48 ? "Requires further research" : "Reject";
  return { ...base, score, confidence, verdict, netAfterTaxPct: net, indexPct: x.indexPct, rentKnown: x.rentKnown, parts };
}
export function rankAreas(all: Area[], city: City, land: Country, from: ScoredCity) {
  const s = all.map((a) => scoreArea(a, all, city, land, from)).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  return { ranked: s.filter((x) => x.kind !== "avoid" && x.score != null), avoid: s.filter((x) => x.kind === "avoid"), unknown: s.filter((x) => x.kind !== "avoid" && x.score == null) };
}

// ---------- from files to facts ----------
/** Euro reference rates of the European Central Bank, 31 December 2026: one euro in that currency. */
export const RATES: Record<string, number> = { EUR: 1, GBP: 0.833, PLN: 4.4463, RON: 5.349, USD: 1.0585 };
type Mixed = Record<string, RawFact | RawText | null>;
export interface RawArea { name: string; kind: Kind; why?: RawText | null; facts?: Record<string, RawFact | null>; texts?: Record<string, RawText | null> }
export interface RawCity3 { id: string; researched: string; areas: RawArea[]; rent?: Mixed; timing?: Mixed; outlook?: Mixed; gaps: string[] }
export interface RawCheck3 { id: string; researched: string; areas?: Record<string, Record<string, RawFact | null>>; rent?: Record<string, RawFact | null>; gaps?: string[] }
const isText = (x: RawFact | RawText): x is RawText => typeof (x as RawText).text === "string";
const site = (u?: string | null) => { try { return new URL(u ?? "").hostname.replace(/^www\./, ""); } catch { return ""; } };
export const textOf = (t: RawText): TextFact => ({ text: (t.nl || t.text)!, url: t.url || null, url2: t.url2 ?? null, publisher: t.publisher ?? null, asOf: t.asOf ?? null });
/** Kind of money in the unit when the file forgot to say it. */
const withCurrency = (r: RawFact): RawFact => (r.currency ? r : { ...r, currency: /\b(PLN|GBP|RON)\b/.exec(r.unit ?? "")?.[1] ?? null });
export function factsOf(list: Mixed, other: Record<string, RawFact | null> | undefined, when: string, rates: Record<string, number>, where: string, dropped: string[]) {
  const facts: Record<string, Fact> = {}, texts: Record<string, TextFact> = {};
  for (const [k, v] of Object.entries(list)) if (v && isText(v) && v.text) texts[k] = textOf(v);
  for (const k of new Set([...Object.keys(list), ...Object.keys(other ?? {})])) {
    const v = list[k], a = v && !isText(v) ? toFact(k, withCurrency(v as RawFact), when, rates) : {}, b = other?.[k] ? toFact(k, withCurrency(other[k]!), when, rates) : {};
    for (const x of [a, b]) if (x.why) dropped.push(`${where}.${k}: ${x.why}`);
    const one = a.fact ?? b.fact;
    if (!one) continue;
    facts[k] = a.fact && b.fact && site(a.fact.url) !== site(b.fact.url) && a.fact.value2 == null ? { ...one, url2: b.fact.url, value2: b.fact.value } : one;
  }
  return { facts, texts };
}
const place = (id: string) => id.replace("-", ":"), plain = (name: string) => name.replace(/\s*\((?=[^)]*(old|centre|city|town|\bof\b|\band\b))[^)]*\)/i, "").trim();
export const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
export interface Phase3 { areas: Area[]; cities: Record<string, { facts: Record<string, Fact>; texts: Record<string, TextFact> }>; gaps: Record<string, string[]>; dropped: string[] }
export function buildPhase3(raw: RawCity3[], checks: RawCheck3[], rates: Record<string, number>): Phase3 {
  const out: Phase3 = { areas: [], cities: {}, gaps: {}, dropped: [] };
  for (const r of raw) {
    const id = place(r.id), c = checks.find((x) => x.id === r.id);
    for (const a of r.areas) {
      if (!(a.kind in KIND_NL)) { out.dropped.push(`${r.id}/${a.name}: onbekende soort ${a.kind}`); continue; }
      const { facts, texts } = factsOf({ ...a.facts, ...a.texts } as Mixed, c?.areas?.[a.name], r.researched, rates, `${r.id}/${a.name}`, out.dropped), name = plain(a.name);
      out.areas.push({ id: `${id}/${slug(name)}`, city: id, name, kind: a.kind, facts, texts: { ...(a.why?.text ? { why: textOf(a.why) } : {}), ...texts } });
    }
    const all = factsOf({ ...r.rent, ...r.timing, ...r.outlook }, c?.rent, r.researched, rates, r.id, out.dropped);
    out.cities[id] = all; out.gaps[id] = [...r.gaps, ...(c?.gaps ?? [])];
  }
  return out;
}
