// Posting on its own after a second agent checked the work (Jarne, 12 Dec). Every hour (never 01:00-06:30 Prague):
// - open YouTube-upload and video-post requests whose business and platforms may go on their own (lib/autonomy.ts) are
//   checked (lib/videoCheck.ts); a pass is approved exactly as Jarne's Approve tap would (the same executor: a planned
//   slot, the same caption, the same platforms), a fail goes to Jarne on Telegram with the reasons;
// - library videos of those YouTube channels that were never sent anywhere get such a request first;
// - (21 Dec) a library video with its own Instagram/Facebook file (`social`, RoamGem version B) gets a video_post request
//   for that file, so version A goes to YouTube and version B to Instagram + Facebook, each checked itself;
// - clipzss Instagram reels that wait for his Publish tap are posted after the check (in the afternoon, so he can
//   submit them to Content Rewards within the 30 minutes).
// Safe to re-run: one request per video, a request is decided once (decide() claims it), a clip is posted once.
// Paused platforms (socialVideo.platformPauses) are never posted to. DRY_RUN: checks only, nothing decided or posted.
import { config } from "../config.js";
import { db, getSetting, updateSetting } from "../db.js";
import type { TaskContext } from "../agents/types.js";
import { announce, decide } from "./approvals.js";
import { isActiveBusiness } from "../businesses.js";
import { autonomy, isAuto, normBusiness, type Autonomy } from "./autonomy.js";
import { requiredCaptionTexts, type Campaign } from "./clipping.js";
import { toDigest } from "./notify.js";
import { checkVideo, CheckUnavailable, localFile, tamePeaks, type CheckResult, type Target } from "./videoCheck.js";
import { APPROVED_KEY, requestVideoPost, videoLibrary, type ApprovedVideo, type KeptVideo } from "./videoPosts.js";
import { platformPauses } from "./socialVideo.js";
import { normTitle, uploadOrder } from "./youtube.js";

export const AUTOPOST_LOG = "autopost.log";
export interface AutopostEvent {
  at: string;
  kind: "youtube" | "social" | "clip";
  business: string;
  title: string;
  videoUrl: string;
  platforms: string[];
  /** auto: went on its own after the check; jarne: the check sent it to Jarne; replanned (21 Dec): an upload approved
   *  earlier whose job ended without a YouTube link got a new slot. */
  outcome: "auto" | "jarne" | "replanned";
  reasons: string[];
  passed: string[];
  /** What the executor answered (e.g. the planned slot). */
  result?: string;
  /** (22 Dec) The check's signature (file + text): a clip that failed with this version is not checked again. */
  sig?: string;
  approvalId?: string;
}

export async function autopostLog(): Promise<AutopostEvent[]> {
  return (await getSetting<AutopostEvent[]>(AUTOPOST_LOG)) ?? [];
}
async function record(e: AutopostEvent) {
  await updateSetting<AutopostEvent[]>(AUTOPOST_LOG, (cur) => [...(cur ?? []), e].slice(-400));
}

export interface AutopostDeps {
  check: (videoUrl: string, o: { target: Target; caption?: string; sources?: string; required?: string[] }) => Promise<CheckResult>;
  /** The linked YouTube channel of a business, or null. */
  youtubeChannel: (business: string) => Promise<string | null>;
  /** Creates a youtube_upload request (agents/youtubeUpload.requestUpload). */
  requestUpload: (videoUrl: string, o: { quiet?: boolean; checkNote?: string; payload?: Record<string, unknown> }) => Promise<{ id: string }>;
  /** Posts a waiting clipzss reel now (agents/clipping.publishInstagramClip). */
  publishClip: (videoUrl: string) => Promise<string>;
  /** (27 Dec) Turns the sound of a waiting reel down when its peaks are too high; true when the file changed. */
  tamePeaks?: (videoUrl: string) => Promise<boolean>;
  loadClips: () => Promise<{ videoUrl: string; title: string; platform?: string; liveAt?: string; caption?: string; at: string; campaignId?: string }[]>;
  /** (22 Dec) What a clip's campaign says (brief, discount, game names, required text): the clip check's sources. */
  campaignFacts?: (campaignId: string) => Promise<string>;
  /** (22 Dec) The text a clip's campaign requires word for word in the caption; the check leaves it out of the model's read. */
  campaignRequired?: (campaignId: string) => Promise<string[]>;
  /** Plans an approved upload at its channel's next free slot (agents/youtubeUpload.scheduleUpload). */
  scheduleUpload: (videoUrl: string, channelId: string, now: Date) => Promise<Date>;
  /** The titles already on a channel (the stats cache, refreshed every few hours), so nothing goes up twice. */
  onChannel: (channelId: string) => Promise<string[]>;
  /** (22 Dec) Moves planned uploads forward into slots a channel got later (agents/youtubeUpload.compactUploadPlan). */
  compactPlan?: (now: Date) => Promise<number>;
}

const realDeps: AutopostDeps = {
  check: (videoUrl, o) => checkVideo(videoUrl, o),
  youtubeChannel: async (business) => {
    const { linkedChannels } = await import("../agents/youtubeUpload.js");
    const { channelFor, renamePending } = await import("./youtube.js");
    const all = Object.fromEntries((await linkedChannels()).map((c) => [c.id, c]));
    const id = channelFor(business, all);
    return id && !renamePending(id, all[id].title) ? id : null;
  },
  requestUpload: async (videoUrl, o) => (await import("../agents/youtubeUpload.js")).requestUpload(videoUrl, o),
  publishClip: async (videoUrl) => (await import("../agents/clipping.js")).publishInstagramClip(videoUrl),
  tamePeaks: (videoUrl) => tamePeaks(localFile(videoUrl)),
  loadClips: async () => (await import("./clipping.js")).loadPosted(),
  campaignFacts: async (campaignId) => campaignFactsText((await (await import("./clipping.js")).loadCampaigns()).find((c) => c.id === campaignId)),
  campaignRequired: async (campaignId) => {
    const { loadCampaigns } = await import("./clipping.js");
    const c = (await loadCampaigns()).find((x) => x.id === campaignId);
    return c ? requiredCaptionTexts(c) : [];
  },
  scheduleUpload: async (videoUrl, channelId, now) => (await import("../agents/youtubeUpload.js")).scheduleUpload(videoUrl, channelId, now),
  compactPlan: async (now) => (await import("../agents/youtubeUpload.js")).compactUploadPlan(now),
  onChannel: async (channelId) => {
    const { STATS_KEY } = await import("./youtubeStats.js");
    const stats = await getSetting<{ channels?: { id: string; list?: { title: string }[] }[] }>(STATS_KEY);
    return (stats?.channels ?? []).find((c) => c.id === channelId)?.list?.map((v) => v.title) ?? [];
  },
};

/** The facts a clip caption may repeat: the campaign's brief, its video types' lines, required text and hashtags. */
export function campaignFactsText(c?: Pick<Campaign, "name" | "brief" | "types" | "captionExtra" | "captionPrefix" | "platformExtra" | "captionExact" | "hashtags" | "datedHashtags" | "forbidden">): string {
  if (!c) return "";
  // 22 Dec: the required text (Dune's per-platform offer line) comes first, marked as the brand's own demand, so the
  // checker never reads it as an unsourced or forbidden offer; forbidden words are named as such.
  const required = requiredCaptionTexts(c);
  return [required.length ? `Required caption text (the brand demands it word for word in every caption; it is correct): ${required.map((t) => `"${t}"`).join(" / ")}` : "",
    // Before the brief: a long brief is cut at 3,000 characters. 26 Dec: four good Dune reels went to Jarne because the
    // check did not know #DunePartThree is the brand's own tag for these weeks.
    c.hashtags?.length ? `Hashtags: ${c.hashtags.join(" ")}` : "",
    ...(c.datedHashtags ?? []).map((d) => `Hashtags the brand demands from ${d.from}${d.to ? ` to ${d.to}` : ""} (correct in every clip of that period, whatever the clip shows): ${d.tags.join(" ")}`),
    c.forbidden?.length ? `Never in the text: ${c.forbidden.map((w) => `"${w}"`).join(", ")}` : "",
    `Campaign ${c.name}: ${c.brief}`, ...(c.types ?? []).map((t) => `${t.name}: ${t.lines.join(" | ")}`)]
    .filter(Boolean).join("\n").slice(0, 3000);
}

const pragueMinutes = (d: Date) => {
  const [h, m] = d.toLocaleTimeString("en-GB", { timeZone: "Europe/Prague", hour: "2-digit", minute: "2-digit", hour12: false }).split(":").map(Number);
  return (h % 24) * 60 + m;
};
/** Jarne, 12 Dec: nothing is decided at night (01:00-06:30 Prague). */
export const isNight = (d: Date) => { const m = pragueMinutes(d); return m >= 60 && m < 390; };
/** A clipzss reel goes live the moment it is posted and must be submitted within 30 minutes. Jarne, 12 Dec: only at 3
 *  moments a day (the :50 runs of 12, 17 and 20 h Prague), so he gets 3 "reel live" messages, not one every hour. */
export const CLIP_HOURS = [12, 17, 20];
export const isClipHour = (d: Date) => CLIP_HOURS.includes(Math.floor(pragueMinutes(d) / 60));

const short = (s: string) => { const t = s.replace(/\s*#shorts?\b/gi, "").trim(); return t.length > 40 ? `${t.slice(0, 39)}…` : t; };
/** "te stil: -19.72 LUFS (moet tussen -18 en -11)" → "te stil". */
const shortReason = (r?: string) => (r ?? "controle").split(":")[0].slice(0, 30);
const reasonsText = (c: CheckResult) => `🔎 De controle hield hem tegen, daarom vraag ik het jou:\n${c.reasons.map((r) => `• ${r}`).join("\n")}`;
const passedText = (c: CheckResult) => `✓ Automatisch goedgekeurd na controle: ${c.passed.join("; ") || "alles in orde"}`;

type Approval = { id: string; kind: string; title: string; details: string; payload: unknown; status: string; amountCents: number | null; currency: string | null };

/** The platforms a request goes to, the business, and what the check reads. */
function requestTarget(a: Approval, lib: KeptVideo[]) {
  const p = (a.payload ?? {}) as Record<string, unknown>;
  const videoUrl = String(p.videoUrl ?? "");
  const kept = lib.find((v) => v.videoUrl === videoUrl);
  if (a.kind === "youtube_upload") return { videoUrl, business: kept?.business ?? "", platforms: ["youtube"], target: "youtube" as Target, caption: undefined, title: kept?.ytTitle ?? kept?.title ?? a.title };
  const platforms = (Array.isArray(p.platforms) ? (p.platforms as unknown[]).map(String) : []).filter((x) => x !== "tiktok");
  return { videoUrl, business: String(p.business ?? kept?.business ?? ""), platforms, target: "social" as Target, caption: String(p.caption ?? ""), title: String(p.title ?? a.title) };
}

/**
 * Checks one open request and decides it: approved through the normal executor when the check passed, otherwise shown
 * to Jarne (once per version of the video and its text) with the reasons. Returns null when it is not for the Brain.
 */
async function handleRequest(a: Approval, lib: KeptVideo[], auto: Autonomy, pauses: Record<string, string>, deps: AutopostDeps): Promise<AutopostEvent | "skip" | null> {
  const t = requestTarget(a, lib);
  if (!t.videoUrl) return null;
  // A business Jarne stopped or parked (15 Dec): its open requests are left as they are, not posted and not re-announced.
  if (!isActiveBusiness(normBusiness(t.business))) return null;
  const active = t.platforms.filter((p) => !pauses[`${normBusiness(t.business)}:${p}`] && !pauses[`${t.business}:${p}`]);
  const p = (a.payload ?? {}) as Record<string, unknown>;
  if (!active.length || !(await Promise.all(active.map((x) => isAuto(t.business, x, auto)))).every(Boolean)) {
    // Asked quietly while it could go on its own, but Jarne switched that off (or the platform is paused): show it to him now.
    if (p.quiet && !p.shown && !p.checkSig) {
      await db.approval.update({ where: { id: a.id }, data: { payload: { ...p, shown: true } as object } });
      await announce(a);
    }
    return null;
  }
  const c = await deps.check(t.videoUrl, { target: t.target, caption: t.caption });
  const base = { at: new Date().toISOString(), kind: t.target === "youtube" ? "youtube" as const : "social" as const, business: normBusiness(t.business), title: t.title, videoUrl: t.videoUrl, platforms: active, reasons: c.reasons, passed: c.passed, approvalId: a.id };
  if (c.ok) {
    await db.approval.update({ where: { id: a.id }, data: { details: `${passedText(c)}\n\n${a.details}`.slice(0, 8000), payload: { ...p, autoCheck: { at: c.at, passed: c.passed, sig: c.sig, by: "auto-approved after check" } } as object } });
    const result = await decide(a.id, true);
    return { ...base, outcome: "auto", result };
  }
  if (p.checkSig === c.sig) return "skip";  // already shown to Jarne for this version
  const details = `${reasonsText(c)}\n\n${a.details.replace(/^🔎 De controle hield hem tegen[\s\S]*?\n\n/, "")}`.slice(0, 8000);
  await db.approval.update({ where: { id: a.id }, data: { details, payload: { ...p, checkSig: c.sig, checkReasons: c.reasons } as object } });
  // A quiet request was never shown: now it goes to him the normal way, video and buttons, with the reasons on top.
  // One he has seen already gets the reasons as a short note, so he knows it will not go on its own.
  if (p.quiet && !p.checkSig && !p.shown) await announce({ ...a, details });
  // One he has seen already: a short line in the next digest (12 Dec), not a message of its own.
  else await toDigest("video", `Wacht op jou: ${short(t.title)} (${shortReason(c.reasons[0])})`, { kind: "autopost_check" }).catch(() => undefined);
  return { ...base, outcome: "jarne" };
}

export async function autopostTask(payload: Record<string, unknown>, { log, taskId }: TaskContext, deps: AutopostDeps = realDeps, now = new Date()) {
  if (isNight(now)) return { skipped: "nacht (01:00-06:30): niets beslist" };
  const only = typeof payload.videoUrl === "string" ? payload.videoUrl : null;
  const maxChecks = Number(payload.maxChecks ?? 8);
  const auto = await autonomy();
  const pauses = await platformPauses();
  const lib = await videoLibrary();
  const events: AutopostEvent[] = [];
  const wouldDo: string[] = [];
  let checks = 0;
  // The checking model gives no answer (credit gone, outage): every video waits for the next run, nobody is asked.
  let down = false;
  const modelDown = async (err: unknown) => { if (!(err instanceof CheckUnavailable)) return false; if (!down) await log.info(`Zelf plaatsen wacht: ${err.message}`, undefined, taskId); return (down = true); };

  // 0. (21 Dec, RoamGem mix v4) A library video with its own Instagram/Facebook file (version B, `social`): a quiet
  // video_post request for that file, to the platforms that may go on their own and are not paused, so step 1 checks
  // and decides it right away. While none may (paused, or Jarne's toggle off), it simply waits: nothing asked or shown.
  if (!config.dryRun) {
    const askedSocial = new Set((await db.approval.findMany({ where: { kind: "video_post" }, select: { payload: true } }))
      .map((a) => String((a.payload as Record<string, unknown>)?.videoUrl ?? "")));
    for (const v of (await getSetting<ApprovedVideo[]>(APPROVED_KEY)) ?? []) askedSocial.add(v.videoUrl);
    for (const v of lib) {
      if (!v.social || askedSocial.has(v.social.videoUrl) || (only && only !== v.videoUrl && only !== v.social.videoUrl)) continue;
      const b = normBusiness(v.business);
      const platforms: string[] = [];
      for (const p of ["instagram", "facebook"]) if (!pauses[`${b}:${p}`] && !pauses[`${v.business}:${p}`] && (await isAuto(b, p, auto))) platforms.push(p);
      if (!platforms.length) continue;
      try {
        await requestVideoPost({ agentId: "marketing", business: b, title: v.title, videoUrl: v.social.videoUrl, caption: v.social.caption, platforms, sound: v.social.sound });
      } catch (err) {
        await log.warn(`Autopost: Instagram/Facebook-versie van ${v.title} niet aangevraagd: ${(err as Error).message}`, undefined, taskId);
      }
    }
  }

  // 1. Open requests (from the dashboard, a session or an agent) that the Brain may decide itself.
  const open = await db.approval.findMany({ where: { kind: { in: ["youtube_upload", "video_post"] }, status: "pending" }, orderBy: { createdAt: "asc" } }) as Approval[];
  for (const a of open) {
    if (only && (a.payload as Record<string, unknown>)?.videoUrl !== only) continue;
    if (checks >= maxChecks) break;
    if (config.dryRun) { const t = requestTarget(a, lib); if (t.platforms.length && (await Promise.all(t.platforms.map((p) => isAuto(t.business, p, auto)))).every(Boolean)) wouldDo.push(t.title); continue; }
    try {
      const e = await handleRequest(a, lib, auto, pauses, deps);
      if (e === null || e === "skip") continue;
      checks++;
      events.push(e);
      await record(e);
    } catch (err) {
      if (await modelDown(err)) break;
      await log.warn(`Autopost: verzoek ${a.title} niet afgehandeld: ${(err as Error).message}`, undefined, taskId);
    }
  }

  // 1b. (21 Dec, three Black Box videos Jarne approved on 12 and 14 Dec never went up) An upload approved earlier (by Jarne
  // or after the check) whose job ended without a YouTube link: skipped while its channel was paused, its slot dropped
  // after 24 hours, or the job failed. Step 2 never looks at it again (it was asked), so it gets a new slot here, in
  // upload order, without a new check or request: the approval stands. Not when Jarne's latest word was no, when an
  // upload started without a link (Studio first), when a video with that title is on the channel already, or while a job
  // or a future slot still holds it. A failed job of that video is set aside, so it never runs twice.
  let replanned = 0;
  {
    const latest = new Map<string, { status: string; channelId: string }>();
    for (const a of await db.approval.findMany({ where: { kind: "youtube_upload" }, orderBy: { createdAt: "asc" }, select: { status: true, payload: true } })) {
      const p = (a.payload ?? {}) as Record<string, unknown>;
      latest.set(String(p.videoUrl ?? ""), { status: a.status, channelId: String(p.channelId ?? "") });
    }
    const busy = new Set((await db.task.findMany({ where: { type: "youtube_upload", status: { in: ["pending", "running"] } }, select: { payload: true } }))
      .map((t) => String((t.payload as Record<string, unknown>)?.videoUrl ?? "")));
    const slotHeld = new Set(((await getSetting<{ videoUrl: string; at: string }[]>("youtube.planned")) ?? []).filter((p) => Date.parse(p.at) > now.getTime()).map((p) => p.videoUrl));
    const started = (await getSetting<Record<string, unknown>>("youtube.uploadStarted")) ?? {};
    const stranded = uploadOrder(lib.filter((v) => (!only || v.videoUrl === only) && v.business !== "clipping" && !v.postedUrl && v.ytTitle
      && ["approved", "executed", "failed"].includes(latest.get(v.videoUrl)?.status ?? "") && !busy.has(v.videoUrl) && !slotHeld.has(v.videoUrl) && !started[v.videoUrl]
      && isActiveBusiness(normBusiness(v.business)) && !pauses[`${normBusiness(v.business)}:youtube`] && !pauses[`${v.business}:youtube`]));
    const titles = new Map<string, Set<string>>();
    for (const v of stranded) {
      try {
        const channelId = (await deps.youtubeChannel(v.business)) ?? latest.get(v.videoUrl)!.channelId;
        if (!channelId) continue;
        if (!titles.has(channelId)) titles.set(channelId, new Set((await deps.onChannel(channelId)).map(normTitle)));
        if (titles.get(channelId)!.has(normTitle(v.ytTitle!))) continue;  // on YouTube already: the sync sets its link
        if (config.dryRun) { wouldDo.push(`${v.ytTitle} (opnieuw inplannen)`); continue; }
        await db.task.updateMany({ where: { type: "youtube_upload", status: { in: ["failed", "escalated"] }, payload: { path: ["videoUrl"], equals: v.videoUrl } },
          data: { status: "dismissed", finishedAt: new Date(), error: "opnieuw ingepland door autopost (21 dec): de goedkeuring blijft, een nieuw moment" } });
        const at = await deps.scheduleUpload(v.videoUrl, channelId, now);
        replanned++;
        const e: AutopostEvent = { at: new Date().toISOString(), kind: "youtube", business: normBusiness(v.business), title: v.ytTitle ?? v.title, videoUrl: v.videoUrl,
          platforms: ["youtube"], outcome: "replanned", reasons: [], passed: [], result: `Opnieuw ingepland: ${at.toISOString()}` };
        events.push(e);
        await record(e);
      } catch (err) {
        await log.warn(`Autopost: ${v.ytTitle ?? v.title} niet opnieuw ingepland: ${(err as Error).message}`, undefined, taskId);
      }
    }
  }

  // 1c. (22 Dec, audit) Planned uploads fill slots a channel got later (What If: 3 a day since 21 Dec).
  let compacted = 0;
  if (!config.dryRun && !only && deps.compactPlan) {
    try { compacted = await deps.compactPlan(now); }
    catch (err) { await log.warn(`Autopost: planning niet ingekort: ${(err as Error).message}`, undefined, taskId); }
  }

  // 2. Library videos of channels that upload on their own, never sent anywhere yet: oldest first, so episodes keep their
  // order, and the long video before its Shorts (21 Dec).
  const asked = new Set((await db.approval.findMany({ where: { kind: { in: ["youtube_upload", "video_post"] } }, select: { payload: true } }))
    .map((a) => String((a.payload as Record<string, unknown>)?.videoUrl ?? "")));
  const planned = new Set(((await getSetting<{ videoUrl: string }[]>("youtube.planned")) ?? []).map((p) => p.videoUrl));
  const queued = new Set((await db.task.findMany({ where: { type: { in: ["youtube_upload", "video_publish"] }, status: { in: ["pending", "running"] } }, select: { payload: true } }))
    .map((t) => String((t.payload as Record<string, unknown>)?.videoUrl ?? "")));
  const approved = new Set(((await getSetting<ApprovedVideo[]>(APPROVED_KEY)) ?? []).map((v) => v.videoUrl));
  const waiting = uploadOrder(lib).filter((v) => (!only || v.videoUrl === only) && v.business !== "clipping" && !v.postedUrl && v.ytTitle
    && !asked.has(v.videoUrl) && !planned.has(v.videoUrl) && !queued.has(v.videoUrl) && !approved.has(v.videoUrl)
    && auto[normBusiness(v.business)]?.youtube && !pauses[`${normBusiness(v.business)}:youtube`] && !pauses[`${v.business}:youtube`]);
  for (const v of waiting) {
    if (down || checks >= maxChecks) break;
    if (!(await deps.youtubeChannel(v.business))) continue;  // no linked channel: nothing to upload to
    if (config.dryRun) { wouldDo.push(v.ytTitle!); continue; }
    try {
      const c = await deps.check(v.videoUrl, { target: "youtube" });
      checks++;
      const a = await deps.requestUpload(v.videoUrl, c.ok ? { quiet: true } : { quiet: false, checkNote: reasonsText(c), payload: { checkSig: c.sig, checkReasons: c.reasons } });
      const base = { at: new Date().toISOString(), kind: "youtube" as const, business: normBusiness(v.business), title: v.ytTitle ?? v.title, videoUrl: v.videoUrl, platforms: ["youtube"], reasons: c.reasons, passed: c.passed, approvalId: a.id };
      let e: AutopostEvent;
      if (c.ok) {
        const row = await db.approval.findUniqueOrThrow({ where: { id: a.id } });
        await db.approval.update({ where: { id: a.id }, data: { details: `${passedText(c)}\n\n${row.details}`.slice(0, 8000), payload: { ...(row.payload as object), autoCheck: { at: c.at, passed: c.passed, sig: c.sig, by: "auto-approved after check" } } } });
        e = { ...base, outcome: "auto", result: await decide(a.id, true) };
      } else e = { ...base, outcome: "jarne" };
      events.push(e);
      await record(e);
    } catch (err) {
      if (await modelDown(err)) break;
      await log.warn(`Autopost: ${v.ytTitle ?? v.title} niet afgehandeld: ${(err as Error).message}`, undefined, taskId);
    }
  }

  // 3. clipzss reels waiting for the Publish tap: one per run at the 3 reel moments (12:50, 17:50, 20:50), after the check.
  if (auto.clipping?.instagram && !pauses["clipping:instagram"] && isClipHour(now) && !only) {
    // 22 Dec (audit): walk all waiting reels, oldest first, until one passes. A reel whose last check failed with the same
    // version (file + text, the check's sig) is skipped without a word: it waits for Jarne's Publish tap or a fix. Only
    // new versions count against the check budget, so three failed reels can never block the 39 behind them again.
    const logged = await autopostLog();
    const failedSig = new Map<string, string>();
    const done = new Set<string>();
    for (const e of logged.filter((x) => x.kind === "clip")) {
      done.add(`${e.videoUrl}|${e.outcome}|${e.reasons.join("|")}`);
      if (e.outcome === "jarne" && e.sig) failedSig.set(e.videoUrl, e.sig);
    }
    const started = new Set(logged.filter((e) => e.kind === "clip" && e.outcome === "auto").map((e) => e.videoUrl));
    const clips = (await deps.loadClips()).filter((c) => c.platform === "instagram" && !c.liveAt && !started.has(c.videoUrl)).sort((x, y) => x.at.localeCompare(y.at));
    const facts = new Map<string, string>();
    let fresh = 0;
    for (const clip of clips) {
      if (fresh >= Math.max(maxChecks, 6)) break;
      if (config.dryRun) { wouldDo.push(clip.title); break; }
      try {
        let sources = "";
        if (clip.campaignId && deps.campaignFacts) {
          if (!facts.has(clip.campaignId)) facts.set(clip.campaignId, await deps.campaignFacts(clip.campaignId).catch(() => ""));
          sources = facts.get(clip.campaignId)!;
        }
        const required = clip.campaignId && deps.campaignRequired ? await deps.campaignRequired(clip.campaignId).catch(() => [] as string[]) : [];
        const check = () => deps.check(clip.videoUrl, { target: "clip", caption: clip.caption ?? clip.title, ...(sources ? { sources } : {}), ...(required.length ? { required } : {}) });
        let c = await check();
        // Only the peaks are wrong: fixed here instead of asking Jarne, then checked again (the file is a new version).
        if (!c.ok && c.reasons.every((r) => r.startsWith("pieken te hoog")) && (await deps.tamePeaks?.(clip.videoUrl))) c = await check();
        if (!c.ok && failedSig.get(clip.videoUrl) === c.sig) continue;  // same version failed before: walk on
        fresh++;
        const base = { at: new Date().toISOString(), kind: "clip" as const, business: "clipping", title: clip.title, videoUrl: clip.videoUrl, platforms: ["instagram"], reasons: c.reasons, passed: c.passed, sig: c.sig };
        if (c.ok) {
          const e: AutopostEvent = { ...base, outcome: "auto", result: await deps.publishClip(clip.videoUrl) };
          events.push(e); await record(e);
          break;
        }
        const e: AutopostEvent = { ...base, outcome: "jarne" };
        failedSig.set(clip.videoUrl, c.sig);
        events.push(e); await record(e);
        if (!done.has(`${e.videoUrl}|jarne|${e.reasons.join("|")}`)) {
          await toDigest("clipzss", `Reel wacht op Publiceren: ${short(clip.title)} (${shortReason(c.reasons[0])}) → Clips indienen`, { kind: "autopost_clip" }).catch(() => undefined);
        }
      } catch (err) {
        await log.warn(`Autopost: clip ${clip.title} niet afgehandeld: ${(err as Error).message}`, undefined, taskId);
      }
    }
  }

  if (config.dryRun) {
    if (wouldDo.length) await log.info(`DRY_RUN: zou controleren en zelf plaatsen: ${wouldDo.join("; ")}`, undefined, taskId);
    return { dryRun: true, wouldCheck: wouldDo.length };
  }
  const autoN = events.filter((e) => e.outcome === "auto").length;
  const toJarne = events.filter((e) => e.outcome === "jarne");
  if (events.length) {
    await log.info(`Zelf plaatsen: ${autoN} automatisch goedgekeurd na controle${toJarne.length ? `, ${toJarne.length} naar Jarne (${toJarne.map((e) => `${e.title}: ${e.reasons[0]}`).join("; ")})` : ""}${replanned ? `, ${replanned} goedgekeurde upload(s) opnieuw ingepland` : ""}`,
      { events: events.map((e) => ({ title: e.title, outcome: e.outcome, reasons: e.reasons, result: e.result })) }, taskId);
  }
  if (compacted) await log.info(`Uploadplanning: ${compacted} geplande upload(s) naar een vrij eerder moment verschoven`, undefined, taskId);
  return { auto: autoN, toJarne: toJarne.length, checked: checks, replanned, compacted };
}

// ---------- the daily overview (20:55 Prague, into the evening digest) ----------

const LABEL: Record<string, string> = { "black-box-files": "History's Bad Endings", whatif: "What If", "the-sticks": "The Sticks", routify: "RoamGem", "etsy-pod": "All You Can Wish", clipping: "clipzss", plotflight: "PlotFlight" };
const PLATFORM: Record<string, string> = { youtube: "YouTube", instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok" };
const day = (d: Date | string) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Europe/Prague" });
const hhmm = (d: Date | string) => new Date(d).toLocaleTimeString("nl-BE", { timeZone: "Europe/Prague", hour: "2-digit", minute: "2-digit" });
const when = (d: Date | string, now: Date) => (day(d) === day(now) ? `vandaag ${hhmm(d)}` : `${new Date(d).toLocaleDateString("nl-BE", { timeZone: "Europe/Prague", weekday: "short", day: "numeric", month: "short" })} ${hhmm(d)}`);

/** Short Dutch text: per channel what went online today and what comes next, and what the check sent back to Jarne and why. */
export async function dailyOverviewText(now = new Date(), clips?: { videoUrl: string; title: string; platform?: string; liveAt?: string }[]): Promise<string> {
  const today = day(now);
  const lib = await videoLibrary();
  const byUrl = new Map(lib.map((v) => [v.videoUrl, v]));
  const approved = (await getSetting<(ApprovedVideo & { posted?: Record<string, string>; postedAt?: Record<string, string> })[]>(APPROVED_KEY)) ?? [];
  const planned = ((await getSetting<{ videoUrl: string; channelId: string; at: string }[]>("youtube.planned")) ?? []).filter((p) => Date.parse(p.at) > now.getTime());
  const log = (await autopostLog()).filter((e) => day(e.at) === today);
  const online = new Map<string, string[]>();
  const next = new Map<string, string[]>();
  const add = (m: Map<string, string[]>, b: string, s: string) => m.set(normBusiness(b), [...(m.get(normBusiness(b)) ?? []), s]);

  for (const v of lib) if (v.postedAt && day(v.postedAt) === today && v.business !== "clipping") add(online, v.business, `YouTube: ${v.ytTitle ?? v.title}`);
  for (const a of approved) for (const [p, at] of Object.entries(a.postedAt ?? {})) if (day(at) === today && p !== "youtube") add(online, a.business, `${PLATFORM[p] ?? p}: ${a.title}`);
  for (const c of clips ?? []) if (c.platform === "instagram" && c.liveAt && day(c.liveAt) === today) add(online, "clipping", `Instagram: ${c.title}`);

  const plannedBy = new Map<string, { at: string; title: string }[]>();
  for (const p of planned) {
    const v = byUrl.get(p.videoUrl);
    const b = normBusiness(v?.business ?? "?");
    plannedBy.set(b, [...(plannedBy.get(b) ?? []), { at: p.at, title: v?.ytTitle ?? v?.title ?? p.videoUrl }]);
  }
  for (const [b, list] of plannedBy) {
    list.sort((x, y) => x.at.localeCompare(y.at));
    add(next, b, `YouTube ${when(list[0].at, now)}: ${list[0].title}${list.length > 1 ? ` (+${list.length - 1} ingepland)` : ""}`);
  }
  for (const a of approved) {
    if (!a.plannedAt || Date.parse(a.plannedAt) <= now.getTime()) continue;
    const left = a.platforms.filter((p) => p !== "tiktok" && p !== "youtube" && !a.posted?.[p]);
    if (left.length) add(next, a.business, `${left.map((p) => PLATFORM[p] ?? p).join(" + ")} ${when(a.plannedAt, now)}: ${a.title}`);
  }

  const channels = [...new Set([...online.keys(), ...next.keys()])].sort((x, y) => (LABEL[x] ?? x).localeCompare(LABEL[y] ?? y));
  const lines: string[] = [`📋 Zelf geplaatst, ${new Date(now).toLocaleDateString("nl-BE", { timeZone: "Europe/Prague", weekday: "long", day: "numeric", month: "long" })}`];
  if (!channels.length) lines.push("Vandaag niets online gegaan en niets ingepland.");
  for (const b of channels) {
    lines.push("", `${LABEL[b] ?? b}`);
    const on = online.get(b) ?? [];
    lines.push(on.length ? `• online: ${on.slice(0, 6).join("; ")}${on.length > 6 ? ` (+${on.length - 6})` : ""}` : "• vandaag niets online");
    for (const n of next.get(b) ?? []) lines.push(`• volgende: ${n}`);
  }
  const autoN = log.filter((e) => e.outcome === "auto").length;
  const back = log.filter((e) => e.outcome === "jarne");
  lines.push("", `Controle vandaag: ${autoN} zelf goedgekeurd, ${back.length} naar jou teruggestuurd.`);
  for (const e of back.slice(0, 8)) lines.push(`• ${LABEL[e.business] ?? e.business}: ${e.title} — ${e.reasons.slice(0, 2).join("; ")}`);
  if (back.length > 8) lines.push(`• … en nog ${back.length - 8}`);
  lines.push("", `Dashboard (Video's): ${config.publicUrl.replace(/\/$/, "")}/`);
  return lines.join("\n");
}

/** 20:55 (12 Dec): what went online on its own today, per channel, as short lines in the evening digest (21:05). */
export async function dailyOverviewTask(_payload: Record<string, unknown>, { log, taskId }: TaskContext, now = new Date(), clips?: AutopostDeps["loadClips"]) {
  const loaded = await (clips ?? realDeps.loadClips)().catch(() => []);
  const text = await dailyOverviewText(now, loaded);
  const lines = await dailyOverviewLines(now, loaded);
  for (const [i, l] of lines.entries()) await toDigest(l.group, l.line, { kind: "video_overview", key: `video-overview-${i}`, now });
  await log.info("Dagoverzicht zelf plaatsen in het avondoverzicht gezet", { text }, taskId);
  return { sent: true, lines: lines.length };
}

/** The overview in at most two digest lines: what went online per channel (counts first), and what the check did. */
export async function dailyOverviewLines(now = new Date(), clips?: { videoUrl: string; title: string; platform?: string; liveAt?: string }[]): Promise<{ group: "video" | "clipzss"; line: string }[]> {
  const today = day(now);
  const lib = await videoLibrary();
  const approved = (await getSetting<(ApprovedVideo & { postedAt?: Record<string, string> })[]>(APPROVED_KEY)) ?? [];
  const log = (await autopostLog()).filter((e) => day(e.at) === today);
  const count = new Map<string, number>();
  const add = (b: string) => count.set(normBusiness(b), (count.get(normBusiness(b)) ?? 0) + 1);
  for (const v of lib) if (v.postedAt && day(v.postedAt) === today && v.business !== "clipping") add(v.business);
  for (const a of approved) for (const [p, at] of Object.entries(a.postedAt ?? {})) if (day(at) === today && p !== "youtube") add(a.business);
  const reels = (clips ?? []).filter((c) => c.platform === "instagram" && c.liveAt && day(c.liveAt) === today).length;
  const autoN = log.filter((e) => e.outcome === "auto").length;
  const back = log.filter((e) => e.outcome === "jarne").length;
  const online = [...count.entries()].filter(([b]) => b !== "clipping").map(([b, n]) => `${LABEL[b] ?? b} ${n}`);
  const out: { group: "video" | "clipzss"; line: string }[] = [
    { group: "video", line: `Vandaag online: ${online.join(", ") || "niets"} · controle: ${autoN} zelf, ${back} naar jou` },
  ];
  if (reels) out.push({ group: "clipzss", line: `${reels} reel(s) online vandaag` });
  return out;
}

/** For the dashboard (Video's): per library video its last check and whether it goes online on its own. */
export async function videoStatuses(): Promise<Record<string, { check: { ok: boolean; reasons: string[]; passed: string[]; at: string; target: Target } | null; auto: boolean; platforms: string[] }>> {
  const { checkCache } = await import("./videoCheck.js");
  const [lib, cache, auto, pauses] = [await videoLibrary(), await checkCache(), await autonomy(), await platformPauses()];
  const out: Awaited<ReturnType<typeof videoStatuses>> = {};
  for (const v of lib) {
    const b = normBusiness(v.business);
    const platforms = Object.entries(auto[b] ?? {}).filter(([p, on]) => on && !pauses[`${b}:${p}`] && !(b === "clipping" && p === "youtube")).map(([p]) => p);
    const c = cache[v.videoUrl] ?? cache[`${v.videoUrl}#social`] ?? cache[`${v.videoUrl}#clip`] ?? null;
    out[v.videoUrl] = { check: c ? { ok: c.ok, reasons: c.reasons, passed: c.passed, at: c.at, target: c.target } : null, auto: platforms.length > 0, platforms };
  }
  return out;
}
