// Clipping automation (Jarne, 6 Dec): campaigns from Content Rewards, each with its brief, its video types, hashtags and
// footage; the moments already used; and the clips posted on clipzss. Pure helpers here, the work in agents/clipping.ts.
import { getSetting, setSetting } from "../db.js";

export interface VideoType { name: string; lines: string[]; show: string }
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
  /** Files on Google Drive with the campaign's own footage. */
  footage: { id: string; name: string }[];
  /** Text every caption must carry (credits, required hashtags). */
  captionExtra?: string;
}
export interface PostedClip { campaignId: string; videoUrl: string; postedUrl: string | null; at: string; title: string; submittedAt?: string }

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
export function parseScenes(stderr: string): number[] {
  return [...stderr.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]));
}

export const overlaps = ([a, b]: [number, number], used: [number, number][]) => used.some(([c, d]) => a < d && c < b);

/** Windows made of whole shots, from min to max seconds (a long shot is trimmed to max), never on a used moment. */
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

export const postedToday = (posted: PostedClip[], now: Date) => posted.filter((p) => now.getTime() - Date.parse(p.at) < DAY).length;

/** Jarne's one message a day: every clip of the last 24 hours, with a button to the clip and one to submit it. */
export function digestMessage(posted: PostedClip[], campaigns: Campaign[], now: Date) {
  const recent = posted.filter((p) => p.postedUrl && now.getTime() - Date.parse(p.at) < DAY);
  if (!recent.length) return { text: "📤 clipzss: geen nieuwe clips in de laatste 24 uur.", buttons: [] as { text: string; url: string }[][] };
  const name = (id: string) => campaigns.find((c) => c.id === id)?.name ?? "campagne";
  const lines = recent.map((p, i) => `${i + 1}. ${name(p.campaignId)}: ${p.title}`);
  return {
    text: `📤 clipzss: ${recent.length} nieuwe clip${recent.length > 1 ? "s" : ""} om in te dienen. Per clip: tik "Indienen", dan Submit clip, en plak de link van de clip.\n\n${lines.join("\n")}`,
    buttons: recent.map((p, i) => [
      { text: `▶️ Clip ${i + 1}`, url: p.postedUrl! },
      { text: `📤 Indienen: ${name(p.campaignId)}`.slice(0, 60), url: campaigns.find((c) => c.id === p.campaignId)?.url ?? "https://contentrewards.com" },
    ]),
  };
}

/** Jarne, 7 Dec: the dashboard list for submitting on the PC: every clip that is online, newest first. */
export function submitList(posted: PostedClip[], campaigns: Campaign[]) {
  return posted.filter((p) => p.postedUrl).sort((a, b) => b.at.localeCompare(a.at)).map((p) => {
    const c = campaigns.find((x) => x.id === p.campaignId);
    return { videoUrl: p.videoUrl, postedUrl: p.postedUrl!, title: p.title, at: p.at, campaign: c?.name ?? "campagne",
      submitUrl: c?.url ?? "https://contentrewards.com", submittedAt: p.submittedAt ?? null };
  });
}

/** Tick a clip off as submitted (or undo it). */
export function markSubmitted(posted: PostedClip[], videoUrl: string, done: boolean, now = new Date()): PostedClip[] {
  return posted.map((p) => {
    if (p.videoUrl !== videoUrl) return p;
    const { submittedAt: _, ...rest } = p;
    return done ? { ...rest, submittedAt: now.toISOString() } : rest;
  });
}
