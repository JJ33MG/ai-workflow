// Outliers at other channels (16 Dec; lib/ytOutliers.ts holds the pure parts). The marketing agent's nightly task
// youtube_outliers reads the reference channels of each niche through the official YouTube Data API (read only, a few
// quota units per channel, a channel read in the last 20 hours is taken from the cache), keeps the top outliers per niche
// as a versioned study (learnDoc marketing/yt-outliers) and hands the proven ones to the niche's YouTube coach as
// evidence (with the video as its source). The coaches see the outliers in their prompts as hypotheses; the hook and
// title scorer writes 5 hooks and 10 titles for a topic and scores them against the outliers and LEARNINGS.md (cheap
// model, under the coach's own daily cap), stored with the proposal. Nothing here posts, uploads or spends beyond that.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import { db, getSetting, setSetting, updateSetting } from "../db.js";
import * as ytApi from "../integrations/youtube.js";
import { addEvidence, assertLoopCap, currentDoc, LoopCapReached, type LoopDeps, realLoopDeps, saveDoc } from "../lib/learningLoop.js";
import { normalizeUrl } from "../lib/ideaLab.js";
import { type PaperStudy, sameStudy } from "../lib/paperStudy.js";
import { toDigest } from "../lib/notify.js";
import { COACH_CHANNELS, learningsSection } from "../lib/youtubeCoach.js";
import {
  CACHE_HOURS, CACHE_KEY, type CachedChannel, COACH_NICHE, cleanHookScores, DOC_AGENT, DOC_KIND, HookSchema, type HookScores, hookPrompt, MAX_VIDEOS_PER_CHANNEL,
  NICHE_HEADING, NICHE_LABEL, NICHES, type Niche, nicheStudy, normalizeRefs, type OutlierStudy, outlierEvidence, parseRefList, REF_KEY, type RefChannel, type RefChannels,
  STRONG_RATIO, STUDY_METHOD,
} from "../lib/ytOutliers.js";
import { linkedChannels, readAccess } from "./youtubeUpload.js";
import type { TaskContext } from "./types.js";

export interface OutlierApi {
  access: () => Promise<{ auth: ytApi.YtAuth; via: string } | null>;
  lookupChannel: (auth: ytApi.YtAuth, ref: string) => Promise<ytApi.PublicChannel | null>;
  recentUploadIds: (auth: ytApi.YtAuth, playlistId: string, max?: number) => Promise<string[]>;
  publicVideos: (auth: ytApi.YtAuth, ids: string[]) => Promise<ytApi.PublicVideo[]>;
}
export const realOutlierApi: OutlierApi = {
  access: () => readAccess(),
  lookupChannel: (a, r) => ytApi.lookupChannel(a, r),
  recentUploadIds: (a, p, m) => ytApi.recentUploadIds(a, p, m),
  publicVideos: (a, ids) => ytApi.publicVideos(a, ids),
};

export const loadRefs = async (): Promise<RefChannels> => normalizeRefs(await getSetting(REF_KEY));

/** Asks YouTube for every reference channel not confirmed yet; a channel YouTube does not know keeps an error and is never read. */
async function resolve(refs: RefChannels, api: OutlierApi, auth: ytApi.YtAuth, now: Date): Promise<number> {
  let calls = 0;
  for (const n of NICHES) {
    for (const r of refs[n]) {
      if (r.id && r.uploads) continue;
      calls++;
      try {
        const c = await api.lookupChannel(auth, r.input);
        if (c) Object.assign(r, { id: c.id, title: c.title, uploads: c.uploads, verifiedAt: now.toISOString(), error: undefined });
        else r.error = "YouTube kent dit kanaal niet";
      } catch (err) { r.error = (err as Error).message.slice(0, 200); }
    }
  }
  return calls;
}

/** Stores what the API confirmed onto the current setting (Jarne may have edited it meanwhile: his list wins). */
async function storeResolved(refs: RefChannels) {
  await updateSetting<RefChannels>(REF_KEY, (cur) => {
    const now = normalizeRefs(cur);
    for (const n of NICHES) now[n] = now[n].map((r) => ({ ...r, ...(refs[n].find((x) => x.input === r.input) ?? {}) }));
    return now;
  });
}

/** Jarne's form: one niche's list (handles, channel ids or channel links); confirmed right away when we have read access. */
export async function saveRefs(niche: Niche, text: string, api: OutlierApi = realOutlierApi, now = new Date()) {
  const refs = await loadRefs();
  const { refs: list, refused } = parseRefList(text, refs[niche]);
  refs[niche] = list;
  await setSetting(REF_KEY, refs);
  let checked = false;
  if (list.some((r) => !r.id)) {
    const a = await api.access().catch(() => null);
    if (a) { await resolve(refs, api, a.auth, now); await storeResolved(refs); checked = true; }
  }
  return { refs: (await loadRefs())[niche], refused, checked };
}

/**
 * The nightly scan. Safe to re-run: channels read in the last 20 hours come from the cache (no quota), a new study
 * version only when it changed, evidence one per video URL.
 */
export async function outlierScanTask(_payload: Record<string, unknown>, ctx: Pick<TaskContext, "log" | "taskId">, api: OutlierApi = realOutlierApi, now = new Date()) {
  const refs = await loadRefs();
  const total = NICHES.reduce((s, n) => s + refs[n].length, 0);
  let calls = 0;
  let via: string | null = null;
  const cache = (await getSetting<Record<string, CachedChannel>>(CACHE_KEY)) ?? {};
  const errors: Record<string, string> = {};
  if (total) {
    const a = await api.access().catch(() => null);
    if (!a) {
      await ctx.log.warn("Uitschieters: geen YouTube-toegang (geen YOUTUBE_API_KEY en geen gekoppeld kanaal dat werkt); de vorige studie blijft staan.", undefined, ctx.taskId);
      return { skipped: "geen YouTube-toegang", channels: total };
    }
    via = a.via;
    calls += await resolve(refs, api, a.auth, now);
    await storeResolved(refs);
    for (const n of NICHES) {
      for (const r of refs[n]) {
        if (!r.id || !r.uploads) continue;
        const c = cache[r.id];
        if (c && now.getTime() - Date.parse(c.at) < CACHE_HOURS * 3_600_000) continue;
        try {
          const ids = await api.recentUploadIds(a.auth, r.uploads, MAX_VIDEOS_PER_CHANNEL);
          calls += 1 + Math.ceil(ids.length / 50);
          const videos = ids.length ? await api.publicVideos(a.auth, ids) : [];
          cache[r.id] = { at: now.toISOString(), id: r.id, title: r.title ?? r.input, videos };
        } catch (err) { errors[r.id] = (err as Error).message.slice(0, 200); }
      }
    }
    const keep = new Set(NICHES.flatMap((n) => refs[n].map((r) => r.id).filter(Boolean)));
    for (const id of Object.keys(cache)) if (!keep.has(id)) delete cache[id];
    await setSetting(CACHE_KEY, cache);
  }
  const study: OutlierStudy = {
    at: now.toISOString(), method: STUDY_METHOD,
    niches: Object.fromEntries(NICHES.map((n) => [n, nicheStudy(n, refs[n].filter((r) => r.id || r.error).map((r) => ({
      ch: (r.id && cache[r.id]) || null, id: r.id ?? r.input, title: r.title ?? r.input, ...(r.error || (r.id && errors[r.id]) ? { error: r.error ?? errors[r.id!] } : {}),
    })), now, config.timezone)])) as unknown as OutlierStudy["niches"],
  };
  const prev = await currentDoc<OutlierStudy>(DOC_AGENT, DOC_KIND);
  // Same compare as the paper studies (jsonb reorders keys): only "at" may differ.
  const same = sameStudy(prev?.body as unknown as PaperStudy, study as unknown as PaperStudy);
  const version = same ? null : await saveDoc(DOC_AGENT, DOC_KIND, study, `uitschieters: ${NICHES.map((n) => `${NICHE_LABEL[n]} ${study.niches[n].top.length}`).join(", ")}`);
  // The proven ones go to the niche's coach as evidence; their video is the source.
  let evidence = 0;
  for (const c of COACH_CHANNELS) {
    const items = outlierEvidence(study.niches[COACH_NICHE[c.slug]]);
    if (items.length) evidence += await addEvidence(c.agentId, items, new Set(items.map((i) => normalizeUrl(i.url)!)), "yt-outliers");
  }
  const strong = NICHES.reduce((s, n) => s + study.niches[n].top.filter((v) => v.ratio >= STRONG_RATIO).length, 0);
  const line = `Uitschieters bij andere kanalen: ${strong} video's ≥${STRONG_RATIO}x hun kanaalmediaan (${NICHES.filter((n) => refs[n].length).map((n) => NICHE_LABEL[n]).join(", ") || "nog geen referentiekanalen"})`;
  await ctx.log.info(`${line}; ${calls} API-calls${via ? ` via ${via}` : ""}${version ? `, studie v${version}` : ""}, ${evidence} nieuw bewijs voor de coaches`, { calls, errors, version, evidence }, ctx.taskId);
  if (strong && version) await toDigest("video", line, { kind: "yt_outliers", key: `yt-outliers-${now.toISOString().slice(0, 10)}`, now });
  return { channels: total, calls, version, evidence, strong };
}

export const outlierStudy = () => currentDoc<OutlierStudy>(DOC_AGENT, DOC_KIND);

// ---------- the hook and title scorer ----------

const ROOT = path.resolve(".");
async function learningsFor(niche: Niche, root = ROOT): Promise<string> {
  try {
    const md = await readFile(path.join(root, "productions/LEARNINGS.md"), "utf8");
    return [learningsSection(md, "All channels", 1200), learningsSection(md, NICHE_HEADING[niche], 1800)].filter(Boolean).join("\n\n");
  } catch { return ""; }
}

export interface HookResult extends HookScores { niche: Niche; topic: string; experimentId: string | null; at: string; version: number }

/**
 * 5 hooks and 10 titles for a topic, each scored 0-100 against the niche's outliers and our learnings (cheap model).
 * Charged to the niche's coach under its daily cap (Black Box, without a coach: the marketing agent under the normal
 * budget). Stored as a doc version (kind "hooks"), with the proposal's id when it belongs to one. A proposal only.
 */
export async function scoreHooks(niche: Niche, topic: string, o: { deps?: LoopDeps; now?: Date; root?: string; experimentId?: string | null } = {}): Promise<HookResult> {
  const now = o.now ?? new Date();
  const deps = o.deps ?? realLoopDeps;
  const coach = COACH_CHANNELS.find((c) => COACH_NICHE[c.slug] === niche);
  const agentId = coach?.agentId ?? DOC_AGENT;
  if (coach) await assertLoopCap(agentId, "de hook-score", now, deps);
  const study = await outlierStudy();
  const p = hookPrompt(niche, topic, study?.body.niches?.[niche], await learningsFor(niche, o.root));
  const raw = await deps.json({ agentId, ...(coach ? { businessId: coach.businessId } : {}), purpose: `${agentId}_hooks`, model: config.models.cheap, effort: "low",
    schema: HookSchema, maxTokens: 2500, system: p.system, prompt: p.prompt });
  const scores = cleanHookScores(raw);
  const body = { niche, topic: topic.slice(0, 600), experimentId: o.experimentId ?? null, at: now.toISOString(), ...scores };
  const version = await saveDoc(agentId, "hooks", body, `hooks: ${topic.slice(0, 120)}`);
  return { ...body, version };
}

/** After a coach's proposals: score hooks and titles for each new proposal; a failure never undoes the proposal. */
export async function scoreProposals(coachSlug: string, experiments: { id: string; title: string; action: string }[], o: { deps?: LoopDeps; now?: Date; root?: string; log?: TaskContext["log"]; taskId?: string } = {}) {
  const niche = COACH_NICHE[coachSlug];
  const out: number[] = [];
  if (!niche) return out;
  for (const e of experiments) {
    try { out.push((await scoreHooks(niche, `${e.title}: ${e.action}`, { ...o, experimentId: e.id })).version); }
    catch (err) {
      await o.log?.warn(`Hook-score voor "${e.title}" overgeslagen: ${(err as Error).message.slice(0, 160)}`, undefined, o.taskId);
      if (err instanceof LoopCapReached) break;
    }
  }
  return out;
}

/** The latest hook sets per niche, for the dashboard. */
export async function latestHooks(take = 3) {
  const ids = [...COACH_CHANNELS.map((c) => c.agentId), DOC_AGENT];
  const rows = await db.learnDoc.findMany({ where: { agentId: { in: ids }, kind: "hooks" }, orderBy: { createdAt: "desc" }, take: 40 });
  const by: Partial<Record<Niche, unknown[]>> = {};
  for (const r of rows) {
    const b = r.body as { niche?: Niche };
    if (!b.niche) continue;
    const l = (by[b.niche] ??= []);
    if (l.length < take) l.push({ ...b, version: r.version, agentId: r.agentId });
  }
  return by;
}

/** For the dashboard: the reference channels, the latest study, the latest hook sets, and how we read YouTube. */
export async function outliersView() {
  const [refs, study, hooks] = await Promise.all([loadRefs(), outlierStudy(), latestHooks()]);
  const linked = (await linkedChannels()).length;
  return {
    refs, hooks,
    study: study ? { version: study.version, at: study.at, body: study.body } : null,
    access: config.youtube.apiKey ? "API-sleutel (YOUTUBE_API_KEY)" : linked ? `de koppeling van een eigen kanaal (${linked} gekoppeld)` : null,
    niches: NICHES.map((n) => ({ id: n, label: NICHE_LABEL[n] })),
  };
}

export type { RefChannel };
