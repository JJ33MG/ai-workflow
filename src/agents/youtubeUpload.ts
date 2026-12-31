// Automatic YouTube uploads (Jarne, 1 Dec). Each channel is linked once through Google's consent screen; its refresh
// token is stored sealed. From the video library a video is sent to Jarne on Telegram (the finished video itself,
// title and channel); only after his Approve does the marketing agent upload it with its kit: title, description,
// tags, category, not for kids, and the thumbnail for long videos. Never twice; nothing at all while DRY_RUN.
import { randomBytes } from "node:crypto";
import { open, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import { db, getSetting, lockSetting, setSetting, updateSetting } from "../db.js";
import * as ytApi from "../integrations/youtube.js";
import { registerApprovalExecutor, requestApproval } from "../lib/approvals.js";
import { isAuto } from "../lib/autonomy.js";
import { type Sealed, openSealed, seal, sealSecret } from "../lib/seal.js";
import { enqueue } from "../lib/tasks.js";
import { toDigest } from "../lib/notify.js";
import { APPROVED_KEY, type ApprovedVideo, type KeptVideo, markPosted, replaceVideoFile, videoLibrary, videosDir } from "../lib/videoPosts.js";
import { probeFile, technicalCheck, type TechDeps, videoStreamHash } from "../lib/videoCheck.js";
import { agentLogger } from "../lib/logger.js";
import { platformPauses } from "../lib/socialVideo.js";
import { z } from "zod";
import { askJson } from "../lib/claude.js";
import { authUrl, businessForChannel, channelFor, episodeKey, fullStoryLink, LANGUAGES, ownVideos, renamePending, type Localizations, matchUploads, videoResource, withLocalizations, youtubeId } from "../lib/youtube.js";
import { compactPlan, dropStale, goesFirst, nextFreeSlot, type SlotPlan, type Slots } from "../lib/postSlot.js";
import { ROTATION_KEY, type Rotation, slotsForDay } from "../lib/whatifOptimiser.js";
import { isShortTitle, roamgemLinks } from "../lib/roamgemUtm.js";
import { localDay, shiftedSlots } from "../lib/experiments.js";
import { COACH_CHANNELS } from "../lib/youtubeCoach.js";
import { growth, HISTORY_KEY, remember, STATS_KEY, TRAFFIC_KEY, trafficToAsk, type History, type TrafficCache } from "../lib/youtubeStats.js";
import type { TaskContext } from "./types.js";
import { keepLastGood } from "../lib/freshPolicy.js";

const LINKS_KEY = "youtube.links";
const STATE_KEY = "youtube.oauthState";
export const redirectUri = () => `${config.publicUrl.replace(/\/$/, "")}/api/youtube/callback`;

/** client: the Google project the channel was linked through (1 = YOUTUBE_CLIENT_ID; missing on older links = 1). */
export interface Link { title: string; refresh: Sealed; linkedAt: string; client?: number }
export const links = async () => (await getSetting<Record<string, Link>>(LINKS_KEY)) ?? {};

export async function linkedChannels() {
  return Object.entries(await links()).map(([id, l]) => ({ id, title: l.title, linkedAt: l.linkedAt, project: l.client ?? 1 }));
}

/** The Google project's key for project n (1 = the first pair in Railway), or null when it is not in Railway. */
function project(n: number): { id: string; secret: string } | null {
  if (n === 1) return config.youtube.clientId && config.youtube.clientSecret ? { id: config.youtube.clientId, secret: config.youtube.clientSecret } : null;
  return config.youtube.extra[String(n)] ?? null;
}
/** How many Google projects are configured: project 1 plus the extra ones (counted up to the highest number). */
export function youtubeProjects(): number {
  return Math.max(project(1) ? 1 : 0, ...Object.keys(config.youtube.extra).map(Number));
}
/** The key a linked channel must use: the project it was linked through. */
export function clientFor(link: Link): { id: string; secret: string } {
  const c = project(link.client ?? 1);
  if (!c) throw new Error(`Google-project ${link.client ?? 1} van ${link.title} staat niet (meer) in Railway.`);
  return c;
}

/** The Google consent link for linking (or re-linking) one channel. */
export async function startLink(client = 1): Promise<string> {
  const c = project(client);
  if (!c) throw new Error(client === 1 ? "YOUTUBE_CLIENT_ID en YOUTUBE_CLIENT_SECRET staan nog niet in Railway." : `YOUTUBE_CLIENT_ID_${client} en YOUTUBE_CLIENT_SECRET_${client} (project ${client}) staan nog niet in Railway.`);
  const state = randomBytes(16).toString("hex");
  // Several links may be open at once (7 Dec: re-linking four channels in a row): keep the recent ones.
  await updateSetting<unknown>(STATE_KEY, (prev) => {
    const open = (Array.isArray(prev) ? prev as { state: string; at: string; client?: number }[] : [])
      .filter((x) => Date.now() - Date.parse(x.at) < 30 * 60_000).slice(-9);
    return [...open, { state, at: new Date().toISOString(), client }];
  });
  return authUrl(c.id, redirectUri(), state);
}

/** Google sent Jarne back: check the state, swap the code for a refresh token, find which channel he picked, store it sealed. */
export async function finishLink(code: string, state: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  let s: { state: string; at: string; client?: number } | undefined;
  await updateSetting<unknown>(STATE_KEY, (saved) => {
    const list = (Array.isArray(saved) ? saved : saved ? [saved] : []) as { state: string; at: string; client?: number }[];
    s = list.find((x) => x.state === state);
    if (!s || Date.now() - Date.parse(s.at) > 30 * 60_000) throw new Error("Deze koppellink is verlopen of ongeldig: vraag een nieuwe aan in het dashboard.");
    return list.filter((x) => x.state !== state);
  });
  if (!s) throw new Error("Deze koppellink is verlopen of ongeldig: vraag een nieuwe aan in het dashboard.");
  const secret = sealSecret();
  if (!secret) throw new Error("Er is geen sleutel om de koppeling veilig te bewaren (COPYTRADE_SECRET_KEY of TOKEN_SECRET_KEY in Railway).");
  const client = s.client ?? 1;
  const c = project(client);
  if (!c) throw new Error(`Google-project ${client} staat niet meer in Railway.`);
  const t = await ytApi.exchangeCode(code, c.id, c.secret, redirectUri(), fetchImpl);
  if (!t.refreshToken) throw new Error("Google gaf geen blijvende sleutel. Haal de toegang weg op myaccount.google.com/permissions en koppel opnieuw.");
  const ch = await ytApi.myChannel(t.accessToken, fetchImpl);
  await updateSetting<Record<string, Link>>(LINKS_KEY, (all) => ({ ...(all ?? {}), [ch.id]: { title: ch.title, refresh: seal(t.refreshToken!, secret), linkedAt: new Date().toISOString(), client } }));
  return ch.title;
}

/**
 * From the library: ask Jarne on Telegram, with the finished video itself, its title and the channel.
 * 12 Dec: for a channel that may upload on its own (lib/autonomy.ts) the request waits unseen until the hourly check
 * (lib/autopost.ts) passes it, or shows it to him with the reasons it failed. One open request per video.
 */
export async function requestUpload(videoUrl: string, o: { quiet?: boolean; checkNote?: string; payload?: Record<string, unknown> } = {}) {
  const v = (await videoLibrary()).find((x) => x.videoUrl === videoUrl);
  if (!v) throw new Error("Deze video staat niet in de bibliotheek.");
  if (v.postedUrl) throw new Error(`Al geplaatst: ${v.postedUrl}`);
  if (!v.ytTitle) throw new Error("Deze video heeft nog geen YouTube-titel en -beschrijving.");
  const all = await links();
  const channelId = channelFor(v.business, all);
  if (!channelId) throw new Error("Koppel eerst het YouTube-kanaal van dit bedrijf (Video's → YouTube koppelen).");
  const rename = renamePending(channelId, all[channelId].title);
  if (rename) throw new Error(rename);
  if (await db.approval.count({ where: { kind: "youtube_upload", status: { in: ["pending", "approved"] }, payload: { path: ["videoUrl"], equals: videoUrl } } })) {
    throw new Error("Voor deze video staat al een upload klaar (wacht op de controle of op jouw akkoord).");
  }
  const quiet = o.quiet ?? (!o.checkNote && await isAuto(v.business, "youtube"));
  return requestApproval({
    agentId: "marketing",
    kind: "youtube_upload",
    quiet,
    title: `YouTube · ${all[channelId].title}: ${v.ytTitle}`.slice(0, 200),
    details:
      (o.checkNote ? `${o.checkNote}\n\n` : "") +
      `${(v.ytDescription ?? "").slice(0, 400)}\n\nTags: ${v.ytTags ?? "–"}\n` +
      `Na Approve zet de Brain deze video op ${all[channelId].title}, met titel, beschrijving, tags${v.thumbUrl ? ", thumbnail" : ""} en "niet voor kinderen", ` +
      "op het volgende vrije moment van dat kanaal (The Sticks 1 per dag om 19:45, Black Box 1 per dag om 18:00, What If 2 per dag, PlotFlight 1 per werkdag om 16:00).",
    payload: { videoUrl, channelId, ...(quiet ? { quiet: true } : {}), ...(o.payload ?? {}) },
  });
}

/** Jarne, 6 Dec: the clipping channel (clipzss) posts its clips without approval. Every other business keeps the Approve. */
export async function postClip(videoUrl: string) {
  const v = (await videoLibrary()).find((x) => x.videoUrl === videoUrl);
  if (!v) throw new Error("Deze clip staat niet in de bibliotheek.");
  if (v.business !== "clipping") throw new Error("Alleen clips van clipzss gaan zonder goedkeuring; al het andere wacht op Jarnes Approve.");
  if (v.postedUrl) throw new Error(`Al geplaatst: ${v.postedUrl}`);
  if (!v.ytTitle) throw new Error("De clip heeft nog geen titel.");
  const channelId = channelFor(v.business, await links());
  if (!channelId) throw new Error("Het kanaal clipzss is niet gekoppeld.");
  await enqueue("marketing", "youtube_upload", { videoUrl, channelId }, { maxAttempts: 2 });
}

// Jarne, 7 Dec: each channel has its own Google project now, so approve several at once and the Brain spreads them:
// The Sticks one a day at 19:45, The Black Box Files one a day at 18:00 (Jarne, 12 Dec: four a day stayed at 0-1
// views), any other channel at 12:15 and 19:45 (Prague).
export const PLAN_KEY = "youtube.planned";
/** An upload that started without a recorded link (16 Dec): that video is never sent again by itself. */
export const UPLOAD_STARTED_KEY = "youtube.uploadStarted";
export const UPLOAD_SLOTS: Record<string, Slots> = {
  "the-sticks": [[19, 45]],
  "black-box-files": [[18, 0]],
  // Jarne, 12 Dec: 2 a day; 21 Dec: 3 a day; 25 Dec: back to 2 a day at the old fixed hours (views fell from ~1,000 to
  // 150-470 per Short after the third upload and the rotating hours started on 23 Dec).
  whatif: [[12, 45], [17, 30]],
  // 30 Dec: 15:00 in New York and 14:00 in Texas, when US land agents are at their desk; Jarne wants the first one tonight.
  // At least 30 minutes from every other channel's slot.
  plotflight: [[21, 0]],
};
/** Estate agents watch at work: nothing goes up on a Saturday or Sunday. */
const WEEKDAYS_ONLY = new Set(["plotflight"]);
const weekend = (day: string) => [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay());
export type Planned = { videoUrl: string; channelId: string; at: string };
const DEFAULT_SLOTS: Slots = [[12, 15], [19, 45]];
export const slotsOf = (business: string): SlotPlan => {
  const slots = UPLOAD_SLOTS[business] ?? DEFAULT_SLOTS;
  return WEEKDAYS_ONLY.has(business) ? (day) => (weekend(day) ? [] : slots) : slots;
};

/**
 * Experiment without asking (Jarne, 22 Dec): a running upload-hour test of the channel's coach (yt-*) moves the slot
 * nearest to its variant hour (lib/experiments.ts shiftedSlots: same number of uploads a day, at most 3 hours, 07:00-23:00).
 */
export async function slotsNow(business: string): Promise<{ slots: SlotPlan; experimentId: string | null }> {
  const base = slotsOf(business);
  // 22 Dec (What If-optimalisatie, Jarne: "de perfecte sweet spot van uploadtijd"): while the upload-time rotation runs,
  // What If's 3 slots differ per day (lib/whatifOptimiser.ts slotsForDay); it replaces the coach's single-hour test.
  // 25 Dec (Jarne: "misschien is het goed om even terug naar het oude upload-ding te gaan"): the rotation and the coach's
  // hour tests no longer move What If's slots; it keeps its two fixed hours until Jarne says otherwise.
  if (business === "whatif") return { slots: base, experimentId: null };
  const coach = COACH_CHANNELS.find((c) => (c.channelKeys as string[]).includes(business));
  if (!coach || typeof base === "function") return { slots: base, experimentId: null };
  let t: { id: string; variants: unknown } | null = null;
  try {
    t = await db.learnExperiment.findFirst({ where: { agentId: coach.agentId, status: "running", lever: "upload_hour" }, orderBy: { startedAt: "desc" }, select: { id: true, variants: true } });
  } catch { t = null; }  // never block an upload on the experiment lookup: the channel's own slots then
  const moved = t ? shiftedSlots(base as [number, number][], String((t.variants as string[] | null)?.[0] ?? "")) : null;
  return moved ? { slots: moved, experimentId: t!.id } : { slots: base, experimentId: null };
}

/** The next free upload slot of this channel; the same video keeps the slot it already has. */
export async function planUpload(videoUrl: string, channelId: string, business: string, now = new Date()): Promise<Date> {
  const { slots } = await slotsNow(business);
  // 16 Dec: with the plan locked, so two uploads planned at once never get the same slot.
  let at = now;
  await updateSetting<Planned[]>(PLAN_KEY, (cur) => {
    const all = (cur ?? []).filter((p) => Date.parse(p.at) > now.getTime() - 86_400_000);
    const mine = all.find((p) => p.videoUrl === videoUrl);
    if (mine) { at = new Date(mine.at); return all; }
    const taken = all.filter((p) => p.channelId === channelId).map((p) => new Date(p.at));
    at = nextFreeSlot(now, taken, slots);
    return [...all, { videoUrl, channelId, at: at.toISOString() }];
  });
  return at;
}

/**
 * (22 Dec, audit) When a channel gets more slots (What If: 3 a day since 21 Dec), uploads planned under the old slots
 * move forward into the free ones, in the same order, and their jobs run at the new time. Run hourly by the autopost;
 * a no-op when the plan is already compact. Returns how many moved.
 */
export async function compactUploadPlan(now = new Date()): Promise<number> {
  const lib = await videoLibrary();
  const businessOf = new Map(lib.map((v) => [v.videoUrl, v.business]));
  const first = new Set(lib.filter(goesFirst).map((v) => v.videoUrl));
  const current = (await getSetting<Planned[]>(PLAN_KEY)) ?? [];
  const slotsBy = new Map<string, SlotPlan>();
  for (const p of current) {
    const b = businessOf.get(p.videoUrl);
    if (b && !slotsBy.has(p.channelId)) slotsBy.set(p.channelId, (await slotsNow(b)).slots);
  }
  // 24 Dec: a slot of a video that no longer waits and has no job is freed first (dropStale).
  const waitingUrls = new Set(lib.filter((v) => !v.postedUrl).map((v) => v.videoUrl));
  const withJob = new Set((await db.task.findMany({ where: { type: "youtube_upload", status: { in: ["pending", "running"] } }, select: { payload: true } }))
    .map((t) => String((t.payload as Record<string, unknown>)?.videoUrl ?? "")));
  const rejected = new Set<string>();
  const latestUpload = new Map<string, string>();
  for (const a of await db.approval.findMany({ where: { kind: "youtube_upload" }, orderBy: { createdAt: "asc" }, select: { status: true, payload: true } }))
    latestUpload.set(String((a.payload as Record<string, unknown>)?.videoUrl ?? ""), a.status);
  for (const [u, st] of latestUpload) if (st === "rejected") rejected.add(u);
  // A video taken out of the library (24 Dec: the old red-card RoamGem videos after the channel reset) is withdrawn:
  // its slot and its waiting job go, even when a job was already made for it.
  const inLibrary = new Set(lib.map((v) => v.videoUrl));
  const libOk = lib.length > 0;  // never withdraw everything because the library read came back empty
  const live = (u: string) => (!libOk || inLibrary.has(u)) && (withJob.has(u) || (waitingUrls.has(u) && !rejected.has(u)));
  const moved: Planned[] = [];
  let dropped = 0;
  await updateSetting<Planned[]>(PLAN_KEY, (cur) => {
    const kept = dropStale(cur ?? [], now, live);
    dropped = (cur ?? []).length - kept.length;
    const all = kept;
    const out: Planned[] = [];
    for (const channelId of new Set(all.map((p) => p.channelId))) {
      const mine = all.filter((p) => p.channelId === channelId);
      const slots = slotsBy.get(channelId);
      if (!slots) { out.push(...mine); continue; }
      const past = mine.filter((p) => Date.parse(p.at) <= now.getTime());
      const next = compactPlan(mine.filter((p) => Date.parse(p.at) > now.getTime()), now, slots, (p) => first.has(p.videoUrl));
      for (const p of next) if (mine.find((m) => m.videoUrl === p.videoUrl)!.at !== p.at) moved.push(p);
      out.push(...past, ...next);
    }
    return out;
  });
  for (const p of current) {
    if (libOk && Date.parse(p.at) > now.getTime() && !inLibrary.has(p.videoUrl))
      await db.task.updateMany({ where: { type: "youtube_upload", status: "pending", payload: { path: ["videoUrl"], equals: p.videoUrl } },
        data: { status: "dismissed", finishedAt: new Date(), error: "video niet meer in de bibliotheek (teruggetrokken): niet uploaden (24 dec)" } });
  }
  for (const p of moved) {
    await db.task.updateMany({ where: { type: "youtube_upload", status: "pending", payload: { path: ["videoUrl"], equals: p.videoUrl } }, data: { runAfter: new Date(p.at) } });
  }
  return moved.length + dropped;
}

export type QueueState = "planned" | "check" | "jarne" | "replan" | "blocked";
export interface QueueItem { videoUrl: string; title: string; short: boolean; state: QueueState; at?: string; note?: string }
export interface ChannelQueue {
  business: string; label: string; linked: boolean; slots: string[];
  /** Library videos not online yet (Jarne's "no" left out). */
  waiting: number; planned: number;
  next: { at: string; title: string } | null;
  /** When the last planned one goes up, and the first free slot after everything planned. */
  lastAt: string | null; freeSlot: string;
  items: QueueItem[];
  held?: { at: string; videoUrl: string; inLibrary: boolean; posted: boolean; job: boolean; decision: string | null }[];
}

/**
 * 21 Dec (Jarne: "upload eerst wat we hebben"): per YouTube channel that uploads on its own, what is still waiting in the
 * library, which are planned and when, and why the others wait (check, Jarne, planned again at :50, upload started
 * without a link). Derived from the library, the approvals, the jobs and the plan; for the dashboard's Video's page.
 */
export async function uploadQueue(now = new Date()): Promise<ChannelQueue[]> {
  const { AUTONOMY_ROWS, normBusiness } = await import("../lib/autonomy.js");
  const { uploadOrder } = await import("../lib/youtube.js");
  const allLib = await videoLibrary();
  const lib = allLib.filter((v) => !v.postedUrl && v.ytTitle && v.business !== "clipping");
  const all = await links();
  const approvals = await db.approval.findMany({ where: { kind: "youtube_upload" }, orderBy: { createdAt: "asc" }, select: { status: true, payload: true } });
  const latest = new Map<string, { status: string; payload: Record<string, unknown> }>();
  for (const a of approvals) { const p = (a.payload ?? {}) as Record<string, unknown>; latest.set(String(p.videoUrl ?? ""), { status: a.status, payload: p }); }
  const tasks = await db.task.findMany({ where: { type: "youtube_upload", status: { in: ["pending", "running"] } }, select: { payload: true, runAfter: true } });
  const taskAt = new Map<string, Date>();
  for (const t of tasks) { const u = String((t.payload as Record<string, unknown>)?.videoUrl ?? ""); if (!taskAt.has(u) || t.runAfter < taskAt.get(u)!) taskAt.set(u, t.runAfter); }
  const plan = ((await getSetting<Planned[]>(PLAN_KEY)) ?? []);
  const started = (await getSetting<Record<string, unknown>>(UPLOAD_STARTED_KEY)) ?? {};
  const hm = ([h, m]: readonly [number, number]) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  // 22 Dec: What If's upload-time rotation changes its slots per day: show today's and plan with the rotation.
  const wiPlan = (await slotsNow("whatif")).slots;
  return AUTONOMY_ROWS.filter((r) => r.platforms.includes("youtube")).map((r) => {
    const mine = lib.filter((v) => normBusiness(v.business) === r.business && latest.get(v.videoUrl)?.status !== "rejected");
    const items: QueueItem[] = uploadOrder(mine).map((v) => {
      const base = { videoUrl: v.videoUrl, title: v.ytTitle ?? v.title, short: /\(Short/i.test(v.title) || /#shorts/i.test(v.ytTitle ?? "") };
      const a = latest.get(v.videoUrl);
      const at = taskAt.get(v.videoUrl) ?? (() => { const p = plan.find((x) => x.videoUrl === v.videoUrl && Date.parse(x.at) > now.getTime()); return p ? new Date(p.at) : undefined; })();
      if (started[v.videoUrl]) return { ...base, state: "blocked" as const, note: "upload gestart zonder link: kijk eerst in Studio" };
      if (at) return { ...base, state: "planned" as const, at: at.toISOString() };
      if (!a) return { ...base, state: "check" as const, note: "wordt om :50 gecontroleerd" };
      if (a.status === "pending") return a.payload.quiet && !a.payload.checkSig && !a.payload.shown
        ? { ...base, state: "check" as const, note: "wordt om :50 gecontroleerd" }
        : { ...base, state: "jarne" as const, note: "wacht op jouw akkoord op Telegram" };
      return { ...base, state: "replan" as const, note: "goedgekeurd, wordt om :50 opnieuw ingepland" };
    });
    items.sort((x, y) => (x.at && y.at ? x.at.localeCompare(y.at) : x.at ? -1 : y.at ? 1 : 0));
    const planned = items.filter((i) => i.at);
    const channelId = channelFor(r.business, all) ?? channelFor(mine[0]?.business ?? r.business, all);
    const biz = mine[0]?.business ?? r.business;
    const slots: SlotPlan = biz === "whatif" ? wiPlan : slotsOf(biz);
    const today = typeof slots === "function" ? slots(localDay(now)) : slots;
    const shown = today.length ? today : UPLOAD_SLOTS[biz] ?? [];  // a weekend without uploads still shows the channel's hour
    const taken = plan.filter((p) => p.channelId === channelId).map((p) => new Date(p.at));
    return {
      business: r.business, label: r.label, linked: Boolean(channelId), slots: shown.map(hm),
      waiting: items.length, planned: planned.length,
      next: planned[0] ? { at: planned[0].at!, title: planned[0].title } : null,
      lastAt: planned.at(-1)?.at ?? null,
      freeSlot: nextFreeSlot(now, taken, slots).toISOString(),
      items,
      // 24 Dec: future slots held by a planned entry that is not one of the items above (diagnosis of empty days).
      held: plan.filter((p) => p.channelId === channelId && Date.parse(p.at) > now.getTime() && !items.some((i) => i.videoUrl === p.videoUrl))
        .map((p) => ({ at: p.at, videoUrl: p.videoUrl, inLibrary: allLib.some((v) => v.videoUrl === p.videoUrl), posted: Boolean(allLib.find((v) => v.videoUrl === p.videoUrl)?.postedUrl), job: taskAt.has(p.videoUrl), decision: latest.get(p.videoUrl)?.status ?? null })),
    };
  });
}

/**
 * 12 Dec: swap a library video's file for a remade one (same title, note and upload kit). Refused while an approval,
 * a queued job or an upload slot still points at the old file: Jarne would approve or get something he did not see.
 */
export async function replaceLibraryFile(videoUrl: string, newVideoUrl: string): Promise<boolean> {
  if (((await getSetting<Planned[]>(PLAN_KEY)) ?? []).some((p) => p.videoUrl === videoUrl)) throw new Error("Deze video heeft al een upload-moment op YouTube; vervang hem niet meer.");
  const where = { payload: { path: ["videoUrl"], equals: videoUrl } };
  if (await db.approval.count({ where: { ...where, status: { in: ["pending", "approved"] } } })) throw new Error("Er staat nog een goedkeuring open voor deze video; weiger die eerst.");
  if (await db.task.count({ where: { ...where, status: { in: ["pending", "running"] } } })) throw new Error("Er staat nog een taak klaar voor deze video (upload of post).");
  return replaceVideoFile(videoUrl, newVideoUrl);
}

const LIBRARY_KEY = "video.library";
/** How far the remaster's length may differ from the approved file (AAC padding moves it a few hundredths). */
export const REMASTER_MAX_DURATION_DIFF = 0.2;
export interface RemasterDeps { tech?: TechDeps; videoHash?: (file: string) => Promise<string>; file?: (url: string) => string }

/**
 * 14 Dec (Jarne, after approving videos whose sound peaked too high: "alles wat fout was, wil ik dat je eerst aanpast"):
 * a remastered file takes the approved one's place everywhere it waits to go online: the library entry, the approvals,
 * the planned YouTube slot, the social plan (video.approved) and the queued jobs. The approval and every planned time
 * stay: Jarne approved the content, only the sound level changes. So the new file must pass the technical check and
 * keep the picture (same video packets) and the length (within 0.2 s). Refused for anything already online on any
 * platform and while one of its jobs is running. All the swaps happen in one transaction.
 */
export async function remasterLibraryFile(videoUrl: string, newVideoUrl: string, deps: RemasterDeps = {}): Promise<{ replaced: boolean; title?: string; swapped?: string[] }> {
  if (!/^https:\/\/[^/]+\/files\/videos\/[\w-]+\.mp4$/.test(newVideoUrl)) throw new Error("De nieuwe video moet op onze eigen opslag staan (/files/videos/…mp4).");
  if (newVideoUrl === videoUrl) throw new Error("Dat is hetzelfde bestand.");
  const lib = await videoLibrary();
  const v = lib.find((k) => k.videoUrl === videoUrl);
  if (!v) return { replaced: false };
  if (v.business === "clipping") throw new Error("Clips van clipzss worden niet geremasterd; maak een nieuwe clip.");
  if (v.postedUrl) throw new Error(`Deze video staat al online (${v.postedUrl}); een nieuwe versie bewaar je als nieuwe video.`);
  if (lib.some((k) => k.videoUrl === newVideoUrl)) throw new Error("De nieuwe video staat al in de bibliotheek.");
  type Social = ApprovedVideo & { posted?: Record<string, string> };
  const social = ((await getSetting<Social[]>(APPROVED_KEY)) ?? []).find((a) => a.videoUrl === videoUrl);
  const live = Object.entries(social?.posted ?? {}).filter(([, u]) => u && u !== "queued").map(([p]) => p);
  if (live.length) throw new Error(`Deze video staat al online op ${live.map((p) => p[0].toUpperCase() + p.slice(1)).join(", ")}; het andere bestand zou elders anders klinken.`);
  const where = { payload: { path: ["videoUrl"], equals: videoUrl } };
  if (await db.task.count({ where: { ...where, status: "running" } })) throw new Error("Er is nu een taak bezig met deze video (upload of post); probeer het over een paar minuten opnieuw.");

  // The file itself: passes the check, same picture, same length.
  const file = deps.file ?? localFile;
  const short = /\(Short/i.test(v.title) || social ? true : null;
  const tech = await technicalCheck(file(newVideoUrl), { short }, deps.tech);
  if (tech.reasons.length) throw new Error(`De nieuwe versie haalt de controle niet: ${tech.reasons.join("; ")}`);
  const probe = deps.tech?.probe ?? probeFile;
  const before = await probe(file(videoUrl)).catch(() => null);
  if (!before) throw new Error("Het goedgekeurde bestand is niet te lezen, dus niet te vergelijken; vraag de nieuwe versie opnieuw goed te keuren.");
  const after = await probe(file(newVideoUrl));
  const diff = Math.abs(before.duration - after.duration);
  if (diff > REMASTER_MAX_DURATION_DIFF) throw new Error(`Andere lengte (duur ${before.duration.toFixed(2)} s → ${after.duration.toFixed(2)} s): alleen het geluid mag veranderen.`);
  if (before.width !== after.width || before.height !== after.height) throw new Error(`Ander beeld (${before.width}x${before.height} → ${after.width}x${after.height}): alleen het geluid mag veranderen.`);
  const hash = deps.videoHash ?? videoStreamHash;
  if ((await hash(file(videoUrl))) !== (await hash(file(newVideoUrl)))) throw new Error("Ander beeld (de videostroom is niet dezelfde): alleen het geluid mag veranderen.");

  const swapped: string[] = [];
  await db.$transaction(async (tx) => {
    // 16 Dec: each row locked as it is read (same order every time: plan, social plan, library), so no other writer
    // changes it between this read and the write below.
    const read = <T>(key: string) => lockSetting<T>(tx, key);
    const write = (key: string, value: unknown) => tx.setting.update({ where: { key }, data: { value: value as object } });
    // A job that started meanwhile: stop before anything changed.
    if (await tx.task.count({ where: { ...where, status: "running" } })) throw new Error("Er is nu een taak bezig met deze video (upload of post); probeer het over een paar minuten opnieuw.");
    for (const a of await tx.approval.findMany({ where: { ...where, kind: { in: ["youtube_upload", "video_post"] } } })) {
      await tx.approval.update({ where: { id: a.id }, data: { payload: { ...(a.payload as object), videoUrl: newVideoUrl, remasteredFrom: videoUrl } } });
      swapped.push(`goedkeuring ${a.kind} (${a.status})`);
    }
    // Queued jobs keep their time; failed ones too, so a retry uses the new file. Finished ones are history.
    for (const t of await tx.task.findMany({ where: { ...where, status: { in: ["pending", "failed", "escalated"] } } })) {
      await tx.task.update({ where: { id: t.id }, data: { payload: { ...(t.payload as object), videoUrl: newVideoUrl } } });
      swapped.push(`taak ${t.type} (${t.status}, ${t.runAfter.toISOString()})`);
    }
    const plan = (await read<Planned[]>(PLAN_KEY)) ?? [];
    if (plan.some((p) => p.videoUrl === videoUrl)) {
      await write(PLAN_KEY, plan.map((p) => (p.videoUrl === videoUrl ? { ...p, videoUrl: newVideoUrl } : p)));
      swapped.push("YouTube-moment");
    }
    const approved = (await read<Social[]>(APPROVED_KEY)) ?? [];
    if (approved.some((a) => a.videoUrl === videoUrl)) {
      await write(APPROVED_KEY, approved.map((a) => (a.videoUrl === videoUrl ? { ...a, videoUrl: newVideoUrl, remasteredFrom: videoUrl } : a)));
      swapped.push("sociale planning");
    }
    const kept = (await read<KeptVideo[]>(LIBRARY_KEY)) ?? [];
    const entry = kept.find((k) => k.videoUrl === videoUrl);
    if (!entry) throw new Error("De video verdween net uit de bibliotheek; niets gewisseld.");
    entry.videoUrl = newVideoUrl;
    entry.replacedAt = new Date().toISOString();
    entry.replacedFrom = videoUrl;
    await write(LIBRARY_KEY, kept);
    swapped.push("bibliotheek");
  });
  await agentLogger("marketing").info(`${v.title}: geluid geremasterd, het goedgekeurde bestand is vervangen (${swapped.join(", ")}); goedkeuring en geplande momenten blijven`,
    { videoUrl, newVideoUrl, durationBefore: before.duration, durationAfter: after.duration, check: tech.passed, swapped });
  return { replaced: true, title: v.title, swapped };
}

/** Jarne, 7 Dec: a clip waits private on clipzss; his Publish click makes it public, then he submits it within 30 minutes. */
export async function publishClip(videoUrl: string, api: Pick<typeof ytApi, "refreshAccess" | "setPublic"> = ytApi) {
  const v = (await videoLibrary()).find((x) => x.videoUrl === videoUrl);
  if (!v || v.business !== "clipping") throw new Error("Alleen een clip van clipzss kan hier gepubliceerd worden.");
  const id = v.postedUrl ? youtubeId(v.postedUrl) : null;
  if (!id) throw new Error("Deze clip staat nog niet op YouTube.");
  const all = await links();
  const channelId = channelFor("clipping", all);
  const secret = sealSecret();
  if (!channelId || !secret) throw new Error("Het kanaal clipzss is niet gekoppeld.");
  const link = all[channelId];
  await api.setPublic(await api.refreshAccess(openSealed(link.refresh, secret), clientFor(link).id, clientFor(link).secret), id);
}

/**
 * After an Approve (Jarne's or the check's): the channel's next free slot and the upload job at that time.
 * 21 Dec: also for an approved upload whose job ended without a YouTube link (lib/autopost.ts): its own slot that already
 * passed is dropped first, so it gets a new one instead of running at once.
 */
export async function scheduleUpload(videoUrl: string, channelId: string, now = new Date()): Promise<Date> {
  const business = (await videoLibrary()).find((v) => v.videoUrl === videoUrl)?.business ?? "";
  await updateSetting<Planned[]>(PLAN_KEY, (cur) => (cur ?? []).filter((p) => p.videoUrl !== videoUrl || Date.parse(p.at) > now.getTime()));
  const at = await planUpload(videoUrl, channelId, business, now);
  await enqueue("marketing", "youtube_upload", { videoUrl, channelId }, { maxAttempts: 2, runAfter: at });
  return at;
}

registerApprovalExecutor("youtube_upload", async (p) => {
  const videoUrl = String(p.videoUrl);
  const channelId = String(p.channelId);
  const at = await scheduleUpload(videoUrl, channelId);
  const when = at.toLocaleString("nl-BE", { timeZone: "Europe/Prague", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  return `Ingepland: deze video gaat ${when} op YouTube.`;
});

/** The film as YouTube's uploader reads it: its size, and any piece of it from disk. */
export async function videoFile(file: string): Promise<ytApi.VideoFile> {
  const { size } = await stat(file);
  return { length: size, read: async (from, to) => {
    const h = await open(file, "r");
    try {
      const buf = Buffer.alloc(to - from);
      let done = 0;
      while (done < buf.length) {
        const { bytesRead } = await h.read(buf, done, buf.length - done, from + done);
        if (!bytesRead) throw new Error("Het videobestand werd korter tijdens de upload.");
        done += bytesRead;
      }
      return buf;
    } finally { await h.close(); }
  } };
}

type Api = Pick<typeof ytApi, "refreshAccess" | "uploadVideo" | "setThumbnail"> & Partial<Pick<typeof ytApi, "uploadCaptions" | "updateSnippet">>
  & { translate?: (title: string, description: string, business?: string) => Promise<Localizations> };

const Translation = z.object(Object.fromEntries(LANGUAGES.map((l) => [l, z.object({ title: z.string(), description: z.string() })])) as Record<(typeof LANGUAGES)[number], z.ZodObject<{ title: z.ZodString; description: z.ZodString }>>);
/** 8 Dec: the title and description in Spanish, Portuguese, German, French and Hindi (the cheap model; a few cents). */
export async function translateKit(title: string, description: string, business?: string): Promise<Localizations> {
  return askJson({
    // The cost counts for the video's own business (library names such as the-sticks are mapped when recorded).
    agentId: "marketing", ...(business ? { businessId: business } : {}), purpose: "YouTube-titel en -beschrijving vertalen", model: config.models.cheap, effort: "low", maxTokens: 6000, schema: Translation,
    system: "Translate a YouTube title and description into Spanish (es), Brazilian Portuguese (pt), German (de), French (fr) and Hindi (hi). "
      + "Natural, like a native YouTuber would write it; keep the hook. Keep numbers, names, flight numbers, URLs, timestamps (chapters) and #hashtags exactly as they are. Titles under 100 characters.",
    prompt: `Title: ${title}\n\nDescription:\n${description}`,
  });
}
async function setUploadStarted(videoUrl: string, mark: { at: string; taskId?: string } | null) {
  await updateSetting<Record<string, { at: string; taskId?: string }>>(UPLOAD_STARTED_KEY, (cur) => {
    const all = cur ?? {};
    if (mark) all[videoUrl] = mark;
    else delete all[videoUrl];
    return all;
  });
}
const localFile = (url: string) => path.join(videosDir(), path.basename(new URL(url).pathname));

/** After the Approve: the upload itself. Safe to repeat: a video with a YouTube link is never uploaded again. */
export async function uploadTask(payload: Record<string, unknown>, { log, taskId }: TaskContext, api: Api = { ...ytApi, translate: translateKit }, dryRun = config.dryRun) {
  const videoUrl = String(payload.videoUrl ?? "");
  const channelId = String(payload.channelId ?? "");
  if (dryRun) return { skipped: "DRY_RUN: niets geplaatst" };
  const v = (await videoLibrary()).find((x) => x.videoUrl === videoUrl);
  if (!v) return { skipped: "niet meer in de bibliotheek" };
  if (v.postedUrl) return { skipped: `al geplaatst: ${v.postedUrl}` };
  // 12 Dec (Jarne): a paused channel (e.g. Black Box Shorts on hold) uploads nothing until the pause is lifted.
  const pause = (await platformPauses())[`${v.business}:youtube`];
  if (pause) return { skipped: `YouTube gepauzeerd voor ${v.business}: ${pause}` };
  // A one-a-day channel: an upload planned under older, busier slots waits until a day after the channel's last one.
  if ((UPLOAD_SLOTS[v.business] ?? []).length === 1) {
    const planned = (await getSetting<Planned[]>(PLAN_KEY)) ?? [];
    const now = Date.now();
    const last = Math.max(0, ...planned.filter((p) => p.channelId === channelId && p.videoUrl !== videoUrl && Date.parse(p.at) <= now).map((p) => Date.parse(p.at)));
    if (now - last < 20 * 3600_000) {
      await updateSetting<Planned[]>(PLAN_KEY, (cur) => (cur ?? []).filter((p) => p.videoUrl !== videoUrl));
      const at = await planUpload(videoUrl, channelId, v.business, new Date(last + 20 * 3600_000));
      await enqueue("marketing", "youtube_upload", { videoUrl, channelId }, { maxAttempts: 2, runAfter: at });
      await log.info(`${v.title}: één per dag op dit kanaal, verschoven naar ${at.toISOString()}`, undefined, taskId);
      return { moved: at.toISOString() };
    }
  }
  const link = (await links())[channelId];
  const rename = link && renamePending(channelId, link.title);
  if (rename) return { skipped: rename };
  const secret = sealSecret();
  if (!link || !secret) throw new Error("Het kanaal is niet (meer) gekoppeld: koppel het opnieuw in Video's.");
  const access = await api.refreshAccess(openSealed(link.refresh, secret), clientFor(link).id, clientFor(link).secret);
  const mp4 = await videoFile(localFile(videoUrl));
  // 7 Dec: Shorts and the long video of one episode point to each other: a Short gets the long one's link.
  const lib = await videoLibrary();
  const key = episodeKey(v.title);
  const isShort = /\(Short/.test(v.title);
  const longUrl = key && isShort ? lib.find((x) => x.title.startsWith(key) && !/\(Short/.test(x.title) && x.postedUrl)?.postedUrl : undefined;
  // 22 Dec (audit): RoamGem links carry the YouTube UTM, so its visits count for YouTube (lib/roamgemUtm.ts).
  const description = roamgemLinks(longUrl ? fullStoryLink(v.ytDescription ?? "", longUrl) : v.ytDescription ?? "", { business: v.business, platform: "youtube", short: isShortTitle(v.title), slug: v.ytTitle ?? v.title });
  let resource: object = videoResource({ business: v.business, ytTitle: v.ytTitle ?? v.title, ytDescription: description, ytTags: v.ytTags ?? "" });
  let langs = "";
  if (api.translate && v.business !== "clipping") {  // clips stay private for Content Rewards; no need
    try { resource = withLocalizations(resource, await api.translate(v.ytTitle ?? v.title, description, v.business)); langs = ", in 6 talen"; }
    catch { langs = " (vertalen lukte niet; alleen Engels)"; }
  }
  // Review (16 Dec): a deploy between the upload and markPosted would upload the same video again after the restart. The
  // marker is stored before the call; while it stands without a recorded link, the video is never sent again.
  const started = (await getSetting<Record<string, { at: string; taskId?: string }>>(UPLOAD_STARTED_KEY)) ?? {};
  if (started[videoUrl]) {
    const msg = `${v.title}: een upload naar YouTube is al gestart op ${started[videoUrl].at} zonder opgeslagen link; niet opnieuw geüpload. Kijk in Studio of hij er staat en zet de link met de hand (of wis youtube.uploadStarted voor deze video).`;
    await toDigest("video", `⚠️ ${v.title}: upload al gestart zonder link, niet opnieuw geprobeerd → Problemen`, { kind: "youtube_upload_unknown" }).catch(() => undefined);
    throw new Error(msg);
  }
  await setUploadStarted(videoUrl, { at: new Date().toISOString(), taskId });
  let r: Awaited<ReturnType<Api["uploadVideo"]>>;
  try {
    r = await api.uploadVideo(access, resource, mp4);
  } catch (err) {
    // Only when YouTube refused to open the upload session is it certain that nothing went up.
    if (/^YouTube weigerde de upload te starten/.test((err as Error).message)) await setUploadStarted(videoUrl, null);
    throw err;
  }
  const url = `https://www.youtube.com/watch?v=${r.id}`;
  await markPosted(videoUrl, url);
  await setUploadStarted(videoUrl, null);
  let linked = "";
  if (key && !isShort && api.updateSnippet) {
    const r2 = await linkShorts(access, await videoLibrary(), key, url, api.updateSnippet);
    linked = r2.failed.length ? ` (link in de Short lukte niet: ${r2.failed[0].slice(0, 100)})` : r2.done ? ", Shorts verwijzen er nu naar" : "";
  }
  if (longUrl) await rememberLinked([videoUrl]);
  let thumb = "";
  if (v.thumbUrl) {
    try {
      const img = await readFile(localFile(v.thumbUrl));
      await api.setThumbnail(access, r.id, img, v.thumbUrl.endsWith(".png") ? "image/png" : "image/jpeg");
      thumb = ", met thumbnail";
    } catch (err) {
      thumb = ` (thumbnail lukte niet: ${(err as Error).message.slice(0, 100)}; zet hem met de hand in Studio)`;
    }
  }
  let caps = "";
  if (v.captionsUrl && api.uploadCaptions) {
    try {
      await api.uploadCaptions(access, r.id, await readFile(localFile(v.captionsUrl), "utf8"));
      caps = ", met ondertitels";
    } catch (err) {
      caps = ` (ondertitels lukten niet: ${(err as Error).message.slice(0, 120)})`;
    }
  }
  thumb += caps + linked + langs;
  const privateNote = v.business === "clipping" ? " Wacht privé tot je hem publiceert in Clips indienen."
    : r.privacyStatus === "private" ? " YouTube zette hem op privé (de koppeling is nog niet door Google gecontroleerd): zet hem in Studio op Openbaar." : "";
  await log.info(`Op YouTube (${link.title}): ${v.ytTitle} → ${url}${thumb}.${privateNote}`, undefined, taskId);
  // 12 Dec: one short line in the next digest (the link and the details are in the log and on the Video's page).
  const short = (v.ytTitle ?? v.title).replace(/\s*#shorts?\b/gi, "").trim();
  await toDigest("video", `${link.title}: ${short.length > 40 ? `${short.slice(0, 39)}…` : short}${r.privacyStatus === "private" && v.business !== "clipping" ? " (⚠️ privé: zet op Openbaar)" : ""}`, { kind: "youtube_upload" }).catch(() => undefined);
  return { id: r.id, url, privacyStatus: r.privacyStatus };
}

// 7 Dec: Shorts point to the long video of their episode. Each Short is updated once (50 quota units), remembered here.
const SHORTS_LINKED = "youtube.shortsLinked";
async function rememberLinked(urls: string[]) {
  await updateSetting<string[]>(SHORTS_LINKED, (cur) => [...new Set([...(cur ?? []), ...urls])]);
}

/** Put the long video's link in every posted Short of that episode not linked yet. */
async function linkShorts(access: string, lib: Awaited<ReturnType<typeof videoLibrary>>, key: string, longUrl: string,
  update: typeof ytApi.updateSnippet) {
  const already = new Set((await getSetting<string[]>(SHORTS_LINKED)) ?? []);
  const failed: string[] = [];
  const done: string[] = [];
  for (const sh of lib.filter((x) => x.title.startsWith(key) && /\(Short/.test(x.title) && x.postedUrl && !already.has(x.videoUrl))) {
    const id = youtubeId(sh.postedUrl!);
    if (!id) continue;
    try {
      const res = videoResource({ business: sh.business, ytTitle: sh.ytTitle ?? sh.title, ytDescription: fullStoryLink(sh.ytDescription ?? "", longUrl), ytTags: sh.ytTags ?? "" });
      await update(access, id, res.snippet);
      done.push(sh.videoUrl);
    } catch (err) {
      failed.push((err as Error).message);
    }
  }
  if (done.length) await rememberLinked(done);
  return { done: done.length, failed };
}

/** Once (and after each sync): every Black Box Short already online gets the link of its long video, if that is online. */
export async function linkShortsTask(_payload: Record<string, unknown>, { log, taskId }: TaskContext,
  api: Pick<typeof ytApi, "refreshAccess" | "updateSnippet"> = ytApi) {
  const all = await links();
  const channelId = channelFor("black-box-files", all);
  const secret = sealSecret();
  if (!channelId || !secret) return { skipped: "Black Box niet gekoppeld" };
  const lib = await videoLibrary();
  const longs = lib.filter((x) => episodeKey(x.title) && !/\(Short/.test(x.title) && x.postedUrl);
  if (!longs.length) return { linked: 0 };
  const link = all[channelId];
  const access = await api.refreshAccess(openSealed(link.refresh, secret), clientFor(link).id, clientFor(link).secret);
  let n = 0;
  for (const l of longs) n += (await linkShorts(access, lib, episodeKey(l.title)!, l.postedUrl!, api.updateSnippet)).done;
  if (n) await log.info(`${n} Black Box-Short(s) verwijzen nu naar hun lange video`, undefined, taskId);
  return { linked: n };
}

/** 7 Dec: a video that is already online gets its current kit: title, description (chapters, hashtags), tags, thumbnail. */
export async function refreshOnline(videoUrl: string, api: Pick<typeof ytApi, "refreshAccess" | "updateSnippet" | "setThumbnail"> = ytApi) {
  const v = (await videoLibrary()).find((x) => x.videoUrl === videoUrl);
  const id = v?.postedUrl ? youtubeId(v.postedUrl) : null;
  if (!v || !id) throw new Error("Deze video staat niet op YouTube.");
  const all = await links();
  const channelId = channelFor(v.business, all);
  const secret = sealSecret();
  if (!channelId || !secret) throw new Error("Koppel eerst het YouTube-kanaal van dit bedrijf.");
  const link = all[channelId];
  const access = await api.refreshAccess(openSealed(link.refresh, secret), clientFor(link).id, clientFor(link).secret);
  await api.updateSnippet(access, id, videoResource({ business: v.business, ytTitle: v.ytTitle ?? v.title, ytDescription: v.ytDescription ?? "", ytTags: v.ytTags ?? "" }).snippet);
  if (v.thumbUrl) await api.setThumbnail(access, id, await readFile(localFile(v.thumbUrl)), v.thumbUrl.endsWith(".png") ? "image/png" : "image/jpeg");
}

/** Captions for a video that is already on YouTube (2 Dec): from the library, to the linked channel. */
export async function captionsTask(payload: Record<string, unknown>, { log, taskId }: TaskContext, api: Pick<typeof ytApi, "refreshAccess" | "uploadCaptions"> = ytApi, dryRun = config.dryRun) {
  const videoUrl = String(payload.videoUrl ?? "");
  if (dryRun) return { skipped: "DRY_RUN: niets gezet" };
  const v = (await videoLibrary()).find((x) => x.videoUrl === videoUrl);
  const videoId = v?.postedUrl ? youtubeId(v.postedUrl) : null;
  if (!v || !videoId || !v.captionsUrl) throw new Error("Deze video staat niet op YouTube of heeft geen ondertitels.");
  const all = await links();
  const channelId = channelFor(v.business, all);
  const secret = sealSecret();
  if (!channelId || !secret) throw new Error("Koppel eerst het YouTube-kanaal van dit bedrijf.");
  const access = await api.refreshAccess(openSealed(all[channelId].refresh, secret), clientFor(all[channelId]).id, clientFor(all[channelId]).secret);
  await api.uploadCaptions(access, videoId, await readFile(localFile(v.captionsUrl), "utf8"));
  await log.info(`Ondertitels gezet op YouTube: ${v.ytTitle ?? v.title}`, undefined, taskId);
  return { videoId };
}

/** Jarne, 5 Dec: the Brain checks the linked channels itself. Every library video that is online now (same YouTube title,
 * on the channel of its business) is marked as posted, and its captions follow. Reads only; marking changes the library. */
export async function syncPostedTask(_payload: Record<string, unknown>, { log, taskId }: TaskContext,
  api: Pick<typeof ytApi, "refreshAccess" | "channelUploads"> = ytApi) {
  const all = await links();
  const secret = sealSecret();
  if (!secret || !Object.keys(all).length) return { marked: 0, skipped: "geen gekoppeld kanaal" };
  const lib = await videoLibrary();
  const marked: { title: string; url: string }[] = [];
  for (const [channelId, link] of Object.entries(all)) {
    const mine = lib.filter((v) => channelFor(v.business, all) === channelId);
    if (!mine.length) continue;
    const access = await api.refreshAccess(openSealed(link.refresh, secret), clientFor(link).id, clientFor(link).secret);
    for (const m of matchUploads(mine, await api.channelUploads(access))) {
      await markPosted(m.videoUrl, m.postedUrl);
      const v = mine.find((x) => x.videoUrl === m.videoUrl)!;
      marked.push({ title: v.ytTitle ?? v.title, url: m.postedUrl });
      if (v.captionsUrl) await enqueue("marketing", "youtube_captions", { videoUrl: v.videoUrl }, { maxAttempts: 1 });
    }
  }
  if (marked.length) {
    await log.info(`Online gevonden op YouTube: ${marked.length} video('s): ${marked.map((m) => m.title).join("; ")}`, undefined, taskId);
    await toDigest("video", `${marked.length} video('s) op je kanalen gevonden en als geplaatst gemarkeerd`, { kind: "youtube_sync" }).catch(() => undefined);
  }
  return { marked: marked.length };
}

/** 22 Dec (What If-optimalisatie): an access token for a business's linked channel; null when it is not linked. */
export async function accessFor(business: string, api: Pick<typeof ytApi, "refreshAccess"> = ytApi): Promise<string | null> {
  const all = await links();
  const secret = sealSecret();
  const id = channelFor(business, all);
  if (!secret || !id) return null;
  const link = all[id];
  return api.refreshAccess(openSealed(link.refresh, secret), clientFor(link).id, clientFor(link).secret);
}

/** Jarne, 6 Dec: the statistics of every linked channel and each of its videos, for the dashboard. Reads only. */
export async function statsTask(_payload: Record<string, unknown>, { log, taskId }: TaskContext,
  api: Pick<typeof ytApi, "refreshAccess" | "channelStats" | "channelUploads" | "videoStats"> & Partial<Pick<typeof ytApi, "videoAnalytics" | "trafficSources">> = ytApi, now = new Date()) {
  const all = await links();
  const secret = sealSecret();
  if (!secret || !Object.keys(all).length) return { skipped: "geen gekoppeld kanaal" };
  const today = now.toISOString().slice(0, 10);
  let history = (await getSetting<History>(HISTORY_KEY)) ?? {};
  const traffic = (await getSetting<TrafficCache>(TRAFFIC_KEY)) ?? {};
  // Jarne, 23 Dec ("ook geen fouten maken"): a channel whose fetch fails keeps its last good numbers, marked with the error.
  const stored = await getSetting<{ at?: string; channels?: { id: string; title: string; at?: string; error?: string }[] }>(STATS_KEY);
  const before = stored?.channels ?? [];
  const channels = [];
  for (const [id, link] of Object.entries(all)) {
    const base = { id, title: link.title, business: businessForChannel(link.title, id) };
    try {
      const access = await api.refreshAccess(openSealed(link.refresh, secret), clientFor(link).id, clientFor(link).secret);
      const ch = await api.channelStats(access);
      // 30 Dec: a channel renamed in Studio is known under its new name from the next round on.
      if (ch.title && ch.title !== link.title) {
        await updateSetting<Record<string, Link>>(LINKS_KEY, (cur) => (cur?.[id] ? { ...cur, [id]: { ...cur[id], title: ch.title! } } : cur ?? {}));
        base.title = ch.title;
        base.business = businessForChannel(ch.title, id);
      }
      const uploads = await api.channelUploads(access);
      const vids = await api.videoStats(access, uploads.map((u) => u.id));
      const views = Object.fromEntries(vids.map((v) => [v.id, v.views]));
      const g = growth(history, today, views);
      history = remember(history, today, views);
      // Watch time per video (7 Dec): only when the channel was linked with the Analytics permission.
      let watch: Record<string, ytApi.VideoAnalytics> | null = null;
      let analyticsError: string | undefined;
      if (api.videoAnalytics) { try { watch = await api.videoAnalytics(access); } catch (err) { analyticsError = (err as Error).message.slice(0, 300); } }
      // Traffic sources per video (14 Dec): one query per video, only new or changed ones, at most 40 a run; the first
      // refusal (permission, quota) stops this channel's queries and the stored sources stay on show.
      let trafficError: string | undefined;
      if (api.trafficSources && watch != null) {
        for (const vid of trafficToAsk(vids, traffic, now)) {
          try { traffic[vid] = { at: now.toISOString(), views: vids.find((v) => v.id === vid)!.views, sources: await api.trafficSources(access, vid) }; }
          catch (err) { trafficError = (err as Error).message.slice(0, 300); break; }
        }
      }
      const list = vids.map((v) => ({ ...v, url: `https://www.youtube.com/watch?v=${v.id}`, day: g[v.id].day, week: g[v.id].week, ...(watch?.[v.id] ?? {}),
        ...(traffic[v.id] ? { traffic: traffic[v.id].sources, trafficAt: traffic[v.id].at } : {}) }))
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
      channels.push(ownVideos({ ...base, at: now.toISOString(), subscribers: ch.subscribers, views: ch.views, videos: ch.videos, ...(ch.longUploads ? { longUploads: ch.longUploads } : {}), analytics: watch != null, traffic: list.some((v) => v.traffic), ...(analyticsError ? { analyticsError } : {}), ...(trafficError ? { trafficError } : {}), list }));
    } catch (err) {
      const msg = (err as Error).message;
      const prev = before.find((c) => c.id === id);
      channels.push(keepLastGood(prev ? ownVideos({ ...prev, business: base.business, at: prev.at ?? stored?.at }) : null, msg.slice(0, 300), now.toISOString()) ?? { ...base, error: msg, list: [] });
    }
  }
  await setSetting(HISTORY_KEY, history);
  await setSetting(TRAFFIC_KEY, traffic);
  await setSetting(STATS_KEY, { at: now.toISOString(), channels });
  await log.info(`YouTube-cijfers bijgewerkt: ${channels.map((c) => c.title).join(", ")}`, undefined, taskId);
  return { channels: channels.length };
}

/**
 * Read access for public data of other channels (16 Dec, the outlier finder): YOUTUBE_API_KEY when set, else the access
 * token of one of our own linked channels (its OAuth scopes include read access to public data). Null without either.
 */
export async function readAccess(api: Pick<typeof ytApi, "refreshAccess"> = ytApi): Promise<{ auth: ytApi.YtAuth; via: string } | null> {
  if (config.youtube.apiKey) return { auth: { key: config.youtube.apiKey }, via: "API-sleutel" };
  const secret = sealSecret();
  if (!secret) return null;
  for (const link of Object.values(await links())) {
    try {
      return { auth: { token: await api.refreshAccess(openSealed(link.refresh, secret), clientFor(link).id, clientFor(link).secret) }, via: `koppeling ${link.title}` };
    } catch { /* try the next linked channel */ }
  }
  return null;
}
