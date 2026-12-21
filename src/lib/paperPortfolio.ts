// The paper portfolio of €100 (Jarne, 12 Dec): from the moment it is deployed it follows only the learning trader's own
// "instappen" decisions with €100 on paper, under the rules a real €100 would get: a stake by confidence (€2–€5, never
// more than 5% of what the portfolio is worth), at most 5 open positions, no new trades after losing €10 in a day, and
// the real costs (Hyperliquid 0.1% each way; on-chain 3% each way, or for a Solana coin what Jupiter quotes for the buy
// and the sell plus 1% for fees and delay), and never a coin with a warning on X in the last 24 hours. Since 21 Dec: one
// position per coin even under parallel entries, a scam double-check at entry, a sale on credible scam evidence, and dead
// positions (−80%) free their slot. Pure: no database, no network. It never trades: nothing here moves money.
import { COST, HL_COST } from "./copytrade.js";
import { netReturn } from "./paperExits.js";

export const PAPER = { startEur: 100, minStake: 2, maxStake: 5, maxShare: 0.05, maxOpen: 5, dayLossEur: 10, minTicket: 1, feeBuffer: 0.01 };

const cents = (x: number) => Math.round(x * 100) / 100;

/**
 * The limits the self-improvement loop may tune on paper (src/lib/levers.ts, 14 Dec): the stake cap (and with it the
 * share of the equity), open positions, the daily loss stop and new trades per day (0 = no limit). Defaults are PAPER's.
 */
export interface PaperLimits { maxStake: number; maxShare: number; maxOpen: number; dayLossEur: number; maxPerDay: number; bigShare: number }
export const DEFAULT_LIMITS: PaperLimits = { maxStake: PAPER.maxStake, maxShare: PAPER.maxShare, maxOpen: PAPER.maxOpen, dayLossEur: PAPER.dayLossEur, maxPerDay: 0, bigShare: 0 };

/**
 * From this score on a signal counts as strong conviction (Jarne, 16 Dec: "if it is very sure, a big bet is fine;
 * calculated risks"). Under the lever "Inzet bij grote overtuiging" (bigShare > 0) such a signal gets that share of the
 * portfolio's value as its stake; 0 keeps the ordinary stake. The lever search tests it on paper.
 */
export const CONVICTION_SCORE = 85;

/** Stake by confidence: score 60 → €2, every 10 points €1 more, at most €5, and never more than 5% of the equity. */
export function stakeFor(score: number, equityEur: number, l: PaperLimits = DEFAULT_LIMITS): number {
  if (l.bigShare > 0 && score >= CONVICTION_SCORE) {
    const big = cents(Math.max(0, equityEur) * l.bigShare);
    if (big >= PAPER.minTicket) return big;
  }
  const base = Math.min(l.maxStake, Math.max(PAPER.minStake, PAPER.minStake + (score - 60) / 10));
  const s = cents(Math.min(base, equityEur * l.maxShare));
  return s >= PAPER.minTicket ? s : 0;
}

/** Why no new paper trade may open now, or null when it may. `open` counts the positions that take a slot (not dead ones). */
export function paperGate(s: { open: number; dayResultEur: number; cashEur: number; stakeEur: number; already: boolean; xWarning?: string | null; scam?: string | null; openedToday?: number }, l: PaperLimits = DEFAULT_LIMITS): string | null {
  if (s.already) return "zit er al in";
  if (s.xWarning) return `waarschuwing op X in de laatste 24 uur: ${s.xWarning}`;
  // The double-check at entry (21 Dec): why not, as entryScamCheck says it.
  if (s.scam) return s.scam;
  if (s.open >= l.maxOpen) return `al ${l.maxOpen} posities open`;
  if (s.dayResultEur <= -l.dayLossEur) return `daglimiet: vandaag al €${Math.abs(s.dayResultEur).toFixed(2).replace(".", ",")} verlies (stop bij €${l.dayLossEur})`;
  if (l.maxPerDay > 0 && (s.openedToday ?? 0) >= l.maxPerDay) return `vandaag al ${l.maxPerDay} trades geopend (limiet per dag)`;
  if (!(s.stakeEur > 0)) return "portefeuille te klein voor een inzet van minstens €1";
  if (s.cashEur < s.stakeEur) return "niet genoeg cash op papier";
  return null;
}

// ---------- The double-check and the scam exit (Jarne, 21 Dec, after BROK) ----------
// 16 Dec: BROK was bought five times in one second and stayed open at −91% after a scam call on X (18 Dec) that was only
// noted. Jarne: "always double-check; a loss can happen, but then it must learn from it". So a credible scam call sells
// at the next mark, an entry checks again for scam evidence, and dead positions no longer fill the slots.

/** Words that make a warning a scam or rug call (not just "dump" talk). */
export const SCAM_RE = /\b(rug\w*|scam\w*|honey ?pot|hack\w*|exploit\w*|drain\w*|fraud\w*|stolen|steal\w*|dev (?:sold|dumped|rugged)\w*)\b/i;
/** A position at this return or worse is dead: it no longer counts as an open slot. */
export const DEAD_RET = -0.8;
/** A lone scam call counts once the price confirms it: the position at this return or worse. */
export const SCAM_CONFIRM_RET = -0.25;
/** An on-chain pool with less than this (but some) liquidity cannot be sold in any size: exit. */
export const LIQ_FLOOR_USD = 1000;
/** The start of every exit reason for scam evidence (the entry check reads it back). */
export const SCAM_EXIT = "scambewijs";

export interface ScamEvidence { reason: string; url: string | null; source: "x" | "onderzoek" }

/** Does a position at this return still take one of the open slots? A dead one (−80% or worse) does not. */
export const takesSlot = (ret: number | null) => !(ret != null && ret <= DEAD_RET);

/**
 * Why to sell now on scam evidence, or null. Credible: a scam/rug call (on X or from our own confirmed research) that a
 * second independent source or the price itself confirms; or an on-chain pool that is (nearly) empty. One loud post on
 * a position that holds its price is not enough: that is cross-checking, not timidity.
 */
export function scamExit(i: { warnings: ScamEvidence[]; ret: number | null; liquidityUsd?: number | null; chain: string }): string | null {
  const scam = i.warnings.filter((w) => w.source === "onderzoek" || SCAM_RE.test(w.reason));
  if (scam.length) {
    const sources = new Set(scam.map((w) => w.url ?? w.reason));
    const research = scam.some((w) => w.source === "onderzoek");
    const byPrice = i.ret != null && i.ret <= SCAM_CONFIRM_RET;
    if (sources.size >= 2 || research || byPrice) {
      const how = research ? "bevestigd door eigen onderzoek" : sources.size >= 2 ? `${sources.size} bronnen` : `koers bevestigt (${Math.round(i.ret! * 100)}%)`;
      return `${SCAM_EXIT}: ${scam[0].reason.slice(0, 120)} (${how})`;
    }
  }
  const liq = i.liquidityUsd;
  if (i.chain !== "hyperliquid" && liq != null && Number.isFinite(liq) && liq > 0 && liq < LIQ_FLOOR_USD) return `liquiditeit ingestort: nog $${Math.round(liq)} in de pool`;
  return null;
}

export interface Slippage { roundTrip: number; buyImpact: number; sellImpact: number; route: string[] }

/** Cost paid on each side: Hyperliquid's small fee, a Solana coin's quoted round trip halved plus 1%, else the fixed 3%. */
export function sideCost(chain: string, slip?: Slippage | null): { cost: number; basis: "hyperliquid" | "jupiter" | "vast" } {
  if (chain === "hyperliquid") return { cost: HL_COST, basis: "hyperliquid" };
  if (slip && Number.isFinite(slip.roundTrip)) return { cost: slip.roundTrip / 2 + PAPER.feeBuffer, basis: "jupiter" };
  return { cost: COST, basis: "vast" };
}

export interface PaperPos {
  side: string;
  stakeEur: number;
  /** Market price at entry, before costs */
  entryPx: number;
  cost: number;
  soldShare: number;
  realizedEur: number;
  lastPx: number | null;
  closedAt: Date | null;
  pnlEur: number | null;
  openedAt: Date;
}

/** The return after costs of a position (or a part of it) sold at market price px. */
export const posReturn = (p: Pick<PaperPos, "side" | "entryPx" | "cost">, px: number) => netReturn(p.side, p.entryPx, px, p.cost);

/** What selling a share of the original stake at px brings in, and its profit. */
export function sellPart(p: PaperPos, share: number, px: number) {
  const s = Math.min(share, 1 - p.soldShare);
  const pnl = p.stakeEur * s * posReturn(p, px);
  return { share: s, pnlEur: pnl, proceedsEur: p.stakeEur * s + pnl };
}

/** The open part of a position, valued at its last price (at the entry price when it has none yet). */
export const openValue = (p: PaperPos) => p.stakeEur * (1 - p.soldShare) * (1 + posReturn(p, p.lastPx ?? p.entryPx));

/** Cash, the value of what is open, and the total, from all positions ever opened. */
export function valuation(positions: PaperPos[], startEur = PAPER.startEur) {
  let cash = startEur, open = 0, n = 0;
  for (const p of positions) {
    if (p.closedAt) { cash += p.pnlEur ?? 0; continue; }
    cash += -p.stakeEur + p.stakeEur * p.soldShare + p.realizedEur;
    open += openValue(p);
    n++;
  }
  return { cashEur: cents(cash), openEur: cents(open), equityEur: cents(cash + open), openCount: n };
}

export interface DayTrade { label: string; pnlEur: number; exitReason: string | null }
export interface DailyFacts {
  day: string;
  startDay: string;
  equityEur: number;
  dayResultEur: number;
  btcSinceStart: number | null;
  btcToday: number | null;
  opened: number;
  closed: DayTrade[];
  open: { label: string; stakeEur: number; pct: number | null }[];
  stoppedToday: boolean;
}

const eur = (x: number) => `${x >= 0 ? "+" : "−"}€${Math.abs(x).toFixed(2).replace(".", ",")}`;
const amount = (x: number) => `€${x.toFixed(2).replace(".", ",")}`;
const pc = (x: number | null) => (x == null ? "–" : `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toFixed(1).replace(".", ",")}%`);
const dateNl = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("nl-BE", { day: "numeric", month: "short" });

/** The one short Dutch message of the day (21:05): value, today, open positions, best and worst, against BTC. */
export function dailyMessage(f: DailyFacts): string {
  const since = f.equityEur / PAPER.startEur - 1;
  const lines = [
    `📒 Papieren portefeuille (€${PAPER.startEur} sinds ${dateNl(f.startDay)}, alleen op papier)`,
    `Waarde: ${amount(f.equityEur)} (${pc(since)} sinds de start; BTC ${pc(f.btcSinceStart)})`,
    `Vandaag: ${eur(f.dayResultEur)}, ${f.opened} gekocht, ${f.closed.length} verkocht; BTC vandaag ${pc(f.btcToday)}`,
  ];
  if (f.open.length) lines.push(`Open (${f.open.length}): ${f.open.map((o) => `${o.label} ${amount(o.stakeEur)}${o.pct == null ? "" : ` ${pc(o.pct)}`}`).join(", ")}`);
  else lines.push("Open: niets");
  const sorted = [...f.closed].sort((a, b) => b.pnlEur - a.pnlEur);
  if (sorted.length) {
    const best = sorted[0], worst = sorted.at(-1)!;
    lines.push(`Beste: ${best.label} ${eur(best.pnlEur)}${sorted.length > 1 ? ` · slechtste: ${worst.label} ${eur(worst.pnlEur)}` : ""}`);
  }
  if (f.stoppedToday) lines.push(`Daglimiet bereikt (−€${PAPER.dayLossEur}): vandaag geen nieuwe trades meer.`);
  return lines.join("\n");
}

/** The day in one line for the evening digest (12 Dec); dailyMessage stays the dashboard's text. */
export function digestLine(f: DailyFacts): string {
  const since = f.equityEur / PAPER.startEur - 1;
  return `Papier €${PAPER.startEur}: nu ${amount(f.equityEur)} (${pc(since)}, BTC ${pc(f.btcSinceStart)}) · vandaag ${eur(f.dayResultEur)}, ${f.opened} gekocht, ${f.closed.length} verkocht, ${f.open.length} open${f.stoppedToday ? " · daglimiet bereikt" : ""}`;
}

/** The limits as the dashboard and the message show them (with the levers' current values, 14 Dec). */
export const limitsText = (l: PaperLimits = DEFAULT_LIMITS) => [
  `Start: €${PAPER.startEur} cash op papier; volgt alleen de eigen "instappen"-beslissingen van de lerende trader.`,
  `Inzet per trade naar vertrouwen: score 60 → €${PAPER.minStake}, elke 10 punten €1 meer, hoogstens €${l.maxStake} en nooit meer dan ${Math.round(l.maxShare * 100)}% van de waarde.`,
  ...(l.bigShare > 0 ? [`Grote overtuiging (score ${CONVICTION_SCORE}+): inzet ${Math.round(l.bigShare * 100)}% van de waarde (berekend risico, op papier getest).`] : []),
  `Hoogstens ${l.maxOpen} posities tegelijk open; na €${l.dayLossEur} verlies op een dag geen nieuwe trades meer die dag${l.maxPerDay > 0 ? `; hoogstens ${l.maxPerDay} nieuwe trades per dag` : ""}.`,
  `Kosten: Hyperliquid ${String(HL_COST * 100).replace(".", ",")}% per kant; Solana-coin: de helft van wat kopen en meteen verkopen volgens Jupiter kost, plus ${PAPER.feeBuffer * 100}% per kant; anders ${COST * 100}% per kant.`,
  "Elke instap dubbel gecheckt (21 dec): nooit een munt die al open staat (ook niet bij gelijktijdige signalen), nooit bij een waarschuwing op X in de laatste 24 uur, een scam-/rugmelding op X of bevestigde waarschuwing uit eigen onderzoek in de laatste 7 dagen, of een munt die we eerder om scambewijs verkochten; zonder veiligheidscheck de halve inzet.",
  `Verkopen bij geloofwaardig scambewijs (21 dec): een scam-/rugmelding die een tweede bron of de koers (${Math.round(SCAM_CONFIRM_RET * 100)}% of lager) bevestigt, of liquiditeit onder $${LIQ_FLOOR_USD.toLocaleString("nl-BE")}: verkocht bij de volgende ronde, met dezelfde kosten.`,
  `Een positie die ${Math.round(-DEAD_RET * 100)}% of meer verloor, telt niet mee voor het aantal open posities: dode posities blokkeren geen nieuwe trades.`,
  "Nooit echt geld: dit is een test op papier.",
];
export const LIMITS_TEXT = limitsText();
