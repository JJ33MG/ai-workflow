// The investment radar (Jarne, 1 Dec). Every week it scans the listed US companies (official SEC numbers: revenue,
// profit, shares, insider purchases) and about 85 large European ones (Yahoo), adds the price trend, and scores where
// several signals point the same way at once. The top companies come with a plain explanation and their risks. It
// keeps Jarne's plan and holdings and splits any deposit by that plan. It never buys anything and gives no advice:
// Jarne decides and buys himself at his broker.
import { z } from "zod";
import { config } from "../config.js";
import { getSetting, setSetting } from "../db.js";
import { EU_UNIVERSE } from "../data/euUniverse.js";
import { form4Buys, secConcept, secDocument, secFilings, secFrame, secTickers, yahooChart, yahooFundamentals } from "../integrations/marketData.js";
import { askJson } from "../lib/claude.js";
import {
  type Candidate, DEFAULT_PLAN, type Holding, type Plan, REVENUE_TAGS, type Scored,
  type History, annualFromConcept, annualFundamentals, cleanUniverse, fillQ4, filedQuarters, fundamentals, weekly, yearRows, momentum, planDeposit, prefilter, scoreCandidate,
  applyQuality, instantByYear, latestVsYearAgo, qualityChecks,
} from "../lib/radar.js";
import { toDigest } from "../lib/notify.js";
import { cryptoBacktest, cryptoDaily } from "./investCrypto.js";
import { logStockAdvice } from "./learnerInvest.js";
import type { AgentDefinition, TaskContext } from "./types.js";
import { runInvestLearnDaily, runInvestLearnPropose, runInvestLearnRetro } from "./investLearning.js";

const ID = "invest";
const RADAR_KEY = "invest.radar";
const BOOK_KEY = "invest.book";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface Pick extends Scored { explain?: string; symbol: string; history?: History }
export interface Radar { at: string; us: Pick[]; eu: Pick[]; scanned: { us: number; usPriced: number; eu: number }; errors: string[] }
export interface Book { plan: Plan; holdings: Holding[] }

export const loadRadar = () => getSetting<Radar>(RADAR_KEY);
export async function loadBook(): Promise<Book> {
  return (await getSetting<Book>(BOOK_KEY)) ?? { plan: DEFAULT_PLAN, holdings: [] };
}
export async function saveBook(b: Book) {
  await setSetting(BOOK_KEY, b);
}

/** Checks every free source from the server (the sandbox where Claude works cannot reach them). */
async function probe(_p: Record<string, unknown>, { log, taskId }: TaskContext) {
  const out: string[] = [];
  const t = async (name: string, f: () => Promise<string>) => {
    try { out.push(`✓ ${name}: ${await f()}`); } catch (e) { out.push(`✗ ${name}: ${(e as Error).message.slice(0, 140)}`); }
  };
  await t("SEC tickerlijst", async () => `${(await secTickers()).length} bedrijven`);
  const q = filedQuarters(new Date(), 1)[0];
  await t(`SEC omzet ${q}`, async () => `${(await secFrame("us-gaap", "RevenueFromContractWithCustomerExcludingAssessedTax", "USD", q)).size} bedrijven`);
  await t("SEC filings Apple", async () => `${(await secFilings(320193)).length} filings`);
  await t("Yahoo koers AAPL", async () => `${(await yahooChart("AAPL", "1y"))?.close.length ?? 0} dagen`);
  await t("Yahoo koers RHM.DE", async () => `${(await yahooChart("RHM.DE", "1y"))?.close.length ?? 0} dagen`);
  await t("Yahoo cijfers RHM.DE", async () => JSON.stringify(Object.fromEntries(Object.entries(await yahooFundamentals("RHM.DE", ["annualTotalRevenue", "annualNetIncome"])).map(([k, v]) => [k, v.length]))));
  await log.info(`Beleggingsradar: bronnen getest\n${out.join("\n")}`, undefined, taskId);
  return { results: out };
}

/** Last 90 days of open-market purchases by insiders, in dollars (at most 15 Form 4 filings read). */
async function insiderBuys(cik: number): Promise<number> {
  const since = new Date(Date.now() - 90 * 86_400_000).toISOString().slice(0, 10);
  const f4 = (await secFilings(cik)).filter((f) => f.form === "4" && f.date >= since).slice(0, 15);
  let usd = 0;
  for (const f of f4) {
    usd += form4Buys(await secDocument(cik, f.accession, f.doc).catch(() => ""));
    await sleep(150);
  }
  return usd;
}

const Explain = z.object({ items: z.array(z.object({ symbol: z.string(), explain: z.string() })) });

async function explainPicks(picks: Pick[]): Promise<Map<string, string>> {
  if (!picks.length) return new Map();
  const facts = picks.map((p) => `${p.symbol} (${p.name}, ${p.region}): score ${p.score}. Signalen: ${p.reasons.join("; ") || "geen"}. Risico's: ${p.risks.join("; ") || "geen genoemd"}.`).join("\n");
  const r = await askJson({
    agentId: ID,
    purpose: "beleggingsradar uitleggen",
    model: config.models.cheap,
    effort: "low",
    maxTokens: 8000,
    system:
      "Je schrijft voor Jarne (Nederlands, eenvoudig) per bedrijf hoogstens 3 korte zinnen (samen onder 60 woorden): wat het bedrijf doet en waarom het nu op de radar staat, " +
      "en 1 zin met de belangrijkste kanttekening. Staat er een kanttekening over overnames, eenmalige winst, kasstroom of verwatering, noem die dan altijd. Gebruik alleen de gegeven cijfers en algemeen bekende feiten over wat het bedrijf doet; verzin geen " +
      "nieuws, koersdoelen of voorspellingen. Geen koopadvies: zeg nooit 'kopen' of 'verkopen'.",
    prompt: facts,
    schema: Explain,
  });
  return new Map(r.items.map((x) => [x.symbol, x.explain]));
}

/** The weekly scan: US companies from SEC numbers, European ones from Yahoo, prices and trend for both. */
export async function scan(_p: Record<string, unknown>, { log, taskId }: TaskContext) {
  const now = new Date();
  const errors: string[] = [];
  // 1. US: revenue and net income per quarter for every company, a few calls per period (SEC frames).
  const tickers = (await secTickers()).filter((t) => /nyse|nasdaq/i.test(t.exchange));
  const byCik = new Map<number, (typeof tickers)[number]>();
  for (const t of tickers) if (!byCik.has(t.cik)) byCik.set(t.cik, t);
  const quarters = filedQuarters(now, 9);
  const rev = new Map<number, (number | null)[]>();
  const ni = new Map<number, (number | null)[]>();
  for (const [qi, q] of quarters.entries()) {
    for (const tag of REVENUE_TAGS) {
      const frame = await secFrame("us-gaap", tag, "USD", q).catch((e: Error) => { errors.push(e.message); return new Map(); });
      for (const [cik, pt] of frame) {
        const row = rev.get(cik) ?? Array(quarters.length).fill(null);
        if (row[qi] == null) row[qi] = pt.val;
        rev.set(cik, row);
      }
      await sleep(150);
    }
    const nf = await secFrame("us-gaap", "NetIncomeLoss", "USD", q).catch((e: Error) => { errors.push(e.message); return new Map(); });
    for (const [cik, pt] of nf) {
      const row = ni.get(cik) ?? Array(quarters.length).fill(null);
      row[qi] = pt.val;
      ni.set(cik, row);
    }
    await sleep(150);
  }
  // Q4 is filed only inside the full year: the annual frames give it back (full year minus Q1-Q3).
  const years = [...new Set(quarters.filter((q) => q.endsWith("Q4")).map((q) => Number(q.slice(2, 6))))];
  const annualRev = new Map<number, Record<number, number>>();
  const annualNi = new Map<number, Record<number, number>>();
  for (const y of years) {
    for (const tag of REVENUE_TAGS) {
      const frame = await secFrame("us-gaap", tag, "USD", `CY${y}`).catch(() => new Map());
      for (const [cik, pt] of frame) { const r = annualRev.get(cik) ?? {}; if (r[y] == null) r[y] = pt.val; annualRev.set(cik, r); }
      await sleep(150);
    }
    const nf = await secFrame("us-gaap", "NetIncomeLoss", "USD", `CY${y}`).catch(() => new Map());
    for (const [cik, pt] of nf) { const r = annualNi.get(cik) ?? {}; r[y] = pt.val; annualNi.set(cik, r); }
    await sleep(150);
  }
  for (const [cik, r] of rev) rev.set(cik, fillQ4(r, quarters, annualRev.get(cik) ?? {}));
  for (const [cik, r] of ni) ni.set(cik, fillQ4(r, quarters, annualNi.get(cik) ?? {}));
  // Shares outstanding (for the market value): the newest instant frame that exists.
  let shares = new Map<number, { val: number }>();
  for (const q of quarters.slice(0, 3)) {
    shares = await secFrame("dei", "EntityCommonStockSharesOutstanding", "shares", `${q}I`).catch(() => new Map());
    if (shares.size > 500) break;
  }
  const found: (Candidate & { cik: number })[] = [];
  for (const [cik, r] of rev) {
    const t = byCik.get(cik);
    if (!t) continue;
    const f = fundamentals(r, ni.get(cik) ?? []);
    const c = { ticker: t.ticker, name: t.name, region: "VS" as const, f, m: null, marketCap: null, cik } as Candidate & { cik: number };
    if (prefilter(c)) found.push(c);
  }
  const us: Candidate[] = cleanUniverse(found);
  // 2. Prices for the strongest growers (most of the score), politely.
  us.sort((a, b) => (b.f!.growth ?? 0) - (a.f!.growth ?? 0));
  const priced: (Candidate & { cik: number })[] = [];
  for (const c of us.slice(0, 260) as (Candidate & { cik: number })[]) {
    const s = await yahooChart(c.ticker.replace(/\./g, "-"), "2y").catch(() => null);
    if (s) {
      c.m = momentum(s);
      const sh = shares.get(c.cik)?.val;
      c.marketCap = sh && c.m ? sh * c.m.price : null;
      priced.push(c);
    }
    await sleep(250);
  }
  // 3. Insider purchases for the 30 best before the final ranking.
  const first = priced.map(scoreCandidate).sort((a, b) => b.score - a.score).slice(0, 30);
  for (const s of first) {
    const c = priced.find((x) => x.ticker === s.ticker)!;
    c.insiderBuysUsd = await insiderBuys(c.cik).catch(() => undefined);
  }
  // 3b. The caveats (6 Dec): acquisitions, one-off profit, cash behind the profit, new shares, from the latest full year.
  const usChecked: Pick[] = [];
  for (const s of first) {
    const c = priced.find((x) => x.ticker === s.ticker)!;
    const scored = scoreCandidate(c);
    try {
      const yr = Math.max(...Object.keys(annualRev.get(c.cik) ?? {}).map(Number), 0);
      const concept = async (tag: string) => { const r = await secConcept(c.cik, tag).catch(() => null); await sleep(150); return r; };
      const opi = annualFromConcept(await concept("OperatingIncomeLoss"));
      const ocf = annualFromConcept(await concept("NetCashProvidedByUsedInOperatingActivities"));
      const acq = annualFromConcept(await concept("PaymentsToAcquireBusinessesNetOfCashAcquired"));
      const gwRaw = await concept("Goodwill");
      const shRaw = await concept("WeightedAverageNumberOfDilutedSharesOutstanding");
      const gw = instantByYear(gwRaw);
      const sh = annualFromConcept(shRaw);
      // A merger after the last full year shows in the newest quarter: that comparison wins when it is there.
      const gwQ = latestVsYearAgo(gwRaw);
      const shQ = latestVsYearAgo(shRaw);
      const y = yr || Math.max(...Object.keys(opi).map(Number), 0);
      const q = qualityChecks({
        revenue: annualRev.get(c.cik)?.[y] ?? null, netIncome: annualNi.get(c.cik)?.[y] ?? null, operatingIncome: opi[y] ?? null,
        operatingCashFlow: ocf[y] ?? null, acquisitions: acq[y] ?? (Object.keys(acq).length ? 0 : null),
        goodwill: gwQ?.now ?? gw[y] ?? null, goodwillPrev: gwQ?.prev ?? gw[y - 1] ?? null,
        shares: shQ?.now ?? sh[y] ?? null, sharesPrev: shQ?.prev ?? sh[y - 1] ?? null,
      });
      usChecked.push({ ...applyQuality(scored, q), symbol: s.ticker });
    } catch (err) {
      errors.push(`controle ${s.ticker}: ${(err as Error).message.slice(0, 80)}`);
      usChecked.push({ ...scored, symbol: s.ticker, risks: [...scored.risks, "kanttekeningen konden niet gecontroleerd worden"] });
    }
  }
  const usTop: Pick[] = usChecked.sort((a, b) => b.score - a.score).slice(0, 15);
  // 4. Europe: annual numbers and the trend from Yahoo.
  const eu: Pick[] = [];
  for (const e of EU_UNIVERSE) {
    try {
      const s = await yahooChart(e.symbol, "2y");
      const fund = await yahooFundamentals(e.symbol, ["annualTotalRevenue", "annualNetIncome", "annualOrdinarySharesNumber", "annualOperatingIncome", "annualOperatingCashFlow", "annualGoodwill", "annualDilutedAverageShares", "annualPurchaseOfBusiness", "quarterlyGoodwill", "quarterlyDilutedAverageShares"]).catch(() => ({} as Record<string, { value: number }[]>));
      const f = annualFundamentals((fund.annualTotalRevenue ?? []).map((x) => x.value), (fund.annualNetIncome ?? []).map((x) => x.value));
      const m = s ? momentum(s) : null;
      const sh = fund.annualOrdinarySharesNumber?.at(-1)?.value;
      // Market value in the listing currency; revenue is in the reporting currency: only used when they agree (same order).
      const marketCap = sh && m ? sh * m.price : null;
      const last = (k: string, back = 0) => { const rows = fund[k] ?? []; return rows.length > back ? rows[rows.length - 1 - back].value : null; };
      const buy = last("annualPurchaseOfBusiness");
      const q = qualityChecks({
        revenue: last("annualTotalRevenue"), netIncome: last("annualNetIncome"), operatingIncome: last("annualOperatingIncome"),
        operatingCashFlow: last("annualOperatingCashFlow"), acquisitions: buy == null ? null : Math.abs(buy),
        // The newest quarter against the same quarter a year earlier wins (a merger after the last full year), else the years.
        goodwill: (last("quarterlyGoodwill", 4) != null ? last("quarterlyGoodwill") : null) ?? last("annualGoodwill"),
        goodwillPrev: last("quarterlyGoodwill", 4) ?? last("annualGoodwill", 1),
        shares: (last("quarterlyDilutedAverageShares", 4) != null ? last("quarterlyDilutedAverageShares") : null) ?? last("annualDilutedAverageShares"),
        sharesPrev: last("quarterlyDilutedAverageShares", 4) ?? last("annualDilutedAverageShares", 1),
        holding: /holding/i.test(e.sector),
      });
      const sc = applyQuality(scoreCandidate({ ticker: e.symbol, name: `${e.name} (${e.sector})`, region: "Europa", f, m, marketCap }), q);
      eu.push({ ...sc, symbol: e.symbol, ...(f ? {} : { risks: [...sc.risks, "geen jaarcijfers gevonden: alleen de koers telt"] }) });
    } catch (err) {
      errors.push(`${e.symbol}: ${(err as Error).message.slice(0, 80)}`);
    }
    await sleep(300);
  }
  eu.sort((a, b) => b.score - a.score);
  const euTop = eu.slice(0, 10);
  // 5. History for the charts: five years of prices and yearly revenue and profit (SEC for the US, Yahoo for Europe).
  for (const p of usTop) {
    try {
      const cik = priced.find((x) => x.ticker === p.symbol)!.cik;
      let rev: Record<number, number> = {};
      for (const tag of REVENUE_TAGS) {
        const got = annualFromConcept(await secConcept(cik, tag).catch(() => null));
        rev = { ...got, ...rev }; // the first tag wins per year, later tags fill the gaps
        await sleep(150);
      }
      const ni = annualFromConcept(await secConcept(cik, "NetIncomeLoss").catch(() => null));
      const px = await yahooChart(p.symbol.replace(/\./g, "-"), "5y").catch(() => null);
      p.history = { prices: px ? weekly(px) : [], years: yearRows(rev, ni), currency: px?.currency || "USD" };
    } catch (err) {
      errors.push(`geschiedenis ${p.symbol}: ${(err as Error).message.slice(0, 80)}`);
    }
    await sleep(250);
  }
  for (const p of euTop) {
    try {
      const fund = await yahooFundamentals(p.symbol, ["annualTotalRevenue", "annualNetIncome"]).catch(() => ({} as Record<string, { date: string; value: number }[]>));
      const byYear = (rows?: { date: string; value: number }[]) => Object.fromEntries((rows ?? []).map((r) => [Number(r.date.slice(0, 4)), r.value]));
      const px = await yahooChart(p.symbol, "5y").catch(() => null);
      p.history = { prices: px ? weekly(px) : [], years: yearRows(byYear(fund.annualTotalRevenue), byYear(fund.annualNetIncome)), currency: px?.currency || "" };
    } catch (err) {
      errors.push(`geschiedenis ${p.symbol}: ${(err as Error).message.slice(0, 80)}`);
    }
    await sleep(300);
  }
  // 6. A plain explanation for the top companies (one cheap call). Daily since 12 Dec: an explanation from the last
  // week is reused, so only companies new on the radar are explained.
  const prevRadar = await loadRadar();
  const fresh = prevRadar && now.getTime() - Date.parse(prevRadar.at) < 7 * 86_400_000 ? prevRadar : null;
  const known = new Map([...(fresh?.us ?? []), ...(fresh?.eu ?? [])].filter((p) => p.explain).map((p) => [p.symbol, p.explain!]));
  const toExplain = [...usTop.slice(0, 10), ...euTop.slice(0, 5)].filter((p) => !known.has(p.symbol));
  const explained = await explainPicks(toExplain).catch((e: Error) => { errors.push(`uitleg: ${e.message.slice(0, 100)}`); return new Map<string, string>(); });
  for (const p of [...usTop, ...euTop]) p.explain = explained.get(p.symbol) ?? known.get(p.symbol);
  const radar: Radar = { at: now.toISOString(), us: usTop, eu: euTop, scanned: { us: us.length, usPriced: priced.length, eu: eu.length }, errors: errors.slice(0, 20) };
  await setSetting(RADAR_KEY, radar);
  // The learning trader (12 Dec): each company's call of the day into the journal, reviewed after 1 and 4 weeks.
  await logStockAdvice([...usTop, ...euTop], now).catch((e: Error) => errors.push(`dagboek: ${e.message.slice(0, 80)}`));
  // 12 Dec: one line in the evening digest; the top 5 with the explanations stay on the dashboard (Beleggen).
  await toDigest("beleggen", `Aandelenradar: VS ${usTop.slice(0, 3).map((p) => p.symbol).join(", ") || "–"} · EU ${euTop.slice(0, 3).map((p) => p.symbol).join(", ") || "–"} → Beleggen`, { kind: "radar_scan", key: "radar-scan" }).catch(() => undefined);
  await log.info(`Beleggingsradar: ${us.length} VS-groeiers, ${priced.length} met koers, ${eu.length} Europees; top VS ${usTop.slice(0, 3).map((p) => p.symbol).join(", ")}; top EU ${euTop.slice(0, 3).map((p) => p.symbol).join(", ")}${errors.length ? `; problemen: ${errors.slice(0, 3).join(" · ")}` : ""}`, undefined, taskId);
  return { us: us.length, priced: priced.length, eu: eu.length, errors: errors.length };
}

/** Every weekday: has something changed for what Jarne holds? A big fall, or the trend broken. */
async function alerts(_p: Record<string, unknown>, { log, taskId }: TaskContext) {
  const book = await loadBook();
  const radar = await loadRadar();
  const notes: string[] = [];
  for (const h of book.holdings.filter((x) => !x.core)) {
    const s = await yahooChart(h.ticker, "1y").catch(() => null);
    const m = s ? momentum(s) : null;
    if (!m) continue;
    if (m.fromHigh < -0.2) notes.push(`${h.name ?? h.ticker}: ${Math.round(m.fromHigh * 100)}% onder de top van het jaar. Kijk of het verhaal nog klopt.`);
    if (m.aboveMa200 === false) notes.push(`${h.name ?? h.ticker}: koers onder het gemiddelde van 200 dagen (de trend is gebroken).`);
    const now = [...(radar?.us ?? []), ...(radar?.eu ?? [])].find((p) => p.symbol === h.ticker);
    if (now && now.score < 35) notes.push(`${h.name ?? h.ticker}: radarscore nu ${now.score}: ${now.risks[0] ?? "de signalen zijn zwakker"}.`);
    await sleep(300);
  }
  if (notes.length) await toDigest("beleggen", `Let op bij je aandelen: ${notes.map((n) => n.split(":")[0]).join(", ")} → Beleggen`, { kind: "radar_alerts", key: "radar-alerts" }).catch(() => undefined);
  await log.info(`Beleggingsradar: ${book.holdings.length} posities gecontroleerd, ${notes.length} melding(en)`, undefined, taskId);
  return { notes: notes.length };
}

export async function depositPlan(amount: number) {
  const book = await loadBook();
  const radar = await loadRadar();
  const picks = [...(radar?.us ?? []), ...(radar?.eu ?? [])].filter((p) => p.score >= 55).sort((a, b) => b.score - a.score)
    .map((p) => ({ ticker: p.symbol, name: p.name, score: p.score }));
  return planDeposit(amount, book.plan, book.holdings, picks);
}

export const investAgent: AgentDefinition = {
  id: ID,
  name: "Beleggingsradar",
  phase: 1,
  businessId: "beleggen",
  description:
    "Zoekt elke werkdag in alle grote beursbedrijven (VS en Europa) naar bedrijven waar meerdere signalen tegelijk goed staan: groei die versnelt, winst, een redelijke prijs, een trend die begint en bestuurders die zelf kopen. Legt uit waarom en wat het risico is, verdeelt je stortingen volgens je plan, en waarschuwt als er iets verandert bij wat je hebt. Elke ochtend ook een crypto-overzicht (Coinbase): jouw waarde, de markt, de top 5 op score en welke munten dagen op rij sterk blijven, en elke zondag een test van eenvoudige regels op 4 jaar geschiedenis. Koopt nooit zelf en geeft geen advies.",
  dependsOn: ["database", "claude", "telegram"],
  handlers: { radar_probe: probe, radar_scan: scan, radar_alerts: alerts, crypto_daily: (p, ctx) => cryptoDaily(p, ctx), crypto_refresh: (p, ctx) => cryptoDaily({ ...p, quiet: true }, ctx), crypto_backtest: (p, ctx) => cryptoBacktest(p, ctx),
    // Every agent learns (Jarne, 15 Dec): the shared learning loop (agents/investLearning.ts). Paper only; never trades.
    learn_daily: (_p, ctx) => runInvestLearnDaily({ log: ctx.log, taskId: ctx.taskId }),
    learn_propose: (_p, ctx) => runInvestLearnPropose({ log: ctx.log, taskId: ctx.taskId }),
    learn_retro: (_p, ctx) => runInvestLearnRetro({ log: ctx.log, taskId: ctx.taskId }),
  },
  taskInfo: {
    radar_probe: "De gratis databronnen testen (SEC, Yahoo) en het resultaat in het logboek zetten",
    radar_scan: "Elke werkdag (18:07) alle groeiende beursbedrijven scannen en de top met uitleg en risico's naar Telegram en het dashboard sturen",
    radar_alerts: "Elke werkdag kijken of er iets verandert bij wat je hebt (grote daling, trend gebroken, score gezakt)",
    crypto_daily: "Elke ochtend de crypto-koersen van Coinbase bijwerken (de eerste keer 4 jaar terug), elke munt een score geven en jouw Coinbase-waarde, de markt, de top 5 en de volglijst naar Telegram sturen. Koopt nooit iets.",
    crypto_refresh: "Om 13:18 en 19:18 dezelfde cryptocijfers opnieuw ophalen (Coinbase-waarde, munten, scores) voor het dashboard, zonder bericht. Koopt nooit iets.",
    crypto_backtest: "Elke zondag eenvoudige regels testen op de crypto-geschiedenis (tegen gewoon BTC houden), met kosten en zonder vooruitkijken",
    learn_daily: "Elke nacht om 05:08 (op papier): de top 5 van de dagrapporten tegen BTC na 7 en 30 dagen, welke signalen goed voorspelden, andere score-gewichten getest op de koersgeschiedenis, één onderzoeksvraag met bronnen.",
    learn_propose: "Woensdag en zaterdag om 05:13: hoogstens één test met andere score-gewichten op papier (alleen als ze in beide helften van de geschiedenis winnen, criticus eerst), naar jou. Koopt en verkoopt nooit; de live score blijft.",
    learn_retro: "Elke zondag om 05:18: lessen uit de papierstudie (alleen met nieuwe uitkomsten), richtlijnen bijwerken, één regel in het overzicht. Geen advies.",
  },
  chatTasks: ["radar_probe", "radar_scan", "radar_alerts", "crypto_daily", "crypto_backtest"],
  maxAttempts: { radar_probe: 1, radar_scan: 2, radar_alerts: 2, crypto_daily: 2, crypto_refresh: 1, crypto_backtest: 1, learn_daily: 1, learn_propose: 1, learn_retro: 2 },
};
