// The calm robo-investor (Jarne, 22 Dec: "Ja, bouw deze belegger, maar zorg wel dat hij echt wel geoptimaliseerd
// wordt"). Business `beleggen`. Since 22 Dec a Basis (core, 85%) and a Speelpot (satellite, 15%) (Jarne: "een basis
// met die 85% en met die 15% eens uitschieten; hopelijk de minkant zo veel mogelijk minimaliseren"):
// - Basis: the profile's mix (world equity, euro government bonds, gold), bought and held. It looks once a year (the
//   first run in January) and rebalances only outside a wide band; new money and Speelpot profits fill what is under
//   its target. Jarne's own physical gold/silver counts in its precious-metals block (never traded; a hint only).
// - Speelpot: one rule chosen by the backtest (lib/robo.ts DEFAULT_CS), checked on the first run of each month, with a
//   hard stop on its own peak. Profit flows to the Basis; the Basis never refills it (only new deposits do).
// Every weekday during Xetra hours it values both pots with prices from two sources and journals a plain Dutch reason
// per pot, also when it does nothing.
//
// Modes (setting robo.settings.mode): "papier" (default; fills at the checked price minus the assumed costs) and
// "demo" (the Trading 212 demo account through its API; needs T212_DEMO_API_KEY + T212_DEMO_API_SECRET). Real money
// is not a mode: it does not exist in this code and stays Jarne's decision (CLAUDE.md "Autonomy widened").
import { db, getSetting, setSetting } from "../db.js";
import { checkQuote, metalQuotes, monthlyCloses, yahooQuote } from "../integrations/roboQuotes.js";
import { demoCreds, t212Demo, tickerFor, type Broker } from "../integrations/trading212.js";
import { toDigest, pragueClock } from "../lib/notify.js";
import {
  ASSET_LABEL, ASSETS, bandBreaches, buildOrders, cashFlowTrades, checkPrice, coreMixFor, coreTargetWithPhysical, DEFAULT_CS, DEFAULT_RULES, drawdown, eur, GOLD_MAX, GRAMS_PER_OZ,
  checkGoldPrice, exemptFrom, isNewMonth, largestGap, METAL_LABEL, METAL_PRICE_RULES, pct, pickLots, PROFILES, pp, reconcile, SAT_ASSETS, SAT_STRATEGIES, satelliteSignal, satelliteTarget, splitDeposit, splitTransfer,
  targetWeights, trendState, tradesToTarget, UNIVERSE, weightsOf, zero,
  type Asset, type CoreSatRules, type Metal, type Order, type ProfileId, type Quote, type Rules, type SatAsset, type SatSignal, type SatStop, type TrendState, type Weights,
} from "../lib/robo.js";
import { ledgerSale, type TaxLedger } from "../lib/roboLevers.js";
import { runLeverResearch, runWeeklyReport } from "./roboLearning.js";
import type { AgentDefinition, TaskContext } from "./types.js";

export const ROBO_ID = "robo";
export type Mode = "papier" | "demo";
export type Sleeve = "basis" | "speelpot";
export const SLEEVE_LABEL: Record<Sleeve | "beide", string> = { basis: "Basis", speelpot: "Speelpot", beide: "Basis + Speelpot" };
export interface RoboSettings { profile: ProfileId; startEur: number; mode: Mode; cryptoShare: number; /** Precious metals in the Basis (gold ETF + Jarne's physical metal), 0-15%. */ goldShare: number }
export const DEFAULT_SETTINGS: RoboSettings = { profile: "gebalanceerd", startEur: 10_000, mode: "papier", cryptoShare: 0, goldShare: PROFILES.gebalanceerd.mix.gold };
export interface MetalPrices { at: string; eurPerGram: Partial<Record<Metal, number>>; problems: string[] }
export interface RoboState {
  /** "kern-satelliet" since 22 Dec; a state without it is converted once (15% moved to the Speelpot). */
  structure?: "kern-satelliet";
  startedAt: string | null;
  /** Money of the Basis not yet invested (the start and its share of deposits, minus what was bought). Also in demo:
   * the robo only manages its starting amount, and never more than the broker's free cash. */
  cashEur: number;
  /** Money of the Speelpot not yet invested. */
  satCashEur: number;
  peakEur: number;
  trend: TrendState | null;
  lastMonthly: string | null;
  /** Day of the last yearly look at the Basis (first run in a new calendar year). */
  lastYearly: string | null;
  lastRebalanceDay: string | null;
  orders: { month: string; count: number };
  halt: { at: string; reason: string } | null;
  warnedDrawdown: boolean;
  /** Deposits waiting to be invested (paper), in euro. */
  pendingDeposits: { id: string; eur: number; at: string }[];
  /** The Speelpot: its signal (monthly), its own peak (flows scaled out) and its stop. */
  sat: { signal: SatSignal | null; peakEur: number; stopped: SatStop | null; lastTradeDay: string | null };
  /** What went in and out of each pot, for their own returns. */
  flows: { basisIn: number; speelpotIn: number; speelpotToBasis: number };
  metals: MetalPrices | null;
  /** Slimme punten (22 Dec): this calendar year's sale proceeds for the Czech CZK 100,000 test (old vs young lots). */
  taxLedger?: TaxLedger | null;
  /** The Basis has money to invest but the two-source price check failed (23 Dec: a wrong check listing kept €8,500 in
   * cash). Shown on the dashboard, retried every run, one digest line after WAIT_WARN_RUNS runs; cleared once invested. */
  basisWaiting?: { since: string; why: string; runs: number; warned: boolean; lastDay?: string } | null;
  /** Which source checked each block's price on the last run (23 Dec: Xetra-Gold may be checked against the gram price). */
  priceVia?: Partial<Record<Asset, string>>;
}
/** Runs in a row with the Basis uninvested for a failed price check before Jarne's digest gets one line about it. */
export const WAIT_WARN_RUNS = 3;
const SETTINGS_KEY = "robo.settings";
const stateKey = (mode: Mode) => `robo.state.${mode}`;

export async function loadSettings(): Promise<RoboSettings> {
  const s = { ...DEFAULT_SETTINGS, ...((await getSetting<Partial<RoboSettings>>(SETTINGS_KEY)) ?? {}) };
  if (!Number.isFinite(s.goldShare)) s.goldShare = DEFAULT_SETTINGS.goldShare;
  return s;
}
export async function saveSettings(patch: Partial<RoboSettings>): Promise<RoboSettings> {
  const cur = await loadSettings();
  const next: RoboSettings = { ...cur };
  if (patch.profile && patch.profile in PROFILES) next.profile = patch.profile;
  if (patch.startEur != null && Number.isFinite(patch.startEur) && patch.startEur >= 100 && patch.startEur <= 10_000_000) next.startEur = Math.round(patch.startEur);
  if (patch.mode === "papier" || patch.mode === "demo") next.mode = patch.mode; // there is no third mode
  if (patch.cryptoShare != null && Number.isFinite(patch.cryptoShare)) next.cryptoShare = Math.max(0, Math.min(0.05, patch.cryptoShare));
  if (patch.goldShare != null && Number.isFinite(patch.goldShare)) next.goldShare = Math.round(Math.max(0, Math.min(GOLD_MAX, patch.goldShare)) * 1000) / 1000;
  await setSetting(SETTINGS_KEY, next);
  return next;
}
const freshState = (startEur: number): RoboState => ({
  structure: "kern-satelliet", startedAt: null, cashEur: startEur, satCashEur: 0, peakEur: 0, trend: null, lastMonthly: null, lastYearly: null, lastRebalanceDay: null,
  orders: { month: "", count: 0 }, halt: null, warnedDrawdown: false, pendingDeposits: [], sat: { signal: null, peakEur: 0, stopped: null, lastTradeDay: null },
  flows: { basisIn: 0, speelpotIn: 0, speelpotToBasis: 0 }, metals: null,
});
export async function loadState(mode: Mode, startEur: number): Promise<RoboState> {
  const s = await getSetting<Partial<RoboState>>(stateKey(mode));
  if (!s) return freshState(startEur);
  // A state from before 22 Dec (one pot): keep it, add the new parts; `structure` stays unset so the next run converts.
  const f = freshState(startEur);
  return { ...f, ...s, structure: s.structure, satCashEur: s.satCashEur ?? 0, sat: { ...f.sat, ...(s.sat ?? {}) }, flows: { ...f.flows, ...(s.flows ?? {}) }, lastYearly: s.lastYearly ?? null, metals: s.metals ?? null } as RoboState;
}
const saveState = (mode: Mode, s: RoboState) => setSetting(stateKey(mode), s);

/** Paper deposit (dashboard): invested on the next run, split so both pots move toward 85/15. */
export async function addDeposit(eurAmount: number, now = new Date()): Promise<RoboState> {
  const settings = await loadSettings();
  const s = await loadState("papier", settings.startEur);
  s.pendingDeposits.push({ id: `dep-${now.getTime()}`, eur: Math.round(eurAmount * 100) / 100, at: now.toISOString() });
  await saveState("papier", s);
  return s;
}
/** Lifts a halt after a person (or Claude's work block) checked the cause. Logged in the journal. */
export async function resume(mode: Mode, note: string, now = new Date()): Promise<boolean> {
  const settings = await loadSettings();
  const s = await loadState(mode, settings.startEur);
  if (!s.halt) return false;
  const day = pragueClock(now).day;
  await journal(mode, day, `resume-${now.getTime()}`, "beide", "resume", `Weer aan na controle (${note.slice(0, 200)}); de stop was: ${s.halt.reason}`, { halt: s.halt });
  s.halt = null;
  await saveState(mode, s);
  return true;
}

// ---------- physical metal (Jarne, 22 Dec) ----------

export interface MetalInput { metal: Metal; amount: number; unit: "g" | "oz"; form: string; boughtAt: string; pricePaidEur: number; note?: string }
export function parseMetal(b: Partial<MetalInput>): { ok: true; data: { metal: Metal; grams: number; form: string; boughtAt: Date; pricePaidEur: number; note: string | null } } | { ok: false; error: string } {
  if (b.metal !== "gold" && b.metal !== "silver") return { ok: false, error: "metaal: goud of zilver" };
  const amount = Number(b.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) return { ok: false, error: "gewicht (fijn metaal) groter dan 0" };
  const grams = b.unit === "oz" ? amount * GRAMS_PER_OZ : b.unit === "g" ? amount : NaN;
  if (!Number.isFinite(grams)) return { ok: false, error: "eenheid: g of oz" };
  const day = String(b.boughtAt ?? "");
  const at = new Date(`${day}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(at.getTime()) || at.getTime() > Date.now() + 86_400_000) return { ok: false, error: "aankoopdatum als JJJJ-MM-DD, niet in de toekomst" };
  const paid = Number(b.pricePaidEur);
  if (!Number.isFinite(paid) || paid < 0 || paid > 100_000_000) return { ok: false, error: "betaalde prijs in euro (totaal)" };
  const form = String(b.form ?? "").trim().slice(0, 120) || (b.metal === "gold" ? "goud" : "zilver");
  return { ok: true, data: { metal: b.metal, grams: Math.round(grams * 10_000) / 10_000, form, boughtAt: at, pricePaidEur: Math.round(paid * 100) / 100, note: b.note ? String(b.note).slice(0, 300) : null } };
}
export async function addMetal(b: Partial<MetalInput>) {
  const p = parseMetal(b);
  if (!p.ok) return p;
  const row = await db.roboMetal.create({ data: p.data });
  return { ok: true as const, row };
}
/** Marks a holding as gone (sold or given away); never deleted, so the history stays. */
export async function removeMetal(id: string, now = new Date()): Promise<boolean> {
  const r = await db.roboMetal.updateMany({ where: { id, removedAt: null }, data: { removedAt: now } });
  return r.count > 0;
}

async function journal(mode: Mode, day: string, kind: string, sleeve: Sleeve | "beide", action: string, reason: string, data?: unknown, orders?: unknown) {
  const key = `${mode}:${day}:${kind}:${sleeve}`;
  const row = { day, mode, sleeve, kind: kind.replace(/-\d+$/, ""), action, reason, data: (data ?? undefined) as object | undefined, orders: (orders ?? undefined) as object | undefined };
  await db.roboDecision.upsert({ where: { key }, create: { key, ...row }, update: { ...row, at: new Date() } });
}

export interface Deps {
  now: Date;
  quote: (symbol: string) => Promise<Quote | null>;
  /** The second price: another source for the same Xetra line, or another listing of the same ISIN. */
  check: (symbol: string, otherListings: string[]) => Promise<Quote | null>;
  closes: (symbol: string, now: Date) => Promise<number[]>;
  metal: (metal: Metal) => Promise<[Quote | null, Quote | null]>;
  broker: Broker | null;
  digest: (line: string) => Promise<void>;
  rules?: Rules;
  cs?: CoreSatRules;
}

export function realDeps(now = new Date()): Deps {
  const creds = demoCreds();
  return {
    now,
    quote: (s) => yahooQuote(s),
    check: (s, o) => checkQuote(s, o),
    closes: (s, n) => monthlyCloses(s, n),
    metal: (m) => metalQuotes(m),
    broker: creds ? t212Demo(creds) : null,
    digest: (line) => toDigest("beleggen", line, { kind: "robo" }),
  };
}

const BLOCKS = ["equity", "bonds", "gold", "cash"] as const;
const symbolOf = (a: Asset) => (a === "crypto" ? "BTC-EUR" : UNIVERSE[a].symbol);
const round2 = (x: number) => Math.round(x * 100) / 100;
const sumV = (v: Record<Asset, number>) => ASSETS.reduce((s, a) => s + v[a], 0);

export interface PotResult { action: string; reason: string }
export interface RunResult { action: string; reason: string; orders: Order[]; basis?: PotResult; speelpot?: PotResult }

/** One run: value both pots, check, decide, (maybe) trade, journal per pot. Safe to re-run the same day: orders are keyed. */
export async function runRobo(deps: Deps): Promise<RunResult> {
  const rules = deps.rules ?? DEFAULT_RULES;
  const cs = deps.cs ?? DEFAULT_CS;
  const settings = await loadSettings();
  const mode = settings.mode;
  const now = deps.now;
  const day = pragueClock(now).day;
  const month = day.slice(0, 7);
  const st = await loadState(mode, settings.startEur);
  const coreMix: Weights = coreMixFor(settings.profile, settings.goldShare);
  const coreRules: Rules = { ...rules, trend: { ...rules.trend, on: cs.core.trend } };
  const both = async (kind: string, action: string, reason: string, data?: unknown): Promise<RunResult> => {
    await journal(mode, day, kind, "beide", action, reason, data);
    await saveState(mode, st);
    return { action, reason, orders: [] };
  };

  if (st.halt) return both("daily", "halt", `Staat stil sinds ${st.halt.at.slice(0, 10)}: ${st.halt.reason}. Niets gedaan tot het nagekeken is.`);
  if (mode === "demo" && !deps.broker) return both("daily", "hold", "Demo gekozen, maar de Trading 212-demosleutel staat niet in Railway (T212_DEMO_API_KEY en T212_DEMO_API_SECRET): niets gedaan.");
  if (settings.cryptoShare > 0) return both("daily", "hold", "Een crypto-deel is ingesteld, maar de crypto-koppeling (BTC/ETH) is nog niet gebouwd: niets gedaan. Zet het crypto-deel op 0 of laat de koppeling eerst bouwen.");

  /** Marks (or keeps) the Basis as waiting for a price check; after WAIT_WARN_RUNS runs one digest line. Returns the
   * extra text for the decision. */
  const basisWaits = async (problems: string[]): Promise<string> => {
    if (st.cashEur < rules.caps.minOrderEur) return "";
    const prev = st.basisWaiting;
    const w = { since: prev?.since ?? day, why: problems.join("; "), runs: (prev?.runs ?? 0) + (prev?.lastDay === day ? 0 : 1), warned: prev?.warned ?? false, lastDay: day };
    st.basisWaiting = w;
    if (w.runs >= WAIT_WARN_RUNS && !w.warned) {
      w.warned = true;
      await deps.digest(`Robo-belegger (${mode}): de Basis staat sinds ${w.since} nog in cash (${eur(st.cashEur)}): koerscheck mislukt (${w.why}). Zie Beleggen → Rustige belegger.`);
    }
    return w.runs > 1 ? ` Wacht al ${w.runs} rondes (sinds ${w.since}).` : "";
  };

  // 1. Prices from two sources for all four ETFs (the Speelpot can hold any of them).
  const lots = await db.roboLot.findMany({ where: { mode, qty: { gt: 0 } } });
  const held: Record<Sleeve, Record<Asset, number>> = { basis: zero(), speelpot: zero() };
  for (const l of lots) held[(l.sleeve === "speelpot" ? "speelpot" : "basis") as Sleeve][l.asset as Asset] += l.qty;
  const prices: Partial<Record<Asset, number>> = {};
  const priceProblems: string[] = [];
  const ageDays = (q: Quote) => (now.getTime() - Date.parse(q.at)) / 86_400_000;
  /** The Xetra line under its first Yahoo spelling with a fresh quote (else the first quote at all, so its age shows). */
  const mainQuote = async (ins: (typeof UNIVERSE)[keyof typeof UNIVERSE]) => {
    let first: Quote | null = null;
    for (const s of [ins.symbol, ...ins.aliases]) {
      const q = await deps.quote(s).catch(() => null);
      if (q && ageDays(q) <= rules.price.maxAgeDays) return q;
      first ??= q;
    }
    return first;
  };
  // Spot gold, fetched once per run: Xetra-Gold's second price when no other listing of the bond answers.
  const metalCache = new Map<Metal, Promise<[Quote | null, Quote | null]>>();
  const metalOnce = (m: Metal) => {
    if (!metalCache.has(m)) metalCache.set(m, deps.metal(m).catch(() => [null, null] as [null, null]));
    return metalCache.get(m)!;
  };
  const priceVia: Partial<Record<Asset, string>> = {};
  for (const a of BLOCKS) {
    const ins = UNIVERSE[a];
    const [qa, qb] = await Promise.all([mainQuote(ins), deps.check(ins.symbol, ins.checkSymbols).catch(() => null)]);
    const listingFresh = !!qb && ageDays(qb) <= rules.price.maxAgeDays;
    const plain = checkPrice(ins.symbol, qa, qb, now, rules.price);
    const c: { ok: true; price: number; via: string } | { ok: false; why: string } = ins.gramsPerUnit
      ? checkGoldPrice(ins.symbol, qa, qb, listingFresh ? [null, null] : await metalOnce("gold"), ins.gramsPerUnit, now, rules.price)
      : plain.ok ? { ...plain, via: qb!.source } : plain;
    if (c.ok) { prices[a] = c.price; priceVia[a] = c.via; }
    else priceProblems.push(c.why);
  }
  st.priceVia = priceVia;

  // EUR/CZK for the Czech sale ledger (CZK 100,000 test); one try, a sane range, else 25.
  const fx = await deps.quote("EURCZK=X").catch(() => null);
  const czkPerEur = fx && fx.price > 15 && fx.price < 40 ? fx.price : 25;
  const taxLines: Record<Sleeve, string[]> = { basis: [], speelpot: [] };

  // 2. Demo: the broker's positions must match our lots (both pots together), and its free cash is our cash.
  const tickers: Partial<Record<Asset, string>> = {};
  let brokerFree = Infinity;
  if (mode === "demo" && deps.broker) {
    const ins = await deps.broker.instruments();
    for (const a of BLOCKS) {
      const t = tickerFor(ins, UNIVERSE[a].isin);
      if (t) tickers[a] = t;
    }
    const missing = BLOCKS.filter((a) => !tickers[a]);
    if (missing.length) return both("daily", "hold", `Trading 212 heeft geen euro-notering voor ${missing.map((a) => `${ASSET_LABEL[a]} (${UNIVERSE[a].isin})`).join(", ")}: niets gedaan.`);
    const pos = await deps.broker.positions();
    const ours: Record<string, number> = {}, theirs: Record<string, number> = {};
    for (const a of BLOCKS) ours[tickers[a]!] = held.basis[a] + held.speelpot[a];
    for (const p of pos) theirs[p.ticker] = p.quantity;
    const rec = reconcile(ours, theirs, 1e-3);
    if (!rec.ok) {
      st.halt = { at: now.toISOString(), reason: `afstemming met Trading 212 klopt niet (${rec.diffs.join("; ")})` };
      await deps.digest(`Robo-belegger (demo) staat stil: afstemming met Trading 212 klopt niet. Zie Beleggen → Rustige belegger.`);
      return both("daily", "halt", `Gestopt: wat wij denken te hebben verschilt van wat Trading 212 zegt (${rec.diffs.join("; ")}). Geen orders tot het nagekeken is.`);
    }
    brokerFree = (await deps.broker.cash()).free;
  }
  const unknown = await db.roboOrder.count({ where: { mode, status: { in: ["planned", "unknown"] } } });
  if (unknown) {
    st.halt = { at: now.toISOString(), reason: `${unknown} order(s) zonder bevestigde uitkomst` };
    return both("daily", "halt", `Gestopt: ${unknown} order(s) zonder bevestigde uitkomst. Eerst nakijken bij de broker, nooit opnieuw versturen.`);
  }

  // 3. Value. A holding without a checked price cannot be valued: no decision today.
  const heldNoPrice = BLOCKS.filter((a) => (held.basis[a] > 0 || held.speelpot[a] > 0) && prices[a] == null);
  if (heldNoPrice.length) {
    const waiting = await basisWaits(priceProblems);
    const why = priceProblems.join("; ");
    const text = st.cashEur >= rules.caps.minOrderEur
      ? `Basis nog niet belegd: koerscheck mislukt (${why}). Geen order vandaag in beide potten: ${eur(st.cashEur)} van de Basis blijft in cash tot twee koersen kloppen; de volgende ronde (werkdag 16:47) probeert opnieuw.${waiting}`
      : `Geen order vandaag: ${why}.`;
    return both("daily", "hold", text, { priceProblems });
  }
  const valuesOf = (sl: Sleeve) => { const v: Record<Asset, number> = zero(); for (const a of BLOCKS) v[a] = held[sl][a] * (prices[a] ?? 0); return v; };
  const coreVals = valuesOf("basis"), satVals = valuesOf("speelpot");

  // Jarne's physical metal: two spot sources; a failed check keeps yesterday's price (≤ 7 days) and says so.
  const metalRows = await db.roboMetal.findMany({ where: { removedAt: null } });
  const gramsOf = (m: Metal) => metalRows.filter((r) => r.metal === m).reduce((s, r) => s + r.grams, 0);
  const metalPrices: MetalPrices = { at: now.toISOString(), eurPerGram: {}, problems: [] };
  for (const m of ["gold", "silver"] as const) {
    if (!gramsOf(m) && m === "silver") continue;
    const [a, b] = await metalOnce(m);
    const c = checkPrice(`${METAL_LABEL[m]} spot`, a, b, now, METAL_PRICE_RULES);
    if (c.ok) metalPrices.eurPerGram[m] = c.price;
    else {
      const old = st.metals?.eurPerGram[m];
      const age = st.metals ? (now.getTime() - Date.parse(st.metals.at)) / 86_400_000 : Infinity;
      if (old && age <= 7) { metalPrices.eurPerGram[m] = old; metalPrices.problems.push(`${c.why}; prijs van ${st.metals!.at.slice(0, 10)} gebruikt`); }
      else if (gramsOf(m) > 0) metalPrices.problems.push(c.why);
    }
  }
  const metalNoPrice = (["gold", "silver"] as const).filter((m) => gramsOf(m) > 0 && metalPrices.eurPerGram[m] == null);
  st.metals = { ...metalPrices, at: metalNoPrice.length ? st.metals?.at ?? metalPrices.at : metalPrices.at };
  if (metalNoPrice.length) return both("daily", "hold", `Geen order vandaag: je fysieke ${metalNoPrice.map((m) => METAL_LABEL[m]).join(" en ")} is niet te waarderen (${metalPrices.problems.join("; ")}), dus de Basis kan zijn mix niet berekenen.`);
  const physicalEur = (["gold", "silver"] as const).reduce((s, m) => s + gramsOf(m) * (metalPrices.eurPerGram[m] ?? 0), 0);

  const deposit = st.pendingDeposits.reduce((s, d) => s + d.eur, 0);
  let coreTotal = sumV(coreVals) + st.cashEur + physicalEur;
  let satTotal = sumV(satVals) + st.satCashEur;
  const totalEur = coreTotal + satTotal + deposit;
  st.peakEur = Math.max(st.peakEur, totalEur);
  const dd = drawdown(totalEur, st.peakEur);
  if (dd <= rules.drawdown.warn && !st.warnedDrawdown) {
    st.warnedDrawdown = true;
    await deps.digest(`Robo-belegger (${mode}): ${pct(dd)} onder de top (${eur(st.peakEur)} → ${eur(totalEur)}). Niets verkocht uit paniek; de regels doen het werk.`);
  } else if (dd > rules.drawdown.warn / 2) st.warnedDrawdown = false;

  // 4. Signals: the Basis' trend (only if the test put it there) and the Speelpot's rule, on the first run of a month.
  const newMonth = isNewMonth(day, st.lastMonthly);
  const newYear = !st.lastYearly || day.slice(0, 4) > st.lastYearly.slice(0, 4);
  let signalLine = "";
  if (newMonth || !st.sat.signal) {
    const closes: Record<SatAsset, number[]> = { equity: [], bonds: [], gold: [], cash: [] };
    for (const a of SAT_ASSETS) {
      for (const s of [UNIVERSE[a].symbol, ...UNIVERSE[a].aliases]) {
        closes[a] = await deps.closes(s, now).catch(() => [] as number[]);
        if (closes[a].length) break;
      }
    }
    const sig = satelliteSignal(cs.satellite.strategy, closes, cs.satellite);
    if (sig) {
      if (st.sat.signal && st.sat.signal.key !== sig.key) signalLine = `Nieuw signaal: ${st.sat.signal.key} → ${sig.key}. `;
      st.sat.signal = sig;
    } else if (!st.sat.signal) signalLine = `Signaal nog niet te berekenen (minder dan ${cs.satellite.momMonths + 1} maandkoersen): de Speelpot wacht in de geldmarkt. `;
    if (cs.core.trend) {
      const ts = trendState(closes.equity, st.trend?.on ?? null, coreRules.trend);
      if (ts) st.trend = ts;
    }
    st.lastMonthly = day;
  }
  if (st.orders.month !== month) st.orders = { month, count: 0 };
  // The Speelpot's own peak (flows scaled out when money moves) and its stop.
  st.sat.peakEur = Math.max(st.sat.peakEur, satTotal);
  const satDd = st.sat.peakEur > 0 ? Math.min(0, satTotal / st.sat.peakEur - 1) : 0;
  const satT = satelliteTarget(st.sat.signal, satDd, st.sat.stopped, cs.satellite.stopPct, day);
  st.sat.stopped = satT.stopped;
  if (satT.event === "resume") st.sat.peakEur = satTotal;
  if (satT.event === "stop") await deps.digest(`Robo-belegger (${mode}): Speelpot-stop, ${pct(satDd)} onder zijn top: alles naar de geldmarkt tot het signaal draait. De Basis blijft staan.`);

  const goldPrice = metalPrices.eurPerGram.gold ?? null;
  const coreTargetNow = () => {
    const ct = coreTargetWithPhysical(coreMix, coreTotal, physicalEur, goldPrice);
    const t = targetWeights(ct.weights, { trend: cs.core.trend ? st.trend : null, cov: null, drawdown: dd, currentEquity: 0 }, coreRules);
    return { ...ct, weights: t.weights, reasons: t.reasons };
  };
  let coreT = coreTargetNow();

  // 5. What happens today, per pot.
  const converting = Boolean(st.startedAt) && st.structure !== "kern-satelliet";
  const kind = !st.startedAt ? "start" : converting ? "omzetting" : deposit > 0 ? "deposit" : newYear ? "yearly" : newMonth ? "monthly" : "daily";
  const executed: Order[] = [];
  const executedSleeve = new Map<string, Sleeve>();
  const dropped: string[] = [];
  const res: Record<Sleeve, PotResult> = { basis: { action: "none", reason: "" }, speelpot: { action: "none", reason: "" } };
  const cash = { basis: () => st.cashEur, speelpot: () => st.satCashEur };
  const addCash = (sl: Sleeve, x: number) => { if (sl === "basis") st.cashEur = round2(st.cashEur + x); else st.satCashEur = round2(st.satCashEur + x); };

  /** Turns euro amounts of one pot into orders and executes them (paper fill or demo market order); sells first. */
  const execute = async (sl: Sleeve, amounts: Record<Asset, number>): Promise<Order[]> => {
    const { orders, dropped: dr } = buildOrders(amounts, prices, {
      day, decisionKey: `${kind}-${sl}`, rules, state: { ordersThisMonth: st.orders.count, lastRebalanceDay: st.lastRebalanceDay }, portfolioEur: totalEur,
      symbols: Object.fromEntries(BLOCKS.map((a) => [a, symbolOf(a)])), holdingsQty: held[sl],
    });
    dropped.push(...dr);
    const done: Order[] = [];
    for (const o of orders) {
      if (st.halt) break;
      if (await db.roboOrder.findUnique({ where: { key: o.key } })) continue; // a re-run of the same decision
      const costEur = round2(o.eur * (o.asset === "crypto" ? 0.005 : UNIVERSE[o.asset as Exclude<Asset, "crypto">].tradeCostPct / 100));
      let qty = o.qty;
      if (o.side === "buy") {
        const affordable = Math.floor(((Math.min(cash[sl](), brokerFree) - costEur) / o.price) * 1e4) / 1e4;
        qty = Math.min(qty, affordable);
        if (qty * o.price < rules.caps.minOrderEur) continue;
      }
      const value = round2(qty * o.price);
      await db.roboOrder.create({ data: { key: o.key, decisionKey: `${mode}:${day}:${kind}:${sl}`, mode, day, sleeve: sl, asset: o.asset, symbol: o.symbol, side: o.side, qty, priceEur: o.price, eur: value, costEur, status: "planned" } });
      if (mode === "demo") {
        try {
          const r = await deps.broker!.marketOrder(tickers[o.asset]!, o.side === "buy" ? qty : -qty);
          await db.roboOrder.update({ where: { key: o.key }, data: { status: "sent", brokerId: String(r.id) } });
        } catch (e) {
          const msg = (e as Error).message.slice(0, 300);
          const status = (e as { status?: number }).status;
          const definite = status != null && status >= 400 && status < 500; // refused: nothing was placed
          await db.roboOrder.update({ where: { key: o.key }, data: { status: definite ? "failed" : "unknown", error: msg } });
          st.halt = { at: now.toISOString(), reason: `order ${o.side === "buy" ? "kopen" : "verkopen"} ${ASSET_LABEL[o.asset]} (${SLEEVE_LABEL[sl]}) mislukte (${msg})` };
          await deps.digest(`Robo-belegger (demo) staat stil: een order mislukte. Zie Beleggen → Rustige belegger.`);
          break;
        }
      } else {
        await db.roboOrder.update({ where: { key: o.key }, data: { status: "filled" } });
      }
      // Book it: lots with their purchase date per pot; a sale takes the oldest lots past 3 years first (Czech time test).
      if (o.side === "buy") {
        brokerFree -= value + costEur;
        await db.roboLot.create({ data: { mode, sleeve: sl, asset: o.asset, symbol: o.symbol, qty, qtyBought: qty, priceEur: o.price, boughtAt: now, orderKey: o.key } });
        addCash(sl, -value - costEur);
        held[sl][o.asset] += qty;
      } else {
        const mine = lots.filter((l) => l.asset === o.asset && (l.sleeve === "speelpot" ? "speelpot" : "basis") === sl).map((l) => ({ id: l.id, symbol: l.symbol, qty: l.qty, priceEur: l.priceEur, boughtAt: l.boughtAt.toISOString() }));
        const picks = pickLots(mine, qty, now);
        for (const p of picks) {
          const l = lots.find((x) => x.id === p.id)!;
          l.qty -= p.qty;
          await db.roboLot.update({ where: { id: p.id }, data: { qty: Math.max(0, Math.round(l.qty * 1e6) / 1e6) } });
        }
        // Slimme punten: which part of this sale is free under the Czech time test or the CZK 100,000 of this year.
        const t = ledgerSale(st.taxLedger, picks, o.price, now, czkPerEur);
        st.taxLedger = t.ledger;
        if (t.line) taxLines[sl].push(`${ASSET_LABEL[o.asset]}: ${t.line}`);
        addCash(sl, value - costEur);
        held[sl][o.asset] -= qty;
      }
      done.push({ ...o, qty, eur: value });
      executedSleeve.set(o.key, sl);
      st.orders.count++;
    }
    executed.push(...done);
    return done;
  };
  const list = (os: Order[]) => os.map((o) => `${o.side === "buy" ? "koop" : "verkoop"} ${eur(o.eur)} ${ASSET_LABEL[o.asset]} (${o.qty} × ${o.price.toFixed(2)})`).join(", ");
  const needsPrice = (amounts: Record<Asset, number>) => BLOCKS.filter((a) => Math.abs(amounts[a]) >= rules.caps.minOrderEur && prices[a] == null);
  const satLine = `${signalLine}${satT.reason}`;
  const curW = (sl: Sleeve, extraCash: number) => {
    const v = valuesOf(sl);
    const w = weightsOf(v);
    const tot = w.total + extraCash;
    const out = zero();
    for (const a of ASSETS) out[a] = tot > 0 ? v[a] / tot : 0;
    return out;
  };
  const physicalLine = () => (physicalEur > 0 ? ` Fysiek edelmetaal ${eur(physicalEur)} telt mee in het goudblok. ${coreT.hint}` : "");
  let basisHeldForPrice = false;
  const potDo = async (sl: Sleeve, amounts: Record<Asset, number>, why: string, action: string) => {
    const miss = needsPrice(amounts);
    if (miss.length) {
      if (sl === "basis" && st.cashEur >= rules.caps.minOrderEur) {
        // Never a partial Basis and never one price: wait in cash, say so plainly, try again next run.
        basisHeldForPrice = true;
        res[sl] = { action: "hold", reason: `Basis nog niet belegd: koerscheck mislukt (${priceProblems.join("; ")}). ${eur(st.cashEur)} blijft in cash: geen order zonder twee kloppende koersen; de volgende ronde (werkdag 16:47) probeert opnieuw. ${why}` };
      } else res[sl] = { action: "hold", reason: `${why} Maar geen order vandaag: ${priceProblems.join("; ")}.` };
      return;
    }
    const os = await execute(sl, amounts);
    const tax = taxLines[sl].splice(0).join(" ");
    res[sl] = os.length ? { action, reason: `${why} Orders: ${list(os)}.${tax ? ` ${tax}` : ""}` } : { action: "none", reason: `${why} Geen order nodig of mogelijk.` };
  };

  if (kind === "start") {
    // Start: 85/15 of everything (money + physical metal); the Speelpot never gets more than the money there is.
    const money = st.cashEur;
    const sat = round2(Math.min(money, (1 - cs.coreShare) * (money + physicalEur)));
    st.cashEur = round2(money - sat);
    st.satCashEur = sat;
    st.flows = { basisIn: st.cashEur, speelpotIn: sat, speelpotToBasis: 0 };
    coreTotal = st.cashEur + physicalEur;
    satTotal = sat;
    st.sat.peakEur = sat;
    coreT = coreTargetNow();
    await potDo("basis", tradesToTarget(coreVals, coreT.weights, st.cashEur), `Start met ${eur(money)} (${mode}): ${eur(st.cashEur)} naar de Basis, profiel ${PROFILES[settings.profile].label} (${PROFILES[settings.profile].line}${settings.goldShare !== PROFILES[settings.profile].mix.gold ? `, goud ${pct(settings.goldShare, 0)}` : ""}), kopen en houden.${physicalLine()}`, "start");
    await potDo("speelpot", tradesToTarget(satVals, satT.weights, st.satCashEur), `Start: ${eur(sat)} naar de Speelpot (${SAT_STRATEGIES[cs.satellite.strategy].label}). ${satLine}`, "start");
  } else if (converting) {
    // One-time conversion of the one-pot robo (before 22 Dec): sell 15% from the Basis, give it to the Speelpot.
    const sat = round2((1 - cs.coreShare) * (coreTotal + satTotal));
    const sell = tradesToTarget(coreVals, coreT.weights, st.cashEur - sat);
    for (const a of BLOCKS) sell[a] = Math.min(0, sell[a]);
    await potDo("basis", sell, `Omzetting naar Basis 85% + Speelpot 15% (Jarne, 22 dec): de Basis verkoopt wat boven zijn doel zit om ${eur(sat)} aan de Speelpot te geven (eenmalig).`, "rebalance");
    const give = round2(Math.min(sat, Math.max(0, st.cashEur)));
    addCash("basis", -give);
    addCash("speelpot", give);
    st.flows = { basisIn: round2(coreTotal - give), speelpotIn: give, speelpotToBasis: 0 };
    st.sat.peakEur = give;
    await potDo("speelpot", tradesToTarget(satVals, satT.weights, st.satCashEur), `Speelpot gestart met ${eur(give)}. ${satLine}`, "start");
    st.structure = "kern-satelliet";
  } else if (kind === "deposit") {
    const split = splitDeposit(coreTotal, satTotal, deposit, cs.coreShare);
    addCash("basis", split.core);
    addCash("speelpot", split.sat);
    st.flows.basisIn = round2(st.flows.basisIn + split.core);
    st.flows.speelpotIn = round2(st.flows.speelpotIn + split.sat);
    if (satTotal > 0) st.sat.peakEur *= (satTotal + split.sat) / satTotal; else st.sat.peakEur = split.sat;
    st.pendingDeposits = [];
    coreTotal += split.core;
    coreT = coreTargetNow();
    await potDo("basis", cashFlowTrades(coreVals, coreT.weights, st.cashEur), `${eur(deposit)} gestort: ${eur(split.core)} naar de Basis, eerst wat onder zijn doel zit (dan hoeft er niets verkocht te worden).${physicalLine()}`, "deposit");
    await potDo("speelpot", tradesToTarget(satVals, satT.weights, st.satCashEur), `${eur(split.sat)} naar de Speelpot${split.sat > deposit * (1 - cs.coreShare) + 0.01 ? " (hij zat onder zijn 15%: nieuw geld vult hem bij, de Basis nooit)" : ""}. ${satLine}`, "deposit");
  } else {
    // a. Money between the pots: profit from the Speelpot to the Basis (yearly, or past its upper band).
    const tr = splitTransfer(coreTotal, satTotal, cs, newYear);
    let move = 0;
    if (tr.move > 0) {
      move = round2(tr.move);
      const satAfter = satTotal - move;
      st.sat.peakEur *= satAfter / satTotal;
    }
    // b. Speelpot: trade on a new signal, a stop, or money leaving; otherwise only outside its band.
    const sw = curW("speelpot", st.satCashEur);
    const breaches = bandBreaches(sw, satT.weights, { bandPp: cs.satellite.bandPp, bandRel: cs.satellite.bandRel });
    const idle = st.satCashEur >= rules.caps.minOrderEur;
    const sinceTrade = st.sat.lastTradeDay ? (Date.parse(day) - Date.parse(st.sat.lastTradeDay)) / 86_400_000 : Infinity;
    const signalChanged = Boolean(signalLine) || newMonth;
    if (breaches.length && !move && !satT.event && !idle && !signalChanged && sinceTrade < rules.caps.minDaysBetweenRebalances) {
      res.speelpot = { action: "none", reason: `${satLine} Buiten de band (${breaches.map((b) => `${ASSET_LABEL[b.asset]} ${pct(b.current)} vs ${pct(b.target)}`).join(", ")}), maar de vorige herschikking was ${Math.round(sinceTrade)} dag(en) geleden (minstens ${rules.caps.minDaysBetweenRebalances}): wachten.` };
    } else if (move > 0 || satT.event || breaches.length || idle) {
      const amounts = tradesToTarget(satVals, satT.weights, st.satCashEur - move);
      const why = move > 0 ? `${tr.reason} ${satLine}` : satT.event === "stop" ? satT.reason : breaches.length ? `${satLine} Herschikken: ${breaches.map((b) => `${ASSET_LABEL[b.asset]} ${pct(b.current)} → ${pct(b.target)}`).join(", ")}.` : `${satLine} ${eur(st.satCashEur)} stond nog niet belegd.`;
      await potDo("speelpot", amounts, why.trim(), satT.event === "stop" ? "stop" : move > 0 ? "transfer" : "rebalance");
      if (res.speelpot.action !== "hold") st.sat.lastTradeDay = day;
      if (move > 0 && res.speelpot.action !== "hold") {
        const give = round2(Math.min(move, Math.max(0, st.satCashEur)));
        addCash("speelpot", -give);
        addCash("basis", give);
        st.flows.speelpotToBasis = round2(st.flows.speelpotToBasis + give);
      }
    } else {
      const g = largestGap(sw, satT.weights);
      res.speelpot = { action: "none", reason: `${satLine} Geen actie: grootste afwijking ${ASSET_LABEL[g.asset]} ${pp(g.diff)}.${tr.reason ? ` ${tr.reason}` : ""}`.trim() };
    }
    // c. Basis: once a year (January) outside the wide band; otherwise only invests idle money (deposits, Speelpot profit).
    coreTotal = sumV(valuesOf("basis")) + st.cashEur + physicalEur;
    coreT = coreTargetNow();
    // Compared on what the robo can trade: physical metal over its target must not trigger a "rebalance" every January.
    const tradableW = curW("basis", st.cashEur);
    const coreBreaches = bandBreaches(tradableW, coreT.weights, { bandPp: cs.core.bandPp, bandRel: cs.core.bandRel });
    const trendSwitch = cs.core.trend && newMonth && bandBreaches(curW("basis", st.cashEur), coreT.weights, coreRules).length > 0;
    if ((newYear && coreBreaches.length) || trendSwitch) {
      await potDo("basis", tradesToTarget(valuesOf("basis"), coreT.weights, st.cashEur), `Jaarlijkse blik op de Basis: ${coreBreaches.map((b) => `${ASSET_LABEL[b.asset]} ${pct(b.current)} (doel ${pct(b.target)}, band ${cs.core.bandPp} pp)`).join(", ")}: terug naar de mix; verkopen eerst uit aankopen ouder dan 3 jaar.${physicalLine()}`, "rebalance");
      if (res.basis.action === "rebalance") st.lastRebalanceDay = day;
    } else if (st.cashEur >= rules.caps.minOrderEur) {
      await potDo("basis", cashFlowTrades(valuesOf("basis"), coreT.weights, st.cashEur), `${eur(st.cashEur)} in de Basis ${move > 0 ? "(winst uit de Speelpot)" : "nog niet belegd"}: koopt wat onder zijn doel zit, verkoopt niets.${physicalLine()}`, move > 0 ? "transfer" : "rebalance");
    } else {
      const g = largestGap(tradableW, coreT.weights);
      res.basis = { action: "none", reason: `${newYear ? "Jaarlijkse blik op de Basis: alles binnen de band" : "Basis: kopen en houden, kijkt in januari"} (grootste afwijking ${ASSET_LABEL[g.asset]} ${pp(g.diff)}, band ${cs.core.bandPp} pp).${physicalLine()}`.trim() };
    }
  }
  // The yearly look happens in the normal path (or the start); a deposit or conversion day leaves it for the next run.
  if (newYear && (kind === "start" || kind === "yearly" || kind === "monthly" || kind === "daily")) st.lastYearly = day;
  if (!st.startedAt) st.startedAt = now.toISOString();
  if (dropped.length) {
    for (const sl of ["basis", "speelpot"] as const) if (res[sl].action !== "hold") res[sl].reason += ` Niet gedaan: ${[...new Set(dropped)].join("; ")}.`;
  }
  if (st.halt) for (const sl of ["basis", "speelpot"] as const) res[sl].reason += ` Daarna gestopt: ${st.halt.reason}.`;
  if (basisHeldForPrice) res.basis.reason += await basisWaits(priceProblems);
  else if (st.cashEur < rules.caps.minOrderEur) st.basisWaiting = null;
  const context = { profile: settings.profile, totalEur: round2(totalEur), drawdown: dd, prices, priceProblems, physicalEur: round2(physicalEur), signal: st.sat.signal, stopped: st.sat.stopped };
  await snapshot();
  for (const sl of ["basis", "speelpot"] as const) {
    const os = executed.filter((o) => executedSleeve.get(o.key) === sl);
    await journal(mode, day, kind, sl, res[sl].action, res[sl].reason.replace(/\s+/g, " ").trim(), context, os.length ? os : undefined);
  }
  await saveState(mode, st);
  const action = res.basis.action !== "none" ? res.basis.action : res.speelpot.action;
  if (executed.length && kind !== "start") await deps.digest(`Robo-belegger (${mode}): ${(["basis", "speelpot"] as const).filter((sl) => res[sl].action !== "none").map((sl) => `${SLEEVE_LABEL[sl]} ${res[sl].action}`).join(", ")}: ${list(executed)}.`);
  return { action, reason: `Basis: ${res.basis.reason} Speelpot: ${res.speelpot.reason}`.replace(/\s+/g, " ").trim(), orders: executed, basis: res.basis, speelpot: res.speelpot };

  async function snapshot() {
    const fresh = await db.roboLot.findMany({ where: { mode, qty: { gt: 0 } } });
    const v: Record<Sleeve, Record<Asset, number>> = { basis: zero(), speelpot: zero() };
    for (const l of fresh) v[(l.sleeve === "speelpot" ? "speelpot" : "basis") as Sleeve][l.asset as Asset] += l.qty * (prices[l.asset as Asset] ?? l.priceEur);
    const pending = st.pendingDeposits.reduce((s, d) => s + d.eur, 0);
    const coreEur = sumV(v.basis) + st.cashEur + physicalEur;
    const satEur = sumV(v.speelpot) + st.satCashEur;
    const value = round2(coreEur + satEur + pending);
    st.peakEur = Math.max(st.peakEur, value);
    st.sat.peakEur = Math.max(st.sat.peakEur, satEur);
    const all = zero();
    for (const a of ASSETS) all[a] = v.basis[a] + v.speelpot[a] + (a === "gold" ? physicalEur : 0);
    const wAll = weightsOf(all).weights;
    const coreW = zero(), satW = zero();
    for (const a of ASSETS) { coreW[a] = coreEur > 0 ? (v.basis[a] + (a === "gold" ? physicalEur : 0)) / coreEur : 0; satW[a] = satEur > 0 ? v.speelpot[a] / satEur : 0; }
    const sleeves = {
      basis: { eur: round2(coreEur), weights: coreW, physicalEur: round2(physicalEur), cashEur: round2(st.cashEur) },
      speelpot: { eur: round2(satEur), weights: satW, peakEur: round2(st.sat.peakEur), drawdown: st.sat.peakEur > 0 ? Math.min(0, satEur / st.sat.peakEur - 1) : 0, cashEur: round2(st.satCashEur), key: st.sat.stopped ? "cash" : st.sat.signal?.key ?? "cash" },
    };
    const row = { valueEur: value, cashEur: round2(st.cashEur + st.satCashEur), peakEur: round2(st.peakEur), drawdown: drawdown(value, st.peakEur), weights: wAll as unknown as object, sleeves: sleeves as unknown as object, at: now };
    await db.roboSnapshot.upsert({ where: { mode_day: { mode, day } }, create: { mode, day, ...row }, update: row });
  }
}

// ---------- the dashboard's view ----------

export async function roboView(limit = 40) {
  const settings = await loadSettings();
  const mode = settings.mode;
  const st = await loadState(mode, settings.startEur);
  const [decisions, snapshots, lots, orders, metals] = await Promise.all([
    db.roboDecision.findMany({ where: { mode }, orderBy: { at: "desc" }, take: limit }),
    db.roboSnapshot.findMany({ where: { mode }, orderBy: { day: "asc" }, take: 2000 }),
    db.roboLot.findMany({ where: { mode, qty: { gt: 0 } }, orderBy: { boughtAt: "asc" } }),
    db.roboOrder.findMany({ where: { mode }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.roboMetal.findMany({ orderBy: { boughtAt: "asc" } }),
  ]);
  const last = snapshots.at(-1) ?? null;
  type SleevesJson = { basis: { eur: number; weights: Weights; physicalEur: number }; speelpot: { eur: number; weights: Weights; peakEur: number; drawdown: number; key: string } };
  const sl = (last?.sleeves ?? null) as SleevesJson | null;
  const coreMix = coreMixFor(settings.profile, settings.goldShare);
  const cs = DEFAULT_CS;
  const ret = (value: number, inn: number, out = 0) => (inn > 0 ? (value + out - inn) / inn : null);
  const peakOf = (key: "basis" | "speelpot") => {
    let peak = 0, dd = 0;
    for (const s of snapshots) { const v = (s.sleeves as SleevesJson | null)?.[key]?.eur; if (v == null) continue; peak = Math.max(peak, v); dd = peak > 0 ? v / peak - 1 : 0; }
    return dd;
  };
  const price = st.metals?.eurPerGram ?? {};
  return {
    settings,
    status: mode === "demo" ? "demo" : "papier",
    demoKey: Boolean(demoCreds()),
    state: { ...st, pendingDeposits: st.pendingDeposits },
    profile: PROFILES[settings.profile],
    profiles: Object.values(PROFILES),
    target: coreMix,
    current: last ? (last.weights as unknown as Weights) : null,
    structure: {
      coreShare: cs.coreShare,
      rules: cs,
      strategy: SAT_STRATEGIES[cs.satellite.strategy],
      basis: {
        target: coreMix,
        current: sl?.basis.weights ?? null,
        eur: sl?.basis.eur ?? null,
        share: sl && last ? sl.basis.eur / Math.max(1, last.valueEur) : null,
        physicalEur: sl?.basis.physicalEur ?? 0,
        // on what the robo manages: the physical metal has its own gain in the metals table
        returnPct: sl ? ret(sl.basis.eur - (sl.basis.physicalEur ?? 0), st.flows.basisIn + st.flows.speelpotToBasis) : null,
        drawdown: peakOf("basis"),
      },
      speelpot: {
        target: st.sat.stopped ? { ...zero(), cash: 1 } : st.sat.signal?.weights ?? null,
        current: sl?.speelpot.weights ?? null,
        eur: sl?.speelpot.eur ?? null,
        share: sl && last ? sl.speelpot.eur / Math.max(1, last.valueEur) : null,
        returnPct: sl ? ret(sl.speelpot.eur, st.flows.speelpotIn, st.flows.speelpotToBasis) : null,
        drawdown: sl?.speelpot.drawdown ?? null,
        peakEur: st.sat.peakEur,
        signal: st.sat.signal,
        stopped: st.sat.stopped,
        stopPct: cs.satellite.stopPct,
        toBasisEur: st.flows.speelpotToBasis,
      },
    },
    value: last ? { eur: last.valueEur, at: last.at, peak: last.peakEur, drawdown: last.drawdown, start: settings.startEur } : null,
    series: snapshots.map((s) => ({ day: s.day, eur: s.valueEur, basis: (s.sleeves as SleevesJson | null)?.basis.eur ?? null, speelpot: (s.sleeves as SleevesJson | null)?.speelpot.eur ?? null })),
    decisions: decisions.map((d) => ({ at: d.at, day: d.day, kind: d.kind, sleeve: d.sleeve, action: d.action, reason: d.reason })),
    lots: lots.map((l) => ({ symbol: l.symbol, asset: l.asset, sleeve: l.sleeve, qty: l.qty, priceEur: l.priceEur, boughtAt: l.boughtAt, exemptFrom: exemptFrom(l.boughtAt) })),
    orders: orders.map((o) => ({ day: o.day, sleeve: o.sleeve, side: o.side, asset: o.asset, symbol: o.symbol, qty: o.qty, eur: o.eur, status: o.status })),
    metals: {
      prices: st.metals,
      holdings: metals.map((m) => {
        const p = price[m.metal as Metal];
        const value = !m.removedAt && p ? round2(m.grams * p) : null;
        return { id: m.id, metal: m.metal, grams: m.grams, oz: Math.round((m.grams / GRAMS_PER_OZ) * 1000) / 1000, form: m.form, boughtAt: m.boughtAt, pricePaidEur: m.pricePaidEur, note: m.note, removedAt: m.removedAt, valueEur: value, gainEur: value == null ? null : round2(value - m.pricePaidEur) };
      }),
      hint: (() => {
        if (!sl || !sl.basis.physicalEur) return "";
        return coreTargetWithPhysical(coreMix, sl.basis.eur, sl.basis.physicalEur, price.gold ?? null).hint;
      })(),
    },
    universe: Object.values(UNIVERSE).map((u) => ({ asset: u.asset, symbol: u.symbol, isin: u.isin, name: u.name, terPct: u.terPct })),
    rules: DEFAULT_RULES,
  };
}

export const roboAgent: AgentDefinition = {
  id: ROBO_ID,
  name: "Rustige belegger (robo)",
  phase: 1,
  businessId: "beleggen",
  description:
    "Beheert een bedrag in twee potten: een Basis (85%) met brede ETF's (aandelen wereld, euro-staatsobligaties, goud) die gekocht en gehouden wordt en maar één keer per jaar herbalanceert, en een Speelpot (15%) die maandelijks de twee sterkste blokken volgt, met een harde stop. Jarnes eigen fysieke goud en zilver telt mee in de Basis. Elke beslissing, ook niets doen, met een reden per pot. Nu op papier; daarna de Trading 212-demo. Echt geld alleen na Jarnes akkoord.",
  dependsOn: ["database"],
  handlers: {
    robo_daily: async (_p, ctx: TaskContext) => {
      const r = await runRobo(realDeps());
      await ctx.log.info(`Robo-belegger: ${r.action} — ${r.reason.slice(0, 300)}`, { orders: r.orders.length }, ctx.taskId);
      return { action: r.action, orders: r.orders.length };
    },
    // Slimme punten (Jarne, 22 Dec: "dat hij zichzelf constant slimmer maakt"): research only, never a trade.
    robo_levers_weekly: async (_p, ctx: TaskContext) => runLeverResearch({ log: ctx.log, taskId: ctx.taskId }),
    robo_weekly_report: async (_p, ctx: TaskContext) => {
      const r = await runWeeklyReport({ log: ctx.log, taskId: ctx.taskId });
      return { week: r.report.week, saved: r.saved };
    },
  },
  taskInfo: {
    robo_levers_weekly: "Elke zaterdag: de slimme punten (belasting, kosten, btw op goud, ...) nakijken op het web; een wijziging of nieuw punt telt pas met twee onafhankelijke bronnen en wordt 'laten nakijken'. Handelt nooit.",
    robo_weekly_report: "Elke zondag: weekverslag voor Jarne (Basis en Speelpot, beslissingen, toegepaste slimme punten in euro, nieuwe punten, wat na te kijken) op het dashboard en één regel in het avondoverzicht.",
    robo_daily: "Elke werkdag om 16:47 (Xetra open): koersen uit twee bronnen, waarde van Basis en Speelpot (en het fysieke goud/zilver), het Speelpot-signaal (eerste werkdag van de maand) en de Basis (januari) nakijken; niets doen of handelen, altijd met de reden per pot in het logboek. Papier of Trading 212-demo, nooit echt geld.",
  },
  chatTasks: ["robo_daily", "robo_weekly_report"],
  maxAttempts: { robo_daily: 2, robo_levers_weekly: 2, robo_weekly_report: 2 },
};
