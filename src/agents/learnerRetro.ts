// The retro study (Jarne, 12 Dec): the trades the learning trader skipped in the last 30 days (judged without knowing the
// outcome), the big winners (above +50% after costs) against the losers. Per coin what was known at the time (the journal
// at entry, snapshots the Brain had stored before the entry, the pair's creation time) and what is only known now
// (DexScreener today: socials, boosts, buyers). Only the known-then differences become candidate lessons, which the
// walk-forward test (with the drawdown guard) keeps or drops like any other. Free public data only; paper only.
import { db, getSetting, setSetting } from "../db.js";
import { fetchDexPairs, fetchGeckoCandles } from "../integrations/outsideSources.js";
import { dexChain } from "../lib/copytrade.js";
import { ageBucket, valueLabel } from "../lib/copytradePatterns.js";
import { entryFeatures } from "../lib/journal.js";
import { skippedOutcomes } from "../lib/learnerSim.js";
import { knownValues, lessonLabel, parseKey, validConditions } from "../lib/lessons.js";
import { type AfterGroup, type AfterRow, NOW_SUFFIX, OUTSIDE_DIMS, type PairInfo, type RetroDiff, type RetroTrade, afterStudy, buySellBucket, geckoNetwork, priceAfter, promoGroups, retroStudy } from "../lib/outside.js";
import { fetchHlCandles } from "../integrations/hyperliquid.js";
import { LEARNER_ID, busy, done } from "./learnerActivity.js";
import { domainSamples, proposeLessons } from "./learnerLessons.js";
import { loadSimTrades } from "./learnerSim.js";
import { enrichJournal } from "./learnerSources.js";

const KEY = "learner.retro";
export const RETRO_DAYS = 30;
const TOP = 15;

type PairsFn = (dexChainId: string, addresses: string[]) => Promise<Map<string, PairInfo>>;

export interface StoredRetro {
  at: string;
  days: number;
  enough: boolean;
  skipped: number;
  winners: number;
  losers: number;
  /** The biggest skipped winners: what we know now and what we would have known then */
  top: { id: string; label: string; market: string | null; ret: number; at: string; decision: string; score: number | null; reason: string; then: string[]; now: string[] }[];
  then: RetroDiff[];
  now: RetroDiff[];
  conclusion: string;
  candidates: { key: string; label: string; direction: "win" | "lose"; why: string; accepted: boolean; note?: string }[];
  pairs: { asked: number; found: number; errors: number };
  enriched: number;
  /** What promoted or mentioned coins did 1 and 24 hours after the signal, per source */
  after?: { measured: number; candidates: number; groups: AfterGroup[]; conclusion: string };
}

/** One line: per source whether coins kept rising after the first hour or dumped. */
export function afterConclusion(groups: AfterGroup[]): string {
  const g = groups.filter((x) => x.n > 0 && x.group !== "geen promotie of vermelding");
  if (!g.length) return "nog geen gemeten signalen met promotie of vermelding.";
  const base = groups.find((x) => x.group === "geen promotie of vermelding");
  const pc = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "–");
  return g.slice(0, 5).map((x) => `${x.group}: ${pc(x.up1, x.n)} hoger na 1 uur, ${pc(x.keptRising, x.up1)} daarvan nog hoger na 24 uur, ${pc(x.dumped, x.n24)} dumpt (n=${x.n})`).join("; ") +
    (base ? `; zonder promotie of vermelding: ${pc(base.dumped, base.n24)} dumpt (n=${base.n})` : "") + (g.every((x) => x.n < 10) ? ". Nog te weinig om iets te besluiten." : ".");
}

export const loadRetro = () => getSetting<StoredRetro>(KEY);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const usd = (x: number | null) => (x == null ? "?" : x >= 1e6 ? `$${(x / 1e6).toFixed(1)}M` : x >= 1e3 ? `$${Math.round(x / 1e3)}k` : `$${Math.round(x)}`);
const hrs = (h: number) => (h < 48 ? `${Math.round(h)} uur` : `${Math.round(h / 24)} dagen`);

/** What is only known now about a pair: never usable as a lesson (it may have changed after the entry). */
function nowOf(p: PairInfo): Record<string, string> {
  const out: Record<string, string> = { [`socials${NOW_SUFFIX}`]: p.websites + p.socials > 0 ? "ja" : "nee", [`boost${NOW_SUFFIX}`]: p.boosts > 0 ? "ja" : "nee" };
  const k = buySellBucket(p);
  if (k) out[`kopers${NOW_SUFFIX}`] = k;
  return out;
}

const chainOf = (e: { market: string | null; info: unknown }) => (e.market === "hyperliquid" ? null : dexChain((e.info as { chain?: string } | null)?.chain ?? (e.market === "solana" ? "solana" : "")));

/** At most this many signals get their price path measured per run (GeckoTerminal allows about 30 calls a minute). */
export const MAX_AFTER = 100;
type PathFn = (s: { market: string | null; symbol: string; chain: string | null; pool: string | null; at: Date }) => Promise<{ t: number; c: number }[]>;

const defaultPath: PathFn = async (s) => {
  if (s.market === "hyperliquid") return fetchHlCandles(s.symbol, new Date(s.at.getTime() - 3600_000), new Date(s.at.getTime() + 26 * 3600_000), "1h");
  const net = s.chain ? geckoNetwork(s.chain) : null;
  if (!net || !s.pool) return [];
  return fetchGeckoCandles(net, s.pool, new Date(s.at.getTime() + 26 * 3600_000));
};

export async function runRetroStudy(deps: { now?: Date; pairs?: PairsFn; path?: PathFn; pauseMs?: number; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  await busy(`retro-studie: gemiste winnaars en overgeslagen verliezers van de laatste ${RETRO_DAYS} dagen naast de buiteninformatie leggen`, now);
  // First the honest snapshot features for older entries (rows known before each entry), so the study and the lessons see them.
  const enriched = (await enrichJournal({ now, days: RETRO_DAYS + 1 })).enriched;
  const trades = await loadSimTrades(now);
  const sk = skippedOutcomes({ trades, days: RETRO_DAYS, now });

  // What happened after promoted or mentioned signals (Jarne, 12 Dec): every signal of the period with promotion or
  // mention features and an entry price; flagged ones first, then the rest as the comparison group.
  const sigs = (await db.journalEntry.findMany({
    where: { domain: "trade", kind: "signal", at: { gte: new Date(now.getTime() - RETRO_DAYS * 86_400_000), lte: new Date(now.getTime() - 3600_000) } },
    select: { id: true, at: true, symbol: true, market: true, info: true, features: true }, orderBy: { at: "desc" },
  })).map((e) => ({ ...e, groups: promoGroups((e.features ?? {}) as Record<string, string>), px: Number((e.info as { priceUsd?: number } | null)?.priceUsd) }))
    .filter((e) => e.groups.length && e.px > 0);
  const flagged = sigs.filter((e) => !e.groups.includes("geen promotie of vermelding"));
  const chosen = [...flagged.slice(0, Math.ceil(MAX_AFTER * 0.7)), ...sigs.filter((e) => !flagged.includes(e))].slice(0, MAX_AFTER);

  const all = sk ? [...sk.winners, ...sk.losers] : [];
  const entries = new Map((await db.journalEntry.findMany({ where: { id: { in: all.map((x) => x.t.id) } }, select: { id: true, symbol: true, market: true, info: true } })).map((e) => [e.id, e]));
  // DexScreener now, per chain in batches of 30 (its public limit is 300 calls a minute; we stay far below).
  const pairsFn: PairsFn = deps.pairs ?? ((c, a) => fetchDexPairs(c, a));
  const byChain = new Map<string, Set<string>>();
  for (const e of [...entries.values(), ...chosen]) {
    const c = chainOf(e);
    if (c) byChain.set(c, (byChain.get(c) ?? new Set()).add(e.symbol));
  }
  const pairs = new Map<string, PairInfo>();
  let asked = 0, errors = 0;
  for (const [c, set] of byChain) {
    const list = [...set];
    for (let i = 0; i < list.length; i += 30) {
      if (asked) await sleep(deps.pauseMs ?? 1200);
      asked += Math.min(30, list.length - i);
      try { for (const [k, v] of await pairsFn(c, list.slice(i, i + 30))) pairs.set(`${c}|${k.toLowerCase()}`, v); } catch { errors++; }
    }
  }

  // Price 1 and 24 hours after each chosen signal (market price before costs): Hyperliquid candles or GeckoTerminal.
  const pathFn = deps.path ?? defaultPath;
  const afterRows: AfterRow[] = [];
  let calls = 0;
  for (const e of chosen) {
    const chain = chainOf(e);
    const pool = chain ? pairs.get(`${chain}|${e.symbol.toLowerCase()}`)?.address ?? null : null;
    if (e.market !== "hyperliquid" && !pool) continue;
    if (calls++) await sleep(deps.pauseMs ?? 2200);
    const candles = await pathFn({ market: e.market, symbol: e.symbol, chain, pool, at: e.at }).catch(() => []);
    const p1 = priceAfter(candles, e.at, 1), p24 = priceAfter(candles, e.at, 24);
    if (p1 == null && p24 == null) continue;
    afterRows.push({ groups: e.groups, r1: p1 == null ? null : p1 / e.px - 1, r24: p24 == null ? null : p24 / e.px - 1 });
  }
  const groups = afterStudy(afterRows);
  const after: StoredRetro["after"] = { measured: afterRows.length, candidates: sigs.length, groups, conclusion: afterConclusion(groups) };

  const base = { at: now.toISOString(), days: RETRO_DAYS, pairs: { asked, found: pairs.size, errors }, enriched, after };
  if (!sk) {
    const stored: StoredRetro = { ...base, enough: false, skipped: 0, winners: 0, losers: 0, top: [], then: [], now: [], candidates: [],
      conclusion: `Te weinig trades die vooraf, zonder de uitkomst te kennen, beoordeeld zijn (minstens 20 in ${RETRO_DAYS} dagen): nog geen vergelijking van gemiste winnaars.` };
    await setSetting(KEY, stored);
    await done("retro", `Retro-studie: ${stored.conclusion} Na het signaal: ${after.conclusion}`, undefined, deps.taskId, now);
    return { winners: 0, losers: 0, proposed: 0 };
  }

  const study = (x: (typeof all)[number]): RetroTrade => {
    const e = entries.get(x.t.id);
    const then = { ...entryFeatures(x.t.f) };
    const c = e && e.market !== "hyperliquid" ? dexChain((e.info as { chain?: string } | null)?.chain ?? (e.market === "solana" ? "solana" : "")) : null;
    const p = c && e ? pairs.get(`${c}|${e.symbol.toLowerCase()}`) : undefined;
    const facts: string[] = [];
    const thenFacts = Object.entries(then).filter(([k]) => OUTSIDE_DIMS.has(k)).map(([k, v]) => valueLabel(`${k}=${v}`));
    // The pair's creation time never changes: its age at entry was known then (unless this pair did not exist yet).
    if (p?.createdAt != null) {
      const h = (x.t.at.getTime() - p.createdAt) / 3600_000;
      if (h >= 0) {
        if (!then.age) then.age = ageBucket(h)!;
        thenFacts.push(`paar bestond ${hrs(h)} bij instap`);
      } else thenFacts.push("dit paar bestond nog niet bij instap (later aangemaakt)");
    }
    const nowF = p ? nowOf(p) : {};
    const nowFacts = p
      ? [`website/socials: ${p.websites + p.socials > 0 ? `ja (${p.websites} website, ${p.socials} socials)` : "nee"}`, `boosts nu: ${p.boosts}`,
        `laatste 24 u ${p.buysH24 ?? "?"} kopen / ${p.sellsH24 ?? "?"} verkopen`, `liquiditeit ${usd(p.liquidityUsd)}`, ...(p.change24h != null ? [`koers 24 u ${p.change24h >= 0 ? "+" : ""}${Math.round(p.change24h)}%`] : [])]
      : [e?.market === "hyperliquid" ? "Hyperliquid-coin: geen DexScreener-gegevens" : "DexScreener kent deze coin nu niet (meer)"];
    facts.push(...thenFacts);
    return { id: x.t.id, label: x.t.label, market: x.t.market, ret: x.t.ret, at: x.t.at.toISOString(), then, now: nowF, facts: [`toen: ${thenFacts.join(", ") || "geen buiteninformatie"}`, `nu: ${nowFacts.join(", ")}`] };
  };
  const winners = sk.winners.map(study);
  const losers = sk.losers.map(study);
  const r = retroStudy({ winners, losers, days: RETRO_DAYS });

  // Candidates only on features the journal knows (the walk-forward test runs on the journal); the test starts now.
  const known = knownValues(await domainSamples("trade"));
  const candidates: StoredRetro["candidates"] = r.candidates.map((c) => {
    const ok = validConditions(parseKey(c.key), known);
    return { key: c.key, label: lessonLabel(c.key), direction: c.direction, why: c.why, accepted: Boolean(ok), ...(ok ? {} : { note: "nog niet in het dagboek: kan nog niet getest worden" }) };
  });
  const proposed = await proposeLessons("trade", candidates.filter((c) => c.accepted).map((c) => ({ key: c.key, direction: c.direction, testFrom: now, why: c.why })), "retro");

  const byId = new Map(winners.map((w) => [w.id, w]));
  const stored: StoredRetro = {
    ...base, enough: true, skipped: sk.skipped, winners: winners.length, losers: losers.length,
    top: sk.winners.slice(0, TOP).map(({ t, j }) => {
      const w = byId.get(t.id)!;
      return { id: t.id, label: t.label, market: t.market, ret: t.ret, at: t.at.toISOString(), decision: j.decision, score: j.score, reason: j.reason,
        then: [w.facts[0].replace(/^toen: /, "")], now: [w.facts[1].replace(/^nu: /, "")] };
    }),
    then: r.then.slice(0, 10), now: r.now.slice(0, 6), conclusion: r.conclusion, candidates,
  };
  await setSetting(KEY, stored);
  const top = winners.slice(0, 3).map((w) => `${w.label} +${Math.round(w.ret * 100)}%`).join(", ");
  await done("retro", `Retro-studie (${RETRO_DAYS} dagen): ${winners.length} gemiste winnaars boven +50% tegen ${losers.length} overgeslagen verliezers${top ? ` (${top})` : ""}. ` +
    `${r.conclusion.slice(0, 400)} ${candidates.filter((c) => c.accepted).length} kandidaat-les(sen) naar de test (${proposed} nieuw); DexScreener nu: ${pairs.size} van ${asked} coins gevonden. Na het signaal (${after.measured} gemeten): ${after.conclusion.slice(0, 300)}` +
    `${enriched ? `; ${enriched} oudere dagboekregels aangevuld met wat toen al bekend was` : ""}.`, { proposed, candidates: candidates.map((c) => c.key) }, deps.taskId, now);
  return { winners: winners.length, losers: losers.length, proposed };
}
