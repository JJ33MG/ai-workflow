// The nightly post-mortem of the learning trader (Jarne, 12 Dec): at 03:31 the biggest winners, losers and a random
// sample of the last day, at 15:31 a lighter one of the last 12 hours. One small call to the cheap model per run, within
// the daily budget (src/lib/claude.ts). Proposed lessons are only candidates: the walk-forward test decides.
import { z } from "zod";
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { fetchHlCandles } from "../integrations/hyperliquid.js";
import { askJson } from "../lib/claude.js";
import { condKey, knownValues, validConditions } from "../lib/lessons.js";
import { LIGHT, NIGHT, POSTMORTEM_SYSTEM, type PmAnswer, type PmEntry, type StoredPostmortem, factSheet, featureMenu, labelOf, pickForPostmortem, pricePath } from "../lib/postmortem.js";
import type { Candle } from "../lib/marketContext.js";
import { LEARNER_ID, busy, done } from "./learnerActivity.js";
import { domainSamples, proposeLessons } from "./learnerLessons.js";

const KEY = "learner.postmortems";
const KEEP = 20;

const Answer = z.object({
  trades: z.array(z.object({ id: z.string(), why: z.string(), feature: z.string() })),
  lessons: z.array(z.object({ conditions: z.array(z.object({ dim: z.string(), value: z.string() })), direction: z.enum(["win", "lose"]), why: z.string() })),
});

export const loadPostmortems = async () => (await getSetting<StoredPostmortem[]>(KEY)) ?? [];

const defaultAsk = (prompt: string): Promise<PmAnswer> =>
  askJson({ agentId: LEARNER_ID, purpose: "post-mortem lerende trader", model: config.models.cheap, effort: "low", maxTokens: 1500, system: POSTMORTEM_SYSTEM, prompt, schema: Answer });

type CandleFn = (coin: string, from: Date, to: Date) => Promise<Candle[]>;

export async function runPostmortem(opts: { light?: boolean; now?: Date; ask?: (prompt: string) => Promise<PmAnswer>; candles?: CandleFn; rand?: () => number; taskId?: string } = {}) {
  const now = opts.now ?? new Date();
  const kind: StoredPostmortem["kind"] = opts.light ? "middag" : "nacht";
  const hours = opts.light ? 12 : 24;
  await busy(`post-mortem (${kind}): de winnaars en verliezers van de laatste ${hours} uur bekijken`, now);
  const recent = await db.journalEntry.findMany({ where: { domain: "trade", closedAt: { gte: new Date(now.getTime() - hours * 3600_000), lte: now }, ret: { not: null } } });
  const pick = pickForPostmortem(recent, opts.light ? LIGHT : NIGHT, opts.rand);
  const chosen = [...pick.winners.map((e) => ({ e, group: "winnaar" as const })), ...pick.losers.map((e) => ({ e, group: "verliezer" as const })), ...pick.random.map((e) => ({ e, group: "steekproef" as const }))];
  if (chosen.length < 3) {
    await done("postmortem", `Post-mortem (${kind}): te weinig afgesloten trades in de laatste ${hours} uur (${recent.length}); niets gevraagd`, undefined, opts.taskId, now);
    return { trades: recent.length, asked: false, proposed: 0 };
  }
  // The price path during the trade, where it is free and public (Hyperliquid's hourly candles).
  const candles: CandleFn = opts.candles ?? ((coin, from, to) => fetchHlCandles(coin, from, to, "1h"));
  const sheets: string[] = [];
  for (const { e } of chosen) {
    let path: string | null = null;
    if (e.market === "hyperliquid" && e.closedAt && e.kind === "signal") {
      const px = (e.info as { priceUsd?: number } | null)?.priceUsd;
      path = px ? pricePath(await candles(e.symbol, e.at, e.closedAt).catch(() => []), px, e.side) : null;
    }
    sheets.push(factSheet(e as PmEntry, path));
  }
  const samples = await domainSamples("trade");
  const known = knownValues(samples);
  const prompt = `Toegestane kenmerken en waarden:\n${featureMenu(known)}\n\nTrades (${chosen.map((c) => `${c.e.id}: ${c.group}`).join(", ")}):\n${sheets.join("\n")}`;
  let answer: PmAnswer | null = null;
  let error: string | undefined;
  try {
    answer = await (opts.ask ?? defaultAsk)(prompt);
  } catch (err) {
    error = (err as Error).message.slice(0, 200);
  }
  const why = new Map((answer?.trades ?? []).map((t) => [t.id, t]));
  const lessons: StoredPostmortem["lessons"] = [];
  const cands: { key: string; direction: "win" | "lose"; testFrom: Date; why: string }[] = [];
  for (const l of (answer?.lessons ?? []).slice(0, 3)) {
    const ok = validConditions(l.conditions, known);
    const key = ok ? condKey(ok) : l.conditions.map((c) => `${c.dim}=${c.value}`).join("&");
    if (ok) cands.push({ key, direction: l.direction, testFrom: now, why: l.why });
    lessons.push({ key, label: ok ? labelOf(key) : key, direction: l.direction, why: l.why.slice(0, 300), accepted: Boolean(ok), ...(ok ? {} : { note: "niet op bestaande kenmerken: weggelaten" }) });
  }
  // Nothing is kept on Claude's word: a candidate's test starts now, on trades nobody has seen yet.
  const proposed = await proposeLessons("trade", cands, "post-mortem");
  const stored: StoredPostmortem = {
    at: now.toISOString(), kind,
    trades: chosen.map(({ e, group }) => ({ id: e.id, label: e.label ?? e.symbol, ret: e.ret, group, why: why.get(e.id)?.why.slice(0, 300) ?? "", feature: why.get(e.id)?.feature.slice(0, 40) ?? "" })),
    lessons, ...(error ? { error } : {}),
  };
  await setSetting(KEY, [stored, ...(await loadPostmortems())].slice(0, KEEP));
  await done("postmortem", `Post-mortem (${kind}): ${chosen.length} trades bekeken (${pick.winners.length} winnaars, ${pick.losers.length} verliezers, ${pick.random.length} willekeurig); ${cands.length} kandidaat-les(sen), ${proposed} nieuw, die nu op latere trades getest worden${error ? `; uitleg lukte niet: ${error}` : ""}`, { proposed, error }, opts.taskId, now);
  return { trades: recent.length, asked: true, proposed, error };
}
