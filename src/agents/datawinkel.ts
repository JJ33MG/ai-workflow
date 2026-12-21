// The Datawinkel agent (Jarne, 15 Dec: "eerst uitzoeken wat de topverdieners zijn ... de agent slimmer maken om altijd
// de correcte databanken te publiceren"). Its weekly loop, like the idea lab and the learning trader:
//   Mon 04:37  store_snapshot    the whole public Apify Store (read only, polite) -> StoreSnapshot per Actor per week;
//                                market map per data source (crowded / open niche / dying / growing, numbers in code),
//                                the cheap model only labels the clusters and says why the leaders sell; our own Actors'
//                                numbers; a post-mortem of each of ours against its cluster's leaders (one digest line)
//   Mon 06:47  datawinkel_lab    candidates from the map + our advantages, hard gates in code, a critic and a "why ours
//                                would NOT sell" pass, at most 1-2 proposals a week to Jarne (createPitch -> queueIdea)
//   Sun 05:53  datawinkel_retro  Jarne's votes and reasons + our Actors' outcomes -> lessons (candidate -> kept ->
//                                dropped), hard lessons restored from code, coach notes as guidance versions (undo)
// Nothing is built, published or written to Apify; proposals wait for Jarne's Yes. Claude spend capped per day
// (setting datawinkel.settings, default €0.20, max €0.50).
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { fetchApifyLive } from "../lib/apifyStore.js";
import { askJson } from "../lib/claude.js";
import {
  CLUSTERS, DW_SEED_LESSONS, type DataConcept, type DwSettings, type DwSignal, type MarketMap, OUR_ADVANTAGES, type OwnActor, type PostMortem,
  type StoreActor, clusterLabel, clusterOf, crawlStore, dataGates, dwFeedbackSignals, dwSettings, dwVoteSignals, marketMap, outcomeSignals, postMortem,
} from "../lib/datawinkel.js";
import { isoWeek } from "../lib/economics.js";
import { type LessonLike, applySignals, buildGuidance, guardRetroLesson, similarity } from "../lib/ideaLab.js";
import { startOfDay } from "../lib/money.js";
import { type ActorVisibility, type VisState, checkStoreVisibility, searchTermsFor, visibilityChanged } from "../lib/storeVisibility.js";
import { toDigest } from "../lib/notify.js";
import { createPitch } from "../lib/pitches.js";
import type { AgentDefinition, TaskContext } from "./types.js";

export const DW_AGENT = "datawinkel";
export const DW_BUSINESS = "apify-store";
export const SETTINGS_KEY = "datawinkel.settings";
export const MARKET_KEY = "datawinkel.market";
export const OWN_KEY = "datawinkel.own";
export const POSTMORTEM_KEY = "datawinkel.postmortem";
export const GUIDANCE_KEY = "datawinkel.guidance";
export const LEARNED_KEY = "datawinkel.learned";
export const LAST_KEY = "datawinkel.last";
export const VISIBILITY_KEY = "datawinkel.visibility";
/** Actors with at least this many monthly users get a weekly snapshot row (the rest is the dead tail). */
export const SNAPSHOT_MIN_USERS = 3;
export const KEEP_WEEKS = 26;
/** Our Apify account (public Store name); APIFY_USERNAME overrides it. */
export const OUR_USERNAME = process.env.APIFY_USERNAME || "waypoint-data";

const eur = (c: number) => `€${(c / 100).toFixed(2).replace(".", ",")}`;
const ROOT = path.resolve(".");

/** The model and the network, swappable in tests (never the real API there). */
export interface Deps { json: typeof askJson; fetchFn: typeof fetch; sleep?: (ms: number) => Promise<void> }
export const realDeps: Deps = { json: askJson, fetchFn: fetch };

export const loadDwSettings = async (): Promise<DwSettings> => dwSettings(await getSetting(SETTINGS_KEY));

/** The agent's Claude spend today in EUR cents (fractional). */
export async function dwSpentToday(now = new Date()): Promise<number> {
  const rows = await db.cost.findMany({ where: { agentId: DW_AGENT, occurredAt: { gte: startOfDay(now, config.timezone) }, category: "claude_api" }, select: { amountCents: true, currency: true } });
  return rows.reduce((s, r) => s + r.amountCents * (r.currency.toUpperCase() === "USD" ? config.budget.usdToEur : 1), 0);
}

export class CapReached extends Error {}
async function assertCap(s: DwSettings, now: Date, step: string) {
  const spent = await dwSpentToday(now);
  if (spent >= s.capCents) throw new CapReached(`daglimiet van de Datawinkel bereikt (${eur(spent)} van ${eur(s.capCents)}) vóór ${step}`);
}

// ---------- our own Actors ----------

interface ActorEntry { slug?: string; priceUsdPer1000?: number }

/**
 * Our Actors from productions/apify (title, description, price, README) with their live numbers: the Store crawl when
 * they are public, else the Apify API with APIFY_TOKEN (read only).
 */
export async function ownActors(root: string, o: { store?: StoreActor[]; token?: string; fetchFn?: typeof fetch }): Promise<OwnActor[]> {
  const dir = path.join(root, "productions/apify");
  const entries = JSON.parse(await readFile(path.join(dir, "actors.json"), "utf8")) as ActorEntry[];
  const valid = entries.filter((e): e is ActorEntry & { slug: string } => typeof e.slug === "string" && existsSync(path.join(dir, e.slug, ".actor/actor.json")));
  const live = o.token ? await fetchApifyLive(o.token, valid.map((e) => e.slug), o.fetchFn ?? fetch) : null;
  const out: OwnActor[] = [];
  for (const e of valid) {
    const def = JSON.parse(await readFile(path.join(dir, e.slug, ".actor/actor.json"), "utf8")) as { title?: string; description?: string };
    const readmeFile = path.join(dir, e.slug, "README.md");
    const inStore = o.store?.find((a) => a.name === e.slug && (a.username === (live?.username ?? OUR_USERNAME)));
    const l = live?.byName.get(e.slug) ?? null;
    out.push({
      slug: e.slug, title: def.title ?? e.slug, description: def.description ?? "",
      pricePer1000: typeof e.priceUsdPer1000 === "number" ? e.priceUsdPer1000 : null,
      readme: existsSync(readmeFile) ? await readFile(readmeFile, "utf8") : null,
      categories: inStore?.categories ?? [],
      isPublic: Boolean(inStore) || l?.isPublic === true,
      users30d: inStore?.users30d ?? l?.users30d ?? null,
      rating: inStore?.rating ?? null,
      reviews: inStore?.reviews ?? null,
    });
  }
  return out;
}

export interface OwnWeek { week: string; at: string; slug: string; isPublic: boolean; users30d: number | null; totalRuns: number | null; source: string }

// ---------- snapshots and the market map ----------

const toActor = (r: { actorId: string; username: string; name: string; title: string; description: string; categories: unknown; pricingModel: string; priceUsd: number | null; priceUnit: string | null; users7d: number; users30d: number; users90d: number; totalUsers: number; totalRuns: number; rating: number | null; reviews: number }): StoreActor => ({
  id: r.actorId, username: r.username, name: r.name, title: r.title, description: r.description, categories: (r.categories as string[]) ?? [],
  pricingModel: r.pricingModel, priceUsd: r.priceUsd, priceUnit: r.priceUnit, users7d: r.users7d, users30d: r.users30d, users90d: r.users90d,
  totalUsers: r.totalUsers, totalRuns: r.totalRuns, rating: r.rating, reviews: r.reviews, verified: false, url: `https://apify.com/${r.username}/${r.name}`,
});

/** One week's Actors from the database. */
export async function weekActors(week: string): Promise<StoreActor[]> {
  return (await db.storeSnapshot.findMany({ where: { week } })).map(toActor);
}

const LabelSchema = z.object({ clusters: z.array(z.object({ key: z.string(), label: z.string(), whySell: z.string() })), summary: z.string() });

export interface StoredMarket extends MarketMap { week: string; labels: Record<string, { label: string; whySell: string }>; summary: string | null; crawl: { pages: number; retries: number; stoppedBecause: string } }

/**
 * The weekly study: crawl, store the snapshot (safe to re-run: one row per Actor per week), the market map with the
 * previous week as baseline, labels and "why they sell" from the cheap model (skipped at the cap), our Actors' numbers
 * and their post-mortem. Read only towards Apify.
 */
export async function runSnapshot(o: { now?: Date; deps?: Deps; log?: TaskContext["log"]; taskId?: string; root?: string } = {}) {
  const now = o.now ?? new Date();
  const deps = o.deps ?? realDeps;
  const week = isoWeek(now);
  const crawl = await crawlStore({ fetchFn: deps.fetchFn, sleep: deps.sleep, stopBelowUsers30d: SNAPSHOT_MIN_USERS });
  const keep = crawl.actors.filter((a) => a.users30d >= SNAPSHOT_MIN_USERS);
  for (let i = 0; i < keep.length; i += 1000) {
    await db.storeSnapshot.createMany({
      skipDuplicates: true,
      data: keep.slice(i, i + 1000).map((a) => ({
        week, actorId: a.id, username: a.username, name: a.name, title: a.title, description: a.description, categories: a.categories, cluster: clusterOf(a),
        pricingModel: a.pricingModel, priceUsd: a.priceUsd, priceUnit: a.priceUnit, users7d: a.users7d, users30d: a.users30d, users90d: a.users90d,
        totalUsers: a.totalUsers, totalRuns: a.totalRuns, rating: a.rating, reviews: a.reviews, takenAt: now,
      })),
    });
  }
  await db.storeSnapshot.deleteMany({ where: { takenAt: { lt: new Date(now.getTime() - KEEP_WEEKS * 7 * 86_400_000) } } });
  const prevWeek = await db.storeSnapshot.findFirst({ where: { week: { lt: week } }, orderBy: { week: "desc" }, select: { week: true } });
  const prevUsers = new Map(prevWeek ? (await db.storeSnapshot.findMany({ where: { week: prevWeek.week }, select: { actorId: true, users30d: true } })).map((r) => [r.actorId, r.users30d]) : []);
  const map = marketMap(keep, { total: crawl.total, prevUsers, now });

  // Labels and why the leaders sell: numbers in, words out. The numbers stay the code's.
  const s = await loadDwSettings();
  const labels: StoredMarket["labels"] = {};
  let summary: string | null = null;
  try {
    await assertCap(s, now, "het labelen van de markt");
    const top = map.clusters.filter((c) => c.key !== "other").slice(0, 14).map((c) => ({
      key: c.key, label: c.label, actors: c.actors, users30d: c.users30d, good: c.good, top3Share: c.top3Share, momentum: c.momentum, medianPricePer1000: c.medianPricePer1000, flags: c.flags,
      leaders: c.leaders.slice(0, 3).map((l) => ({ title: l.title, by: l.username, users30d: l.users30d, rating: l.rating, reviews: l.reviews, per1000: l.pricePer1000 })),
    }));
    const r = await deps.json({ agentId: DW_AGENT, businessId: DW_BUSINESS, purpose: "datawinkel_label", model: config.models.cheap, effort: "low", schema: LabelSchema, maxTokens: 3000,
      system: "You analyse the Apify Store for a solo maker of data Actors. Use only the numbers given; never invent numbers. Dutch, short.",
      prompt: `Clusters (computed numbers):\n${JSON.stringify(top)}\n\nFor each cluster key: a short Dutch label and whySell = why its leaders sell, in max 25 words ` +
        "(brand-name source people search for, AI-agent/MCP friendly, good README and sample output, low price, reliability, maintained, verified publisher). " +
        "summary: 2 Dutch sentences on where the open niches are." });
    for (const c of r.clusters) if (map.clusters.some((m) => m.key === c.key)) labels[c.key] = { label: c.label.slice(0, 80), whySell: c.whySell.slice(0, 300) };
    summary = r.summary.slice(0, 500);
  } catch (err) {
    if (!(err instanceof CapReached)) throw err;
    await o.log?.warn(`Datawinkel: markt zonder labels (${err.message})`, undefined, o.taskId);
  }
  const stored: StoredMarket = { ...map, week, labels, summary, crawl: { pages: crawl.pages, retries: crawl.retries, stoppedBecause: crawl.stoppedBecause } };
  await setSetting(MARKET_KEY, stored);

  // Our own Actors this week, and their post-mortem against the leaders of their cluster.
  const own = await ownActors(o.root ?? ROOT, { store: crawl.actors, token: process.env.APIFY_TOKEN, fetchFn: deps.fetchFn });
  const history = (await getSetting<OwnWeek[]>(OWN_KEY)) ?? [];
  for (const a of own) {
    const inStore = crawl.actors.find((x) => x.name === a.slug && x.username === OUR_USERNAME);
    const row: OwnWeek = { week, at: now.toISOString(), slug: a.slug, isPublic: a.isPublic, users30d: a.users30d, totalRuns: inStore?.totalRuns ?? null, source: inStore ? "store" : process.env.APIFY_TOKEN ? "api" : "geen" };
    const i = history.findIndex((h) => h.week === week && h.slug === a.slug);
    if (i >= 0) history[i] = row; else history.push(row);
  }
  await setSetting(OWN_KEY, history.slice(-200));
  const pms: PostMortem[] = own.map((a) => postMortem(a, map, crawl.actors));
  await setSetting(POSTMORTEM_KEY, { at: now.toISOString(), week, items: pms });

  const open = map.clusters.filter((c) => c.flags.includes("open")).map((c) => c.label);
  const crowded = map.clusters.filter((c) => c.flags.includes("crowded")).length;
  const fixes = pms.reduce((n, p) => n + p.fixes.length, 0);
  await toDigest("ideeen", `Datawinkel: Store gelezen (${crawl.actors.length} Actors, ${map.users30d.toLocaleString("nl-BE")} gebruikers/maand); ${crowded} drukke clusters, open: ${open.slice(0, 3).join(", ") || "geen"}; ${fixes} verbeterpunten voor onze ${pms.length} Actors (zie Datawinkel)`, { kind: "datawinkel_snapshot", key: `dw-snap-${week}`, now });
  const result = { week, read: crawl.actors.length, stored: keep.length, total: crawl.total, pages: crawl.pages, retries: crawl.retries, clusters: map.clusters.length, open, fixes };
  await setSetting(LAST_KEY, { ...((await getSetting<Record<string, unknown>>(LAST_KEY)) ?? {}), snapshot: { at: now.toISOString(), ...result } });
  await o.log?.info(`Datawinkel-studie ${week}: ${crawl.actors.length} Actors gelezen, ${keep.length} bewaard, ${map.clusters.length} clusters, open: ${open.join(", ") || "geen"}`, result, o.taskId);
  return result;
}

// ---------- daily Store visibility (GET-USERS.md action 8, 17 Dec) ----------

export interface VisHistory { date: string; slug: string; state: VisState; rank: number | null; rankAll: number | null }
export type StoredActorVisibility = ActorVisibility & { previous?: ActorVisibility | null };
export interface StoredVisibility { at: string; actors: StoredActorVisibility[]; history: VisHistory[] }

/**
 * Daily: each of our Actors in the public Store search (default and with includeUnrunnableActors), stored for the
 * dashboard; one digest line per Actor when its visibility changes (hidden -> visible, in or out of the top 10).
 * Read only, no key, no model.
 */
export async function runStoreVisibility(o: { now?: Date; deps?: Pick<Deps, "fetchFn">; log?: TaskContext["log"]; taskId?: string; root?: string } = {}) {
  const now = o.now ?? new Date();
  const fetchFn = (o.deps ?? realDeps).fetchFn;
  const entries = JSON.parse(await readFile(path.join(o.root ?? ROOT, "productions/apify/actors.json"), "utf8")) as { slug?: string; searchTerms?: unknown }[];
  const actors = entries.filter((e): e is { slug: string; searchTerms?: unknown } => typeof e.slug === "string").map((e) => ({ slug: e.slug, terms: searchTermsFor(e) }));
  const res = await checkStoreVisibility({ fetchFn, username: OUR_USERNAME, actors });
  const prev = await getSetting<StoredVisibility>(VISIBILITY_KEY);
  const date = now.toISOString().slice(0, 10);
  const history = (prev?.history ?? []).filter((h) => h.date !== date);
  const changed: string[] = [];
  for (const a of res) {
    // compare with the last successful check of this Actor, so a failed day never reads as a change
    const p = prev?.actors.find((x) => x.slug === a.slug);
    const last = p && p.state !== "error" ? p : p?.previous ?? undefined;
    if (visibilityChanged(last, a)) {
      changed.push(a.slug);
      await toDigest("ideeen", `Datawinkel ${a.slug}: ${a.line}`, { kind: "datawinkel_visibility", key: `dw-vis-${a.slug}-${date}`, now });
    }
    const best = a.terms.map((t) => t.rank).filter((r): r is number => r != null);
    const bestAll = a.terms.map((t) => t.rankAll).filter((r): r is number => r != null);
    history.push({ date, slug: a.slug, state: a.state, rank: best.length ? Math.min(...best) : null, rankAll: bestAll.length ? Math.min(...bestAll) : null });
  }
  // an error today keeps yesterday's successful result on the dashboard next to the error line
  const actorsOut: StoredActorVisibility[] = res.map((a) => {
    if (a.state !== "error") return a;
    const p = prev?.actors.find((x) => x.slug === a.slug);
    return { ...a, previous: p && p.state !== "error" ? { ...p, previous: undefined } : p?.previous ?? null };
  });
  const stored: StoredVisibility = { at: now.toISOString(), actors: actorsOut, history: history.slice(-400) };
  await setSetting(VISIBILITY_KEY, stored);
  await o.log?.info(`Datawinkel Store-zichtbaarheid: ${res.map((a) => `${a.slug} ${a.state}`).join(", ")}${changed.length ? ` (veranderd: ${changed.join(", ")})` : ""}`, { actors: res }, o.taskId);
  return { at: stored.at, actors: res, changed };
}

// ---------- lessons and guidance ----------

export async function seedDwLessons(): Promise<void> {
  for (const l of DW_SEED_LESSONS) {
    await db.dataLesson.upsert({
      where: { key: l.key },
      create: { key: l.key, rule: l.rule, kind: l.kind, polarity: l.polarity, pattern: l.pattern, why: l.why, status: l.kind === "hard" ? "kept" : "candidate", support: l.kind === "hard" ? 0 : 1, origin: "seed", keptAt: l.kind === "hard" ? new Date() : null },
      // Hard lessons always follow the code: a changed or dropped hard lesson is restored.
      update: l.kind === "hard" ? { rule: l.rule, pattern: l.pattern, kind: "hard", polarity: l.polarity, status: "kept", droppedAt: null } : {},
    });
  }
}

const allLessons = async (): Promise<LessonLike[]> => db.dataLesson.findMany({ orderBy: { createdAt: "asc" } });

async function learn(signals: DwSignal[], origin: string, now: Date) {
  if (!signals.length) return [];
  const r = applySignals(await allLessons(), signals, origin, now);
  const touched = new Set(signals.map((s) => s.key));
  for (const l of r.lessons.filter((x) => touched.has(x.key))) {
    const data = { rule: l.rule, kind: l.kind, polarity: l.polarity, pattern: l.pattern, status: l.status, support: l.support, against: l.against, why: l.why, keptAt: l.keptAt ?? null, droppedAt: l.droppedAt ?? null };
    await db.dataLesson.upsert({ where: { key: l.key }, create: { key: l.key, origin: l.origin, ...data }, update: data });
  }
  return r.changes;
}

/** Jarne's votes and reasons on Datawinkel proposals not learned yet (each idea once per state). */
export async function learnFromVotes(now = new Date()) {
  const learned = (await getSetting<Record<string, string>>(LEARNED_KEY)) ?? {};
  const cands = await db.dataCandidate.findMany({ where: { ideaId: { not: null } }, select: { ideaId: true, concept: true } });
  const conceptOf = new Map(cands.map((c) => [c.ideaId!, c.concept as unknown as DataConcept]));
  const ideas = await db.idea.findMany({ where: { id: { in: [...conceptOf.keys()] }, status: { in: ["build", "done", "no", "later"] } }, select: { id: true, status: true, feedback: true } });
  const fresh = ideas.filter((i) => learned[i.id] !== `${i.status}|${i.feedback ?? ""}`);
  const signals: DwSignal[] = [];
  for (const i of fresh) {
    signals.push(...dwFeedbackSignals(i.feedback), ...dwVoteSignals(i.status, conceptOf.get(i.id) ?? null));
    learned[i.id] = `${i.status}|${i.feedback ?? ""}`;
  }
  const changes = await learn(signals, "votes", now);
  if (fresh.length) await setSetting(LEARNED_KEY, learned);
  return { ideas: fresh.length, changes };
}

interface GuidanceVersion { version: number; at: string; reason: string; notes: { generator?: string; critic?: string } }
export interface StoredGuidance { current: GuidanceVersion; history: GuidanceVersion[] }

export async function currentGuidance() {
  const g = await getSetting<StoredGuidance>(GUIDANCE_KEY);
  return { ...buildGuidance(await allLessons(), g?.current.notes ?? {}), version: g?.current.version ?? 0 };
}

export async function saveGuidance(notes: GuidanceVersion["notes"], reason: string, now = new Date()) {
  const g = await getSetting<StoredGuidance>(GUIDANCE_KEY);
  const next: GuidanceVersion = { version: (g?.current.version ?? 0) + 1, at: now.toISOString(), reason: reason.slice(0, 300), notes };
  await setSetting(GUIDANCE_KEY, { current: next, history: [...(g ? [g.current] : []), ...(g?.history ?? [])].slice(0, 20) });
  return next.version;
}

/** Back to an earlier version's coach notes, as a new version (so this too can be undone). */
export async function revertGuidance(version: number, now = new Date()) {
  const g = await getSetting<StoredGuidance>(GUIDANCE_KEY);
  const old = g?.history.find((h) => h.version === version) ?? (g?.current.version === version ? g.current : null);
  if (!old) throw new Error(`Versie ${version} bestaat niet`);
  return saveGuidance(old.notes, `teruggezet naar versie ${version}`, now);
}

// ---------- the weekly lab ----------

const ConceptSchema = z.object({
  title: z.string(), oneLiner: z.string(), cluster: z.string(), source: z.string(), terms: z.string(), buyer: z.string(),
  pricePer1000: z.number(), edge: z.string(), advantage: z.string(), buildDays: z.number(),
});
const GenSchema = z.object({ candidates: z.array(ConceptSchema) });
const CriticSchema = z.object({
  reviews: z.array(z.object({ index: z.number(), demand: z.number(), edge: z.number(), effort: z.number(), risk: z.number(), whyNotSell: z.string(), attack: z.string(), verdict: z.enum(["pass", "fail"]) })),
});

/** Weighted 0-10 from the critic: demand and edge count most; effort = cheapness to build and keep; risk = safety. */
export const dwTotal = (s: { demand: number; edge: number; effort: number; risk: number }) => {
  const c = (x: number) => Math.max(0, Math.min(10, Number.isFinite(x) ? x : 0));
  return Math.round((0.35 * c(s.demand) + 0.3 * c(s.edge) + 0.15 * c(s.effort) + 0.2 * c(s.risk)) * 100) / 100;
};
export const DW_MIN_TOTAL = 6.5;

const marketBrief = (m: StoredMarket) => m.clusters.filter((c) => c.key !== "other").slice(0, 22).map((c) =>
  `- ${c.key} (${m.labels[c.key]?.label ?? c.label}): ${c.actors} Actors, ${c.users30d} users/30d, ${c.good} good, top3 ${Math.round((c.top3Share ?? 0) * 100)}%, ` +
  `momentum ${c.momentum ?? "?"}, median $${c.medianPricePer1000 ?? "?"}/1000, flags [${c.flags.join(",")}]; leaders: ${c.leaders.slice(0, 3).map((l) => `${l.title} (${l.users30d}/30d, ${l.rating ?? "-"}★×${l.reviews}, $${l.pricePer1000 ?? "?"}/1000)`).join("; ")}` +
  `${m.labels[c.key]?.whySell ? `; why they sell: ${m.labels[c.key].whySell}` : ""}`).join("\n");

/** The proposal text for Telegram, written in code from the numbers (no model call). */
export function proposalBody(c: DataConcept, s: MarketMap["clusters"][number], why: string | null, critic: { whyNotSell: string; attack: string }, total: number): string {
  const leaders = s.leaders.slice(0, 3).map((l) => `• ${l.title} (${l.username}): ${l.users30d} gebruikers/maand, ${l.totalUsers} totaal, ${l.rating != null ? `${l.rating}★ (${l.reviews})` : "geen reviews"}, ${l.pricePer1000 != null ? `$${l.pricePer1000}/1.000` : l.pricingModel}, geschat $${l.revenueLow}-${l.revenueHigh}/maand`).join("\n");
  return [
    `🗄️ Datawinkel-voorstel: ${c.title}`,
    "",
    `Wat: ${c.oneLiner}`,
    `Koper: ${c.buyer}. Bron: ${c.source} (${c.terms}).`,
    "",
    `De markt (${clusterLabel(c.cluster)}): ${s.actors} Actors, ${s.users30d} gebruikers per maand, ${s.good} goede, top 3 heeft ${Math.round((s.top3Share ?? 0) * 100)}%${s.flags.length ? `; ${s.flags.join(", ")}` : ""}.`,
    `Topverdieners:\n${leaders || "• (geen)"}`,
    why ? `Waarom zij verkopen: ${why}` : "",
    "",
    `Het gat / onze voorsprong: ${c.edge}`,
    `Waarom ons voordeel: ${c.advantage}`,
    `Waarom het NIET zou verkopen: ${critic.whyNotSell}`,
    `Criticus: ${critic.attack}`,
    "",
    `Prijs: $${c.pricePer1000} per 1.000 resultaten (mediaan cluster: ${s.medianPricePer1000 != null ? `$${s.medianPricePer1000}` : "?"}). Bouwen: ~${c.buildDays} dag(en). Score ${total}/10.`,
    "Omzetcijfers zijn schattingen (gebruikers × gebruik × prijs × 0,8); Apify publiceert geen omzet. Niets wordt gebouwd of gepubliceerd zonder jouw Ja.",
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n").slice(0, 3800);
}

/** One weekly lab run (a re-run in the same week does nothing). At most `proposalsPerWeek` proposals, through createPitch. */
export async function runDwLab(o: { now?: Date; deps?: Deps; log?: TaskContext["log"]; taskId?: string } = {}) {
  const now = o.now ?? new Date();
  const deps = o.deps ?? realDeps;
  const week = isoWeek(now);
  const s = await loadDwSettings();
  await seedDwLessons();
  if (await db.dataCandidate.count({ where: { week } })) return { skipped: "deze week al gedraaid" };
  const votes = await learnFromVotes(now);
  const market = await getSetting<StoredMarket>(MARKET_KEY);
  if (!market?.clusters?.length) return { skipped: "nog geen marktkaart (de Store-studie draait maandag 04:37)" };
  try { await assertCap(s, now, "het bedenken"); } catch (err) {
    if (err instanceof CapReached) { await o.log?.warn(`Datawinkel-lab overgeslagen: ${err.message}`, undefined, o.taskId); return { skipped: err.message }; }
    throw err;
  }
  const lessons = await allLessons();
  const guide = await currentGuidance();
  const own = await ownActors(ROOT, {});
  const past = [...own.map((a) => a.title), ...(await db.dataCandidate.findMany({ orderBy: { createdAt: "desc" }, take: 120, select: { title: true } })).map((c) => c.title)];
  const runId = `${week}-${now.getTime().toString(36)}`;
  const gen = await deps.json({ agentId: DW_AGENT, businessId: DW_BUSINESS, purpose: "datawinkel_generate", model: config.models.cheap, effort: "medium", schema: GenSchema, maxTokens: 8000,
    system: "You propose new Apify Store Actors for a solo maker. English-first, for an international audience. Only open data or official APIs whose terms allow automated use; " +
      `never personal data, never logins, paywalls or captchas, never sites that forbid scraping, never a source that needs paid API keys or prepaid credits (free official APIs and open data only).\n\n${guide.generator}`,
    prompt: `The Store this week (numbers computed from the public Store API):\n${marketBrief(market)}\n\nOur advantages:\n${OUR_ADVANTAGES.map((a) => `- ${a}`).join("\n")}\n\n` +
      `Valid cluster keys: ${CLUSTERS.map((c) => c.key).join(", ")}\n\nWrite ${s.candidates} candidate Actors. Prefer clusters flagged open or growing with real demand; a crowded cluster only with a sharp, specific edge. ` +
      "Each: title (Store title, max 60 chars, source and question in it), oneLiner, cluster (one key above), source, terms (the licence or API terms that allow it), buyer, pricePer1000 (USD), " +
      "edge (what the leaders do not do, concrete), advantage (one of ours), buildDays.\n\n" +
      `Already proposed or built (never repeat):\n${past.slice(0, 80).map((t) => `- ${t}`).join("\n") || "- none"}` });
  // Each candidate is also checked against the ones before it in this batch (no near-twins).
  const rows = gen.candidates.slice(0, s.candidates).map((c, i, all) => ({
    id: String(i), concept: { ...c, title: c.title.slice(0, 120) } as DataConcept, gates: dataGates(c, { map: market, lessons, pastTitles: [...past, ...all.slice(0, i).map((x) => x.title)] }),
    scores: {} as Record<string, number>, total: 0, critic: null as string | null, whyNot: null as string | null, verdict: "rejected", ideaId: null as string | null,
  }));
  const alive = rows.filter((r) => !r.gates.length);
  try {
    if (alive.length) {
      await assertCap(s, now, "de criticus");
      const crit = await deps.json({ agentId: DW_AGENT, businessId: DW_BUSINESS, purpose: "datawinkel_critic", model: config.models.cheap, effort: "medium", schema: CriticSchema, maxTokens: 6000,
        system: `You are the harsh critic of new Apify Actors. Most Store Actors get almost no users. For each candidate say why it would NOT sell (no searches, leaders good enough, ` +
          `buyers use the raw API, too niche, maintenance), then score 0-10: demand (Store numbers), edge (real and visible on the Store page), effort (10 = tiny build and upkeep), risk (10 = no legal or ban risk).\n\n${guide.critic}`,
        prompt: `Market:\n${marketBrief(market)}\n\nCandidates:\n${alive.map((r) => `#${r.id} ${JSON.stringify(r.concept)}`).join("\n")}\n\n` +
          "For each index: the four scores, whyNotSell (one Dutch sentence), attack (strongest objection, one Dutch sentence), verdict pass/fail. Pass at most 2." });
      for (const r of alive) {
        const c = crit.reviews.find((x) => String(x.index) === r.id);
        if (!c) { r.gates.push("niet beoordeeld door de criticus"); continue; }
        r.scores = { demand: c.demand, edge: c.edge, effort: c.effort, risk: c.risk };
        r.total = dwTotal(c);
        r.critic = c.attack.slice(0, 400);
        r.whyNot = c.whyNotSell.slice(0, 400);
        if (c.verdict === "fail") r.gates.push("verloor van de criticus");
        if (r.total < DW_MIN_TOTAL) r.gates.push(`score ${r.total} onder ${DW_MIN_TOTAL}`);
        if (c.risk < 6) r.gates.push("juridisch of ban-risico");
      }
    }
  } catch (err) {
    if (!(err instanceof CapReached)) throw err;
    await o.log?.warn(`Datawinkel-lab gestopt: ${err.message}`, undefined, o.taskId);
  }
  // Proposals: at most the weekly number, only those that passed every gate, best first, never two in one cluster.
  const weekStart = new Date(now.getTime() - 7 * 86_400_000);
  const already = await db.dataCandidate.count({ where: { verdict: "proposed", createdAt: { gte: weekStart } } });
  const winners: typeof rows = [];
  for (const r of rows.filter((x) => !x.gates.length && x.critic).sort((a, b) => b.total - a.total)) {
    if (winners.length >= s.proposalsPerWeek - already) break;
    if (winners.some((w) => w.concept.cluster === r.concept.cluster || similarity(w.concept.title, r.concept.title) >= 0.6)) continue;
    winners.push(r);
  }
  for (const w of winners) {
    const cs = market.clusters.find((c) => c.key === w.concept.cluster)!;
    const body = proposalBody(w.concept, cs, market.labels[cs.key]?.whySell ?? null, { whyNotSell: w.whyNot ?? "", attack: w.critic ?? "" }, w.total);
    const idea = await createPitch({ kind: "new_business", origin: "pitch", title: `Datawinkel: ${w.concept.title}`.slice(0, 120), summary: w.concept.oneLiner.slice(0, 2000),
      whyNow: `${cs.users30d} gebruikers per maand in ${clusterLabel(cs.key)}, ${cs.good} goede Actors`.slice(0, 2000),
      money: `Geschat: de leiders $${cs.leaders[0]?.revenueLow ?? 0}-${cs.leaders[0]?.revenueHigh ?? 0}/maand; wij starten bij $0-50/maand`, cost: "€0 (Apify free plan voor testen)", effort: `${w.concept.buildDays} dag(en)`,
      firstStep: "Jarne zegt Ja; dan bouwen en testen, publiceren pas na zijn akkoord", risks: (w.whyNot ?? "").slice(0, 2000), outsideBox: false,
      sources: cs.leaders.slice(0, 3).map((l) => ({ url: l.url, title: `${l.title}: ${l.users30d} gebruikers/maand` })), body }, now);
    w.verdict = "proposed";
    w.ideaId = idea.id;
  }
  for (const r of rows) {
    await db.dataCandidate.create({ data: { week, runId, title: r.concept.title, concept: r.concept as object, cluster: r.concept.cluster, scores: r.scores, total: r.total, gates: r.gates, critic: r.critic, whyNot: r.whyNot, verdict: r.verdict, ideaId: r.ideaId } });
  }
  const spent = await dwSpentToday(now);
  const summary = { week, candidates: rows.length, passedGates: rows.filter((r) => !r.gates.length).length, proposed: winners.map((w) => w.concept.title), learnedFrom: votes.ideas, spentCents: Math.round(spent * 100) / 100 };
  await setSetting(LAST_KEY, { ...((await getSetting<Record<string, unknown>>(LAST_KEY)) ?? {}), lab: { at: now.toISOString(), ...summary } });
  if (!winners.length) await toDigest("ideeen", `Datawinkel-lab: ${rows.length} kandidaat-Actors, geen enkele haalde de poorten en de criticus (zie Datawinkel)`, { kind: "datawinkel_lab", key: `dw-lab-${week}`, now });
  await o.log?.info(`Datawinkel-lab ${week}: ${rows.length} kandidaten, ${summary.passedGates} door alles, ${winners.length} voorgesteld. Kost vandaag ${eur(spent)}.`, summary, o.taskId);
  return summary;
}

// ---------- the weekly retro ----------

const RetroSchema = z.object({
  lessons: z.array(z.object({ key: z.string(), rule: z.string(), polarity: z.enum(["avoid", "prefer"]), why: z.string() })),
  generatorNotes: z.string(), criticNotes: z.string(), summary: z.string(),
});

/** Weeks an Actor of ours has been public, from the weekly history. */
export function weeksLive(history: OwnWeek[], slug: string): number {
  return history.filter((h) => h.slug === slug && h.isPublic).length;
}

export async function runDwRetro(o: { now?: Date; deps?: Deps; log?: TaskContext["log"]; taskId?: string } = {}) {
  const now = o.now ?? new Date();
  const deps = o.deps ?? realDeps;
  await seedDwLessons();
  const votes = await learnFromVotes(now);
  // Outcomes of our own Actors: once per Actor per week, after OUTCOME_WEEKS live.
  const history = (await getSetting<OwnWeek[]>(OWN_KEY)) ?? [];
  const own = await ownActors(ROOT, {});
  const learned = (await getSetting<Record<string, string>>(LEARNED_KEY)) ?? {};
  const week = isoWeek(now);
  const outcome: DwSignal[] = [];
  for (const a of own) {
    const k = `outcome:${a.slug}`;
    const last = [...history].reverse().find((h) => h.slug === a.slug);
    if (!last || learned[k] === week) continue;
    const sig = outcomeSignals({ slug: a.slug, cluster: clusterOf({ title: a.title, name: a.slug, description: a.description }), pricePer1000: a.pricePer1000, users30d: last.users30d ?? 0, weeksLive: weeksLive(history, a.slug) });
    if (sig.length) { outcome.push(...sig); learned[k] = week; }
  }
  const outcomeChanges = await learn(outcome, "outcome", now);
  await setSetting(LEARNED_KEY, learned);

  const s = await loadDwSettings();
  const lessons = await allLessons();
  const since = new Date(now.getTime() - 28 * 86_400_000);
  const cands = await db.dataCandidate.findMany({ where: { createdAt: { gte: since } }, select: { title: true, cluster: true, verdict: true, gates: true, ideaId: true } });
  const ideas = await db.idea.findMany({ where: { id: { in: cands.map((c) => c.ideaId).filter((x): x is string => !!x) } }, select: { title: true, status: true, feedback: true } });
  const pm = await getSetting<{ items: PostMortem[] }>(POSTMORTEM_KEY);
  let retro: z.infer<typeof RetroSchema> | null = null;
  try {
    await assertCap(s, now, "de retro");
    retro = await deps.json({ agentId: DW_AGENT, businessId: DW_BUSINESS, purpose: "datawinkel_retro", model: config.models.cheap, effort: "low", schema: RetroSchema, maxTokens: 3000,
      system: "You run the weekly retro of an agent that picks Apify Actors to build. Learn from Jarne's votes and our Actors' numbers. You may only add taste lessons (key starts with \"taste-dw-\"); never touch or loosen a hard rule.",
      prompt: `Proposals (4 weeks) and Jarne's vote:\n${ideas.map((i) => `- ${i.title}: ${i.status}${i.feedback ? ` ("${i.feedback}")` : ""}`).join("\n") || "- none"}\n\n` +
        `Candidates: ${cands.length}; gate reasons: ${cands.flatMap((c) => c.gates as string[]).map((g) => g.split(":")[0]).slice(0, 40).join("; ") || "-"}\n\n` +
        `Our Actors (weekly numbers):\n${own.map((a) => `- ${a.slug}: ${history.filter((h) => h.slug === a.slug).slice(-6).map((h) => `${h.week} ${h.isPublic ? `${h.users30d ?? "?"} users` : "not public"}`).join(", ") || "no data"}`).join("\n")}\n\n` +
        `Post-mortem fixes:\n${(pm?.items ?? []).map((p) => `- ${p.slug}: ${p.fixes.join(" | ")}`).join("\n") || "- none"}\n\nLessons now:\n${lessons.map((l) => `- [${l.kind}/${l.status}] ${l.key}: ${l.rule}`).join("\n")}\n\n` +
        "Give up to 2 new taste lessons (only what the data really shows), coach notes for the generator and the critic (max 60 words each, English), summary in one Dutch sentence." });
  } catch (err) {
    if (!(err instanceof CapReached)) throw err;
    await o.log?.warn(`Datawinkel-retro zonder model: ${err.message}`, undefined, o.taskId);
  }
  const accepted: string[] = [];
  const refused: string[] = [];
  if (retro) {
    const sig: DwSignal[] = [];
    for (const l of retro.lessons.slice(0, 2)) {
      const key = (l.key.startsWith("taste-dw-") ? l.key : `taste-dw-${l.key.replace(/^taste-/, "")}`).slice(0, 60);
      const why = guardRetroLesson({ key, rule: l.rule, polarity: l.polarity }, lessons);
      if (why) { refused.push(`${key} (${why})`); continue; }
      sig.push({ key, dir: "support", rule: l.rule.slice(0, 300), polarity: l.polarity, why: `retro: ${l.why.slice(0, 200)}` });
      accepted.push(key);
    }
    await learn(sig, "retro", now);
    await saveGuidance({ generator: retro.generatorNotes.slice(0, 800), critic: retro.criticNotes.slice(0, 800) }, `retro ${week}: ${retro.summary}`, now);
  }
  const board = await dwScoreboard(now);
  const line = `Datawinkel-week: ${board.proposed} voorgesteld, ${board.yes} ja, ${board.no} nee (4 weken); onze Actors: ${own.map((a) => { const l = [...history].reverse().find((h) => h.slug === a.slug); return `${a.slug} ${l?.isPublic ? `${l.users30d ?? "?"}/maand` : "niet publiek"}`; }).join(", ")}; ${accepted.length} nieuwe kandidaat-les(sen)`;
  await toDigest("ideeen", line, { kind: "datawinkel_retro", key: `dw-retro-${week}`, now });
  await setSetting(LAST_KEY, { ...((await getSetting<Record<string, unknown>>(LAST_KEY)) ?? {}), retro: { at: now.toISOString(), accepted, refused, votes: votes.ideas } });
  await o.log?.info(line, { votes: votes.ideas, outcomeChanges, accepted, refused }, o.taskId);
  return { votes: votes.ideas, outcomeChanges, accepted, refused };
}

/** Proposals of the last 4 weeks and how Jarne voted. */
export async function dwScoreboard(now = new Date()) {
  const cands = await db.dataCandidate.findMany({ where: { verdict: "proposed", createdAt: { gte: new Date(now.getTime() - 28 * 86_400_000) } }, select: { ideaId: true } });
  const ideas = await db.idea.findMany({ where: { id: { in: cands.map((c) => c.ideaId).filter((x): x is string => !!x) } }, select: { status: true } });
  return { proposed: cands.length, yes: ideas.filter((i) => i.status === "build" || i.status === "done").length, no: ideas.filter((i) => i.status === "no").length, open: ideas.filter((i) => i.status === "new").length };
}

// ---------- the dashboard ----------

export async function datawinkelView(now = new Date()) {
  await seedDwLessons();
  const [settings, spent, market, pm, own, guidance, lessons, last, board] = await Promise.all([
    loadDwSettings(), dwSpentToday(now), getSetting<StoredMarket>(MARKET_KEY), getSetting<{ at: string; week: string; items: PostMortem[] }>(POSTMORTEM_KEY),
    getSetting<OwnWeek[]>(OWN_KEY), getSetting<StoredGuidance>(GUIDANCE_KEY), db.dataLesson.findMany({ orderBy: [{ kind: "asc" }, { support: "desc" }] }),
    getSetting<Record<string, unknown>>(LAST_KEY), dwScoreboard(now),
  ]);
  const visibility = await getSetting<StoredVisibility>(VISIBILITY_KEY);
  const proposals = await db.dataCandidate.findMany({ where: { verdict: "proposed" }, orderBy: { createdAt: "desc" }, take: 6 });
  const ideaStatus = new Map((await db.idea.findMany({ where: { id: { in: proposals.map((p) => p.ideaId).filter((x): x is string => !!x) } }, select: { id: true, status: true, feedback: true } })).map((i) => [i.id, i]));
  const latest = await db.dataCandidate.findFirst({ orderBy: { createdAt: "desc" }, select: { runId: true } });
  const candidates = latest ? await db.dataCandidate.findMany({ where: { runId: latest.runId }, orderBy: { total: "desc" } }) : [];
  const pick = (f: string) => (market?.clusters ?? []).filter((c) => c.flags.includes(f as never) && c.key !== "other").slice(0, 8);
  return {
    settings, spentTodayCents: Math.round(spent * 100) / 100,
    market: market ? { at: market.at, week: market.week, total: market.total, read: market.read, users30d: market.users30d, summary: market.summary, formula: market.formula, labels: market.labels,
      crowded: pick("crowded"), open: pick("open"), dying: pick("dying"), growing: pick("growing"), top: market.clusters.filter((c) => c.key !== "other").slice(0, 12) } : null,
    proposals: proposals.map((p) => ({ ...p, idea: p.ideaId ? ideaStatus.get(p.ideaId) ?? null : null })),
    candidates,
    postMortem: pm, own: (own ?? []).slice(-20),
    lessons: { kept: lessons.filter((l) => l.status === "kept"), candidate: lessons.filter((l) => l.status === "candidate"), dropped: lessons.filter((l) => l.status === "dropped") },
    guidance: guidance ? { version: guidance.current.version, at: guidance.current.at, reason: guidance.current.reason, notes: guidance.current.notes, history: guidance.history.map((h) => ({ version: h.version, at: h.at, reason: h.reason })) } : null,
    last, scoreboard: board,
    visibility,
  };
}

// ---------- the agent ----------

export const datawinkelAgent: AgentDefinition = {
  id: DW_AGENT,
  name: "Datawinkel (marktstudie Apify Store)",
  phase: 4,
  businessId: DW_BUSINESS,
  description:
    "Leest elke maandag de hele openbare Apify Store (alleen lezen), bewaart per Actor de cijfers van de week, maakt een marktkaart (druk, open niche, krimpend) en vergelijkt onze Actors met de leiders van hun cluster. " +
    "Stelt hoogstens 2 nieuwe Actors per week voor, met de cijfers van de topverdieners en waarom het van ons niet zou verkopen; niets wordt gebouwd of gepubliceerd zonder jouw Ja. Leert van jouw stemmen en de cijfers van onze Actors. Kijkt elke ochtend of onze Actors in de zoekfunctie van de Store staan. Max €0,20 per dag.",
  dependsOn: ["database", "claude"],
  handlers: {
    store_snapshot: (_p, ctx) => runSnapshot({ log: ctx.log, taskId: ctx.taskId }),
    datawinkel_lab: (_p, ctx) => runDwLab({ log: ctx.log, taskId: ctx.taskId }),
    datawinkel_retro: (_p, ctx) => runDwRetro({ log: ctx.log, taskId: ctx.taskId }),
    store_visibility: (_p, ctx) => runStoreVisibility({ log: ctx.log, taskId: ctx.taskId }),
  },
  taskInfo: {
    store_snapshot: "Elke maandag om 04:37: de hele Apify Store lezen, marktkaart, onze Actors tegen de leiders (verbeterpunten)",
    datawinkel_lab: "Elke maandag om 06:47: kandidaat-Actors, harde poorten, criticus en \"waarom niet\", hoogstens 2 voorstellen per week",
    datawinkel_retro: "Elke zondag om 05:53: jouw stemmen en de cijfers van onze Actors worden lessen; richtlijnen bijwerken (terug te draaien)",
    store_visibility: "Om 07:43, 13:43 en 19:43: staan onze Actors in de zoekfunctie van de Store (en op welke plaats)? Eén regel in het overzicht als dat verandert (nooit een apart bericht)",
  },
  chatTasks: [],
  maxAttempts: { store_snapshot: 2, datawinkel_lab: 1, datawinkel_retro: 2, store_visibility: 2 },
};
