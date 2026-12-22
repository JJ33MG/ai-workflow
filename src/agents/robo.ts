// The calm robo-investor (Jarne, 22 Dec: "Ja, bouw deze belegger, maar zorg wel dat hij echt wel geoptimaliseerd
// wordt"). Business `beleggen`. Every weekday during Xetra hours it values the portfolio with prices from two sources,
// checks the rules of lib/robo.ts (the same code the backtest ran), and either does nothing or trades, and journals
// the decision with a plain Dutch reason either way. On the first run of a month it also re-checks the trend filter.
//
// Modes (setting robo.settings.mode): "papier" (default; fills at the checked price minus the assumed costs) and
// "demo" (the Trading 212 demo account through its API; needs T212_DEMO_API_KEY + T212_DEMO_API_SECRET). Real money
// is not a mode: it does not exist in this code and stays Jarne's decision (CLAUDE.md "Autonomy widened").
import { db, getSetting, setSetting } from "../db.js";
import { checkQuote, monthlyCloses, yahooQuote } from "../integrations/roboQuotes.js";
import { demoCreds, t212Demo, tickerFor, type Broker } from "../integrations/trading212.js";
import { toDigest, pragueClock } from "../lib/notify.js";
import {
  ASSET_LABEL, ASSETS, bandBreaches, buildOrders, cashFlowTrades, checkPrice, DEFAULT_RULES, drawdown, eur, isNewMonth, largestGap, pct, pickLots,
  PROFILES, pp, reconcile, targetWeights, trendState, tradesToTarget, UNIVERSE, weightsOf, withCrypto, zero,
  type Asset, type Order, type ProfileId, type Quote, type Rules, type TrendState, type Weights,
} from "../lib/robo.js";
import type { AgentDefinition, TaskContext } from "./types.js";

export const ROBO_ID = "robo";
export type Mode = "papier" | "demo";
export interface RoboSettings { profile: ProfileId; startEur: number; mode: Mode; cryptoShare: number }
export const DEFAULT_SETTINGS: RoboSettings = { profile: "gebalanceerd", startEur: 10_000, mode: "papier", cryptoShare: 0 };
export interface RoboState {
  startedAt: string | null;
  /** Money not yet invested: the starting amount and deposits, minus what was bought (also in demo: the demo account's
   * own virtual balance is larger; the robo only manages its starting amount, and never more than the broker's free cash). */
  cashEur: number;
  peakEur: number;
  trend: TrendState | null;
  lastMonthly: string | null;
  lastRebalanceDay: string | null;
  orders: { month: string; count: number };
  halt: { at: string; reason: string } | null;
  warnedDrawdown: boolean;
  /** Deposits waiting to be invested (paper), in euro. */
  pendingDeposits: { id: string; eur: number; at: string }[];
}
const SETTINGS_KEY = "robo.settings";
const stateKey = (mode: Mode) => `robo.state.${mode}`;

export async function loadSettings(): Promise<RoboSettings> {
  return { ...DEFAULT_SETTINGS, ...((await getSetting<Partial<RoboSettings>>(SETTINGS_KEY)) ?? {}) };
}
export async function saveSettings(patch: Partial<RoboSettings>): Promise<RoboSettings> {
  const cur = await loadSettings();
  const next: RoboSettings = { ...cur };
  if (patch.profile && patch.profile in PROFILES) next.profile = patch.profile;
  if (patch.startEur != null && Number.isFinite(patch.startEur) && patch.startEur >= 100 && patch.startEur <= 10_000_000) next.startEur = Math.round(patch.startEur);
  if (patch.mode === "papier" || patch.mode === "demo") next.mode = patch.mode; // there is no third mode
  if (patch.cryptoShare != null && Number.isFinite(patch.cryptoShare)) next.cryptoShare = Math.max(0, Math.min(0.05, patch.cryptoShare));
  await setSetting(SETTINGS_KEY, next);
  return next;
}
export async function loadState(mode: Mode, startEur: number): Promise<RoboState> {
  const s = await getSetting<RoboState>(stateKey(mode));
  return s ?? { startedAt: null, cashEur: startEur, peakEur: 0, trend: null, lastMonthly: null, lastRebalanceDay: null, orders: { month: "", count: 0 }, halt: null, warnedDrawdown: false, pendingDeposits: [] };
}
const saveState = (mode: Mode, s: RoboState) => setSetting(stateKey(mode), s);

/** Paper deposit (dashboard): invested on the next run, what is under target first. */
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
  await journal(mode, day, `resume-${now.getTime()}`, "resume", `Weer aan na controle (${note.slice(0, 200)}); de stop was: ${s.halt.reason}`, { halt: s.halt });
  s.halt = null;
  await saveState(mode, s);
  return true;
}

async function journal(mode: Mode, day: string, kind: string, action: string, reason: string, data?: unknown, orders?: unknown) {
  const key = `${mode}:${day}:${kind}`;
  const row = { day, mode, kind: kind.replace(/-\d+$/, ""), action, reason, data: (data ?? undefined) as object | undefined, orders: (orders ?? undefined) as object | undefined };
  await db.roboDecision.upsert({ where: { key }, create: { key, ...row }, update: { ...row, at: new Date() } });
}

export interface Deps {
  now: Date;
  quote: (symbol: string) => Promise<Quote | null>;
  check: (symbol: string, otherListing: string) => Promise<Quote | null>;
  closes: (symbol: string, now: Date) => Promise<number[]>;
  broker: Broker | null;
  digest: (line: string) => Promise<void>;
  rules?: Rules;
}

export function realDeps(now = new Date()): Deps {
  const creds = demoCreds();
  return {
    now,
    quote: (s) => yahooQuote(s),
    check: (s, o) => checkQuote(s, o),
    closes: (s, n) => monthlyCloses(s, n),
    broker: creds ? t212Demo(creds) : null,
    digest: (line) => toDigest("beleggen", line, { kind: "robo" }),
  };
}

const BLOCKS = ["equity", "bonds", "gold", "cash"] as const;
const symbolOf = (a: Asset) => (a === "crypto" ? "BTC-EUR" : UNIVERSE[a].symbol);
const round2 = (x: number) => Math.round(x * 100) / 100;

/** One run: value, check, decide, (maybe) trade, journal. Safe to re-run the same day: orders are keyed. */
export async function runRobo(deps: Deps): Promise<{ action: string; reason: string; orders: Order[] }> {
  const rules = deps.rules ?? DEFAULT_RULES;
  const settings = await loadSettings();
  const mode = settings.mode;
  const now = deps.now;
  const day = pragueClock(now).day;
  const month = day.slice(0, 7);
  const st = await loadState(mode, settings.startEur);
  const mix: Weights = settings.cryptoShare > 0 ? withCrypto(PROFILES[settings.profile].mix, settings.cryptoShare) : PROFILES[settings.profile].mix;
  const done = async (kind: string, action: string, reason: string, data?: unknown, orders: Order[] = []) => {
    await journal(mode, day, kind, action, reason, data, orders.length ? orders : undefined);
    await saveState(mode, st);
    return { action, reason, orders };
  };

  if (st.halt) return done("daily", "halt", `Staat stil sinds ${st.halt.at.slice(0, 10)}: ${st.halt.reason}. Niets gedaan tot het nagekeken is.`);
  if (mode === "demo" && !deps.broker) return done("daily", "hold", "Demo gekozen, maar de Trading 212-demosleutel staat niet in Railway (T212_DEMO_API_KEY en T212_DEMO_API_SECRET): niets gedaan.");
  if (settings.cryptoShare > 0) return done("daily", "hold", "Een crypto-deel is ingesteld, maar de crypto-koppeling (BTC/ETH) is nog niet gebouwd: niets gedaan. Zet het crypto-deel op 0 of laat de koppeling eerst bouwen.");

  // 1. Prices from two sources, for every block we hold or want.
  const lots = await db.roboLot.findMany({ where: { mode, qty: { gt: 0 } } });
  const held: Record<Asset, number> = zero();
  for (const l of lots) held[l.asset as Asset] += l.qty;
  const prices: Partial<Record<Asset, number>> = {};
  const priceProblems: string[] = [];
  for (const a of BLOCKS) {
    if (mix[a] <= 0 && held[a] <= 0) continue;
    const ins = UNIVERSE[a];
    const [qa, qb] = await Promise.all([deps.quote(ins.symbol), deps.check(ins.symbol, ins.checkSymbol)]);
    const c = checkPrice(ins.symbol, qa, qb, now, rules.price);
    if (c.ok) prices[a] = c.price;
    else priceProblems.push(c.why);
  }

  // 2. Demo: the broker's positions must match our lots, and its free cash is our cash.
  const tickers: Partial<Record<Asset, string>> = {};
  let brokerFree = Infinity;
  if (mode === "demo" && deps.broker) {
    const ins = await deps.broker.instruments();
    for (const a of BLOCKS) {
      const t = tickerFor(ins, UNIVERSE[a].isin);
      if (t) tickers[a] = t;
    }
    const missing = BLOCKS.filter((a) => mix[a] > 0 && !tickers[a]);
    if (missing.length) return done("daily", "hold", `Trading 212 heeft geen euro-notering voor ${missing.map((a) => `${ASSET_LABEL[a]} (${UNIVERSE[a].isin})`).join(", ")}: niets gedaan.`);
    const pos = await deps.broker.positions();
    const ours: Record<string, number> = {}, theirs: Record<string, number> = {};
    for (const a of BLOCKS) if (tickers[a]) ours[tickers[a]!] = held[a];
    for (const p of pos) theirs[p.ticker] = p.quantity;
    const rec = reconcile(ours, theirs, 1e-3);
    if (!rec.ok) {
      st.halt = { at: now.toISOString(), reason: `afstemming met Trading 212 klopt niet (${rec.diffs.join("; ")})` };
      await deps.digest(`Robo-belegger (demo) staat stil: afstemming met Trading 212 klopt niet. Zie Beleggen → Rustige belegger.`);
      return done("daily", "halt", `Gestopt: wat wij denken te hebben verschilt van wat Trading 212 zegt (${rec.diffs.join("; ")}). Geen orders tot het nagekeken is.`);
    }
    brokerFree = (await deps.broker.cash()).free;
  }
  // Orders sent earlier whose fate we never learned stop everything (never resend: the API is not idempotent).
  const unknown = await db.roboOrder.count({ where: { mode, status: { in: ["planned", "unknown"] } } });
  if (unknown) {
    st.halt = { at: now.toISOString(), reason: `${unknown} order(s) zonder bevestigde uitkomst` };
    return done("daily", "halt", `Gestopt: ${unknown} order(s) zonder bevestigde uitkomst. Eerst nakijken bij de broker, nooit opnieuw versturen.`);
  }

  // 3. Value. A holding without a checked price cannot be valued: no decision today.
  const heldNoPrice = BLOCKS.filter((a) => held[a] > 0 && prices[a] == null);
  if (heldNoPrice.length) return done("daily", "hold", `Geen order vandaag: ${priceProblems.join("; ")}.`, { priceProblems });
  const values: Record<Asset, number> = zero();
  for (const a of BLOCKS) values[a] = held[a] * (prices[a] ?? 0);
  const { weights: current, total: invested } = weightsOf(values);
  const totalEur = invested + st.cashEur + st.pendingDeposits.reduce((s, d) => s + d.eur, 0);
  st.peakEur = Math.max(st.peakEur, totalEur);
  const dd = drawdown(totalEur, st.peakEur);
  if (dd <= rules.drawdown.warn && !st.warnedDrawdown) {
    st.warnedDrawdown = true;
    await deps.digest(`Robo-belegger (${mode}): ${pct(dd)} onder de top (${eur(st.peakEur)} → ${eur(totalEur)}). Niets verkocht uit paniek; de regels doen het werk.`);
  } else if (dd > rules.drawdown.warn / 2) st.warnedDrawdown = false;

  // 4. Which decision: start, month (trend), deposit, or the daily band check.
  const newMonth = isNewMonth(day, st.lastMonthly);
  let trendLine = "";
  if (newMonth || !st.trend) {
    const closes = await deps.closes(UNIVERSE.equity.symbol, now).catch(() => [] as number[]);
    const ts = trendState(closes, st.trend?.on ?? null, rules.trend);
    if (ts) {
      if (st.trend && st.trend.on !== ts.on) trendLine = ts.on ? "Trend weer positief. " : "Trend negatief geworden. ";
      st.trend = ts;
    } else if (!st.trend) trendLine = `Trendfilter nog niet te berekenen (${closes.length} maandkoersen, ${rules.trend.months} nodig): de vaste mix geldt. `;
    st.lastMonthly = day;
  }
  if (st.orders.month !== month) st.orders = { month, count: 0 };
  const targets = targetWeights(mix, { trend: rules.trend.on ? st.trend : null, cov: null, drawdown: dd, currentEquity: current.equity }, rules);
  const deposit = st.pendingDeposits.reduce((s, d) => s + d.eur, 0);
  const kind = !st.startedAt ? "start" : deposit > 0 ? "deposit" : newMonth ? "monthly" : "daily";
  const context = { profile: settings.profile, totalEur: round2(totalEur), cashEur: round2(st.cashEur), drawdown: dd, current, target: targets.weights, trend: st.trend, prices, priceProblems };

  let amounts: Record<Asset, number> = zero();
  let why = "";
  if (kind === "start") {
    amounts = tradesToTarget(values, targets.weights, st.cashEur);
    why = `Start met ${eur(st.cashEur)} (${mode}), profiel ${PROFILES[settings.profile].label} (${PROFILES[settings.profile].line}). `;
  } else if (kind === "deposit") {
    st.cashEur += deposit;
    amounts = cashFlowTrades(values, targets.weights, st.cashEur);
    why = `${eur(deposit)} gestort: eerst kopen wat onder zijn doel zit (dan hoeft er niets verkocht te worden). `;
    st.pendingDeposits = [];
  } else {
    const breaches = bandBreaches(current, targets.weights, rules);
    const sinceLast = st.lastRebalanceDay ? (Date.parse(day) - Date.parse(st.lastRebalanceDay)) / 86_400_000 : Infinity;
    if (!breaches.length) {
      const g = largestGap(current, targets.weights);
      const idle = st.cashEur >= rules.caps.minOrderEur ? ` ${eur(st.cashEur)} staat nog niet belegd.` : "";
      const reason = `${trendLine}Geen actie: grootste afwijking ${ASSET_LABEL[g.asset]} ${pp(g.diff)} (band ${rules.bandPp} pp). ${targets.reasons.join(" ")}${idle}`.trim();
      return finish(kind, "none", reason, context, []);
    }
    if (sinceLast < rules.caps.minDaysBetweenRebalances) {
      return finish(kind, "none", `${trendLine}Buiten de band (${breaches.map((b) => `${ASSET_LABEL[b.asset]} ${pct(b.current)} vs doel ${pct(b.target)}`).join(", ")}), maar de vorige herbalancering was ${Math.round(sinceLast)} dag(en) geleden (minstens ${rules.caps.minDaysBetweenRebalances}): wachten.`, context, []);
    }
    amounts = tradesToTarget(values, targets.weights, st.cashEur);
    why = `${trendLine}Herbalanceren: ${breaches.map((b) => `${ASSET_LABEL[b.asset]} ${pct(b.current)} (doel ${pct(b.target)}, band ${rules.bandPp} pp)`).join(", ")}. `;
  }
  why += targets.reasons.join(" ");

  // 5. A needed price that failed the double check stops the whole decision (no half rebalance on bad data).
  const neededNoPrice = BLOCKS.filter((a) => Math.abs(amounts[a]) >= rules.caps.minOrderEur && prices[a] == null);
  if (neededNoPrice.length) return finish(kind, "hold", `${why} Maar geen order vandaag: ${priceProblems.join("; ")}.`.trim(), context, []);

  const { orders, dropped } = buildOrders(amounts, prices, {
    day, decisionKey: kind, rules, state: { ordersThisMonth: st.orders.count, lastRebalanceDay: st.lastRebalanceDay }, portfolioEur: totalEur,
    symbols: Object.fromEntries(BLOCKS.map((a) => [a, symbolOf(a)])), holdingsQty: held,
  });
  if (!orders.length) return finish(kind, "none", `${why} Geen order nodig of mogelijk${dropped.length ? `: ${dropped.join("; ")}` : ""}.`.trim(), context, []);

  // 6. Execute: sells first, every order stored under its key before anything happens, never twice.
  const executed: Order[] = [];
  for (const o of orders) {
    if (await db.roboOrder.findUnique({ where: { key: o.key } })) continue; // a re-run of the same decision
    const costEur = round2(o.eur * (o.asset === "crypto" ? 0.005 : UNIVERSE[o.asset as Exclude<Asset, "crypto">].tradeCostPct / 100));
    let qty = o.qty;
    if (o.side === "buy") {
      const affordable = Math.floor(((Math.min(st.cashEur, brokerFree) - costEur) / o.price) * 1e4) / 1e4;
      qty = Math.min(qty, affordable);
      if (qty * o.price < rules.caps.minOrderEur) continue;
    }
    const value = round2(qty * o.price);
    await db.roboOrder.create({ data: { key: o.key, decisionKey: `${mode}:${day}:${kind}`, mode, day, asset: o.asset, symbol: o.symbol, side: o.side, qty, priceEur: o.price, eur: value, costEur, status: "planned" } });
    if (mode === "demo") {
      try {
        const r = await deps.broker!.marketOrder(tickers[o.asset]!, o.side === "buy" ? qty : -qty);
        await db.roboOrder.update({ where: { key: o.key }, data: { status: "sent", brokerId: String(r.id) } });
      } catch (e) {
        const msg = (e as Error).message.slice(0, 300);
        const status = (e as { status?: number }).status;
        const definite = status != null && status >= 400 && status < 500; // refused: nothing was placed
        await db.roboOrder.update({ where: { key: o.key }, data: { status: definite ? "failed" : "unknown", error: msg } });
        st.halt = { at: now.toISOString(), reason: `order ${o.side === "buy" ? "kopen" : "verkopen"} ${ASSET_LABEL[o.asset]} mislukte (${msg})` };
        await deps.digest(`Robo-belegger (demo) staat stil: een order mislukte. Zie Beleggen → Rustige belegger.`);
        break;
      }
    } else {
      await db.roboOrder.update({ where: { key: o.key }, data: { status: "filled" } });
    }
    // Book it: lots with their purchase date; a sale takes the oldest lots past 3 years first (Czech time test).
    if (o.side === "buy") {
      brokerFree -= value + costEur;
      await db.roboLot.create({ data: { mode, asset: o.asset, symbol: o.symbol, qty, qtyBought: qty, priceEur: o.price, boughtAt: now, orderKey: o.key } });
      st.cashEur = round2(st.cashEur - value - costEur);
    } else {
      const mine = lots.filter((l) => l.asset === o.asset).map((l) => ({ id: l.id, symbol: l.symbol, qty: l.qty, priceEur: l.priceEur, boughtAt: l.boughtAt.toISOString() }));
      for (const p of pickLots(mine, qty, now)) {
        const l = lots.find((x) => x.id === p.id)!;
        l.qty -= p.qty;
        await db.roboLot.update({ where: { id: p.id }, data: { qty: Math.max(0, Math.round(l.qty * 1e6) / 1e6) } });
      }
      st.cashEur = round2(st.cashEur + value - costEur);
    }
    executed.push({ ...o, qty, eur: value });
    st.orders.count++;
  }
  if (!st.startedAt) st.startedAt = now.toISOString();
  // The week between rebalances is about rebalances: investing the start or a deposit does not start that clock.
  if (executed.length && (kind === "daily" || kind === "monthly")) st.lastRebalanceDay = day;
  const list = executed.map((o) => `${o.side === "buy" ? "koop" : "verkoop"} ${eur(o.eur)} ${ASSET_LABEL[o.asset]} (${o.qty} × ${o.price.toFixed(2)})`).join(", ");
  const reason = `${why} Orders: ${list || "geen"}${dropped.length ? `; niet gedaan: ${dropped.join("; ")}` : ""}.${st.halt ? ` Daarna gestopt: ${st.halt.reason}.` : ""}`.replace(/\s+/g, " ").trim();
  if (executed.length && kind !== "start") await deps.digest(`Robo-belegger (${mode}): ${kind === "deposit" ? "storting belegd" : "herbalanceerd"}: ${list}.`);
  return finish(kind, executed.length ? (kind === "start" ? "start" : kind === "deposit" ? "deposit" : "rebalance") : "none", reason, context, executed);

  async function finish(k: string, action: string, reason: string, data: unknown, ords: Order[]) {
    await snapshot();
    return done(k, action, reason, data, ords);
  }
  async function snapshot() {
    const fresh = await db.roboLot.findMany({ where: { mode, qty: { gt: 0 } } });
    const v: Record<Asset, number> = zero();
    for (const l of fresh) v[l.asset as Asset] += l.qty * (prices[l.asset as Asset] ?? l.priceEur);
    const w = weightsOf(v);
    const value = round2(w.total + st.cashEur + st.pendingDeposits.reduce((s, d) => s + d.eur, 0));
    st.peakEur = Math.max(st.peakEur, value);
    const row = { valueEur: value, cashEur: round2(st.cashEur), peakEur: round2(st.peakEur), drawdown: drawdown(value, st.peakEur), weights: w.weights as unknown as object, at: now };
    await db.roboSnapshot.upsert({ where: { mode_day: { mode, day } }, create: { mode, day, ...row }, update: row });
  }
}

// ---------- the dashboard's view ----------

export async function roboView(limit = 30) {
  const settings = await loadSettings();
  const mode = settings.mode;
  const st = await loadState(mode, settings.startEur);
  const [decisions, snapshots, lots, orders] = await Promise.all([
    db.roboDecision.findMany({ where: { mode }, orderBy: { at: "desc" }, take: limit }),
    db.roboSnapshot.findMany({ where: { mode }, orderBy: { day: "asc" }, take: 2000 }),
    db.roboLot.findMany({ where: { mode, qty: { gt: 0 } }, orderBy: { boughtAt: "asc" } }),
    db.roboOrder.findMany({ where: { mode }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  const last = snapshots.at(-1) ?? null;
  return {
    settings,
    status: mode === "demo" ? "demo" : "papier",
    demoKey: Boolean(demoCreds()),
    state: { ...st, pendingDeposits: st.pendingDeposits },
    profile: PROFILES[settings.profile],
    profiles: Object.values(PROFILES),
    target: PROFILES[settings.profile].mix,
    current: last ? (last.weights as unknown as Weights) : null,
    value: last ? { eur: last.valueEur, at: last.at, peak: last.peakEur, drawdown: last.drawdown, start: settings.startEur } : null,
    series: snapshots.map((s) => ({ day: s.day, eur: s.valueEur })),
    decisions: decisions.map((d) => ({ at: d.at, day: d.day, kind: d.kind, action: d.action, reason: d.reason })),
    lots: lots.map((l) => ({ symbol: l.symbol, asset: l.asset, qty: l.qty, priceEur: l.priceEur, boughtAt: l.boughtAt, exemptFrom: new Date(l.boughtAt.getTime() + 3 * 365.25 * 86_400_000) })),
    orders: orders.map((o) => ({ day: o.day, side: o.side, asset: o.asset, symbol: o.symbol, qty: o.qty, eur: o.eur, status: o.status })),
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
    "Beheert een bedrag volgens een vaste mix van brede ETF's (aandelen wereld, euro-staatsobligaties, goud, geldmarkt), houdt die in balans en zet bij een negatieve trend de helft van de aandelen in de geldmarkt. Elke beslissing, ook niets doen, met een reden. Nu op papier; daarna de Trading 212-demo. Echt geld alleen na Jarnes akkoord.",
  dependsOn: ["database"],
  handlers: {
    robo_daily: async (_p, ctx: TaskContext) => {
      const r = await runRobo(realDeps());
      await ctx.log.info(`Robo-belegger: ${r.action} — ${r.reason.slice(0, 300)}`, { orders: r.orders.length }, ctx.taskId);
      return { action: r.action, orders: r.orders.length };
    },
  },
  taskInfo: {
    robo_daily: "Elke werkdag om 16:47 (Xetra open): koersen uit twee bronnen, waarde, banden en (eerste werkdag van de maand) de trend nakijken; niets doen of herbalanceren, altijd met de reden in het logboek. Papier of Trading 212-demo, nooit echt geld.",
  },
  chatTasks: ["robo_daily"],
  maxAttempts: { robo_daily: 2 },
};
