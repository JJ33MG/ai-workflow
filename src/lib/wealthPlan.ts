// From his answers to this month's purchases (sections 10, 15, 16, 25.8-25.10 and 25.13): extra money, what to buy and why, tax, broker
// cost, income. Code only. All of it is private; nothing here goes to a model, a log or a message.
import { type Kind, type Series, lumpVsSpread, mixReturns, project, returnsOf } from "./wealthMath.js";
import { type History, EXPECTED, SLEEVES, SLEEVE_OF, expectedOf, windows } from "./wealthMixes.js";
import { type Advice, type Investor, type Mix, monthlyBuys } from "./wealthProfile.js";
import type { WFact } from "./wealthFacts.js";
type Facts = Record<string, WFact | undefined>;
const euro = (n: number) => `€${Math.round(n).toLocaleString("nl-BE")}`, nl = (x: number, d = 1) => x.toFixed(d).replace(".", ",").replace(/,0+$/, "");

// ---------- money that is ready now (25.10) ----------
export interface Deploy { startEur: number; minus: { what: string; eur: number }[]; leftEur: number; ways: { months: number; midEur: number; worstEur: number }[]; starts: number; advice: string }
/** What may be invested of the amount he wants to start with: never the reserve, a dear loan or money he needs soon. */
export function deploy(p: Investor, a: Advice, h: History): Deploy | null {
  if (!p.startCapital) return null;
  let left = p.startCapital; const minus: Deploy["minus"] = [], take = (what: string, eur: number) => { const x = Math.min(left, Math.max(0, eur)); if (x > 0) { minus.push({ what, eur: x }); left -= x; } };
  const free = p.savings === undefined ? null : Math.max(0, p.savings - p.buffer!);
  if (free != null && free < p.startCapital) take("Zoveel spaargeld heb je niet naast je noodpot", p.startCapital - free);
  take("Eerst naar je noodpot", a.bufferShort);
  for (const d of a.expensiveDebts) take(`Eerst “${d.name}” aflossen (${nl(d.ratePct)}% rente)`, d.amountEur);
  if (p.bigExpense && (p.bigExpenseYears ?? 0) < 5) take("Opzij voor je grote uitgave binnen vijf jaar", p.bigExpense - (free == null ? 0 : Math.max(0, free - p.startCapital)));
  const { from, to } = windows(h).long, parts = Object.entries(a.mix).map(([k, w]) => ({ weight: w!, r: returnsOf(h.series[k === "btc" || k === "stocks" ? "world" : SLEEVES[SLEEVE_OF[k as Kind]!].past!], from, to) })), r = mixReturns(parts), cash = returnsOf(h.series.cash, from, to), s = [3, 6, 12].map((m) => lumpVsSpread(r, cash, m)), at = (pct: number) => left * (1 + pct / 100);
  const slow = p.reaction === "sell" || p.maxFallPct! <= 20;
  return { startEur: p.startCapital, minus, leftEur: left, starts: s[0].starts, ways: left < 1 ? [] : [{ months: 0, midEur: at(s[0].midNowPct), worstEur: at(s[0].worstNowPct) }, ...s.map((x) => ({ months: x.overMonths, midEur: at(x.midSpreadPct), worstEur: at(x.worstSpreadPct) }))],
    advice: left < 1 ? "Er blijft nu niets over om te beleggen. Dat is goed: dit gaat voor." : left < 2 * (p.monthly || 500) ? `Beleg de ${euro(left)} in één keer; spreiden heeft bij dit bedrag geen zin.` : slow ? `Spreid de ${euro(left)} over 6 maanden. Dat bracht vroeger gemiddeld iets minder op, maar een slechte start doet minder pijn, en jij wilt geen grote daling.` : `Beleg de ${euro(left)} in één keer volgens je verdeling. Dat won vroeger vaker dan spreiden. Slaap je er slecht van, neem dan 3 tot 6 maanden.` };
}

// ---------- this month (10, 25.9) ----------
export interface PlanLine { kind: Kind; name: string; ref: string | null; eur: number; why: string; price: string | null; value: string; risk: string; instead: string }
export interface MonthPlan { at: string; period: string; monthly: number; lines: PlanLine[]; mix: Mix; changes: string[]; same: boolean; expected: { low: number; mid: number; high: number }; fallPct: number; note: string | null }
const RISK: Partial<Record<Kind, string>> = { world: "Kan in een slecht jaar 30 tot 50% dalen.", stocks: "Eén bedrijf kan alles verliezen; daarom hoogstens 5% per bedrijf.", gold: "Brengt niets op en kan jaren stilstaan.", btc: "Kan 80% dalen of waardeloos worden.", govt: "Daalt als de rente stijgt.", cash: "Haalt vaak net de inflatie.", corp: "Daalt als de rente stijgt of bedrijven slecht betalen.", linkers: "Daalt als de rente stijgt." };
const INSTEAD: Partial<Record<Kind, string>> = { world: "Een spaarrekening: zeker, maar over lange tijd meestal minder.", stocks: "De wereld-ETF: minder werk en minder risico.", gold: "Obligaties: die geven wel rente.", btc: "Meer wereld-ETF: minder risico, en het brengt winst en dividend op.", govt: "De geldmarkt: schommelt minder, maar de rente kan snel zakken.", cash: "Obligaties: vaste rente voor langer, maar ze schommelen." };
export interface PlanInput { profile: Investor; advice: Advice; held: { kind: Kind; valueEur: number; asset?: string }[]; fund: (k: Kind) => { name: string; ticker: string; isin: string } | null; price: (symbol: string) => { value: number; currency: string; offTopPct: number } | null; /** companies our rules call "consider", best first */ companies: { symbol: string; name: string; price: string; value: string }[]; market: Facts; before: MonthPlan | null; now: Date }
const NAME: Record<string, string> = { world: "hele wereld", stocks: "losse bedrijven", gold: "goud", btc: "bitcoin", govt: "staatsobligaties", cash: "geldmarkt" };
export function monthPlan(o: PlanInput): MonthPlan {
  const amount = o.profile.monthly!, mk = (k: string) => { const v = o.market[k]?.value; return typeof v === "number" ? v : null; }, total = o.held.reduce((n, x) => n + x.valueEur, 0) + amount, lines: PlanLine[] = []; let note: string | null = null;
  const valueOf = (k: Kind): string => { const pe = mk("msci_acwi.forward_pe"), y = mk("yield7y.euro_area"), short = mk("money.estr"), off = (s: string) => { const q = o.price(s); return q ? `${nl(Math.abs(q.offTopPct), 0)}% onder de top van het jaar` : "koers niet gelezen"; }; return k === "world" ? (pe ? `${nl(pe)} keer de winst die men voor het komende jaar verwacht` : "waardering onbekend") : k === "gold" ? `${off("GC=F")}; een echte waarde valt niet te berekenen` : k === "btc" ? `${off("BTC-USD")}; een echte waarde valt niet te berekenen` : k === "cash" ? (short ? `rente nu ${nl(short, 2)}%` : "rente onbekend") : y ? `eurolanden betalen ${nl(y, 2)}% voor zeven jaar` : "rente onbekend"; };
  const bought = amount > 0 ? monthlyBuys(amount, o.advice.mix, o.held).buys : [], add = (k: Kind, eur: number, why: string) => { const old = lines.find((l) => l.kind === k); if (old) { old.eur += eur; return; } const f = o.fund(k), q = f ? o.price(`${f.ticker}.DE`) : null; lines.push({ kind: k, name: f?.name ?? NAME[k] ?? k, ref: f ? `${f.ticker} · ${f.isin}` : null, eur, why, price: q ? `${nl(q.value, 2)} ${q.currency}` : null, value: valueOf(k), risk: RISK[k] ?? "Kan dalen.", instead: INSTEAD[k] ?? "Meer van de wereld-ETF." }); };
  for (const b of bought) {
    if (b.kind !== "stocks") { add(b.kind, b.eur, b.why); continue; }
    // A company only when our sums and the committee both stand behind it, and never above 5% of everything he has.
    let left = b.eur; for (const c of o.companies) { const have = o.held.filter((x) => x.asset === `stock:${c.symbol}`).reduce((n, x) => n + x.valueEur, 0), eur = Math.floor(Math.min(left, 0.05 * total - have)); if (eur < 25) continue; lines.push({ kind: "stocks", name: c.name, ref: c.symbol, eur, why: `${b.why}; goede cijfers en een prijs onder onze schatting`, price: c.price, value: c.value, risk: RISK.stocks!, instead: INSTEAD.stocks! }); left -= eur; if (left < 25) break; }
    if (left > 0) { add("world", left, left === b.eur ? "geen bedrijf voldoet nu, dus naar de wereld-ETF" : "rest"); if (left === b.eur) note = "Geen enkel bedrijf doorstaat nu onze eisen. Dat deel gaat deze maand naar de wereld-ETF."; }
  }
  const was = o.before, changes: string[] = [];
  if (was) {
    if (was.monthly !== amount) changes.push(`Maandbedrag: van ${euro(was.monthly)} naar ${euro(amount)}.`);
    for (const k of new Set([...Object.keys(was.mix), ...Object.keys(o.advice.mix)]) as Set<Kind>) { const a = Math.round((was.mix[k] ?? 0) * 100), b = Math.round((o.advice.mix[k] ?? 0) * 100); if (a !== b) changes.push(`Doel voor ${NAME[k] ?? k}: van ${a}% naar ${b}%.`); }
    for (const l of lines) if (!was.lines.some((x) => x.name === l.name)) changes.push(`Nieuw deze maand: ${l.name}.`);
    for (const l of was.lines) if (!lines.some((x) => x.name === l.name)) changes.push(`Deze maand niet: ${l.name}.`);
  }
  return { at: o.now.toISOString(), period: o.now.toISOString().slice(0, 7), monthly: amount, lines, mix: o.advice.mix, changes, same: Boolean(was) && !changes.length, expected: expectedOf(Object.fromEntries(Object.entries(o.advice.mix).map(([k, w]) => [k === "stocks" ? "stocks" : SLEEVE_OF[k as Kind]!, w! * 100]))), fallPct: o.advice.fallPct, note };
}

// ---------- after tax (15) ----------
const numberIn = (f: WFact | undefined, re = /\d+(?:[.,]\d+)?/) => { const m = f ? re.exec(String(f.value)) : null; return m ? Number(m[0].replace(",", ".")) : null; };
export interface Net { land: "CZ" | "BE"; taxEur: number; netEur: number; why: string }
/** Everything sold at once at the end, with the rules we hold today. Null for a country whose rule is missing. */
export function afterTax(p: { initial: number; monthly: number; annualPct: number; years: number; feePct?: number }, tax: { CZ: Facts; BE: Facts }, eurczk: number | null): Net[] {
  const all = project({ ...p, taxPct: 0 }), out: Net[] = [], free = numberIn(tax.CZ.cz_securities_time_test), rate = numberIn(tax.CZ.cz_rate_basic), limit = numberIn(tax.CZ.cz_securities_value_test), be = numberIn(tax.BE.be_cgt_rate), none = numberIn(tax.BE.be_cgt_exemption);
  if (free != null && rate != null) {
    const young = Math.min(p.years, free), last = project({ ...p, initial: p.years <= free ? p.initial : 0, years: young, taxPct: 0 }), small = limit != null && eurczk != null && all.final * eurczk <= limit, taxEur = small ? 0 : (Math.max(0, last.gains) * rate) / 100;
    out.push({ land: "CZ", taxEur, netEur: all.final - taxEur, why: small ? "Je verkoopt in dat jaar voor zo weinig dat het belastingvrij is." : `Wat je langer dan ${free} jaar had, is belastingvrij. Alleen de winst op de laatste ${free} jaar telt, tegen ${nl(rate)}%; met een hoog inkomen is het meer.` });
  }
  if (be != null && none != null) { const taxEur = (Math.max(0, all.gains - none) * be) / 100; out.push({ land: "BE", taxEur, netEur: all.final - taxEur, why: `${nl(be)}% op de winst boven ${euro(none)}. De beurstaks bij kopen en verkopen komt er nog bij. Spreid je de verkoop over meer jaren, dan is het minder.` }); }
  return out;
}

// ---------- what a broker costs him in a year (16) ----------
export interface BrokerCost { id: string; name: string; eur: number; orders: number; perOrder: number; parts: string[]; own: boolean; missing: string[]; fx: string | null }
export function brokerCosts(list: { id: string; name: string; czech: string; facts: Facts }[], o: { monthly: number; lines: number; value: number; broker?: string }): BrokerCost[] {
  const mine = (o.broker ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  return list.flatMap((b) => {
    const f = (k: string) => { const v = b.facts[k]?.value; return typeof v === "number" ? v : null; }, fees = ["etf_trade_500eur_eur", "etf_trade_500eur_eur_tiered", "etf_trade_500eur_eur_tradegate"].map(f).filter((x): x is number => x != null);
    if (!fees.length || b.czech === "no") return [];
    const perOrder = Math.min(...fees), orders = o.lines * 12, average = o.value + o.monthly * 6, yearly = (k: string) => (/per year/.test(b.facts[k]?.unit ?? "") ? f(k) ?? 0 : 0), pct = yearly("custody") + yearly("portfolio_fee"), plus = f("connectivity") ?? 0, parts = [`${orders} aankopen van ${euro(perOrder).replace(/€\d+$/, `€${nl(perOrder, 2)}`)}`], name = b.name.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (pct) parts.push(`${nl(pct, 2)}% per jaar op wat je er hebt`); if (plus) parts.push(`€${nl(plus, 2)} per jaar voor een buitenlandse beurs`);
    const fx = f("fx_czk_eur_pct") ?? f("fx_fee_pct"); return [{ id: b.id, name: b.name, eur: orders * perOrder + (average * pct) / 100 + plus, orders, perOrder, parts, own: Boolean(mine) && (name.includes(mine) || mine.includes(name)), missing: b.facts.custody ? [] : ["bewaarkosten niet gevonden"], fx: fx == null ? null : `Geld wisselen kost ${nl(fx, 2)}% per keer; dat is hier niet bij geteld.` }];
  }).sort((a, b) => a.eur - b.eur);
}

// ---------- income (25.13) ----------
export interface Income { kind: string; name: string; yieldPct: number | null; growth5Pct: number | null; per10000: number | null; netCz: number | null; netBe: number | null; lasts: string; url: string | null }
/** What each kind pays out in a year: measured on the fund that really pays, even when he owns the twin that reinvests. */
export function incomeTable(fund: (isin: string) => Facts, market: Facts, tax: { CZ: Facts; BE: Facts }): Income[] {
  const cz = numberIn(tax.CZ.cz_foreign_dividends_16a), be = numberIn(tax.BE.be_dividend_wht), row = (kind: string, name: string, f: Facts | null, lasts: string, rate?: WFact): Income => { const y = (f?.dividend_yield_pct ?? rate)?.value, g = f?.dividend_growth5_pct?.value, v = typeof y === "number" ? y : null; return { kind, name, yieldPct: v, growth5Pct: typeof g === "number" ? g : null, per10000: v == null ? null : v * 100, netCz: v == null || cz == null ? null : v * (100 - cz), netBe: v == null || be == null ? null : v * (100 - be), lasts, url: (f?.dividend_yield_pct ?? rate)?.url ?? null }; };
  // Bond payouts rose from almost nothing when rates did: "growth" would promise something that cannot go on.
  const still = (isin: string) => { const { dividend_growth5_pct: _, ...f } = fund(isin); return f; };
  return [row("world", "Hele wereld (VGWL)", fund("IE00B3RBWM25"), "Groeit mee met de winst van bedrijven; kan in een crisis een tijd zakken."), row("dividend", "Bedrijven met veel dividend (VGWD)", fund("IE00B8GKDB10"), "Meer nu, minder groei. In een crisis schrappen bedrijven ook hier dividend."), row("reit", "Vastgoed op de beurs (IQQ6)", fund("IE00B1FZS350"), "Komt uit huur. Gevoelig voor hogere rente."),
    row("govt", "Staatsobligaties in euro (EUNH)", still("IE00B4WXJJ64"), "Vast per obligatie; past zich traag aan de rente aan."), row("corp", "Bedrijfsobligaties in euro (EUN5)", still("IE00B3F81R35"), "Vast, met een klein risico dat een bedrijf niet betaalt."), row("cash", "Geldmarkt", null, "Volgt de rente van de centrale bank, dus kan elke maand zakken.", market["money.estr"])];
}
const PAYS: Partial<Record<Kind, string>> = { world: "world", defensive: "dividend", reit: "reit", govt: "govt", corp: "corp", cash: "cash", gold: "-", btc: "-", eth: "-" };
/** Yearly income in euro of what he has; `unknownEur`: the part we cannot say it about. */
export function incomeOf(held: { kind: Kind; valueEur: number; yieldPct?: number | null }[], t: Income[]): { eur: number; unknownEur: number } {
  let eur = 0, unknownEur = 0; for (const h of held) { const k = PAYS[h.kind], y = h.yieldPct ?? (k === "-" ? 0 : t.find((x) => x.kind === k)?.yieldPct ?? null); if (y == null) unknownEur += h.valueEur; else eur += (h.valueEur * y) / 100; } return { eur, unknownEur };
}
export type { Series }; export const WORLD_MID = EXPECTED.world.mid;
