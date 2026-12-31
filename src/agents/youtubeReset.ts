// RoamGem reset (Jarne, 22 Dec: "alles van de YouTube- en Instagram-pagina afhalen" and start the new mix format):
// every PUBLIC video of the RoamGem channel goes private, except the new-format uploads (library rows, or ids given).
// Black Box repurposed (Jarne, 22 Dec: "alles verwijderen en nieuwe video's uploaden"; 23 Dec: Wild Logic for 3 weeks):
// the same for The Black Box Files channel, where only the Bad Endings films count as the new format (Wild Logic until 31 Dec).
// Each change is recorded (id, title, previous status, when) in the setting `youtube.privatized`, so it can be undone
// with unprivatizeChannel. Private, not deleted: views and stats stay. Only the channels in RESET_CHANNELS; nothing while DRY_RUN.
// Also: taking a library video away (DELETE /api/videos/library) withdraws its upload slot, its waiting upload/post jobs
// and its open approvals, and newer videos move forward into the freed slots.
import { config } from "../config.js";
import { db, getSetting, updateSetting } from "../db.js";
import * as ytApi from "../integrations/youtube.js";
import { agentLogger } from "../lib/logger.js";
import { compactPlan } from "../lib/postSlot.js";
import { openSealed, sealSecret } from "../lib/seal.js";
import { APPROVED_KEY, type ApprovedVideo, dropVideo, videoLibrary } from "../lib/videoPosts.js";
import { channelFor, youtubeId } from "../lib/youtube.js";
import { clientFor, compactUploadPlan, links, PLAN_KEY, type Planned } from "./youtubeUpload.js";

export const PRIVATIZED_KEY = "youtube.privatized";
/** One video this reset made private. restoredAt is set when the undo made it public again. */
export interface PrivatizedEntry { channel: string; channelId: string; videoId: string; title: string; previous: string; at: string; restoredAt?: string }

/** "RoamGem 39: ..." and later is the new mix format; a title without a number counts as new (kept, the safe side). */
export const NEW_FORMAT_FROM = 39;
export const isNewFormat = (title: string) => { const m = /RoamGem (\d+)\b/.exec(title); return !m || Number(m[1]) >= NEW_FORMAT_FROM; };
/** Black Box: since 31 Dec only History's Bad Endings (library title "Bad Endings N: ...") is the new format; aviation and the animals are old
 * (Jarne: "ik wil dat je ten eerste de oude video's eraf haalt. Van die ezels en kraaien"). */
export const isBadEndings = (title: string) => /^\s*bad endings\b/i.test(title);

/**
 * The channels this may touch, by the name the endpoint takes: the business whose linked YouTube channel it is
 * (`channelFor`), the library businesses whose rows can protect an upload, and which of those rows are the new format.
 * Never any other channel.
 */
export const RESET_CHANNELS: Record<string, { business: string; label: string; libraryBusinesses: string[]; isNew: (title: string) => boolean }> = {
  roamgem: { business: "routify", label: "RoamGem", libraryBusinesses: ["routify", "roadgem"], isNew: isNewFormat },
  "black-box-files": { business: "black-box-files", label: "Black Box", libraryBusinesses: ["black-box-files"], isNew: isBadEndings },
  // PlotFlight took over the old clips channel (Jarne, 30 Dec): every clip goes private, PlotFlight's own library rows stay.
  plotflight: { business: "plotflight", label: "PlotFlight", libraryBusinesses: ["plotflight"], isNew: () => true },
};
/** videos.update costs 50 quota units; at most this many per run (5,000 of the 10,000 units a day). */
export const UNITS_PER_UPDATE = 50;
export const MAX_PER_RUN = 100;

type ResetApi = Pick<typeof ytApi, "refreshAccess" | "channelUploads" | "videoStats" | "setPrivate" | "setPublic">;

function channelOf(name: string) {
  const c = RESET_CHANNELS[String(name ?? "").toLowerCase()];
  if (!c) throw new Error(`Alleen deze kanalen: ${Object.keys(RESET_CHANNELS).join(", ")}. Andere kanalen raakt dit nooit aan.`);
  return { key: String(name).toLowerCase(), ...c };
}

async function accessFor(business: string, label: string, api: ResetApi): Promise<{ channelId: string; token: string }> {
  const all = await links();
  const channelId = channelFor(business, all);
  if (!channelId) throw new Error(`Het ${label}-kanaal is niet gekoppeld (Video's → YouTube koppelen).`);
  const secret = sealSecret();
  if (!secret) throw new Error("Er is geen sleutel om de koppeling te openen (COPYTRADE_SECRET_KEY of TOKEN_SECRET_KEY).");
  const link = all[channelId];
  const c = clientFor(link);
  return { channelId, token: await api.refreshAccess(openSealed(link.refresh, secret), c.id, c.secret) };
}

export interface PrivatizeResult {
  channel: string; channelId: string; dryRun: boolean;
  /** Made private now (or, in a dry run, would be). */
  made: { id: string; title: string; previous: string }[];
  kept: { id: string; title: string; why: string }[];
  /** Already private or unlisted: left alone. */
  notPublic: number;
  failed: { id: string; title: string; error: string }[];
  /** Public old videos left for a next run (quota cap or a quota error). */
  remaining: number;
  quotaUnits: number;
}

/**
 * Sets every public video of the channel private except the kept ones: `keepVideoIds`, and the new-format videos the
 * library knows (a RoamGem library row's YouTube link, or an upload whose title is a library row's YouTube title).
 * Safe to re-run: what is already private is left alone.
 */
export async function privatizeChannel(o: { channel: string; keepVideoIds?: string[]; dryRun?: boolean }, api: ResetApi = ytApi, dryRunCfg = config.dryRun): Promise<PrivatizeResult> {
  const ch = channelOf(o.channel);
  const dryRun = Boolean(o.dryRun) || dryRunCfg;
  const { channelId, token } = await accessFor(ch.business, ch.label, api);
  // Only the new format protects its upload (RoamGem 39 and later, mix v4 of 21 Dec; Black Box: Bad Endings); older rows are the old format.
  const lib = (await videoLibrary()).filter((v) => ch.libraryBusinesses.includes(v.business) && ch.isNew(v.title));
  const keepIds = new Map<string, string>();
  for (const id of o.keepVideoIds ?? []) keepIds.set(String(id), "opgegeven om te houden");
  for (const v of lib) { const id = v.postedUrl ? youtubeId(v.postedUrl) : null; if (id && !keepIds.has(id)) keepIds.set(id, `nieuw formaat: ${v.title}`); }
  const keepTitles = new Map(lib.filter((v) => v.ytTitle).map((v) => [v.ytTitle!.trim().toLowerCase(), v.title]));

  const uploads = await api.channelUploads(token);
  const stats = await api.videoStats(token, uploads.map((u) => u.id));
  const privacy = new Map(stats.map((s) => [s.id, s.privacy]));
  const out: PrivatizeResult = { channel: ch.key, channelId, dryRun, made: [], kept: [], notPublic: 0, failed: [], remaining: 0, quotaUnits: 0 };
  const targets: { id: string; title: string }[] = [];
  for (const u of uploads) {
    const why = keepIds.get(u.id) ?? (keepTitles.has(u.title.trim().toLowerCase()) ? `nieuw formaat: ${keepTitles.get(u.title.trim().toLowerCase())}` : null);
    if (why) { out.kept.push({ id: u.id, title: u.title, why }); continue; }
    if ((privacy.get(u.id) ?? "unknown") !== "public") { out.notPublic++; continue; }
    targets.push(u);
  }
  const now = targets.slice(0, MAX_PER_RUN);
  out.remaining = targets.length - now.length;
  if (dryRun) {
    out.made = now.map((t) => ({ id: t.id, title: t.title, previous: "public" }));
    return out;
  }
  const log = agentLogger("marketing");
  for (let i = 0; i < now.length; i++) {
    const t = now[i];
    try {
      await api.setPrivate(token, t.id);
      out.quotaUnits += UNITS_PER_UPDATE;
      out.made.push({ id: t.id, title: t.title, previous: "public" });
      // Recorded one by one, so a run that stops halfway can still be undone.
      const entry: PrivatizedEntry = { channel: ch.key, channelId, videoId: t.id, title: t.title, previous: "public", at: new Date().toISOString() };
      await updateSetting<PrivatizedEntry[]>(PRIVATIZED_KEY, (cur) => [...(cur ?? []).filter((e) => !(e.videoId === t.id && !e.restoredAt)), entry]);
    } catch (err) {
      const msg = (err as Error).message;
      out.failed.push({ id: t.id, title: t.title, error: msg });
      if (/quota/i.test(msg)) { out.remaining += now.length - i - 1; break; }  // no units left today: the rest waits for a next run
    }
  }
  await log.info(`YouTube ${ch.key}: ${out.made.length} oude video('s) privé gezet, ${out.kept.length} nieuwe gehouden${out.failed.length ? `, ${out.failed.length} mislukt` : ""}${out.remaining ? `, ${out.remaining} voor een volgende keer` : ""} (${out.quotaUnits} quota-eenheden)`,
    { made: out.made, kept: out.kept, failed: out.failed });
  return out;
}

/** Undo: the recorded videos of the channel (or only `videoIds`) get their previous status back. */
export async function unprivatizeChannel(o: { channel: string; videoIds?: string[] }, api: ResetApi = ytApi, dryRunCfg = config.dryRun) {
  const ch = channelOf(o.channel);
  const only = o.videoIds?.length ? new Set(o.videoIds.map(String)) : null;
  const open = ((await getSetting<PrivatizedEntry[]>(PRIVATIZED_KEY)) ?? []).filter((e) => e.channel === ch.key && !e.restoredAt && (!only || only.has(e.videoId)));
  const out = { channel: ch.key, dryRun: dryRunCfg, restored: [] as { id: string; title: string }[], failed: [] as { id: string; title: string; error: string }[], quotaUnits: 0 };
  if (dryRunCfg) { out.restored = open.map((e) => ({ id: e.videoId, title: e.title })); return out; }
  if (!open.length) return out;
  const { token } = await accessFor(ch.business, ch.label, api);
  for (const e of open) {
    try {
      if (e.previous !== "public") throw new Error(`vorige status ${e.previous}: zet hem in Studio terug`);
      await api.setPublic(token, e.videoId);
      out.quotaUnits += UNITS_PER_UPDATE;
      out.restored.push({ id: e.videoId, title: e.title });
      const at = new Date().toISOString();
      await updateSetting<PrivatizedEntry[]>(PRIVATIZED_KEY, (cur) => (cur ?? []).map((x) => (x.videoId === e.videoId && !x.restoredAt ? { ...x, restoredAt: at } : x)));
    } catch (err) {
      out.failed.push({ id: e.videoId, title: e.title, error: (err as Error).message });
      if (/quota/i.test((err as Error).message)) break;
    }
  }
  await agentLogger("marketing").info(`YouTube ${ch.key}: ${out.restored.length} video('s) teruggezet naar publiek${out.failed.length ? `, ${out.failed.length} mislukt` : ""}`, { restored: out.restored, failed: out.failed });
  return out;
}

/** For the dashboard: how many old videos are private now, when the reset ran, and the list. */
export async function privatizeStatus(channel: string) {
  const ch = channelOf(channel);
  const all = ((await getSetting<PrivatizedEntry[]>(PRIVATIZED_KEY)) ?? []).filter((e) => e.channel === ch.key);
  const active = all.filter((e) => !e.restoredAt);
  return {
    channel: ch.key, private: active.length, restored: all.length - active.length,
    firstAt: all.map((e) => e.at).sort()[0] ?? null,
    entries: active.map((e) => ({ id: e.videoId, title: e.title, at: e.at, previous: e.previous })),
  };
}

const VIDEO_JOBS = ["youtube_upload", "video_publish", "youtube_captions"];
const VIDEO_APPROVALS = ["youtube_upload", "video_post"];

/**
 * 22 Dec: a video taken off the library list also leaves the plan: its future YouTube slot, its approved-but-unposted
 * social post (video.approved), its waiting upload/post jobs (dismissed) and its open approvals (rejected); then the
 * channel's later uploads and posts move forward into the freed slots. What already went online stays as history.
 */
export async function dropLibraryVideo(videoUrl: string, now = new Date()) {
  const v = (await videoLibrary()).find((x) => x.videoUrl === videoUrl);
  const urls = [videoUrl, ...(v?.social?.videoUrl ? [v.social.videoUrl] : [])];
  const removed = await dropVideo(videoUrl);
  const result = { removed, slots: 0, socialSlots: 0, tasks: 0, approvals: 0, moved: 0 };

  await updateSetting<Planned[]>(PLAN_KEY, (cur) => {
    const all = cur ?? [];
    const next = all.filter((p) => !(urls.includes(p.videoUrl) && Date.parse(p.at) > now.getTime()));
    result.slots = all.length - next.length;
    return next;
  });

  type Social = ApprovedVideo & { posted?: Record<string, string> };
  let business: string | null = null;
  await updateSetting<Social[]>(APPROVED_KEY, (cur) => {
    const all = cur ?? [];
    const next = all.filter((a) => {
      const drop = urls.includes(a.videoUrl) && !Object.keys(a.posted ?? {}).length;
      if (drop) business = a.business;
      return !drop;
    });
    result.socialSlots = all.length - next.length;
    return next;
  });

  const jobs = await db.task.findMany({ where: { type: { in: VIDEO_JOBS }, status: "pending" }, select: { id: true, payload: true } });
  const mine = jobs.filter((t) => urls.includes(String((t.payload as Record<string, unknown>)?.videoUrl ?? ""))).map((t) => t.id);
  if (mine.length) result.tasks = (await db.task.updateMany({ where: { id: { in: mine }, status: "pending" }, data: { status: "dismissed", finishedAt: now, result: { dismissed: "video uit de bibliotheek gehaald" } } })).count;

  const asks = await db.approval.findMany({ where: { kind: { in: VIDEO_APPROVALS }, status: "pending" }, select: { id: true, payload: true } });
  const open = asks.filter((a) => urls.includes(String((a.payload as Record<string, unknown>)?.videoUrl ?? ""))).map((a) => a.id);
  if (open.length) result.approvals = (await db.approval.updateMany({ where: { id: { in: open }, status: "pending" }, data: { status: "rejected", decidedAt: now } })).count;

  if (!config.dryRun) {
    result.moved += await compactUploadPlan(now);
    if (business) result.moved += await compactSocialPlan(business, now);
  }
  if (removed) {
    await agentLogger("marketing").info(`${v?.title ?? videoUrl}: uit de bibliotheek gehaald, met ${result.slots + result.socialSlots} gepland moment(en), ${result.tasks} taak/taken en ${result.approvals} open goedkeuring(en); ${result.moved} latere video('s) naar voren geschoven`, { videoUrl, ...result });
  }
  return result;
}

/** The approved, not yet posted social posts of one business move forward into free slots (12:15 / 19:45), with their jobs. */
export async function compactSocialPlan(business: string, now = new Date()): Promise<number> {
  type Social = ApprovedVideo & { posted?: Record<string, string> };
  const moved: { videoUrl: string; from: string; to: string }[] = [];
  await updateSetting<Social[]>(APPROVED_KEY, (cur) => {
    const all = cur ?? [];
    const open = all.filter((a) => a.business === business && a.plannedAt && !Object.keys(a.posted ?? {}).length);
    const future = open.filter((a) => Date.parse(a.plannedAt!) > now.getTime());
    const next = compactPlan(future.map((a) => ({ videoUrl: a.videoUrl, at: a.plannedAt! })), now);
    for (const p of next) {
      const a = future.find((x) => x.videoUrl === p.videoUrl)!;
      if (a.plannedAt !== p.at) { moved.push({ videoUrl: a.videoUrl, from: a.plannedAt!, to: p.at }); a.plannedAt = p.at; }
    }
    return all;
  });
  for (const m of moved) {
    await db.task.updateMany({ where: { type: "video_publish", status: "pending", runAfter: new Date(m.from), payload: { path: ["videoUrl"], equals: m.videoUrl } }, data: { runAfter: new Date(m.to) } });
  }
  return moved.length;
}
