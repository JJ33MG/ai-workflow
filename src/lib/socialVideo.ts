// Posting finished videos (Jarne, 5 Dec: "alles automatisch plaatsen op YouTube, Instagram, Facebook"). Each video still
// goes to Jarne on Telegram first (requestVideoPost); only after his Approve is it planned for the next good time, and
// this task puts it online: an Instagram Reel and a Facebook Reel on the business's OWN Page, and a YouTube Short on its
// own channel (through the existing upload). Safe to re-run: what is posted is recorded and never posted twice.
import { config } from "../config.js";
import { getSetting, setSetting } from "../db.js";
import type { TaskContext } from "../agents/types.js";
import { isMetaPermissionError, metaConnectionFor, pageNameFor, postReelToFacebook, postReelToInstagram, type MetaConnection, type Posted } from "../integrations/meta.js";
import { enqueue } from "./tasks.js";
import { notify } from "./telegram.js";
import { APPROVED_KEY, setUploadKit, videoLibrary, type ApprovedVideo } from "./videoPosts.js";
export { nextFreeSlot, nextPostSlot } from "./postSlot.js";

/** A platform that did not work yet (10 Dec): shown in /api/videos/approved and on the dashboard's Video's page. */
export interface PlatformFailure { error: string; at: string; tries: number; gaveUp?: boolean }
type Kept = ApprovedVideo & { posted?: Record<string, string>; postedAt?: Record<string, string>; failed?: Record<string, PlatformFailure> };
const NAME: Record<string, string> = { instagram: "Instagram", facebook: "Facebook", youtube: "YouTube" };
const RETRYABLE = ["instagram", "facebook", "youtube"];
/** Tries per platform before the Brain stops on its own; the pauses between them grow. */
export const MAX_TRIES = 5;
const RETRY_AFTER_MIN = [30, 120, 360, 720];
export interface PublishDeps {
  instagram: (c: MetaConnection, videoUrl: string, caption: string) => Promise<Posted>;
  facebook: (c: MetaConnection, videoUrl: string, caption: string) => Promise<Posted>;
  /** The linked YouTube channel of the business, or null. */
  youtubeChannel: (business: string) => Promise<string | null>;
}

async function linkedChannel(business: string) {
  const { linkedChannels } = await import("../agents/youtubeUpload.js");
  const { channelFor } = await import("./youtube.js");
  return channelFor(business, Object.fromEntries((await linkedChannels()).map((c) => [c.id, c])));
}
const realDeps: PublishDeps = { instagram: (c, v, t) => postReelToInstagram(c, v, t), facebook: (c, v, t) => postReelToFacebook(c, v, t), youtubeChannel: linkedChannel };

/** YouTube text from the caption when the video has no kit yet: first sentence as title, caption as description, hashtags as tags. */
// 12 Dec: a platform can be paused per business (RoamGem's Instagram was suspended; every post attempt during the
// appeal could hurt it). Paused platforms are skipped silently until the pause is lifted.
const PAUSE_KEY = "social.paused";
export async function platformPauses(): Promise<Record<string, string>> {
  return (await getSetting<Record<string, string>>(PAUSE_KEY)) ?? {};
}
export async function setPlatformPause(business: string, platform: string, reason: string | null) {
  const all = await platformPauses();
  if (reason) all[`${business}:${platform}`] = reason; else delete all[`${business}:${platform}`];
  await setSetting(PAUSE_KEY, all);
  return all;
}

// 12 Dec: a daily cap per business+platform until a date (RoamGem's Instagram: 1 a day the first week back).
const CAP_KEY = "social.dailyCap";
type Cap = { perDay: number; until: string };
export async function capFor(business: string, platform: string, now = new Date()): Promise<Cap | null> {
  const c = ((await getSetting<Record<string, Cap>>(CAP_KEY)) ?? {})[`${business}:${platform}`];
  return c && now.toISOString().slice(0, 10) <= c.until ? c : null;
}
export async function setPlatformCap(business: string, platform: string, perDay: number | null, until = "") {
  const all = (await getSetting<Record<string, Cap>>(CAP_KEY)) ?? {};
  if (perDay) all[`${business}:${platform}`] = { perDay, until }; else delete all[`${business}:${platform}`];
  await setSetting(CAP_KEY, all);
  return all;
}

export function shortKit(caption: string) {
  const first = caption.split("\n")[0].replace(/#\w+/g, "").trim();
  const title = (first.split(/(?<=[.!?])\s/)[0] || first).slice(0, 95);
  const tags = [...caption.matchAll(/#(\w+)/g)].map((m) => m[1]).join(", ");
  return { ytTitle: title, ytDescription: caption, ytTags: tags };
}

export async function publishVideoTask(payload: Record<string, unknown>, { log, taskId }: TaskContext, deps: PublishDeps = realDeps, now = new Date()) {
  const videoUrl = String(payload.videoUrl ?? "");
  // A retry of one platform (10 Dec) carries `only`; the first run tries every approved platform.
  const only = Array.isArray(payload.only) ? (payload.only as unknown[]).map(String) : null;
  if (config.dryRun) return { skipped: "DRY_RUN: niets geplaatst" };
  const list = (await getSetting<Kept[]>(APPROVED_KEY)) ?? [];
  const v = list.find((x) => x.videoUrl === videoUrl);
  if (!v) return { skipped: "niet goedgekeurd" };
  v.posted ??= {};
  v.failed ??= {};
  const save = () => setSetting(APPROVED_KEY, list);
  const done: string[] = [];
  const failed: Record<string, string> = {};
  const pauses = await platformPauses();
  for (const platform of v.platforms) {
    if (only && !only.includes(platform)) continue;
    if (pauses[`${v.business}:${platform}`]) continue;  // paused (account suspended, appeal running): never tried
    const cap = await capFor(v.business, platform, now);
    if (cap && !v.posted[platform]) {
      const recent = list.map((x) => x.business === v.business ? (x as Kept).postedAt?.[platform] : undefined)
        .filter((t): t is string => !!t && now.getTime() - Date.parse(t) < 86_400_000).sort();
      if (recent.length >= cap.perDay) {
        const at = new Date(Date.parse(recent[0]) + 86_400_000 + 5 * 60_000);
        await enqueue("marketing", "video_publish", { videoUrl, only: [platform] }, { runAfter: at, maxAttempts: 1 });
        await log.info(`${v.title}: ${NAME[platform] ?? platform} hoogstens ${cap.perDay} per dag; verschoven naar ${at.toISOString()}`, undefined, taskId);
        continue;
      }
    }
    if (v.posted[platform]) { done.push(platform); delete v.failed[platform]; continue; }
    try {
      if (platform === "instagram" || platform === "facebook") {
        const c = await metaConnectionFor(v.business);
        if (!c) throw new Error(`de Facebook-pagina ${pageNameFor(v.business)} is niet gekoppeld (koppel hem eerst)`);
        const r = await deps[platform](c, videoUrl, v.caption);
        v.posted[platform] = r.url;
        (v.postedAt ??= {})[platform] = now.toISOString();
      } else if (platform === "youtube") {
        const channelId = await deps.youtubeChannel(v.business);
        if (!channelId) throw new Error("het YouTube-kanaal van dit bedrijf is niet gekoppeld");
        const kept = (await videoLibrary()).find((k) => k.videoUrl === videoUrl);
        if (kept && !kept.ytTitle) await setUploadKit(videoUrl, shortKit(v.caption));
        await enqueue("marketing", "youtube_upload", { videoUrl, channelId }, { maxAttempts: 2 });
        v.posted[platform] = "queued";
      } else {
        continue;  // TikTok: no account yet; Jarne posts it himself
      }
      delete v.failed[platform];
      await save();
      done.push(platform);
    } catch (err) {
      const message = (err as Error).message;
      const tries = (v.failed[platform]?.tries ?? 0) + 1;
      v.failed[platform] = { error: message.slice(0, 500), at: now.toISOString(), tries, gaveUp: tries >= MAX_TRIES };
      failed[platform] = message;
    }
  }
  if (!Object.keys(v.failed).length) delete v.failed;
  await save();
  const errors = Object.entries(failed).map(([p, e]) => `${p}: ${e}`);
  await log[errors.length ? "warn" : "info"](`Video "${v.title}" geplaatst op ${done.join(", ") || "niets"}${errors.length ? `; mislukt: ${errors.join("; ")}` : ""}`, { posted: v.posted, failed: v.failed }, taskId);
  if (errors.length) {
    // 10 Dec: no silent stop after three quick retries. The failed platforms alone are tried again with growing pauses,
    // the failure stays on the video (dashboard), and Jarne hears it on Telegram the first time and when the Brain stops.
    const again = Object.keys(failed).filter((p) => !v.failed![p].gaveUp);
    if (again.length) {
      const tries = Math.max(...again.map((p) => v.failed![p].tries));
      const pause = RETRY_AFTER_MIN[Math.min(tries - 1, RETRY_AFTER_MIN.length - 1)] * 60_000;
      await enqueue("marketing", "video_publish", { videoUrl, only: again }, { runAfter: new Date(now.getTime() + pause), maxAttempts: 1 });
    }
    const tell = Object.keys(failed).filter((p) => v.failed![p].tries === 1 || v.failed![p].gaveUp);
    if (tell.length) await notify(failureText(v, tell)).catch(() => undefined);
  }
  return { done, posted: v.posted, ...(errors.length ? { failed } : {}) };
}

function failureText(v: Kept, platforms: string[]): string {
  const page = pageNameFor(v.business);
  const online = Object.entries(v.posted ?? {}).filter(([, u]) => u !== "queued").map(([p, u]) => `${NAME[p] ?? p}: ${u}`);
  const lines = platforms.map((p) => {
    const f = v.failed![p];
    const next = f.gaveUp ? `De Brain heeft het na ${f.tries} pogingen opgegeven en probeert niet meer vanzelf.` : "De Brain probeert het later vanzelf opnieuw.";
    const fix = isMetaPermissionError(f.error)
      ? ` Meta geeft de Brain geen toegang meer tot ${p === "instagram" ? "het Instagram-account" : "de pagina"} van ${page}: ${page} opnieuw koppelen (dashboard, Video's, knop "${page} opnieuw koppelen", en vink daar de Instagram-account aan). Na het koppelen gaat hij vanzelf alsnog online.`
      : "";
    return `• ${NAME[p] ?? p}: ${f.error}\n  ${next}${fix}`;
  });
  return `⚠️ Video "${v.title}" staat nog niet overal online.\n${lines.join("\n")}` +
    (online.length ? `\n\nWel online:\n${online.join("\n")}` : "") +
    `\n\nDashboard (Video's, Goedgekeurde video's): ${config.publicUrl.replace(/\/$/, "")}/`;
}

/** The dashboard button and admin endpoint (10 Dec): try one platform again for a video Jarne already approved. */
export async function retryPlatform(videoUrl: string, platform: string): Promise<string> {
  const list = (await getSetting<Kept[]>(APPROVED_KEY)) ?? [];
  const v = list.find((x) => x.videoUrl === videoUrl);
  if (!v) throw new Error("Deze video is niet goedgekeurd; alleen goedgekeurde video's gaan online.");
  if (!RETRYABLE.includes(platform) || !v.platforms.includes(platform)) throw new Error(`Dit platform is niet goedgekeurd voor deze video (wel: ${v.platforms.join(", ")}).`);
  if (v.posted?.[platform]) throw new Error(`Staat al online op ${NAME[platform]}: ${v.posted[platform]}`);
  if (config.dryRun) return "DRY_RUN: niets ingepland of geplaatst.";
  if (v.failed?.[platform]) v.failed[platform] = { ...v.failed[platform], tries: 0, gaveUp: false };
  await setSetting(APPROVED_KEY, list);
  await enqueue("marketing", "video_publish", { videoUrl, only: [platform] }, { maxAttempts: 1 });
  return `"${v.title}" gaat binnen een minuut opnieuw naar ${NAME[platform]}.`;
}

/** After a business links its Page again, what failed on Instagram or Facebook for it is tried again right away. */
export async function retryFailedAfterReconnect(business: string): Promise<number> {
  const norm = (b: string) => (b === "roadgem" ? "routify" : b);
  const list = (await getSetting<Kept[]>(APPROVED_KEY)) ?? [];
  let n = 0;
  for (const v of list) {
    if (norm(v.business) !== norm(business)) continue;
    const again = ["instagram", "facebook"].filter((p) => v.failed?.[p] && !v.posted?.[p]);
    if (!again.length) continue;
    for (const p of again) v.failed![p] = { ...v.failed![p], tries: 0, gaveUp: false };
    await enqueue("marketing", "video_publish", { videoUrl: v.videoUrl, only: again }, { maxAttempts: 1 });
    n++;
  }
  if (n) await setSetting(APPROVED_KEY, list);
  return n;
}
