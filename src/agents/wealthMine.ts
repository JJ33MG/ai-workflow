// His own side of the investment agent: what he owns, this month's plan, the private page of a report, what he follows. All of it stays
// in the database and on his page: never in a log, a message, a task or a prompt.
import { db, getSetting, updateSetting } from "../db.js";
import { type Quotes, type StockRow, stockLabel } from "../lib/wealthIdeas.js";
import { type Kind, project, stress } from "../lib/wealthMath.js";
import { type MonthPlan, type Net, afterTax, brokerCosts, deploy, incomeOf, incomeTable, monthPlan } from "../lib/wealthPlan.js";
import { type History, SLEEVES, SLEEVE_OF, concentration, expectedOf, seeThrough } from "../lib/wealthMixes.js";
import { type Position, type PriceNow, type Result, type Trade, currencies, improvements, judge, positionsOf, readTrade, resultOf } from "../lib/wealthOwn.js";
import { type Investor, ProfileError, advise, drift, monthlyBuys } from "../lib/wealthProfile.js";
import type { Fund } from "../lib/wealthScore.js";
import type { WFact } from "../lib/wealthFacts.js";
import { UNIVERSE } from "../lib/wealthUniverse.js";
import { type CommitteeView, COINS_KEY, type Held, PRICES_KEY, PROFILE_KEY, fundsOf, historyNow, holdingsOf, lastScan, research, wealthFacts } from "./wealth.js";

type AllFacts = Record<string, Record<string, WFact>>;
const COIN: Record<string, { name: string; kind: Kind; symbol: string }> = { "coin:BTC": { name: "Bitcoin", kind: "btc", symbol: "BTC-USD" }, "coin:ETH": { name: "Ether", kind: "eth", symbol: "ETH-USD" } };
/** Which kind a fund counts as in his mix. */
export function kindOfFund(category: string): Kind { return /^Precious/.test(category) ? "gold" : /^Crypto/.test(category) ? "btc" : /^Money/.test(category) ? "cash" : /Inflation/.test(category) ? "linkers" : /^Bonds.*Corporate/.test(category) ? "corp" : /^Bonds.*Government/.test(category) ? "govt" : /^Bonds/.test(category) ? "bonds" : /^Real Estate/.test(category) ? "reit" : /Emerging/.test(category) ? "em" : /Small Cap/.test(category) ? "small" : /Technology/.test(category) ? "tech" : /Dividend|Health/.test(category) ? "defensive" : "world"; }
/** Everything that gets a price from us. We never send another name of his to an outside site. */
export function knownAssets(rows: { symbol: string; name: string }[] = []): Map<string, { name: string; kind: Kind; symbol: string }> {
  const names = new Map(rows.map((r) => [r.symbol, r.name]));
  return new Map<string, { name: string; kind: Kind; symbol: string }>([...research().r.funds.map((f) => [`etf:${f.isin}`, { name: f.name, kind: f.ticker === "SXRV" ? "tech" : kindOfFund(f.category), symbol: `${f.ticker}.DE` }] as [string, { name: string; kind: Kind; symbol: string }]), ...Object.entries(COIN), ...UNIVERSE.map((u) => [`stock:${u.symbol}`, { name: names.get(u.symbol) ?? u.symbol, kind: "stocks", symbol: u.symbol }] as [string, { name: string; kind: Kind; symbol: string }])]);
}
function priceIn(q: Quotes | null, symbol: string | undefined): PriceNow | null {
  const x = symbol ? q?.list[symbol] : undefined, usd = q?.list["EURUSD=X"]?.value; if (!x) return null;
  const eur = x.currency === "EUR" ? x.value : x.currency === "USD" && usd ? x.value / usd : null; return eur == null ? null : { eur, at: x.at, splits: x.splits };
}
export const tradesNow = async (): Promise<Trade[]> => (await db.wealthTrade.findMany({ orderBy: [{ date: "asc" }, { createdAt: "asc" }] })) as unknown as Trade[];
export async function positionsNow(trades?: Trade[]): Promise<Position[]> {
  const [l, q, c] = await Promise.all([trades ?? tradesNow(), getSetting<Quotes>(PRICES_KEY), getSetting<{ at: string; holdings: { asset: string; valueEur: number }[] }>(COINS_KEY)]), known = knownAssets();
  return positionsOf(l, (a) => priceIn(q ?? null, known.get(a)?.symbol), new Map((c?.holdings ?? []).map((h) => [`coin:${h.asset}`, { valueEur: h.valueEur, at: c!.at }])));
}
export async function addTrade(b: Record<string, unknown>, now = new Date()) {
  const t = readTrade(b, knownAssets((await lastScan())?.rows), now);
  await positionsNow([...(await tradesNow()), { ...t, id: "new" }]); // refuses a sale of more than he had
  await db.wealthTrade.create({ data: t }); return { ok: true };
}
export async function dropTrade(id: string) { const l = await tradesNow(); if (!l.some((t) => t.id === id)) throw new ProfileError("Deze regel bestaat niet meer"); await positionsNow(l.filter((t) => t.id !== id)); await db.wealthTrade.delete({ where: { id } }); return { ok: true }; }

// ---------- what he follows (18) ----------
export const WATCH_KEY = "wealth.watch";
export interface Watch { asset: string; name: string; entry: number | null; reason: string; at: string }
export async function follow(b: Record<string, unknown>, now = new Date()) {
  const asset = String(b.asset ?? ""), k = knownAssets((await lastScan())?.rows).get(asset); if (!k) throw new ProfileError("Kies iets uit de lijst");
  const raw = String(b.entry ?? "").trim(), entry = raw ? Number(raw.replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")) : null; if (entry != null && !(entry > 0)) throw new ProfileError("Vul een prijs in, of laat het leeg");
  await updateSetting<Watch[]>(WATCH_KEY, (l) => [...(l ?? []).filter((x) => x.asset !== asset), { asset, name: k.name, entry, reason: String(b.reason ?? "").trim().slice(0, 200), at: now.toISOString() }].slice(-50)); return { ok: true };
}
export const unfollow = async (asset: string) => { await updateSetting<Watch[]>(WATCH_KEY, (l) => (l ?? []).filter((x) => x.asset !== asset)); return { ok: true }; };
export function watchView(l: Watch[], q: Quotes | null, rows: StockRow[]) {
  const known = knownAssets(rows);
  return l.map((w) => { const x = q?.list[known.get(w.asset)?.symbol ?? ""], r = rows.find((y) => `stock:${y.symbol}` === w.asset), entryAt = w.entry ?? r?.valuation.entry ?? null; return { ...w, price: x?.value ?? null, currency: x?.currency ?? null, checkedAt: x?.at ?? null, entryAt, ownEntry: w.entry != null, expensive: r?.valuation.expensive ?? null, below: x && entryAt ? x.value <= entryAt : null }; });
}

// ---------- the month plan (25.9) ----------
export async function committeeOf(): Promise<Map<string, CommitteeView>> { const l = await db.wealthFact.findMany({ where: { field: "committee" }, orderBy: { createdAt: "desc" }, distinct: ["asset"] }); return new Map(l.map((n) => [n.asset.slice(6), n.data as unknown as CommitteeView])); }
export async function lastPlan(before?: string): Promise<MonthPlan | null> { const r = await db.wealthReport.findFirst({ where: { kind: "plan", ...(before ? { period: { lt: before } } : {}) }, orderBy: { period: "desc" } }); return (r?.body as never) ?? null; }
/** Made on the first of the month and again when his answers change; `onlyIfMissing` for the jobs that merely pass by. */
export async function savePlan(now = new Date(), onlyIfMissing = false): Promise<MonthPlan | null> {
  const period = now.toISOString().slice(0, 7), p = (await getSetting<Investor>(PROFILE_KEY)) ?? {}, a = advise(p);
  if (!a) { await db.wealthReport.deleteMany({ where: { kind: "plan", period } }); return null; }
  if (onlyIfMissing && (await db.wealthReport.count({ where: { kind: "plan", period } }))) return null;
  const [facts, scan, q, c, before, held] = await Promise.all([wealthFacts(), lastScan(), getSetting<Quotes>(PRICES_KEY), committeeOf(), lastPlan(period), holdingsOf(p)]), funds = fundsOf(facts), n = (v: number | null | undefined) => (v == null ? "onbekend" : v.toLocaleString("nl-BE", { maximumFractionDigits: 1 }));
  const good = (scan?.rows ?? []).filter((r) => stockLabel(r, c.get(r.symbol)?.stance) === "consider").sort((x, y) => (y.score.score ?? 0) - (x.score.score ?? 0));
  const plan = monthPlan({ profile: p, advice: a, held, now, before, market: facts["market:now"] ?? {}, price: (s) => q?.list[s] ?? null, fund: (k) => { const f = funds.get(SLEEVES[SLEEVE_OF[k] ?? ""]?.isin ?? ""); return f ? { name: f.name, ticker: f.ticker, isin: f.isin } : null; }, companies: good.map((r) => ({ symbol: r.symbol, name: r.name, price: `${n(q?.list[r.symbol]?.value ?? r.valuation.price)} ${r.valuation.currency}`, value: `onze schatting ${n(r.valuation.bear)} tot ${n(r.valuation.bull)} ${r.valuation.currency}, midden ${n(r.valuation.base)}` })) });
  await db.wealthReport.upsert({ where: { kind_period: { kind: "plan", period } }, create: { kind: "plan", period, body: plan as object }, update: { body: plan as object } });
  return plan;
}

// ---------- what he owns, seen whole (19, 25.12) ----------
const THEIRS: Record<string, string> = { tech: "Technology", semis: "Technology", cyber: "Technology", internet: "Technology", industrial: "Industrials", defence: "Industrials", health: "Healthcare", finance: "Finance", consumer: "Consumer Non-Cyclicals", energy: "Energy", telecom: "Telecommunication", materials: "Non-Energy Materials", utilities: "Utilities" };
const smallFund = (f: Fund) => { const v = f.facts.aum_eur_m?.value; return typeof v === "number" && v < 100 ? "Klein fonds: kans dat het wordt opgeheven." : undefined; };
const sleeves = (mix: Partial<Record<Kind, number>>) => Object.fromEntries(Object.entries(mix).map(([k, w]) => [k === "stocks" ? "stocks" : SLEEVE_OF[k as Kind]!, w! * 100]));
export interface MineInput { profile: Investor; held: Held[]; facts: AllFacts; funds: Map<string, Fund>; rows: StockRow[]; quotes: Quotes | null; history: History; committee: Map<string, CommitteeView>; now: Date }
export async function mineView(o: MineInput) {
  const trades = await tradesNow(), positions = await positionsNow(trades), a = advise(o.profile), total = o.held.reduce((n, h) => n + h.valueEur, 0), w = o.quotes?.world, last = Object.keys(o.history.series.world).sort().at(-1), rowOf = (h: Held) => (h.asset?.startsWith("stock:") ? o.rows.find((r) => `stock:${r.symbol}` === h.asset) : undefined);
  const result = resultOf(trades, positions, o.history.series.world, w && w.month === last ? w.ratio : 1, o.now), table = incomeTable((isin) => o.facts[`etf:${isin}`] ?? {}, o.facts["market:now"] ?? {}, { CZ: o.facts["tax:CZ"] ?? {}, BE: o.facts["tax:BE"] ?? {} });
  const monthly = o.profile.monthly || 500, lines = a ? Math.max(1, monthlyBuys(monthly, a.mix, o.held).buys.length) : 1, brokers = brokerCosts(research().r.platforms.map((p) => ({ ...p, facts: o.facts[`broker:${p.id}`] ?? {} })), { monthly, lines, value: total, broker: o.profile.broker });
  const base = { trades, result, totalEur: total, income: { table, mine: incomeOf(o.held.map((h) => ({ ...h, yieldPct: rowOf(h)?.valuation.dividendYieldPct ?? null })), table) }, brokers: { list: brokers, monthly, lines }, capital: a ? deploy(o.profile, a, o.history) : null, assets: [...knownAssets(o.rows)].map(([id, k]) => ({ id, name: k.name })) };
  const parts = o.held.map((h) => {
    const text = h.name.toLowerCase(), own = h.asset?.startsWith("etf:") ? o.funds.get(h.asset.slice(4)) : h.asset ? undefined : [...o.funds.values()].find((f) => text.includes(f.isin.toLowerCase()) || new RegExp(`(^|\\W)${f.ticker.toLowerCase()}(\\W|$)`).test(text));
    // What he typed without choosing from the list is seen as an example fund of the same kind.
    return { h, r: rowOf(h), own, fund: own ?? (h.kind === "stocks" ? undefined : o.funds.get(SLEEVES[SLEEVE_OF[h.kind] ?? ""]?.isin ?? "")), pct: total ? (h.valueEur / total) * 100 : 0 };
  });
  const sumOf = (k: Kind) => parts.filter((x) => x.h.kind === k).reduce((n, x) => n + x.pct, 0), kinds = Object.fromEntries([...new Set(parts.map((x) => x.h.kind))].map((k) => [k, sumOf(k) / 100])) as Partial<Record<Kind, number>>, ter = (f?: Fund) => { const v = f?.facts.ter_pct?.value; return typeof v === "number" ? v : null; };
  const look = seeThrough(parts.map((x, i) => ({ id: String(i), pct: x.pct, kind: x.h.kind, fund: x.fund, company: x.h.kind === "stocks" ? { name: x.r?.name ?? x.h.name, sector: x.r ? THEIRS[x.r.sector] ?? null : null } : undefined }))), money = currencies(parts.map((x) => ({ pct: x.pct, kind: x.h.kind, hedged: x.fund?.hedged, countries: x.h.kind === "stocks" ? undefined : x.fund?.facts.countries?.value, reports: x.r?.figures.currency })));
  const world = [...o.funds.values()].filter((f) => f.category === "Equity, World").flatMap((f) => ter(f) ?? []);
  return { ...base, held: parts.map((x) => ({ ...x.h, pct: x.pct, terPct: ter(x.own), example: !x.own && Boolean(x.fund) && !x.h.asset && !x.h.auto, position: positions.find((p) => p.asset === x.h.asset) ?? null,
      judged: a ? judge({ kind: x.h.kind, pct: x.pct, fundCritical: x.own ? smallFund(x.own) : undefined, company: x.r ? { verdict: x.r.score.verdict, critical: x.r.score.critical, label: stockLabel(x.r, o.committee.get(x.r.symbol)?.stance), stance: o.committee.get(x.r.symbol)?.stance } : null }, { mix: a.mix, kindPct: sumOf(x.h.kind) }) : null })),
    look: total ? { equityPct: look.equityPct, companies: look.companies.slice(0, 8), countries: look.countries.slice(0, 8), sectors: look.sectors.slice(0, 8) } : null, currencies: money, stress: total ? stress(kinds).map((s) => ({ ...s, eur: (total * s.pct) / 100 })) : [], drift: a ? drift(a.mix, o.held) : [], kinds,
    improve: improvements({ held: parts.map((x) => ({ name: x.own?.ticker ?? x.h.name, kind: x.h.kind, pct: x.pct, terPct: ter(x.own), category: x.own?.category })), currencies: money, flags: concentration(look, { stocks: sumOf("stocks") }), lowestWorldTer: world.length ? Math.min(...world) : null }) };
}

// ---------- the private page of a report (20) ----------
type Kinds = Partial<Record<Kind, number>>;
export interface OwnPage { at: string; period: string; totalEur: number; result: Result | null; drift: { kind: Kind; nowPct: number; targetPct: number }[]; improve: string[]; costEur: number; brokerEur: number | null; net: Net[]; years: number; ahead: { id: "low" | "mid" | "high"; final: number; real: number }[]; kinds: Kinds; since: { period: string; totalEur: number; paidInEur: number; kinds: Kinds } | null }
/** His numbers beside the general report of the same month; compared with the same page a year, a quarter or a month earlier. */
export async function saveOwnPage(kind: "month" | "quarter" | "year", now = new Date()): Promise<boolean> {
  const p = (await getSetting<Investor>(PROFILE_KEY)) ?? {}, held = await holdingsOf(p), a = advise(p); if (!held.length && !a) return false;
  const facts = await wealthFacts(), m = await mineView({ profile: p, held, facts, funds: fundsOf(facts), rows: (await lastScan())?.rows ?? [], quotes: (await getSetting<Quotes>(PRICES_KEY)) ?? null, history: await historyNow(), committee: await committeeOf(), now }), period = now.toISOString().slice(0, 7), years = p.years ?? 20, exp = expectedOf(a ? sleeves(a.mix) : { world: 100 });
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - { month: 1, quarter: 3, year: 12 }[kind], 15)).toISOString().slice(0, 7), old = (await db.wealthReport.findFirst({ where: { kind: "own", period: { gte: from, lt: period } }, orderBy: { period: "asc" } }))?.body as unknown as OwnPage | undefined, fx = facts["market:now"]?.["fx.eurczk"]?.value, plan = { initial: m.totalEur, monthly: p.monthly ?? 0, years, feePct: 0.2 };
  const body: OwnPage = { at: now.toISOString(), period, totalEur: m.totalEur, result: m.result, drift: m.drift, improve: m.improve, costEur: m.held.reduce((n, h) => n + (h.valueEur * (h.terPct ?? 0)) / 100, 0), brokerEur: m.brokers.list.find((b) => b.own)?.eur ?? null, net: afterTax({ ...plan, annualPct: exp.mid }, { CZ: facts["tax:CZ"] ?? {}, BE: facts["tax:BE"] ?? {} }, typeof fx === "number" ? fx : null), years,
    ahead: (["low", "mid", "high"] as const).map((id) => { const x = project({ ...plan, annualPct: exp[id], inflationPct: 2 }); return { id, final: x.final, real: x.real }; }), kinds: m.kinds, since: old ? { period: old.period, totalEur: old.totalEur, paidInEur: (old.result?.paidInEur ?? 0) - (old.result?.takenOutEur ?? 0), kinds: old.kinds } : null };
  await db.wealthReport.upsert({ where: { kind_period: { kind: "own", period } }, create: { kind: "own", period, body: body as object }, update: { body: body as object } }); return true;
}
export const ownPage = async (period: string): Promise<OwnPage | null> => ((await db.wealthReport.findUnique({ where: { kind_period: { kind: "own", period } } }))?.body as never) ?? null;
