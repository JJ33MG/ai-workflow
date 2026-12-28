// What If-optimalisatie (Jarne, 22 Dec: "zoek het uit en probeer het te optimaliseren om zo de perfecte sweet spot te
// vinden van uploadtijd met speeltijd, met whatever erop en eraan"). Runs after every hourly youtube_stats (task
// yt-whatif:whatif_optimiser), reads only:
//   1. the stored YouTube numbers (youtube.stats, the timed snapshots) -> views at 1/6/24/48 h and 7 d per Short
//   2. YouTube Analytics with the channel's own link (yt-analytics.readonly): engaged views, likes, shares, comments,
//      subscribers gained per video; the channel's countries (every 12 h); each Short's countries once it is 48 h old
//   3. the library (note "Test:" line) and the captions -> labels per Short (lib/whatifOptimiser.ts labelsOf)
// Then the pure analysis per factor, the upload-time rotation (setting whatif.slotRotation, read by slotsNow when
// uploads are planned), lessons for winners (once per ISO week per lesson), the experiment record of the round, the
// KPI views_48h, and the brief for the nightly production (GET /api/whatif/optimiser). Never uploads, posts or spends.
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { db, getSetting, setSetting } from "../db.js";
import * as ytApi from "../integrations/youtube.js";
import { isoWeek } from "../lib/economics.js";
import { localDay } from "../lib/experiments.js";
import { learnSignals, recordMetrics, startOwnExperiment } from "../lib/learningLoop.js";
import { toDigest } from "../lib/notify.js";
import { type KeptVideo, videoLibrary, videosDir } from "../lib/videoPosts.js";
import { youtubeId } from "../lib/youtube.js";
import { COACH_CHANNELS, type YtStatsLike, channelOf } from "../lib/youtubeCoach.js";
import { SNAPS_KEY, STATS_KEY, type Snapshot } from "../lib/youtubeStats.js";
import {
  DEFAULT_BANDS, type Engagement, type FactorResult, MIN_N, type Milestones, OPTIMISER_KEY, ROTATION_KEY, ROTATION_ON, type Rotation, type ShortRow, WI_SINCE, analyse,
  briefOf, chooseBands, labelsOf, regionSplit, roundDays, settleBands, slotsForDay, updateMilestones, views48Kpi,
} from "../lib/whatifOptimiser.js";
import type { TaskContext } from "./types.js";
import { UPLOAD_SLOTS, accessFor } from "./youtubeUpload.js";

const AGENT = "yt-whatif";
const COACH = COACH_CHANNELS.find((c) => c.slug === "whatif")!;
const HOUR = 3600_000;
/** Per-video country queries per run (one Analytics query each). */
const COUNTRY_QUERIES_PER_RUN = 10;
/** A new round starts this long after the previous one settled (Experiment without asking: always a test running). */
const NEXT_ROUND_DAYS = 28;

export interface StoredVideo {
  title: string; publishedAt: string; seconds?: number | null; milestones: Milestones; engagement?: Engagement | null; engagement48?: Engagement | null;
  countries?: Record<string, number> | null; countriesAt?: string | null;
}
export interface OptimiserState {
  at: string;
  videos: Record<string, StoredVideo>;
  audience: { at: string; countries: ytApi.CountryShare[] } | null;
  analysis: FactorResult[];
  brief: ReturnType<typeof briefOf> | null;
  rows: { id: string; title: string; publishedAt: string; labels: ShortRow["labels"]; milestones: Milestones; avgPercent?: number | null; engagedPct?: number | null; region?: ReturnType<typeof regionSplit> }[];
  /** What the link may read: engagedViews offered or not, and the last Analytics refusal. */
  analytics: { ok: boolean; engagedViews: boolean | null; error?: string | null; relink?: boolean };
  /** Lesson keys already signalled this ISO week (no second vote from the same data). */
  signalled: Record<string, string>;
  errors: string[];
}

export type OptimiserApi = Pick<typeof ytApi, "videoEngagement" | "channelCountries" | "videoCountries">;
export interface OptimiserDeps { api?: OptimiserApi; access?: () => Promise<string | null>; captions?: (v: KeptVideo | undefined, title: string) => Promise<string | null> }

/** Other channels' YouTube slots (What If must keep 30 min away from them). */
export const otherSlots = () => [...Object.entries(UPLOAD_SLOTS).filter(([b]) => b !== "whatif").flatMap(([, s]) => s), [12, 15] as const, [19, 45] as const]
  .map(([h, m]) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);

const episodeNo = (t: string) => /what if\s+(\d+)\s*:/i.exec(t)?.[1] ?? null;

/** The Short's captions: the library's .srt file, else productions/whatif/captions/whatif_<NN>_*.srt. Null when none. */
async function readCaptions(v: KeptVideo | undefined, _title: string): Promise<string | null> {
  if (v?.captionsUrl) {
    try { return await readFile(path.join(videosDir(), path.basename(new URL(v.captionsUrl).pathname)), "utf8"); } catch { /* fall through */ }
  }
  const ep = v ? episodeNo(v.title) : null;
  if (!ep) return null;
  try {
    const dir = path.resolve("productions/whatif/captions");
    const f = (await readdir(dir)).find((x) => x.startsWith(`whatif_${ep.padStart(2, "0")}_`) && x.endsWith(".srt"));
    return f ? await readFile(path.join(dir, f), "utf8") : null;
  } catch { return null; }
}

const isRelink = (msg: string) => /\b(401|403)\b/.test(msg) && /scope|permission|insufficient|forbidden|not used|disabled/i.test(msg);

/** A new round of the upload-time test: candidates from the audience, starting tomorrow (Prague), with its experiment record. */
async function startRound(prevRound: number, audience: ytApi.CountryShare[] | null, now: Date): Promise<Rotation> {
  const { bands, note } = chooseBands(audience, otherSlots(), DEFAULT_BANDS);
  const startedOn = localDay(new Date(now.getTime() + 24 * HOUR));
  const plan = bands.map((b) => `${b.name} ${b.fixed ?? b.candidates.join("/")}`).join(" · ");
  const days = Math.min(42, roundDays(bands) + 2);
  let experimentId: string | null = null;
  try {
    const loop = (await import("./youtubeCoach.js")).COACH_LOOPS.whatif;
    const exp = await startOwnExperiment(loop, {
      title: `What If uploaduur-rotatie, ronde ${prevRound + 1}`,
      hypothesis: "Een ander uploaduur binnen elke band (middag, namiddag, avond) geeft na 48 u meer views, omdat de eerste testgroep dan wakker is (publiek per land).",
      action: `Elke dag 3 uploads, één per band, die per dag roteert: ${plan}. Minstens ${MIN_N} Shorts per uur na 48 u, dan wint een uur met +15% en p < 0,1; anders blijft het huidige uur.`,
      metric: "views_48h", minLiftPct: 15, durationDays: days, lever: "upload_hour", variants: [plan.slice(0, 200)],
      lessonKey: "taste-whatif-slot-rotation", lessonRule: "What If uploadt op de uren die de rotatietest als beste aanwees.",
    }, ["3 uploads per dag blijven; nooit 01:00-06:30; nooit binnen 30 min van een ander kanaal"], now);
    experimentId = exp.id;
  } catch { experimentId = null; }
  return { round: prevRound + 1, startedOn, bands, experimentId, audienceNote: note, settledOn: null };
}

/** Closes the round's experiment with the verdict of the bands (kept when a band moved to a better hour). */
async function closeRound(rot: Rotation, now: Date) {
  if (!rot.experimentId) return;
  const moved = rot.bands.filter((b) => b.fixed && b.fixed !== b.control);
  const verdict = rot.bands.map((b) => `${b.name}: ${b.fixed}${b.fixed === b.control ? " (bleef)" : " (nieuw)"}`).join("; ");
  await db.learnExperiment.updateMany({ where: { id: rot.experimentId, status: "running" }, data: { status: moved.length ? "kept" : "dropped", measuredAt: now, verdict: verdict.slice(0, 300) } });
}

export async function runWhatifOptimiser(o: { now?: Date; deps?: OptimiserDeps; log?: TaskContext["log"]; taskId?: string; rotate?: boolean } = {}) {
  const rotate = o.rotate ?? ROTATION_ON;
  const now = o.now ?? new Date();
  const api = o.deps?.api ?? ytApi;
  const captionsOf = o.deps?.captions ?? readCaptions;
  const stats = await getSetting<YtStatsLike & { at?: string }>(STATS_KEY);
  const ch = channelOf(stats, COACH);
  if (!ch) return { skipped: "What If staat niet in de YouTube-cijfers" };
  const prev = (await getSetting<OptimiserState>(OPTIMISER_KEY)) ?? null;
  const snaps = (await getSetting<Snapshot[]>(SNAPS_KEY)) ?? [];
  const errors: string[] = [];
  const videos: Record<string, StoredVideo> = { ...(prev?.videos ?? {}) };
  const shorts = (ch.list ?? []).filter((v) => v.id && v.publishedAt && (v.seconds ?? 0) > 0 && (v.seconds ?? 0) <= 180 && (!v.privacy || v.privacy === "public"));

  // 1. Milestones from the snapshots (kept once measured: the snapshots are thinned later).
  for (const v of shorts) {
    const old = videos[v.id!];
    videos[v.id!] = { ...(old ?? {}), title: v.title ?? "", publishedAt: v.publishedAt!, seconds: v.seconds ?? null, milestones: updateMilestones(old?.milestones, snaps, v.id!, v.publishedAt!) };
  }

  // 2. Analytics (soft: a refusal keeps the last numbers and says what to do).
  let analytics: OptimiserState["analytics"] = { ok: false, engagedViews: prev?.analytics.engagedViews ?? null, error: null };
  let audience = prev?.audience ?? null;
  try {
    const access = await (o.deps?.access ?? (() => accessFor("whatif")))();
    if (!access) throw new Error("het What If-kanaal is niet gekoppeld");
    const eng = await api.videoEngagement(access);
    analytics = { ok: true, engagedViews: eng.engagedViews, error: eng.note ?? null };
    for (const v of shorts) {
      const e = eng.rows[v.id!];
      if (!e) continue;
      const age = now.getTime() - Date.parse(v.publishedAt!);
      videos[v.id!].engagement = e;
      if (!videos[v.id!].engagement48 && age >= 48 * HOUR && age <= 60 * HOUR) videos[v.id!].engagement48 = e;
    }
    if (!audience || now.getTime() - Date.parse(audience.at) >= 12 * HOUR) audience = { at: now.toISOString(), countries: await api.channelCountries(access, 28) };
    const ask = shorts.filter((v) => now.getTime() - Date.parse(v.publishedAt!) >= 48 * HOUR && !videos[v.id!].countriesAt).slice(0, COUNTRY_QUERIES_PER_RUN);
    for (const v of ask) {
      const c = await api.videoCountries(access, v.id!);
      videos[v.id!].countries = Object.fromEntries(c.map((x) => [x.country, x.share]));
      videos[v.id!].countriesAt = now.toISOString();
    }
  } catch (err) {
    const msg = (err as Error).message.slice(0, 240);
    analytics = { ...analytics, ok: analytics.ok, error: msg, relink: isRelink(msg) };
    errors.push(`YouTube Analytics: ${msg}`);
  }

  // 3. Labels, rows.
  const lib = (await videoLibrary()).filter((v) => v.business === "whatif" && v.postedUrl);
  const byId = new Map(lib.map((v) => [youtubeId(v.postedUrl!) ?? "", v]));
  let rot = await getSetting<Rotation>(ROTATION_KEY);
  const known = [...new Set([...DEFAULT_BANDS.flatMap((b) => b.candidates), ...(rot?.bands.flatMap((b) => b.candidates) ?? [])])];
  const rows: ShortRow[] = [];
  for (const v of shorts) {
    const kept = byId.get(v.id!);
    const s = videos[v.id!];
    const labels = labelsOf({ title: kept?.ytTitle ?? v.title ?? "", seconds: v.seconds, publishedAt: v.publishedAt!, captions: await captionsOf(kept, v.title ?? ""), note: kept?.note, knownSlots: known });
    rows.push({ id: v.id!, title: v.title ?? "", publishedAt: v.publishedAt!, seconds: v.seconds, labels, milestones: s.milestones, avgPercent: v.avgPercent ?? null, avgSeconds: v.avgSeconds ?? null,
      engagement: s.engagement48 ?? s.engagement ?? null, countries: s.countries ?? null });
  }

  // 4. The rotation: start it, settle bands with a verdict, a new round some weeks after the last one settled.
  const today = localDay(now);
  if (!rotate) {
    // Jarne, 25 Dec: no upload-hour tests. The running round is closed once, without a lesson.
    if (rot?.experimentId) await db.learnExperiment.updateMany({ where: { id: rot.experimentId, status: "running" }, data: { status: "dropped", measuredAt: now, verdict: "Gestopt door Jarne (25 dec): What If houdt zijn twee vaste uren, 12:45 en 17:30." } });
    rot = null;
  } else if (!rot) {
    rot = await startRound(0, audience?.countries ?? null, now);
    await o.log?.info(`What If-optimalisatie: uploaduur-rotatie ronde 1 start ${rot.startedOn} (${rot.audienceNote})`, { bands: rot.bands }, o.taskId);
  }
  let analysis = analyse(rows, { rotation: rot });
  const s = rot ? settleBands(rot, analysis, today) : { rotation: null, settled: [] };
  const signals: { key: string; dir: "support"; rule: string; polarity: "prefer"; why: string }[] = [];
  for (const x of s.settled.filter((y) => y.won)) {
    signals.push({ key: `taste-whatif-slot-${x.band}`, dir: "support", polarity: "prefer", rule: `What If uploadt in de ${x.band} om ${x.slot} (Praag): dat uur wint de rotatietest.`, why: x.why.slice(0, 200) });
  }
  if (s.settled.length) {
    await toDigest("video", `What If-uploaduur: ${s.settled.map((x) => `${x.band} → ${x.slot}${x.won ? "" : " (bleef)"}`).join(", ")}`, { kind: "whatif_optimiser", now }).catch(() => undefined);
  }
  rot = s.rotation;
  if (rot?.settledOn && !s.settled.length && localDay(new Date(Date.parse(`${rot.settledOn}T12:00:00Z`) + NEXT_ROUND_DAYS * 24 * HOUR)) <= today) {
    rot = await startRound(rot.round, audience?.countries ?? null, now);
  } else if (rot?.settledOn && s.settled.length) {
    await closeRound(rot, now);
  }
  if (rot) await setSetting(ROTATION_KEY, rot);
  analysis = analyse(rows, { rotation: rot });

  // 5. Content winners become lessons too (hook, length, topic, end question), at most once per ISO week each.
  for (const r of analysis.filter((x) => x.winner && x.factor !== "slot")) {
    signals.push({ key: `taste-whatif-${r.factor}-${r.winner!.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`.replace(/-+$/, ""), dir: "support", polarity: "prefer",
      rule: `What If: ${r.label.toLowerCase()} "${r.winner}" haalt meer views na 48 u.`, why: r.note.slice(0, 200) });
  }
  const week = isoWeek(now);
  const signalled = { ...(prev?.signalled ?? {}) };
  const fresh = signals.filter((x) => signalled[x.key] !== week);
  if (fresh.length) {
    try { await learnSignals(AGENT, fresh, "outcome", now); for (const x of fresh) signalled[x.key] = week; }
    catch (err) { errors.push(`lessen: ${(err as Error).message.slice(0, 120)}`); }
  }

  // 6. KPI, brief, state.
  const kpi = views48Kpi(rows, now);
  try { await recordMetrics(AGENT, { views_48h: kpi }, { now, source: OPTIMISER_KEY }); } catch (err) { errors.push(`KPI: ${(err as Error).message.slice(0, 120)}`); }
  const brief = briefOf(analysis);
  const state: OptimiserState = {
    at: now.toISOString(), videos, audience, analysis, brief, analytics, signalled, errors,
    rows: rows.filter((r) => Date.parse(r.publishedAt) >= Date.parse(WI_SINCE)).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).map((r) => ({
      id: r.id, title: r.title, publishedAt: r.publishedAt, labels: r.labels, milestones: r.milestones, avgPercent: r.avgPercent ?? null,
      engagedPct: r.engagement?.engagedViews != null && r.engagement.views ? Math.round((100 * r.engagement.engagedViews) / r.engagement.views) : null,
      region: regionSplit(r.countries),
    })),
  };
  await setSetting(OPTIMISER_KEY, state);
  const result = { shorts: rows.length, with48h: rows.filter((r) => r.milestones.h48 != null).length, round: rot?.round ?? null, today: rot ? slotsForDay(rot, today) : "vaste uren 12:45 en 17:30", winners: analysis.filter((x) => x.winner).map((x) => `${x.scope ?? x.factor}: ${x.winner}`), errors };
  await o.log?.info(`What If-optimalisatie: ${result.with48h}/${result.shorts} Shorts met 48 u-cijfer, ${rot ? `uurtest ronde ${rot.round}` : "geen uurtest"}, winnaars: ${result.winners.join(", ") || "nog geen"}`, result, o.taskId);
  return result;
}

/** One line for the What If coach's prompts: what the optimiser knows now. */
export async function optimiserLines(rotate = ROTATION_ON): Promise<string> {
  const st = await getSetting<OptimiserState>(OPTIMISER_KEY);
  const rot = rotate ? await getSetting<Rotation>(ROTATION_KEY) : null;
  if (!st) return "";
  const lines = st.analysis.map((r) => `- ${r.label}${r.scope ? "" : ""}: ${r.note}`);
  return `What If optimiser (views at 48 h per factor; ${rot ? `the upload hour is tested by the rotation, round ${rot.round}` : "Jarne keeps the two fixed upload hours 12:45 and 17:30"}, do not propose upload-hour tests):\n${lines.join("\n")}`;
}

/** The dashboard and API view. */
export async function optimiserView(now = new Date(), rotate = ROTATION_ON) {
  const st = await getSetting<OptimiserState>(OPTIMISER_KEY);
  const rot = rotate ? await getSetting<Rotation>(ROTATION_KEY) : null;
  const today = localDay(now);
  const tomorrow = localDay(new Date(now.getTime() + 24 * HOUR));
  const hm = (s: [number, number][]) => s.map(([h, m]) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  return {
    at: st?.at ?? null,
    rules: { minN: MIN_N, minLiftPct: 15, maxP: 0.1, since: WI_SINCE },
    rotation: rot ? { ...rot, today: hm(slotsForDay(rot, today)), tomorrow: hm(slotsForDay(rot, tomorrow)), roundDays: roundDays(rot.bands) } : null,
    analysis: st?.analysis ?? [],
    brief: st?.brief ?? null,
    audience: st?.audience ? { at: st.audience.at, top: st.audience.countries.slice(0, 8), region: regionSplit(st.audience.countries) } : null,
    analytics: st?.analytics ?? null,
    rows: (st?.rows ?? []).slice(0, 40),
    errors: st?.errors ?? [],
  };
}
