// Videos for the socials (Jarne, 27 and 29 Nov): every video goes to him on Telegram first, with the video itself,
// its sound, the caption and the platforms, and goes online only after his Approve. Never a silent video.
// After the Approve the Brain posts it itself at the next good time (lib/socialVideo.ts, 5 Dec); TikTok Jarne posts himself.
import { randomBytes } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, rename, rm, statfs, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { config } from "../config.js";
import { getSetting, updateSetting } from "../db.js";
import { registerApprovalExecutor, requestApproval } from "./approvals.js";
import { autonomy, isAuto } from "./autonomy.js";
import { nextFreeSlot } from "./postSlot.js";
import { enqueue } from "./tasks.js";

export const VIDEO_KIND = "video_post";
export const APPROVED_KEY = "video.approved";
const PLATFORM_NAME: Record<string, string> = { tiktok: "TikTok", youtube: "YouTube Shorts", instagram: "Instagram Reels", facebook: "Facebook" };

export interface VideoPost {
  agentId: string;
  business: string;
  title: string;
  videoUrl: string;
  caption: string;
  platforms: string[];
  /** The track or in-app sound; required. */
  sound: string;
  /** Post within minutes of the Approve instead of at the next free slot. */
  asap?: boolean;
}
export type ApprovedVideo = Omit<VideoPost, "agentId" | "asap"> & { approvedAt: string; plannedAt?: string; /** 14 Dec: the approved file before its sound was remastered. */ remasteredFrom?: string };

export async function requestVideoPost(v: VideoPost) {
  if (!v.sound?.trim()) throw new Error("Een video zonder geluid gaat nooit naar buiten: geef het geluid op.");
  if (!/^https:\/\//.test(v.videoUrl)) throw new Error("De video moet een https-adres hebben, zodat Telegram hem kan tonen.");
  const platforms = v.platforms.filter((p) => PLATFORM_NAME[p]);
  if (!platforms.length) throw new Error("Kies minstens één platform (tiktok, youtube, instagram of facebook).");
  // 12 Dec: when every platform the Brain posts to itself may go without Jarne (lib/autonomy.ts), the request waits
  // unseen until the hourly check (lib/autopost.ts) passes it, or shows it to him with the reasons it failed.
  const own = platforms.filter((p) => p !== "tiktok");
  const all = await autonomy();
  const quiet = own.length > 0 && (await Promise.all(own.map((p) => isAuto(v.business, p, all)))).every(Boolean);
  return requestApproval({
    quiet,
    agentId: v.agentId,
    kind: VIDEO_KIND,
    title: `Video voor ${platforms.map((p) => PLATFORM_NAME[p]).join(", ")}: ${v.title}`,
    details: `Geluid: ${v.sound.trim()}\nPlatforms: ${platforms.map((p) => PLATFORM_NAME[p]).join(", ")}\n\nCaption:\n${v.caption}`,
    payload: { business: v.business, title: v.title, videoUrl: v.videoUrl, caption: v.caption, platforms, sound: v.sound.trim(), asap: Boolean(v.asap), ...(quiet ? { quiet: true } : {}) },
  });
}

export async function approvedVideos(): Promise<ApprovedVideo[]> {
  return (await getSetting<ApprovedVideo[]>(APPROVED_KEY)) ?? [];
}

registerApprovalExecutor(VIDEO_KIND, async (p) => {
  if (config.dryRun) return "DRY_RUN: niets bewaard of geplaatst.";
  // 16 Dec: the slot is chosen with the list locked, so two approvals at once never take the same slot or lose each other.
  const planned: { at?: Date } = {};
  await updateSetting<ApprovedVideo[]>(APPROVED_KEY, (cur) => {
    const list = cur ?? [];
    if (list.some((v) => v.videoUrl === p.videoUrl)) return list;
    // 5 Dec: after the Approve the Brain posts it itself, at the next free slot (12:15 or 19:45 Prague, one post per slot),
    // or within minutes when the request asked for that.
    const taken = list.filter((v) => v.business === String(p.business) && v.plannedAt).map((v) => new Date(v.plannedAt!));
    const slot = p.asap ? new Date(Date.now() + 60_000) : nextFreeSlot(new Date(), taken);
    planned.at = slot;
    return [...list, {
      business: String(p.business), title: String(p.title), videoUrl: String(p.videoUrl), caption: String(p.caption),
      platforms: (p.platforms as string[]) ?? [], sound: String(p.sound), approvedAt: new Date().toISOString(), plannedAt: slot.toISOString(),
    }];
  });
  const at = planned.at;
  if (!at) return "Deze video was al goedgekeurd en ingepland.";
  await enqueue("marketing", "video_publish", { videoUrl: String(p.videoUrl) }, { runAfter: at, maxAttempts: 3 });
  const when = at.toLocaleString("nl-BE", { timeZone: "Europe/Prague", weekday: "short", hour: "2-digit", minute: "2-digit" });
  return `Goedgekeurd en ingepland: ${when} gaat hij online op de gekozen platformen (TikTok post je zelf).`;
});

/** Where finished videos live; served at /files/videos so Telegram (and later the platforms) can fetch them. */
export const videosDir = () => path.resolve(config.storageDir, "videos");
export const MAX_VIDEO_BYTES = 45 * 1024 * 1024; // Telegram fetches videos by URL up to 50 MB

/** Stores an uploaded mp4 under a random name and returns its public address. */
export async function saveVideo(buf: Buffer, o: { dir?: string; publicUrl?: string } = {}): Promise<{ name: string; url: string }> {
  if (buf.length < 12 || buf.subarray(4, 8).toString("latin1") !== "ftyp") throw new Error("Dat is geen mp4-video.");
  if (buf.length > MAX_VIDEO_BYTES) throw new Error("De video is groter dan 45 MB.");
  const dir = o.dir ?? videosDir();
  await mkdir(dir, { recursive: true });
  const name = `${randomBytes(8).toString("hex")}.mp4`;
  await writeFile(path.join(dir, name), buf);
  return { name, url: `${(o.publicUrl ?? config.publicUrl).replace(/\/$/, "")}/files/videos/${name}` };
}

/** A long film for YouTube (31 Dec: 22 minutes). Never for Telegram or Instagram, which stop far lower. */
export const MAX_FILM_BYTES = 700 * 1024 * 1024;

/** Stores a film that comes in as a stream, straight to disk. A broken or wrong file leaves nothing behind. */
export async function saveFilm(body: Readable, o: { dir?: string; publicUrl?: string; max?: number; free?: () => Promise<number> } = {}): Promise<{ name: string; url: string; bytes: number }> {
  const dir = o.dir ?? videosDir(), max = o.max ?? MAX_FILM_BYTES;
  await mkdir(dir, { recursive: true });
  const free = await (o.free ?? (async () => { const s = await statfs(dir); return s.bavail * s.bsize; }))();
  if (free < 2 * max) throw new Error(`Te weinig vrije ruimte op de opslag (${Math.round(free / 1e6)} MB).`);
  const name = `${randomBytes(8).toString("hex")}.mp4`, tmp = path.join(dir, `${name}.part`);
  let bytes = 0, head = Buffer.alloc(0);
  try {
    await pipeline(body, async function* (src) {
      for await (const c of src as AsyncIterable<Buffer>) {
        bytes += c.length;
        if (bytes > max) throw new Error(`De film is groter dan ${Math.round(max / 1024 / 1024)} MB.`);
        if (head.length < 12) head = Buffer.concat([head, c]).subarray(0, 12);
        yield c;
      }
    }, createWriteStream(tmp));
    if (head.length < 12 || head.subarray(4, 8).toString("latin1") !== "ftyp") throw new Error("Dat is geen mp4-video.");
    await rename(tmp, path.join(dir, name));
  } catch (err) {
    await rm(tmp, { force: true });
    throw err;
  }
  return { name, bytes, url: `${(o.publicUrl ?? config.publicUrl).replace(/\/$/, "")}/files/videos/${name}` };
}

/** Stores an uploaded JPEG or PNG thumbnail next to the videos and returns its public address. */
export async function saveThumb(buf: Buffer, o: { dir?: string; publicUrl?: string } = {}): Promise<{ name: string; url: string }> {
  const jpg = buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const png = buf.length > 8 && buf.subarray(1, 4).toString("latin1") === "PNG";
  if (!jpg && !png) throw new Error("Dat is geen JPEG of PNG.");
  if (buf.length > 2 * 1024 * 1024) throw new Error("De thumbnail is groter dan 2 MB (YouTube's grens).");
  const dir = o.dir ?? videosDir();
  await mkdir(dir, { recursive: true });
  const name = `${randomBytes(8).toString("hex")}.${jpg ? "jpg" : "png"}`;
  await writeFile(path.join(dir, name), buf);
  return { name, url: `${(o.publicUrl ?? config.publicUrl).replace(/\/$/, "")}/files/videos/${name}` };
}

/** Stores a video's captions (.srt) next to the videos. */
export async function saveCaptions(srt: string, o: { dir?: string; publicUrl?: string } = {}): Promise<{ name: string; url: string }> {
  if (!/^\uFEFF?1\r?\n\d{2}:\d{2}:\d{2},\d{3} --> /.test(srt)) throw new Error("Dat is geen .srt-ondertitelbestand.");
  if (srt.length > 1024 * 1024) throw new Error("Het ondertitelbestand is groter dan 1 MB.");
  const dir = o.dir ?? videosDir();
  await mkdir(dir, { recursive: true });
  const name = `${randomBytes(8).toString("hex")}.srt`;
  await writeFile(path.join(dir, name), srt, "utf8");
  return { name, url: `${(o.publicUrl ?? config.publicUrl).replace(/\/$/, "")}/files/videos/${name}` };
}

// Jarne, 30 Nov: every video made so far is kept here, good or not, so posting can start once the accounts exist.
// Keeping asks nothing; posting one still goes through requestVideoPost and his Approve.
const LIBRARY_KEY = "video.library";
export interface KeptVideo { business: string; title: string; videoUrl: string; note?: string; savedAt: string; /** Where it went online (YouTube, TikTok, Instagram). */ postedUrl?: string;
  /** When it was marked as online (12 Dec, for the daily overview). */ postedAt?: string;
  /** Everything for the upload (Jarne, 1 Dec): the thumbnail and the YouTube title, description and tags to copy. */
  thumbUrl?: string; ytTitle?: string; ytDescription?: string; ytTags?: string;
  /** Captions (.srt) from the script, sent to YouTube with the upload (2 Dec). */
  captionsUrl?: string;
  /** When the file was last swapped for a remade one (replaceVideoFile, 12 Dec). */
  replacedAt?: string;
  /** The file it replaced, when that was a sound-only remaster of an approved video (remasterLibraryFile, 14 Dec). */
  replacedFrom?: string;
  /** 21 Dec (RoamGem mix v4): a separate file for Instagram and Facebook (version B: no voice, big captions + music) with
   *  its caption and sound. videoUrl (version A) goes to YouTube; the autopost sends this one to Instagram + Facebook. */
  social?: SocialVersion }
export interface SocialVersion { videoUrl: string; caption: string; sound: string }

export async function videoLibrary(): Promise<KeptVideo[]> {
  return (await getSetting<KeptVideo[]>(LIBRARY_KEY)) ?? [];
}

/** 13 Dec: the note is the video check's source of facts (calculations, sources), so it is kept whole up to this. */
export const NOTE_MAX = 8000;

export async function keepVideo(v: Omit<KeptVideo, "savedAt">): Promise<KeptVideo[]> {
  if (!/^https:\/\/[^/]+\/files\/videos\/[\w-]+\.mp4$/.test(v.videoUrl)) throw new Error("Bewaar alleen video's die op onze eigen opslag staan (/files/videos/…).");
  return updateSetting<KeptVideo[]>(LIBRARY_KEY, (cur) => {
    const list = cur ?? [];
    if (list.some((k) => k.videoUrl === v.videoUrl)) return list;
    return [{ ...v, title: v.title.slice(0, 120), note: v.note?.slice(0, NOTE_MAX), savedAt: new Date().toISOString() }, ...list];
  });
}

/** 16 Dec: one library entry changed with the list locked; `fn` returns false when it changed nothing. */
async function updateKept(videoUrl: string, fn: (v: KeptVideo, list: KeptVideo[]) => boolean): Promise<boolean> {
  let changed = false;
  await updateSetting<KeptVideo[]>(LIBRARY_KEY, (cur) => {
    const list = cur ?? [];
    const v = list.find((k) => k.videoUrl === videoUrl);
    changed = Boolean(v && fn(v, list));
    return list;
  });
  return changed;
}

const POSTED = /^https:\/\/(www\.)?(youtube\.com|youtu\.be|tiktok\.com|instagram\.com)\/[\w\-./?=&]+$/;

/** Records where a kept video went online, so the library shows what is posted and what is still waiting. */
export async function markPosted(videoUrl: string, postedUrl: string): Promise<boolean> {
  if (!POSTED.test(postedUrl)) throw new Error("Alleen een link naar YouTube, TikTok of Instagram.");
  return updateKept(videoUrl, (v) => {
    v.postedUrl = postedUrl;
    v.postedAt ??= new Date().toISOString();
    return true;
  });
}

/** Sets the thumbnail and the YouTube text of a kept video; only fields given change. */
export async function setUploadKit(videoUrl: string, kit: { thumbUrl?: string; ytTitle?: string; ytDescription?: string; ytTags?: string; captionsUrl?: string; note?: string; social?: SocialVersion }): Promise<boolean> {
  if (kit.social) {
    if (!/^https:\/\/[^/]+\/files\/videos\/[\w-]+\.mp4$/.test(kit.social.videoUrl ?? "")) throw new Error("De Instagram/Facebook-versie moet op onze eigen opslag staan (/files/videos/…mp4).");
    if (kit.social.videoUrl === videoUrl) throw new Error("De Instagram/Facebook-versie is een ander bestand dan de YouTube-versie.");
    if (!kit.social.caption?.trim()) throw new Error("De Instagram/Facebook-versie heeft een caption nodig.");
    if (!kit.social.sound?.trim()) throw new Error("Een video zonder geluid gaat nooit naar buiten: geef het geluid van de Instagram/Facebook-versie op.");
  }
  if (kit.captionsUrl && !/^https:\/\/[^/]+\/files\/videos\/[\w-]+\.srt$/.test(kit.captionsUrl)) throw new Error("De ondertitels moeten op onze eigen opslag staan (/files/videos/…srt).");
  if (kit.thumbUrl && !/^https:\/\/[^/]+\/files\/videos\/[\w-]+\.(jpg|png)$/.test(kit.thumbUrl)) throw new Error("De thumbnail moet op onze eigen opslag staan (/files/videos/…jpg of png).");
  return updateKept(videoUrl, (v) => {
    if (kit.thumbUrl) v.thumbUrl = kit.thumbUrl;
    if (kit.captionsUrl) v.captionsUrl = kit.captionsUrl;
    if (kit.ytTitle != null) v.ytTitle = kit.ytTitle.slice(0, 100);
    if (kit.ytDescription != null) v.ytDescription = kit.ytDescription.slice(0, 5000);
    if (kit.ytTags != null) v.ytTags = (Array.isArray(kit.ytTags) ? kit.ytTags.map((t) => String(t).trim()).join(", ") : String(kit.ytTags)).slice(0, 500);  // a list from a script is fine too
    if (kit.note != null) v.note = kit.note.slice(0, NOTE_MAX);
    if (kit.social) v.social = { videoUrl: kit.social.videoUrl, caption: kit.social.caption.slice(0, 2200), sound: kit.social.sound.trim() };
    return true;
  });
}

/**
 * 12 Dec (What If sound fix): a remade file takes the place of the old one in the library. Title, note, savedAt and the
 * whole upload kit (thumbnail, captions, YouTube text) stay; only videoUrl changes. Not for a video already online or
 * already approved for the socials: Jarne approved the old file, so that one goes to him again instead.
 */
export async function replaceVideoFile(videoUrl: string, newVideoUrl: string): Promise<boolean> {
  if (!/^https:\/\/[^/]+\/files\/videos\/[\w-]+\.mp4$/.test(newVideoUrl)) throw new Error("De nieuwe video moet op onze eigen opslag staan (/files/videos/…mp4).");
  if (newVideoUrl === videoUrl) return (await videoLibrary()).some((k) => k.videoUrl === videoUrl);
  const approved = (await approvedVideos()).some((a) => a.videoUrl === videoUrl);
  return updateKept(videoUrl, (v, list) => {
    if (v.postedUrl) throw new Error(`Deze video staat al online (${v.postedUrl}); een nieuwe versie bewaar je als nieuwe video.`);
    if (list.some((k) => k.videoUrl === newVideoUrl)) throw new Error("De nieuwe video staat al in de bibliotheek.");
    if (approved) throw new Error("Deze video is al goedgekeurd om te posten; vraag de nieuwe versie opnieuw goed te keuren.");
    v.videoUrl = newVideoUrl;
    v.replacedAt = new Date().toISOString();
    return true;
  });
}

/** Takes a video off the list (Jarne, 1 Dec: old versions). The file itself stays on the server. */
export async function dropVideo(videoUrl: string): Promise<boolean> {
  let dropped = false;
  await updateSetting<KeptVideo[]>(LIBRARY_KEY, (cur) => {
    const list = cur ?? [];
    const next = list.filter((v) => v.videoUrl !== videoUrl);
    dropped = next.length !== list.length;
    return next;
  });
  return dropped;
}
