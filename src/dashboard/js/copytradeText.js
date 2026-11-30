// Copy-trade numbers in plain words: every result says "winst" or "verlies" next to its sign, and the
// copy-everything test is explained as one sentence. Amounts come in euros (not cents). No DOM here.

const MINUS = "−";
const num = (x) => Math.abs(x).toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const euro = (x) => `€${num(x)}`;

/** A euro result with its sign, its word and a tone for colour. Under half a cent counts as even. */
export function result(x) {
  if (x == null || Number.isNaN(x)) return { text: "–", word: "", tone: "flat" };
  if (Math.abs(x) < 0.005) return { text: euro(0), word: "gelijk", tone: "flat" };
  return x > 0 ? { text: `+${euro(x)}`, word: "winst", tone: "pos" } : { text: `${MINUS}${euro(x)}`, word: "verlies", tone: "neg" };
}

/** A fraction as a signed percentage with one decimal: -0.1828 → "−18,3%". */
export function pct(x) {
  if (x == null || Number.isNaN(x)) return "–";
  const v = Math.abs(x * 100).toFixed(1).replace(".", ",");
  return `${x > 0 ? "+" : x < 0 ? MINUS : ""}${v}%`;
}

const plain = (x) => { const r = result(x); return r.word === "gelijk" || !r.word ? `${euro(0)} (gelijk)` : `${euro(x)} ${r.word}`; };

/** The copy-everything test in numbers and one sentence. */
export function whatIfSummary(w) {
  const worthEur = w.stakedEur + w.totalEur;
  const totalPct = w.stakedEur ? w.totalEur / w.stakedEur : null;
  const won = w.winRate == null ? null : Math.round(w.winRate * w.closed);
  const sentence =
    `Als je alle ${w.trades} trades van de toptraders had gekopieerd met €10 per trade (samen ${euro(w.stakedEur)}), had je nu ${euro(worthEur)}. ` +
    `Dat is ${plain(w.totalEur)} (${pct(totalPct)}). ` +
    `Daarvan is ${plain(w.realizedEur)} definitief (${w.closed} verkochte ${w.closed === 1 ? "trade" : "trades"}) en ${plain(w.unrealizedEur)} alleen op papier ` +
    `(${w.open} ${w.open === 1 ? "trade staat" : "trades staan"} nog open en ${w.open === 1 ? "kan" : "kunnen"} nog stijgen of dalen).` +
    (w.unpriced ? ` ${w.unpriced} open trades hebben geen koers en tellen voor €0 mee.` : "");
  return {
    staked: euro(w.stakedEur),
    worth: euro(worthEur),
    total: result(w.totalEur),
    totalPct: pct(totalPct),
    realized: result(w.realizedEur),
    unrealized: result(w.unrealizedEur),
    winners: won == null ? "nog geen trade verkocht" : `${won} van de ${w.closed} verkochte trades was winst`,
    sentence,
  };
}
