// The learning trader's levers (Jarne, 14 Dec: "keep improving itself on every front, as profitable as possible"): every
// setting of the paper trading that the nightly experiment may tune, each with its current value and a few hand-picked
// candidates. Hand-picked, small sets on purpose: the fewer values tried, the less a lucky value can win by chance.
// Only paper settings: the paper portfolio of €100 and the learning trader's own decisions. Never live money.
// Pure: no database, no network.
import { ENTER_AT } from "./learnerModel.js";
import { PAPER_RULES, type PaperRuleId, RULE_PARAMS, type RuleParams, MAX_HOLD_H, ruleLabel } from "./paperExits.js";
import { DEFAULT_LIMITS, PAPER, type PaperLimits } from "./paperPortfolio.js";

export const LEVER_KEYS = ["enterAt", "stakeMax", "maxPerDay", "dayLoss", "maxOpen", "bigStake", "exitFomo", "exitWallet", "exitHl", "tp", "trail", "sl", "maxHold", "sources", "regime", "safety"] as const;
export type LeverKey = (typeof LEVER_KEYS)[number];
export type LeverValue = number | string;
export type LeverValues = Record<LeverKey, LeverValue>;

export interface LeverDef {
  key: LeverKey;
  label: string;
  /** "entry": which trades are taken and how big; "exit": how they are sold (needs price paths after the entry) */
  kind: "entry" | "exit";
  def: LeverValue;
  /** Every value it may take (the default included): the candidates are the ones it does not have now */
  values: LeverValue[];
  text: (v: LeverValue) => string;
}

const eur = (v: LeverValue) => `€${v}`;
const pctOf = (x: number) => `${Math.round(x * 100)}%`;
const hours = (v: LeverValue) => (Number(v) % 24 ? `${v} uur` : `${Number(v) / 24} dag${Number(v) === 24 ? "" : "en"}`);
const rule = (v: LeverValue) => ruleLabel(v as PaperRuleId);
const SOURCES: Record<string, string> = { alle: "alle bronnen", zonder_hl: "zonder Hyperliquid-traders", zonder_wallet: "zonder goede wallets", zonder_fomo: "zonder FOMO-traders" };
const REGIME: Record<string, string> = { geen: "geen marktfilter", btc_af: "niet als BTC de 24 uur ervoor daalde", wild: "niet in een wilde markt", hebzucht: "niet bij hebzucht (Fear & Greed)" };
const SAFETY: Record<string, string> = { normaal: "alleen rode vlaggen weigeren", streng: "ook coins met waarschuwingen weigeren", alleen_schoon: "on-chain alleen coins met een schone check" };

export const LEVERS: LeverDef[] = [
  { key: "enterAt", label: "Instapscore", kind: "entry", def: ENTER_AT, values: [55, 60, 65, 70], text: (v) => `score ${v}+` },
  { key: "stakeMax", label: "Inzet per trade (hoogstens)", kind: "entry", def: PAPER.maxStake, values: [3, 5, 8], text: (v) => `hoogstens ${eur(v)} (${v}% van de waarde)` },
  { key: "maxPerDay", label: "Nieuwe trades per dag", kind: "entry", def: 0, values: [0, 5, 10, 20], text: (v) => (Number(v) ? `hoogstens ${v}` : "geen limiet") },
  { key: "dayLoss", label: "Dagverlies-stop", kind: "entry", def: PAPER.dayLossEur, values: [5, 10, 20], text: (v) => `stop na ${eur(v)} verlies op een dag` },
  { key: "maxOpen", label: "Posities tegelijk open", kind: "entry", def: PAPER.maxOpen, values: [3, 5, 8, 12], text: (v) => `hoogstens ${v}` },
  // Jarne, 16 Dec: not less risk, but calculated risk: a strong signal may get a big bet. Off by default (today's
  // behaviour); the lever search may switch it on when bigger bets on score 85+ win on paper, up to half the portfolio.
  { key: "bigStake", label: "Inzet bij grote overtuiging (score 85+)", kind: "entry", def: 0, values: [0, 10, 25, 50], text: (v) => (Number(v) ? `${v}% van de waarde` : "gewone inzet (geen extra)") },
  { key: "exitFomo", label: "Verkopen: FOMO-traders", kind: "exit", def: "follow", values: [...PAPER_RULES], text: rule },
  { key: "exitWallet", label: "Verkopen: goede wallets", kind: "exit", def: "follow", values: [...PAPER_RULES], text: rule },
  { key: "exitHl", label: "Verkopen: Hyperliquid", kind: "exit", def: "follow", values: [...PAPER_RULES], text: rule },
  { key: "tp", label: "Winst nemen (ladder)", kind: "exit", def: 1, values: [0.5, 1, 2], text: (v) => `helft op +${pctOf(RULE_PARAMS.chain.tp * Number(v))} (Hyperliquid +${pctOf(RULE_PARAMS.hl.tp * Number(v))})` },
  { key: "trail", label: "Meeschuivende stop", kind: "exit", def: 1, values: [0.67, 1, 1.67], text: (v) => `${pctOf(RULE_PARAMS.chain.trail * Number(v))} onder de top (Hyperliquid ${pctOf(RULE_PARAMS.hl.trail * Number(v))})` },
  { key: "sl", label: "Stop-loss", kind: "exit", def: 0, values: [0, 0.3, 0.5], text: (v) => (Number(v) ? `alles verkopen op −${pctOf(Number(v))} (Hyperliquid −${pctOf(Number(v) / 10)})` : "geen vaste stop-loss") },
  { key: "maxHold", label: "Langst vasthouden", kind: "exit", def: MAX_HOLD_H, values: [24, 72, MAX_HOLD_H], text: hours },
  { key: "sources", label: "Welke bronnen volgen", kind: "entry", def: "alle", values: Object.keys(SOURCES), text: (v) => SOURCES[String(v)] ?? String(v) },
  { key: "regime", label: "Marktfilter", kind: "entry", def: "geen", values: Object.keys(REGIME), text: (v) => REGIME[String(v)] ?? String(v) },
  { key: "safety", label: "Strengheid coin-veiligheid", kind: "entry", def: "normaal", values: Object.keys(SAFETY), text: (v) => SAFETY[String(v)] ?? String(v) },
];
export const LEVER = Object.fromEntries(LEVERS.map((d) => [d.key, d])) as Record<LeverKey, LeverDef>;
export const EXIT_LEVERS = new Set(LEVERS.filter((d) => d.kind === "exit").map((d) => d.key));

export const DEFAULT_VALUES = Object.fromEntries(LEVERS.map((d) => [d.key, d.def])) as LeverValues;

/** The candidates of a lever: every allowed value except the current one. */
export const candidatesOf = (key: LeverKey, current: LeverValue) => LEVER[key].values.filter((v) => v !== current);

/** Stored values checked against the registry (an unknown value falls back to the default, never to anything else). */
export function withDefaults(stored: Partial<Record<string, unknown>> | null | undefined): LeverValues {
  const out = { ...DEFAULT_VALUES };
  for (const d of LEVERS) {
    const v = stored?.[d.key];
    if ((typeof v === "number" || typeof v === "string") && d.values.includes(v)) out[d.key] = v;
  }
  return out;
}

/** The paper portfolio's limits under these values. */
export function limitsOf(v: LeverValues): PaperLimits {
  const stake = Number(v.stakeMax);
  return { ...DEFAULT_LIMITS, maxStake: stake, maxShare: stake / 100, maxOpen: Number(v.maxOpen), dayLossEur: Number(v.dayLoss), maxPerDay: Number(v.maxPerDay), bigShare: Number(v.bigStake) / 100 };
}

/** The way of selling for a source: Hyperliquid, good wallets, or else the FOMO rule (FOMO and older on-chain trades). */
export function exitRuleOf(v: LeverValues, source: string | null | undefined): PaperRuleId {
  return (source === "hyperliquid" ? v.exitHl : source === "wallet" ? v.exitWallet : v.exitFomo) as PaperRuleId;
}

/** The selling parameters for a chain: the base scale of its market times the levers, plus the stop-loss and hold limit. */
export function exitParamsOf(v: LeverValues, chain: string | null | undefined): RuleParams {
  const hl = chain === "hyperliquid";
  const base = RULE_PARAMS[hl ? "hl" : "chain"];
  const sl = Number(v.sl);
  return { ...base, tp: base.tp * Number(v.tp), trail: base.trail * Number(v.trail), sl: sl ? (hl ? sl / 10 : sl) : 0, maxHoldH: Number(v.maxHold) };
}

/** True when selling is exactly "with the trader, within 7 days" for this source: the journal's own outcome applies. */
export function sellsWithTrader(v: LeverValues, source: string | null | undefined): boolean {
  return exitRuleOf(v, source) === "follow" && !Number(v.sl) && Number(v.maxHold) >= MAX_HOLD_H;
}

/**
 * Why a trade the model would enter is left out under these values (source, market regime, coin safety), or null.
 * Only features known at entry are read.
 */
export function entryBlock(v: LeverValues, t: { source: string | null | undefined; market: string | null | undefined; f: Record<string, string> }): string | null {
  const src = t.source ?? "";
  if ((v.sources === "zonder_hl" && src === "hyperliquid") || (v.sources === "zonder_wallet" && src === "wallet") || (v.sources === "zonder_fomo" && src === "fomo")) return `bron niet gevolgd (${SOURCES[String(v.sources)]})`;
  if (v.regime === "btc_af" && t.f.btc === "af") return "marktfilter: BTC daalde de 24 uur ervoor";
  if (v.regime === "wild" && t.f.vol === "wild") return "marktfilter: wilde markt";
  if (v.regime === "hebzucht" && t.f.stemming === "hebzucht") return "marktfilter: hebzucht in de markt";
  if (t.market !== "hyperliquid") {
    const s = t.f.veilig;
    if (s === "gevaar") return "veiligheid: rode vlag";
    if (v.safety === "streng" && s === "let_op") return "veiligheid: waarschuwingen (strenge stand)";
    if (v.safety === "alleen_schoon" && s !== "schoon") return "veiligheid: geen schone check";
  }
  return null;
}

/** "Instapscore: score 60+" */
export const leverText = (key: LeverKey, v: LeverValue) => LEVER[key].text(v);
