// Copy-trade patterns (Jarne, 30 Nov): look at every closed trade, wins and losses, and find what the winners and the
// losers have in common. Only what could be known at the moment of buying counts for the rules; a pattern counts only
// when it also holds on the newest trades, which it was not found on. Pure: no database, no network.
import { SAFETY_DIMS, SAFETY_VALUES } from "./tokenSafety.js";

export interface Sample {
  /** Return on the stake after our costs: 0.1 = +10%. */
  ret: number;
  openedAt: Date;
  closedAt: Date;
  trader: string;
  /** Feature values known when buying, e.g. { market: "solana", liq: ">1M" }. Explanatory ones are listed in EXPLAIN_ONLY. */
  f: Record<string, string>;
  /** The coin itself (12 Dec, for the journal): token address or Hyperliquid coin, and its name when known. Never a feature. */
  symbol?: string;
  label?: string;
}

/** Features that are only known afterwards: they explain wins and losses but never become a buy rule. */
export const EXPLAIN_ONLY = new Set(["hold"]);
/** Outside information known at entry (Jarne, 12 Dec): free news, CoinGecko and DexScreener (src/lib/outside.ts). */
export const OUTSIDE_DIMS = new Set(["cg", "dexboost", "dexprofiel", "nieuws", "nieuwstoon", "marktnieuws", "markt24u", "socials", "kopers", "omloop", "promotijd", "reddit", "telegram", "x", "xwaarschuwing", "onderzoek"]);
/** A combination of three with outside information is searched only when it also names one of these. */
export const TRIPLE_ANCHORS = new Set(["market", "trader"]);

export const DIM_LABEL: Record<string, string> = {
  market: "markt", side: "richting", coin: "soort coin", liq: "liquiditeit", age: "leeftijd van de coin", crowd: "kopers tegelijk",
  runup: "al gestegen", hour: "tijdstip (Praag)", day: "dag", trader: "eerdere trades van de trader", hold: "hoe lang vastgehouden",
  btc: "BTC de 24 uur ervoor", vol: "onrust in de markt", stemming: "stemming (Fear & Greed)", funding: "funding voor deze kant",
  inzet: "inzet van de trader", vorm: "vorm van de trader",
  // Outside information (Jarne, 12 Dec): free news, CoinGecko and DexScreener, only what was known before the entry.
  cg: "CoinGecko trending", dexboost: "DexScreener-boost", dexprofiel: "DexScreener-profiel", nieuws: "nieuws over de coin (24 u)",
  nieuwstoon: "toon van dat nieuws", marktnieuws: "toon van al het cryptonieuws (24 u)", markt24u: "hele cryptomarkt (24 u)",
  socials: "website of socials", kopers: "kopers tegen verkopers", omloop: "volume tegen liquiditeit",
  promotijd: "hoe lang al betaald gepromoot", reddit: "genoemd op Reddit", telegram: "genoemd op Telegram", x: "genoemd op X",
  xwaarschuwing: "waarschuwing op X",
  // 16 Dec: the trader's own web research, only findings two independent sites confirmed.
  onderzoek: "eigen webonderzoek (bevestigd)",
  // 12 Dec: the safety check, the run-up before our entry and the good wallets buying with it.
  ...SAFETY_DIMS,
};
const VALUE_LABEL: Record<string, string> = {
  "market=hyperliquid": "Hyperliquid", "market=solana": "Solana-coins", "market=evm": "coins op Ethereum/Base/BSC",
  "side=long": "long (op stijging)", "side=short": "short (op daling)",
  "coin=groot": "grote coin (BTC, ETH, SOL)", "coin=ander": "andere coin",
  "liq=<25k": "liquiditeit onder $25k", "liq=25k-100k": "liquiditeit $25k–$100k", "liq=100k-1M": "liquiditeit $100k–$1M", "liq=>1M": "liquiditeit boven $1M",
  "age=<1u": "coin jonger dan 1 uur", "age=1-24u": "coin 1–24 uur oud", "age=1-7d": "coin 1–7 dagen oud", "age=>7d": "coin ouder dan een week",
  "crowd=alleen": "één trader koopt", "crowd=2": "2 traders kopen binnen 6 uur", "crowd=3+": "3 of meer traders kopen binnen 6 uur",
  "runup=eerste": "wij kopen bij de eerste koper", "runup=<30%": "al tot 30% gestegen sinds de eerste koper", "runup=30%+": "al meer dan 30% gestegen",
  "hour=nacht": "'s nachts (0–6 u)", "hour=ochtend": "'s ochtends (6–12 u)", "hour=middag": "'s middags (12–18 u)", "hour=avond": "'s avonds (18–24 u)",
  "day=week": "op een weekdag", "day=weekend": "in het weekend",
  "trader=plus": "trader stond in de plus", "trader=min": "trader stond in de min", "trader=nieuw": "trader met minder dan 5 eerdere trades",
  "btc=op": "BTC steeg (24 u)", "btc=af": "BTC daalde (24 u)", "btc=vlak": "BTC vlak (24 u)",
  "vol=rustig": "rustige markt", "vol=normaal": "gewone markt", "vol=wild": "wilde markt",
  "stemming=angst": "angst in de markt", "stemming=neutraal": "neutrale stemming", "stemming=hebzucht": "hebzucht in de markt",
  "funding=betaalt": "deze kant betaalt funding", "funding=ontvangt": "deze kant krijgt funding", "funding=nul": "bijna geen funding",
  "inzet=groot": "trader zet meer in dan normaal", "inzet=normaal": "gewone inzet van de trader", "inzet=klein": "trader zet minder in dan normaal",
  "vorm=goed": "trader in goede vorm (laatste 10)", "vorm=gemiddeld": "trader in gewone vorm", "vorm=slecht": "trader in slechte vorm (laatste 10)",
  "cg=trending": "trending op CoinGecko (24 u ervoor)", "cg=niet": "niet trending op CoinGecko",
  "dexboost=ja": "geboost op DexScreener", "dexboost=nee": "niet geboost op DexScreener",
  "dexprofiel=ja": "met DexScreener-profiel", "dexprofiel=nee": "zonder DexScreener-profiel",
  "nieuws=geen": "geen nieuws over de coin (24 u)", "nieuws=1-2": "1–2 nieuwsberichten over de coin", "nieuws=3+": "3+ nieuwsberichten over de coin",
  "nieuwstoon=positief": "positief nieuws over de coin", "nieuwstoon=negatief": "negatief nieuws over de coin", "nieuwstoon=neutraal": "neutraal nieuws over de coin",
  "marktnieuws=positief": "cryptonieuws overwegend positief", "marktnieuws=negatief": "cryptonieuws overwegend negatief", "marktnieuws=neutraal": "cryptonieuws neutraal",
  "markt24u=op": "cryptomarkt +2% of meer (24 u)", "markt24u=af": "cryptomarkt −2% of meer (24 u)", "markt24u=vlak": "cryptomarkt vlak (24 u)",
  "socials=ja": "met website of socials", "socials=nee": "zonder website of socials",
  "kopers=kopers": "meer kopers dan verkopers", "kopers=verkopers": "meer verkopers dan kopers", "kopers=gelijk": "kopers en verkopers in evenwicht",
  "omloop=laag": "weinig volume voor de liquiditeit", "omloop=normaal": "gewoon volume voor de liquiditeit", "omloop=hoog": "veel volume voor de liquiditeit",
  "promotijd=<1u": "pas gepromoot (minder dan 1 uur)", "promotijd=1-6u": "1–6 uur gepromoot", "promotijd=>6u": "al meer dan 6 uur gepromoot",
  "reddit=1u": "genoemd op Reddit (laatste uur)", "reddit=24u": "genoemd op Reddit (24 u)", "reddit=geen": "niet genoemd op Reddit",
  "telegram=genoemd": "genoemd in een Telegram-kanaal", "telegram=geen": "niet genoemd op Telegram",
  "x=groot": "genoemd op X door een groot account (100k+)", "x=genoemd": "genoemd op X", "x=geen": "niet genoemd op X",
  "xwaarschuwing=ja": "waarschuwing op X (24 u ervoor)", "xwaarschuwing=nee": "geen waarschuwing op X",
  "onderzoek=waarschuwing": "bevestigde waarschuwing uit eigen webonderzoek (24 u)", "onderzoek=positief": "bevestigd positief nieuws uit eigen webonderzoek (24 u)",
  "hold=<10m": "verkocht binnen 10 minuten", "hold=10m-1u": "verkocht na 10 min–1 uur", "hold=1-24u": "verkocht na 1–24 uur", "hold=>1d": "langer dan een dag vastgehouden",
};
/** Every feature value a lesson can name ("dim=value"), for Grok's ideas: only these can become a candidate lesson. */
export const isKnownFeatureValue = (k: string) => (k in VALUE_LABEL || k in SAFETY_VALUES) && !EXPLAIN_ONLY.has(k.slice(0, k.indexOf("=")));
export const knownFeatureValues = () => [...Object.keys(VALUE_LABEL), ...Object.keys(SAFETY_VALUES)].filter(isKnownFeatureValue);
export const valueLabel = (k: string) => VALUE_LABEL[k] ?? SAFETY_VALUES[k] ?? k.replace("=", ": ");
export const patternLabel = (key: string) => key.split("&").map(valueLabel).join(" + ");

/** Thresholds: a pattern needs this many trades in total, in the older part and in the newest part. */
export const MIN_N = 30;
const MIN_DISCOVER = 20;
const MIN_CHECK = 10;
/** Below this many closed trades in total no rule is made at all. */
export const ENOUGH = 100;

export interface Stat { n: number; winRate: number; mean: number; median: number }
export interface Pattern extends Stat {
  key: string;
  dims: { dim: string; value: string }[];
  label: string;
  /** Mean in euro on a €10 stake. */
  eurPer10: number;
  discover: { n: number; mean: number };
  check: { n: number; mean: number };
  verdict: "win" | "lose" | "unclear";
  confirmed: boolean;
  /** Confirmed, within one market and not nearly everything: the patterns strategy follows (or avoids) it. */
  rule: boolean;
  /** What it was compared with, e.g. "gemiddelde op Hyperliquid". */
  vs: string;
  explain: string;
}
export interface Rules { take: string[]; avoid: string[] }

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export const stat = (rets: number[]): Stat => ({ n: rets.length, winRate: rets.length ? rets.filter((r) => r > 0).length / rets.length : 0, mean: mean(rets), median: median(rets) });
const eur = (r: number) => `${r >= 0 ? "+" : "−"}€${Math.abs(r * 10).toFixed(2).replace(".", ",")}`;
const pct0 = (x: number) => `${Math.round(x * 100)}%`;

/** The hour of a trade as a part of the day, in Prague time. */
export function sampleHour(d: Date): string {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Europe/Prague" }).format(d));
  return h < 6 ? "nacht" : h < 12 ? "ochtend" : h < 18 ? "middag" : "avond";
}
export function sampleDay(d: Date): string {
  const wd = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "Europe/Prague" }).format(d);
  return wd === "Sat" || wd === "Sun" ? "weekend" : "week";
}
export function holdBucket(openedAt: Date, closedAt: Date): string {
  const min = (closedAt.getTime() - openedAt.getTime()) / 60_000;
  return min < 10 ? "<10m" : min < 60 ? "10m-1u" : min < 24 * 60 ? "1-24u" : ">1d";
}
/** A trader's record from the trades that closed before this one: plus, min, or nieuw (fewer than 5). */
export function traderMark(earlier: number[]): string {
  if (earlier.length < 5) return "nieuw";
  return mean(earlier) > 0 ? "plus" : "min";
}

/** Adds the features every sample has: hour, day, hold time and the trader's earlier record (no look-ahead). */
export function withCommonFeatures(samples: Sample[]): Sample[] {
  const sorted = [...samples].sort((a, b) => a.openedAt.getTime() - b.openedAt.getTime());
  const byTrader = new Map<string, Sample[]>();
  for (const s of sorted) byTrader.set(s.trader, [...(byTrader.get(s.trader) ?? []), s]);
  return sorted.map((s) => {
    const earlier = (byTrader.get(s.trader) ?? []).filter((o) => o.closedAt.getTime() <= s.openedAt.getTime()).map((o) => o.ret);
    return { ...s, f: { hour: sampleHour(s.openedAt), day: sampleDay(s.openedAt), trader: traderMark(earlier), hold: holdBucket(s.openedAt, s.closedAt), ...s.f } };
  });
}

type Group = { all: number[]; disc: number[]; chk: number[]; folds?: number[][] };
/** Drop the most extreme 5% (at least one trade) on one side, so a few moonshots or one crash cannot make a pattern. */
const trimmed = (rets: number[], drop: "best" | "worst") => {
  const k = Math.max(1, Math.floor(rets.length * 0.05));
  const s = [...rets].sort((a, b) => a - b);
  return drop === "best" ? s.slice(0, -k) : s.slice(k);
};
/** Share of the compared trades above which a pattern is "nearly everything", not a choice. */
const MAX_SHARE = 0.6;

// ---------- against luck (Jarne, 1 Dec) ----------
// With thousands of groups tested, some look good by chance. A rule must therefore (1) win more often than its market's
// average even at the low end of its 95% range, widened for the number of groups tested (Bonferroni), and (2) hold in
// each of three periods, not just on average.
const erf = (x: number) => {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x >= 0 ? y : -y;
};
const normCdf = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
/** The z for a one-sided chance alpha (bisection on the normal distribution). */
export function zFor(alpha: number): number {
  let lo = 0, hi = 10;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (1 - normCdf(mid) > alpha) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
/** Wilson score interval of a win rate: the low and high end. */
export function wilson(p: number, n: number, z: number): [number, number] {
  if (!n) return [0, 1];
  const d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d;
  const w = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [c - w, c + w];
}
const FOLD_MIN = 8;
/** Jarne, 1 Dec: a winning rule must also win often, not just on average (one big win hides many small losses). */
export const MIN_WIN_RATE = 0.6;

function judge(key: string, g: Group, base: Group, vs: string, z = 1.645): Pattern {
  const dims = key.split("&").map((kv) => { const [dim, value] = kv.split("="); return { dim, value }; });
  const st = stat(g.all);
  const bm = mean(base.all);
  const winCand = st.mean > 0 && st.mean > bm && mean(trimmed(g.all, "best")) > 0;
  const loseCand = st.mean < 0 && st.mean < bm && mean(trimmed(g.all, "worst")) < 0;
  const verdict = winCand ? "win" : loseCand ? "lose" : "unclear";
  const [d, c] = [mean(g.disc), mean(g.chk)];
  const sized = g.disc.length >= MIN_DISCOVER && g.chk.length >= MIN_CHECK;
  // Better (or worse) than the average in the older trades AND in the newest ones, not just above zero.
  const confirmed = sized && (verdict === "win" ? d > 0 && c > 0 && d > mean(base.disc) && c > mean(base.chk)
    : verdict === "lose" ? d < 0 && c < 0 && d < mean(base.disc) && c < mean(base.chk) : false);
  const broad = g.all.length > MAX_SHARE * base.all.length;
  // A rule always names its market: what works on Hyperliquid says nothing about Solana coins.
  const often = verdict !== "win" || st.winRate >= MIN_WIN_RATE;
  // Against luck: the win rate clears the market's even at the edge of its range, and every period agrees.
  const baseWin = base.all.filter((r) => r > 0).length / (base.all.length || 1);
  const [low, high] = wilson(st.winRate, st.n, z);
  // A winning rule must win more OFTEN than its market (Jarne wants a high win rate); a losing one must lose more
  // MONEY (it often loses by size, not by frequency): the top of its average's range stays below the market's average.
  const sd = Math.sqrt(g.all.reduce((a, r) => a + (r - st.mean) ** 2, 0) / Math.max(1, g.all.length - 1));
  const meanHigh = st.mean + (z * sd) / Math.sqrt(Math.max(1, st.n));
  const sure = verdict === "win" ? low > baseWin : verdict === "lose" ? meanHigh < bm : false;
  const folds = (g.folds ?? []).filter((f) => f.length >= FOLD_MIN);
  const steady = folds.length >= 2 && folds.every((f) => (verdict === "win" ? mean(f) > 0 : mean(f) < 0));
  const rule = confirmed && verdict !== "unclear" && dims.some((x) => x.dim === "market") && !broad && often && sure && steady;
  const label = patternLabel(key);
  const word = st.mean >= 0 ? "winst" : "verlies";
  const hold = !sized
    ? "te weinig nieuwe trades om het te controleren"
    : verdict === "unclear" ? `geen duidelijk verschil met het ${vs}`
    : !confirmed ? `op de nieuwste trades doet het niet beter dan het ${vs}: nog niet bevestigd`
    : broad ? "bevestigd, maar het zijn bijna alle trades: geen keuze, dus geen regel"
    : !sure ? (verdict === "win"
      ? `kan toeval zijn: na correctie voor alle geteste groepen ligt de winstkans tussen ${pct0(low)} en ${pct0(high)} (gemiddeld ${pct0(baseWin)})`
      : `kan toeval zijn: na correctie voor alle geteste groepen kan het gemiddelde tot ${eur(meanHigh)} per €10 zijn (gemiddeld ${eur(bm)})`)
    : !steady ? "houdt niet stand in elke periode: geen regel"
    : !often ? `bevestigd, maar wint maar in ${pct0(st.winRate)} van de trades (minstens 60% nodig): geen regel`
    : !rule ? "bevestigd, maar niet per markt: een aanwijzing, geen regel"
    : `bevestigd: ${verdict === "win" ? "beter" : "slechter"} dan het ${vs}, ook op de nieuwste trades`;
  return {
    key, dims, label, ...st, eurPer10: st.mean * 10,
    discover: { n: g.disc.length, mean: d }, check: { n: g.chk.length, mean: c }, verdict, confirmed, rule, vs,
    explain: `${label}: ${st.n} trades, ${pct0(st.winRate)} met winst, gemiddeld ${eur(st.mean)} per €10 (${word}; ${vs} ${eur(bm)}). ` +
      `In de oudere ${g.disc.length} trades ${eur(d)}, in de nieuwste ${g.chk.length} ${eur(c)}: ${hold}.`,
  };
}

/**
 * Every feature value and every pair of two, with at least MIN_N trades, judged against the average trade.
 * Found on the older two thirds, checked on the newest third: only patterns that hold on both become rules.
 */
export function findPatterns(input: Sample[]) {
  const samples = [...input].sort((a, b) => a.openedAt.getTime() - b.openedAt.getTime());
  const cut = samples.length ? samples[Math.floor((samples.length * 2) / 3)]?.openedAt.getTime() ?? Infinity : Infinity;
  const base = stat(samples.map((s) => s.ret));
  const cut1 = samples.length ? samples[Math.floor(samples.length / 3)]?.openedAt.getTime() ?? Infinity : Infinity;
  const groups = new Map<string, Group>();
  const add = (key: string, s: Sample) => {
    const g = groups.get(key) ?? { all: [], disc: [], chk: [], folds: [[], [], []] };
    g.all.push(s.ret);
    (s.openedAt.getTime() < cut ? g.disc : g.chk).push(s.ret);
    g.folds![s.openedAt.getTime() < cut1 ? 0 : s.openedAt.getTime() < cut ? 1 : 2].push(s.ret);
    groups.set(key, g);
  };
  const perDimMap = new Map<string, Map<string, number[]>>();
  for (const s of samples) {
    const kv = Object.entries(s.f).filter(([, v]) => v != null && v !== "").sort(([a], [b]) => a.localeCompare(b));
    for (const [d, v] of kv) {
      const m = perDimMap.get(d) ?? new Map<string, number[]>();
      m.set(v, [...(m.get(v) ?? []), s.ret]);
      perDimMap.set(d, m);
    }
    const rule = kv.filter(([d]) => !EXPLAIN_ONLY.has(d)).map(([d, v]) => `${d}=${v}`);
    // Every feature, every pair and every three together: each run searches all combinations anew. A three with
    // outside information (news, CoinGecko, DexScreener) is searched when it also names the market or the trader's
    // record, so the search stays affordable (and the luck correction fair) as the outside features grow.
    const outside = rule.map((kv) => OUTSIDE_DIMS.has(kv.slice(0, kv.indexOf("="))));
    const anchor = rule.map((kv) => TRIPLE_ANCHORS.has(kv.slice(0, kv.indexOf("="))));
    for (let i = 0; i < rule.length; i++) {
      add(rule[i], s);
      for (let j = i + 1; j < rule.length; j++) {
        add(`${rule[i]}&${rule[j]}`, s);
        for (let k = j + 1; k < rule.length; k++) {
          if ((outside[i] || outside[j] || outside[k]) && !(anchor[i] || anchor[j] || anchor[k])) continue;
          add(`${rule[i]}&${rule[j]}&${rule[k]}`, s);
        }
      }
    }
  }
  const overall: Group = { all: samples.map((x) => x.ret), disc: samples.filter((x) => x.openedAt.getTime() < cut).map((x) => x.ret), chk: samples.filter((x) => x.openedAt.getTime() >= cut).map((x) => x.ret) };
  // A pattern inside one market is compared with that market's average; a market on its own with the overall average.
  const compareWith = (key: string): [Group, string] => {
    const m = key.split("&").find((kv) => kv.startsWith("market="));
    if (!m || m === key) return [overall, "gemiddelde"];
    return [groups.get(m) ?? overall, `gemiddelde op ${valueLabel(m)}`];
  };
  const tested = [...groups.values()].filter((g) => g.all.length >= MIN_N).length;
  // Bonferroni: the more groups tested, the surer each must be (one-sided 5% over all of them together).
  const z = zFor(0.05 / Math.max(1, tested));
  const patterns = [...groups.entries()]
    .filter(([, g]) => g.all.length >= MIN_N)
    .map(([key, g]) => judge(key, g, ...compareWith(key), z))
    // Strongest first: a big average difference on many trades.
    .sort((a, b) => Math.abs(b.mean) * Math.sqrt(b.n) - Math.abs(a.mean) * Math.sqrt(a.n));
  const enough = samples.length >= ENOUGH;
  const rules: Rules = {
    take: enough ? patterns.filter((p) => p.rule && p.verdict === "win").map((p) => p.key) : [],
    avoid: enough ? patterns.filter((p) => p.rule && p.verdict === "lose").map((p) => p.key) : [],
  };
  const perDim = [...perDimMap.entries()].map(([dim, m]) => ({
    dim, label: DIM_LABEL[dim] ?? dim, explainOnly: EXPLAIN_ONLY.has(dim),
    rows: [...m.entries()].map(([value, rets]) => ({ value, label: valueLabel(`${dim}=${value}`), ...stat(rets) })).sort((a, b) => b.mean - a.mean),
  }));
  return { total: samples.length, tested, enough, baseline: base, checkFrom: Number.isFinite(cut) ? new Date(cut).toISOString() : null, patterns, perDim, rules };
}
export type PatternReport = ReturnType<typeof findPatterns>;

/** Whether a new trade with these features falls in a confirmed winning pattern and in no confirmed losing one. */
export function matchRules(f: Record<string, string | undefined>, rules: Rules): { take: boolean; matched: string[]; avoided: string[] } {
  const fits = (key: string) => key.split("&").every((kv) => { const [d, v] = kv.split("="); return f[d] === v; });
  const matched = rules.take.filter(fits);
  const avoided = rules.avoid.filter(fits);
  return { take: matched.length > 0 && avoided.length === 0, matched, avoided };
}

// ---------- turning trades into samples ----------

const BIG = new Set(["BTC", "ETH", "SOL"]);
/** What a Hyperliquid trade is known by when it opens. */
export const hlFeatures = (coin: string, side: string) => ({ market: "hyperliquid", side, coin: BIG.has(coin.toUpperCase()) ? "groot" : "ander" });

export function liqBucket(usd: number | null | undefined): string | undefined {
  if (usd == null) return undefined;
  return usd < 25_000 ? "<25k" : usd < 100_000 ? "25k-100k" : usd < 1_000_000 ? "100k-1M" : ">1M";
}
export function ageBucket(h: number | null | undefined): string | undefined {
  if (h == null) return undefined;
  return h < 1 ? "<1u" : h < 24 ? "1-24u" : h < 24 * 7 ? "1-7d" : ">7d";
}
/** What an on-chain buy is known by: chain, liquidity, age, how many traders bought it within 6 hours, how far it ran up. */
export function chainFeatures(o: { chain: string; liquidityUsd?: number | null; ageHours?: number | null; buyers: number; runUp: number | null }): Record<string, string> {
  const f: Record<string, string | undefined> = {
    market: o.chain === "solana" ? "solana" : "evm",
    liq: liqBucket(o.liquidityUsd), age: ageBucket(o.ageHours),
    crowd: o.buyers >= 3 ? "3+" : o.buyers === 2 ? "2" : "alleen",
    runup: o.runUp == null || o.runUp <= 0.001 ? "eerste" : o.runUp < 0.3 ? "<30%" : "30%+",
  };
  return Object.fromEntries(Object.entries(f).filter(([, v]) => v != null)) as Record<string, string>;
}

export interface PatternAlert {
  userId: string; side: string; tokenAddress: string; token?: string | null; chain: string; priceUsd: number | null; liquidityUsd?: number | null; ageHours?: number | null; receivedAt: Date;
}
const CROWD_MS = 6 * 3600_000;
/** How many different traders bought this coin in the 6 hours up to now (this buy included), and the rise since the first. */
export function crowdOf(earlierBuys: { userId: string; priceUsd: number | null; receivedAt: Date }[], me: { userId: string; priceUsd: number; receivedAt: Date }) {
  const recent = earlierBuys.filter((b) => me.receivedAt.getTime() - b.receivedAt.getTime() <= CROWD_MS && b.receivedAt.getTime() <= me.receivedAt.getTime());
  const buyers = new Set([...recent.map((b) => b.userId), me.userId]).size;
  const first = recent.filter((b) => b.priceUsd != null).sort((a, b) => a.receivedAt.getTime() - b.receivedAt.getTime())[0]?.priceUsd;
  return { buyers, runUp: first ? me.priceUsd / first - 1 : null };
}

/**
 * The copy-everything feed as samples: each priced buy, closed when the same trader sells, with what was known when
 * buying. `cost` is charged on the way in and out, as the paper test does.
 */
export function feedSamples(alerts: PatternAlert[], cost: number): Sample[] {
  const sorted = [...alerts].filter((a) => a.priceUsd != null && a.priceUsd > 0).sort((a, b) => a.receivedAt.getTime() - b.receivedAt.getTime());
  const buysByToken = new Map<string, { userId: string; priceUsd: number | null; receivedAt: Date }[]>();
  const open = new Map<string, { entry: number; openedAt: Date; f: Record<string, string>; label?: string }>();
  const out: Sample[] = [];
  for (const a of sorted) {
    const token = a.tokenAddress.toLowerCase();
    const key = `${a.userId}|${token}`;
    if (a.side === "buy") {
      const earlier = buysByToken.get(token) ?? [];
      if (!open.has(key)) {
        const c = crowdOf(earlier, { userId: a.userId, priceUsd: a.priceUsd!, receivedAt: a.receivedAt });
        open.set(key, { entry: a.priceUsd! * (1 + cost), openedAt: a.receivedAt, f: chainFeatures({ chain: a.chain, liquidityUsd: a.liquidityUsd, ageHours: a.ageHours, ...c }), label: a.token || undefined });
      }
      buysByToken.set(token, [...earlier, { userId: a.userId, priceUsd: a.priceUsd, receivedAt: a.receivedAt }]);
    } else if (a.side === "sell" && open.has(key)) {
      const p = open.get(key)!;
      open.delete(key);
      out.push({ ret: (a.priceUsd! * (1 - cost)) / p.entry - 1, openedAt: p.openedAt, closedAt: a.receivedAt, trader: a.userId, f: p.f, symbol: a.tokenAddress, ...(p.label ? { label: p.label } : {}) });
    }
  }
  return out;
}

// ---------- the memory of rules (Jarne, 1 Dec) ----------

/** One rule ever found: every run searches anew AND re-checks it on all data, so nothing is followed out of habit. */
export interface RuleRecord {
  label: string;
  verdict: "win" | "lose" | "unclear";
  firstSeen: string;
  lastChecked: string;
  /** Runs since it was first found, and in how many of them it held as a rule. */
  runs: number;
  heldRuns: number;
  active: boolean;
  /** Numbers on the latest check (all closed trades of that kind). */
  n: number;
  winRate: number;
  eurPer10: number;
  lastStatus: string;
  /** What the patterns strategy's own paper trades under this rule did: count, wins, euro on €10 stakes. */
  paper?: { n: number; wins: number; eur: number };
}
export type RuleHistory = Record<string, RuleRecord>;
type Judged = { key: string; label: string; rule: boolean; verdict: "win" | "lose" | "unclear"; n: number; winRate: number; eurPer10: number };

export function trackRules(prev: RuleHistory, patterns: Judged[], at: string, paper: Record<string, number[]> = {}) {
  const history: RuleHistory = Object.fromEntries(Object.entries(prev).map(([k, v]) => [k, { ...v }]));
  const changes = { new: [] as string[], dropped: [] as string[], back: [] as string[] };
  const byKey = new Map(patterns.map((p) => [p.key, p]));
  for (const p of patterns.filter((x) => x.rule)) {
    const h = history[p.key];
    if (!h) changes.new.push(p.key);
    else if (!h.active) changes.back.push(p.key);
    history[p.key] = {
      label: p.label, verdict: p.verdict, firstSeen: h?.firstSeen ?? at, lastChecked: at,
      runs: (h?.runs ?? 0) + 1, heldRuns: (h?.heldRuns ?? 0) + 1, active: true,
      n: p.n, winRate: p.winRate, eurPer10: p.eurPer10, lastStatus: "houdt stand", paper: h?.paper,
    };
  }
  for (const [key, h] of Object.entries(history)) {
    if (h.lastChecked === at) continue;
    const p = byKey.get(key);
    if (h.active) changes.dropped.push(key);
    Object.assign(h, {
      lastChecked: at, runs: h.runs + 1, active: false,
      ...(p ? { n: p.n, winRate: p.winRate, eurPer10: p.eurPer10, verdict: p.verdict } : {}),
      lastStatus: !p ? "te weinig trades om te controleren" : p.verdict === "unclear" ? "geen duidelijk verschil meer" : "niet meer bevestigd op de nieuwste trades",
    });
  }
  for (const [key, rets] of Object.entries(paper)) {
    if (!history[key] || !rets.length) continue;
    history[key].paper = { n: rets.length, wins: rets.filter((r) => r > 0).length, eur: Math.round(rets.reduce((a, b) => a + b, 0) * 10 * 100) / 100 };
  }
  return { history, changes };
}

// ---------- the trader himself (Jarne, 1 Dec) ----------

/**
 * Conviction and form: is this stake bigger than the trader's usual one (median of his earlier trades), and did his
 * last 10 closed trades before this moment mostly win? Only trades closed before `at` count: no peeking ahead.
 */
export function traderFeatures(prior: { ret: number; usd?: number; closedAt: Date }[], usd: number | undefined, at: Date): Record<string, string> {
  const before = prior.filter((p) => p.closedAt.getTime() < at.getTime()).sort((a, b) => a.closedAt.getTime() - b.closedAt.getTime());
  const out: Record<string, string> = {};
  const sizes = before.map((p) => p.usd).filter((x): x is number => typeof x === "number" && x > 0);
  if (usd && sizes.length >= 5) {
    const m = median(sizes);
    out.inzet = usd > 2 * m ? "groot" : usd < 0.5 * m ? "klein" : "normaal";
  }
  const last = before.slice(-10);
  if (last.length >= 5) {
    const wr = last.filter((p) => p.ret > 0).length / last.length;
    out.vorm = wr >= 0.6 ? "goed" : wr <= 0.4 ? "slecht" : "gemiddeld";
  }
  return out;
}
