// Clipping automation (Jarne, 6 Dec): campaigns from Content Rewards, each with its brief, its video types, hashtags and
// footage; the moments already used; and the clips posted on clipzss. Pure helpers here, the work in agents/clipping.ts.
import { getSetting, setSetting, updateSetting } from "../db.js";
import { allowedSource, videoSource } from "./clipSource.js";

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
  /** 15 Dec (Dune): the extra text per platform, when the client's tag differs (@duneawakening on Instagram, @Funcom on YouTube). */
  platformExtra?: Partial<Record<"youtube" | "instagram", string>>;
  /** Hashtags that only count between two Prague days, inclusive (Dune: #DunePartThree from 16 to 31 Dec). */
  datedHashtags?: { from: string; to?: string; tags: string[] }[];
  /** The last day (Prague, YYYY-MM-DD) clips are made for it. */
  until?: string;
  /** Words that may never be in the on-screen text, title or caption (Dune: "free to play"); matched case-insensitively. */
  forbidden?: string[];
  /** The whole post text, word for word, per platform (SEGA: "Copy this caption exactly"); nothing is added to it. */
  captionExact?: Partial<Record<"youtube" | "instagram", string>>;
  /** The on-screen text must be one of the types' lines (SEGA: a required line from their list). */
  fixedLines?: boolean;
  /** A logo every clip must carry (Plotsy, SEGA): a Drive file id or a Drive/Dropbox link to a PNG, placed top right. */
  logo?: Footage;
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
export const updateCampaigns = (fn: (c: Campaign[]) => Campaign[]) => updateSetting<Campaign[]>(CAMPAIGNS, (cur) => fn(cur ?? []));
export const loadUsed = async () => (await getSetting<Record<string, [number, number][]>>(USED)) ?? {};
export const saveUsed = (u: Record<string, [number, number][]>) => setSetting(USED, u);
export const loadPosted = async () => (await getSetting<PostedClip[]>(POSTED)) ?? [];
export const savePosted = (p: PostedClip[]) => setSetting(POSTED, p.slice(-2000));
// 16 Dec: the night's clip maker and the Clips indienen routes write this list at the same time; change it with the row
// locked (updatePosted) instead of loading it, working for minutes and saving the old copy back.
export const updatePosted = (fn: (p: PostedClip[]) => PostedClip[]) => updateSetting<PostedClip[]>(POSTED, (cur) => fn(cur ?? []).slice(-2000));
/** One new clip at the end, unless that video is already on the list. */
export const appendPosted = (clip: PostedClip) => updatePosted((p) => (p.some((x) => x.videoUrl === clip.videoUrl) ? p : [...p, clip]));
/** Moments now used in one footage file, added to what is stored. */
export const addUsed = (footageId: string, wins: [number, number][]) =>
  updateSetting<Record<string, [number, number][]>>(USED, (cur) => ({ ...(cur ?? {}), [footageId]: [...(cur?.[footageId] ?? []), ...wins] }));

/** Scene cut times from ffmpeg `select='gt(scene,x)',showinfo` output. */
/** The file a campaign's footage is kept under on the server. */
export const footageName = (f: Footage) => `cr-${f.id.replace(/[^\w-]/g, "_")}${/\.[A-Za-z0-9]+$/.exec(f.name)?.[0] ?? ".mp4"}`;

/** Drive footage of active campaigns not on disk yet: fetched by day, when Drive's download quota is free (10 Dec). */
export function missingFootage(campaigns: Pick<Campaign, "active" | "footage">[], onDisk: (name: string) => boolean): Footage[] {
  return campaigns.filter((c) => c.active).flatMap((c) => c.footage).filter((f) => footageDownload(f) && !onDisk(footageName(f)));
}

/** Where a footage file is downloaded from: a Dropbox (or Drive) link as given, a Drive file by its id; null for a stream. */
export function footageDownload(f: Footage): string | null {
  if (!f.url) return `https://drive.google.com/file/d/${f.id}/view`;
  return !videoSource(f.url) && allowedSource(f.url) ? f.url : null;
}

const pragueDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague" }).format(d);

/** The hashtags of a clip: the source's own (or the campaign's), plus the campaign's dated ones that count today. */
export function campaignHashtags(c: Pick<Campaign, "hashtags" | "datedHashtags">, f: Footage, now = new Date()): string[] {
  const day = pragueDay(now);
  const dated = (c.datedHashtags ?? []).filter((d) => d.from <= day && (!d.to || day <= d.to)).flatMap((d) => d.tags);
  return [...new Set([...(f.hashtags ?? c.hashtags), ...dated])];
}

/** (22 Dec) Every text the brand requires word for word in a caption (opening, extra text, per-platform extra, exact
 *  caption), e.g. Dune's "Now up to 50% off. Blood and Ice expansion free.": the reel check must never judge it. */
export function requiredCaptionTexts(c: Pick<Campaign, "captionPrefix" | "captionExtra" | "platformExtra" | "captionExact">): string[] {
  const all = [c.captionPrefix, c.captionExtra, ...Object.values(c.platformExtra ?? {}), ...Object.values(c.captionExact ?? {})];
  return [...new Set(all.map((t) => t?.trim() ?? "").filter(Boolean))];
}

/** The first forbidden word found in the texts, or null. */
export function forbiddenIn(texts: string[], c: Pick<Campaign, "forbidden">): string | null {
  const all = texts.join("\n").toLowerCase();
  return (c.forbidden ?? []).find((w) => all.includes(w.toLowerCase())) ?? null;
}

export function parseScenes(stderr: string): number[] {
  return [...stderr.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]));
}

export const overlaps = ([a, b]: [number, number], used: [number, number][]) => used.some(([c, d]) => a < d && c < b);

/** Windows made of whole shots, from min to max seconds (a long shot is trimmed to max), never on a used moment. */
/** Clip length per campaign: short (8-14 s) by default, but never under a campaign's minimum (Marvel MCOC: 30 s on Shorts) nor over its maximum. */
/** The post's description: [required first line], the caption, then the campaign's extra text and the hashtags. */
export function clipDescription(caption: string, c: Pick<Campaign, "captionExtra" | "captionPrefix" | "platformExtra" | "captionExact">, hashtags: string[], platform?: "youtube" | "instagram"): string {
  const exact = platform ? c.captionExact?.[platform] : undefined;
  if (exact) return exact;
  const extra = (platform && c.platformExtra?.[platform]) || c.captionExtra;
  // The campaign's hashtags are the only ones: a hashtag in the written caption would come before a required #Ad.
  const text = caption.replace(/(^|\s)#[\p{L}\p{N}_]+/gu, "").replace(/[ \t]+/g, " ").trim();
  // FTC disclosure (Plotsy, Spyro): #Ad on its own line, the first hashtag after the caption text.
  const tags = /^#(ad|advertisement|sponsored)$/i.test(hashtags[0] ?? "") && hashtags.length > 1 ? `${hashtags[0]}\n${hashtags.slice(1).join(" ")}` : hashtags.join(" ");
  return `${c.captionPrefix ? `${c.captionPrefix}\n` : ""}${text}\n\n${extra ? `${extra}\n` : ""}${tags}`;
}

/** The on-screen text: as written, or (fixedLines) one of the campaign's own lines, else the chosen type's first line. */
export function onScreenLines(lines: string[], type: string, c: Pick<Campaign, "types" | "fixedLines">): string[] {
  if (!c.fixedLines || !c.types.length) return lines;
  const all = c.types.flatMap((t) => t.lines);
  const norm = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const joined = norm(lines.join(" "));
  const hit = all.find((l) => norm(l) === joined);
  return [hit ?? (c.types.find((t) => t.name === type) ?? c.types[0]).lines[0]];
}

/** The picture layouts. `classic` is the picture until 17 Dec (footage fitted to the width, 1080x608 in the middle,
 *  small captions in libass's 384x288 units). `big` (17 Dec, werklijst "betere layout"): the footage as a zoomed centre
 *  crop 960 px tall (half the frame; a 16:9 source keeps its middle ~63%), right under the hook text and ending at 1520,
 *  above the bottom UI band; captions in pixel units, 84 px bold white with a 7 px black outline (was ~73 px with ~13 px), their bottom at 1220
 *  (Google's Shorts safe zone: nothing below 1248, nothing in the right 192 px; Reels are looser), cut into pieces of at
 *  most 5 words. Set CLIP_LAYOUT back to "classic" to restore the old picture. */
export const CLIP_LAYOUTS = {
  classic: { fgHeight: 0, fgTop: -1, textBottom: 640, captionWords: 0,
    caption: "FontName=Noto Sans,Bold=1,FontSize=11,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=2,Shadow=0,Alignment=2,MarginV=70" },
  big: { fgHeight: 960, fgTop: 560, textBottom: 540, captionWords: 5,
    caption: "PlayResX=1080,PlayResY=1920,FontName=Noto Sans,Bold=1,FontSize=84,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BackColour=&H80000000,BorderStyle=1,Outline=7,Shadow=2,Alignment=2,MarginL=200,MarginR=200,MarginV=700" },
} as const;
export type ClipLayout = keyof typeof CLIP_LAYOUTS;
export const CLIP_LAYOUT: ClipLayout = "big";

/** The libass style of the burned-in captions. */
export const captionStyle = (layout: ClipLayout = CLIP_LAYOUT) => CLIP_LAYOUTS[layout].caption;

/** The ffmpeg picture: blurred zoomed footage behind, the footage in the middle, the text layer (input 1), optionally the
 *  spoken words burned in and the campaign's logo (input 2) top right. */
export function clipFilter({ srt, logo, layout = CLIP_LAYOUT }: { srt?: string; logo?: boolean; layout?: ClipLayout }): string {
  const L = CLIP_LAYOUTS[layout];
  const caps = srt ? `,subtitles=filename='${srt}':force_style='${L.caption}'` : "";
  const fg = L.fgHeight ? `[b]scale=-2:${L.fgHeight},crop=1080:${L.fgHeight}[fg]` : "[b]scale=1080:-2[fg]";
  const at = L.fgTop >= 0 ? `0:${L.fgTop}` : "0:(H-h)/2";
  const base = "[0:v]fps=30,split[a][b];[a]scale=-2:1920,crop=1080:1920,boxblur=28:2,eq=brightness=-0.12:saturation=0.9[bg];"
    + `${fg};[bg][fg]overlay=${at}[v1];[v1][1:v]overlay=0:0${caps}`;
  return logo ? `${base}[v2];[2:v]scale=300:-1[logo];[v2][logo]overlay=W-w-50:120,format=yuv420p[v]` : `${base},format=yuv420p[v]`;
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
  const day = pragueDay(now);
  const ok = list.filter((c) => c.active && c.footage.length > 0 && (!c.until || day <= c.until));
  if (!ok.length) return null;
  const recent = posted.filter((p) => now.getTime() - Date.parse(p.at) < DAY);
  const count = (c: Campaign) => recent.filter((p) => p.campaignId === c.id).length;
  return ok.reduce((best, c) => (count(c) < count(best) ? c : best));
}

export const postedToday = (posted: PostedClip[], now: Date, platform: "youtube" | "instagram" = "youtube") =>
  posted.filter((p) => platformOf(p) === platform && now.getTime() - Date.parse(p.at) < DAY).length;

// Clips posted before this moment went up public at once; their 30 minutes are long over.
export const PRIVATE_SINCE = Date.parse("2026-12-07T21:00:00Z");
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

/** The captions of a window as .srt, timed from the window's start. With maxWords, a long segment is cut into pieces
 *  of at most that many words, each shown for its share of the segment's time (17 Dec: short captions read on a phone). */
export function srtFor(segs: Segment[], win: { start: number; end: number }, maxWords = 0): string {
  const pieces = segs.filter((s) => s.end > win.start && s.start < win.end).flatMap((s) => {
    const words = s.text.trim().split(/\s+/).filter(Boolean);
    if (!maxWords || words.length <= maxWords) return [{ start: s.start, end: s.end, text: s.text.trim() }];
    const n = Math.ceil(words.length / maxWords), per = Math.ceil(words.length / n), step = (s.end - s.start) / words.length;
    return Array.from({ length: n }, (_, i) => {
      const a = i * per, b = Math.min(words.length, a + per);
      return { start: s.start + a * step, end: s.start + b * step, text: words.slice(a, b).join(" ") };
    });
  }).filter((p) => p.end > win.start && p.start < win.end);
  return pieces
    .map((p, i) => `${i + 1}\n${ts(Math.max(p.start, win.start) - win.start)} --> ${ts(Math.min(p.end, win.end) - win.start)}\n${p.text}\n`)
    .join("\n");
}

// ------------------------------------------------------------------ Jarne's to-do (also on "Mijn to-do")
export const BUSINESS_ID = "clipping";
export interface TodoItem { id: string; title: string; detail?: string; section?: string; doc?: string; link?: string; priority?: "dringend" | "deze-week" | "later"; impact?: number }

/**
 * 22 Dec: the material of the current Content Rewards campaigns is used up, so clipzss makes no new clips. Derived: open
 * while no campaign is active (switched on and not past its last day) or no clip was made for 48 hours; it disappears
 * once Jarne chose new campaigns and clips come again.
 */
export function clippingTodo(campaigns: Pick<Campaign, "active" | "until" | "name">[], posted: Pick<PostedClip, "at">[], now = new Date()): TodoItem[] {
  const today = pragueDay(now);
  const active = campaigns.filter((c) => c.active && (!c.until || c.until >= today));
  const last = posted.reduce((m, p) => Math.max(m, Date.parse(p.at) || 0), 0);
  const stale = !last || now.getTime() - last > 48 * 3600_000;
  if (active.length && !stale) return [];
  return [{
    id: "clip-new-campaigns",
    title: "clipzss: nieuwe Content Rewards-campagnes kiezen (het materiaal van de huidige is op; 10 min)",
    detail: `${active.length} campagne(s) actief; ${last ? `laatste clip op ${new Date(last).toISOString().slice(0, 10)}` : "nog geen clip"}. ` +
      "Kies op Content Rewards 2 à 3 campagnes die YouTube of Instagram toelaten en hun eigen materiaal geven, join ze en stuur Claude de links; Claude zet de regels erin. " +
      "Verdwijnt vanzelf zodra er weer clips gemaakt worden.",
    link: "https://contentrewards.com/c/discover",
    section: "clips",
    priority: "deze-week",
    impact: 1,
  }];
}

export async function jarneTodo(now = new Date()): Promise<TodoItem[]> {
  const [campaigns, posted] = await Promise.all([loadCampaigns(), loadPosted()]);
  return clippingTodo(campaigns, posted, now);
}
