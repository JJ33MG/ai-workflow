// Clipping automation (Jarne, 6 Dec): campaigns from Content Rewards, each with its brief, its video types, hashtags and
// footage; the moments already used; and the clips posted on clipzss. Pure helpers here, the work in agents/clipping.ts.
import { getSetting, setSetting } from "../db.js";

export interface VideoType { name: string; lines: string[]; show: string }
/** One footage source. Drive by default; with `url` a Twitch VOD, of which only `from`-`to` (seconds) is used.
 *  `hashtags` replaces the campaign's for clips from this source (Reach: tag the streamer who is in the clip). */
export interface Footage { id: string; name: string; url?: string; from?: number; to?: number; hashtags?: string[] }

export interface Campaign {
  id: string; name: string;
  /** The campaign page: where Jarne submits a clip. */
  url: string;
  active: boolean;
  /** gameplay/trailer footage (pick by picture) or talk (podcast: pick by what is said). */
  kind: "gameplay" | "talk";
  minSec: number; maxSec: number;
  /** The rules in a few lines, shown to Claude when it picks a moment and writes the text. */
  brief: string;
  types: VideoType[];
  hashtags: string[];
  /** Files on Google Drive with the campaign's own footage, or (streamer campaigns) one stretch of a Twitch VOD. */
  footage: Footage[];
  /** Text every caption must carry (credits, required hashtags). */
  captionExtra?: string;
  /** Text that must open the caption, on its own first line (Foltyn: "tag him on the first line"). */
  captionPrefix?: string;
}
/** platform (9 Dec): a clip is made for one place. YouTube clips upload private at once; Instagram clips wait on our storage
 *  until Jarne taps Publish, because a Reel is live the moment it is posted. `caption` is the Instagram text. */
export interface PostedClip { campaignId: string; videoUrl: string; postedUrl: string | null; at: string; title: string; submittedAt?: string; liveAt?: string; platform?: "youtube" | "instagram"; caption?: string }
export const platformOf = (p: Pick<PostedClip, "platform">) => p.platform ?? "youtube";

const CAMPAIGNS = "clipping.campaigns";
const USED = "clipping.used";
const POSTED = "clipping.posted";
export const loadCampaigns = async () => (await getSetting<Campaign[]>(CAMPAIGNS)) ?? [];
export const saveCampaigns = (c: Campaign[]) => setSetting(CAMPAIGNS, c);
export const loadUsed = async () => (await getSetting<Record<string, [number, number][]>>(USED)) ?? {};
export const saveUsed = (u: Record<string, [number, number][]>) => setSetting(USED, u);
export const loadPosted = async () => (await getSetting<PostedClip[]>(POSTED)) ?? [];
export const savePosted = (p: PostedClip[]) => setSetting(POSTED, p.slice(-2000));

/** Scene cut times from ffmpeg `select='gt(scene,x)',showinfo` output. */
/** The file a campaign's footage is kept under on the server. */
export const footageName = (f: Footage) => `cr-${f.id.replace(/[^\w-]/g, "_")}${/\.[A-Za-z0-9]+$/.exec(f.name)?.[0] ?? ".mp4"}`;

/** Drive footage of active campaigns not on disk yet: fetched by day, when Drive's download quota is free (10 Dec). */
export function missingFootage(campaigns: Pick<Campaign, "active" | "footage">[], onDisk: (name: string) => boolean): Footage[] {
  return campaigns.filter((c) => c.active).flatMap((c) => c.footage).filter((f) => !f.url && !onDisk(footageName(f)));
}

export function parseScenes(stderr: string): number[] {
  return [...stderr.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]));
}

export const overlaps = ([a, b]: [number, number], used: [number, number][]) => used.some(([c, d]) => a < d && c < b);

/** Windows made of whole shots, from min to max seconds (a long shot is trimmed to max), never on a used moment. */
/** Clip length per campaign: short (8-14 s) by default, but never under a campaign's minimum (Marvel MCOC: 30 s on Shorts) nor over its maximum. */
/** The post's description: [required first line], the caption, then the campaign's extra text and the hashtags. */
export function clipDescription(caption: string, c: Pick<Campaign, "captionExtra" | "captionPrefix">, hashtags: string[]): string {
  return `${c.captionPrefix ? `${c.captionPrefix}\n` : ""}${caption}\n\n${c.captionExtra ? `${c.captionExtra}\n` : ""}${hashtags.join(" ")}`;
}

export function clipLength(c: Pick<Campaign, "minSec" | "maxSec">): { min: number; max: number } {
  const min = Math.max(8, c.minSec);
  return { min, max: Math.min(c.maxSec, min > 14 ? min + 8 : 14) };
}

export function candidateWindows(cuts: number[], duration: number, used: [number, number][], len: { min: number; max: number; skipStart?: number }): [number, number][] {
  const first = len.skipStart ?? 0;
  const pts = [...new Set([first, ...cuts.filter((c) => c > first && c < duration)])].sort((x, y) => x - y);
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const start = pts[i];
    let end: number | null = null;
    for (let j = i + 1; j <= pts.length; j++) {
      const e = j < pts.length ? pts[j] : duration;
      if (e - start >= len.min) { end = Math.min(e, start + len.max); break; }
    }
    if (end == null) continue;
    const w: [number, number] = [Math.round(start * 100) / 100, Math.round(end * 100) / 100];
    if (!overlaps(w, used)) out.push(w);
  }
  return out;
}

const DAY = 24 * 3600_000;
/** The active campaign with footage that had the fewest clips in the last 24 hours. */
export function pickCampaign(list: Campaign[], posted: PostedClip[], now: Date): Campaign | null {
  const ok = list.filter((c) => c.active && c.footage.length > 0);
  if (!ok.length) return null;
  const recent = posted.filter((p) => now.getTime() - Date.parse(p.at) < DAY);
  const count = (c: Campaign) => recent.filter((p) => p.campaignId === c.id).length;
  return ok.reduce((best, c) => (count(c) < count(best) ? c : best));
}

export const postedToday = (posted: PostedClip[], now: Date, platform: "youtube" | "instagram" = "youtube") =>
  posted.filter((p) => platformOf(p) === platform && now.getTime() - Date.parse(p.at) < DAY).length;

/** 09:00: one message: how many clips wait to be published and submitted, with a button to the dashboard page.
 * Content Rewards takes a clip only within 30 minutes of going live, so they wait private until Jarne publishes them. */
export function digestMessage(posted: PostedClip[], campaigns: Campaign[], now: Date, dashboardUrl: string) {
  const ready = submitList(posted, campaigns, now).filter((r) => r.state === "ready").length;
  if (!ready) return { text: "📤 clipzss: geen clips klaar om in te dienen.", buttons: [] as { text: string; url: string }[][] };
  return {
    text: `📤 clipzss: ${ready} clip${ready > 1 ? "s" : ""} klaar (nog privé). Op de pc: open "Clips indienen", klik op Alles publiceren en dien ze meteen in: Content Rewards neemt een clip alleen binnen 30 minuten na publiceren. Nu is het middag in de VS: de kijkers die betalen.`,
    buttons: [[{ text: "🖥️ Open Clips indienen", url: dashboardUrl }]],
  };
}

// Clips posted before this moment went up public at once; their 30 minutes are long over.
const PRIVATE_SINCE = Date.parse("2026-12-07T21:00:00Z");
const WINDOW = 30 * 60_000;

/** Jarne, 7 Dec: the dashboard list for submitting on the PC: every uploaded clip with its state. ready: still private,
 * click Publish; live: public, submit within minutesLeft; late: the 30 minutes are over. Live first, then ready, newest first. */
export function submitList(posted: PostedClip[], campaigns: Campaign[], now = new Date()) {
  const order = { live: 0, ready: 1, late: 2 } as const;
  return posted.filter((p) => p.postedUrl || platformOf(p) === "instagram").map((p) => {
    const c = campaigns.find((x) => x.id === p.campaignId);
    const live = p.liveAt ? Date.parse(p.liveAt) : Date.parse(p.at) < PRIVATE_SINCE ? Date.parse(p.at) : null;
    const left = live == null ? null : Math.max(0, Math.ceil((live + WINDOW - now.getTime()) / 60_000));
    const state: keyof typeof order = live == null ? "ready" : left! > 0 ? "live" : "late";
    return { videoUrl: p.videoUrl, postedUrl: p.postedUrl, platform: platformOf(p), caption: p.caption ?? null, title: p.title, at: p.at, campaign: c?.name ?? "campagne",
      submitUrl: c?.url ?? "https://contentrewards.com", submittedAt: p.submittedAt ?? null, state, minutesLeft: left };
  }).sort((a, b) => order[a.state] - order[b.state] || b.at.localeCompare(a.at));
}

/** Jarne clicked Publish: the clip is public now and its 30 minutes start. */
export function markLive(posted: PostedClip[], videoUrl: string, now = new Date()): PostedClip[] {
  return posted.map((p) => (p.videoUrl === videoUrl ? { ...p, liveAt: now.toISOString() } : p));
}

/** Tick a clip off as submitted (or undo it). */
export function markSubmitted(posted: PostedClip[], videoUrl: string, done: boolean, now = new Date()): PostedClip[] {
  return posted.map((p) => {
    if (p.videoUrl !== videoUrl) return p;
    const { submittedAt: _, ...rest } = p;
    return done ? { ...rest, submittedAt: now.toISOString() } : rest;
  });
}

// ---------- Talk clips (Jarne, 8 Dec): podcasts and interviews ----------
export interface Segment { start: number; end: number; text: string }
export interface TalkWindow { start: number; end: number; text: string }

/** Windows of whole spoken segments between min and max seconds that touch no used range; the text is what is said. */
export function talkWindows(segs: Segment[], used: [number, number][], { min, max }: { min: number; max: number }): TalkWindow[] {
  const out: TalkWindow[] = [];
  for (let i = 0; i < segs.length; i++) {
    for (let j = i; j < segs.length; j++) {
      const len = segs[j].end - segs[i].start;
      if (len > max) break;
      if (len < min) continue;
      if (overlaps([segs[i].start, segs[j].end], used)) break;
      out.push({ start: segs[i].start, end: segs[j].end, text: segs.slice(i, j + 1).map((s) => s.text.trim()).join(" ") });
      break;  // the shortest fitting window from each start is enough
    }
  }
  return out;
}

const ts = (s: number) => {
  const ms = Math.round(Math.max(0, s) * 1000);
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

/** The captions of a window as .srt, timed from the window's start. */
export function srtFor(segs: Segment[], win: { start: number; end: number }): string {
  return segs.filter((s) => s.end > win.start && s.start < win.end)
    .map((s, i) => `${i + 1}\n${ts(s.start - win.start)} --> ${ts(Math.min(s.end, win.end) - win.start)}\n${s.text.trim()}\n`)
    .join("\n");
}
