// Outliers at other channels (Jarne's videos, 16 Dec; standard YouTube research): a video's views divided by its own
// channel's median views. Far above the median (about 10x and more) means the topic and the packaging (title, first
// frame) were proven by an audience, not by the channel's size. Per niche of ours (What If, The Sticks, The Black Box
// Files, RoamGem) Jarne keeps a short list of reference channels (setting youtube.referenceChannels); the nightly scan
// (agents/ytOutliers.ts) reads their recent uploads through the official YouTube Data API only. Pure parts here: the
// reference list, the ratios, the top outliers per niche, the title patterns, the coach's prompt lines and the hook and
// title scorer's prompt and clean-up. No database, no network, no model.
import { z } from "zod";
import { type Finding, median, runSplits } from "./paperStudy.js";
import { ytSplits } from "./youtubeCoach.js";

export const NICHES = ["whatif", "the-sticks", "black-box-files", "routify"] as const;
export type Niche = (typeof NICHES)[number];
export const isNiche = (x: unknown): x is Niche => typeof x === "string" && (NICHES as readonly string[]).includes(x);
export const NICHE_LABEL: Record<Niche, string> = { whatif: "What If", "the-sticks": "The Sticks", "black-box-files": "History's Bad Endings", routify: "RoamGem" };
/** Its section in productions/LEARNINGS.md. */
export const NICHE_HEADING: Record<Niche, string> = { whatif: "What If", "the-sticks": "The Sticks", "black-box-files": "History's Bad Endings", routify: "RoamGem" };
/** The coach (lib/youtubeCoach.ts slug) that gets this niche's outliers; Black Box has no coach yet. */
export const COACH_NICHE: Record<string, Niche> = { whatif: "whatif", sticks: "the-sticks", roamgem: "routify" };

export const REF_KEY = "youtube.referenceChannels";
export const CACHE_KEY = "youtube.outliers.cache";
/** The versioned study is a learnDoc of the marketing agent (which runs the scan). */
export const DOC_AGENT = "marketing";
export const DOC_KIND = "yt-outliers";

/** Quota: per channel 1 unit to resolve (once), 1 for the uploads playlist, 1 per 50 videos. */
export const MAX_CHANNELS_PER_NICHE = 12;
export const MAX_VIDEOS_PER_CHANNEL = 50;
/** A channel read less than this long ago is not read again (re-runs and retries cost nothing). */
export const CACHE_HOURS = 20;
/** Younger videos are still growing: left out of the median and of the outliers. */
export const MIN_AGE_DAYS = 3;
/** Videos of one format (Short or long) a channel needs before its median means anything. */
export const MIN_VIDEOS = 5;
export const SHORT_MAX_SECONDS = 180;
/** Kept as an outlier from 3x the channel's median; 10x and more is "proven". */
export const MIN_RATIO = 3;
export const STRONG_RATIO = 10;
export const TOP_N = 20;

// ---------- the reference channels ----------

/** One reference channel as Jarne typed it; id/title/uploads once the API resolved it. */
export interface RefChannel { input: string; id?: string; title?: string; uploads?: string; verifiedAt?: string; error?: string; /** Found by the nightly newcomers search (29 Dec), renewed by it. */ auto?: string }
export type RefChannels = Record<Niche, RefChannel[]>;

export const emptyRefs = (): RefChannels => Object.fromEntries(NICHES.map((n) => [n, []])) as unknown as RefChannels;

const CHANNEL_ID = /^UC[\w-]{22}$/;
const HANDLE = /^@[\w.\-·]{3,30}$/u;

/**
 * A handle (@name) or channel id (UC…), also inside a youtube.com link; null for anything else (a video link, a search,
 * a custom /c/ name the API cannot look up). Never guessed: the API must still confirm it.
 */
export function parseRef(raw: string): string | null {
  let s = raw.trim();
  if (!s) return null;
  const m = /^(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/(@[^/?#\s]+|channel\/(UC[\w-]{22}))/i.exec(s);
  if (m) s = m[2] ?? decodeURIComponent(m[1]);
  if (CHANNEL_ID.test(s)) return s;
  if (!s.startsWith("@") && /^[\w.\-]{3,30}$/.test(s)) s = `@${s}`;
  return HANDLE.test(s) ? s.toLowerCase() : null;
}

/** A text box (one per line or comma separated) to refs: known ones keep what the API told us; at most 12, no doubles. */
export function parseRefList(text: string, known: RefChannel[] = []): { refs: RefChannel[]; refused: string[] } {
  const refs: RefChannel[] = [];
  const refused: string[] = [];
  for (const part of String(text ?? "").split(/[\n,;]+/)) {
    if (!part.trim()) continue;
    const r = parseRef(part);
    if (!r) { refused.push(part.trim().slice(0, 80)); continue; }
    if (refs.some((x) => x.input === r)) continue;
    if (refs.length >= MAX_CHANNELS_PER_NICHE) { refused.push(`${r} (max ${MAX_CHANNELS_PER_NICHE} per niche)`); continue; }
    const old = known.find((k) => k.input === r || (k.id && k.id === r));
    refs.push(old ? { ...old, input: r } : { input: r });
  }
  return { refs, refused };
}

/** The stored setting, cleaned: every niche present, unknown niches and bad rows dropped. */
export function normalizeRefs(raw: unknown): RefChannels {
  const out = emptyRefs();
  if (!raw || typeof raw !== "object") return out;
  for (const n of NICHES) {
    const list = (raw as Record<string, unknown>)[n];
    if (!Array.isArray(list)) continue;
    for (const r of list) {
      const input = typeof r === "string" ? parseRef(r) : r && typeof r === "object" && typeof (r as RefChannel).input === "string" ? parseRef((r as RefChannel).input) : null;
      if (!input || out[n].some((x) => x.input === input) || out[n].length >= MAX_CHANNELS_PER_NICHE) continue;
      out[n].push(typeof r === "object" ? { ...(r as RefChannel), input } : { input });
    }
  }
  return out;
}

// ---------- the ratios ----------

export interface ChannelVideo { id: string; title: string; publishedAt: string; seconds: number; views: number }
export interface CachedChannel { at: string; id: string; title: string; videos: ChannelVideo[] }

export interface OutlierVideo {
  id: string; title: string; url: string; channelId: string; channelTitle: string; views: number; median: number; ratio: number;
  ageDays: number; seconds: number; format: "short" | "long"; publishedAt: string;
}

const DAY = 86_400_000;
const r1 = (x: number) => Math.round(x * 10) / 10;
export const formatOf = (seconds: number): "short" | "long" => (seconds > 0 && seconds <= SHORT_MAX_SECONDS ? "short" : "long");

/**
 * Every video of one channel with its ratio to that channel's median in the same format (a Short against Shorts, a long
 * video against long ones: their views differ by orders of magnitude). Videos under 3 days old are left out, and a
 * format with fewer than 5 videos or a median of 0 gives no ratios.
 */
export function channelRatios(ch: CachedChannel, now: Date): { videos: OutlierVideo[]; medians: Partial<Record<"short" | "long", number>> } {
  const aged = ch.videos.filter((v) => v.publishedAt && (now.getTime() - Date.parse(v.publishedAt)) / DAY >= MIN_AGE_DAYS);
  const medians: Partial<Record<"short" | "long", number>> = {};
  const out: OutlierVideo[] = [];
  for (const format of ["short", "long"] as const) {
    const vids = aged.filter((v) => formatOf(v.seconds) === format);
    const m = median(vids.map((v) => v.views));
    if (vids.length < MIN_VIDEOS || !m) continue;
    medians[format] = m;
    for (const v of vids) {
      out.push({ id: v.id, title: v.title, url: `https://www.youtube.com/watch?v=${v.id}`, channelId: ch.id, channelTitle: ch.title, views: v.views, median: m,
        ratio: r1(v.views / m), ageDays: Math.floor((now.getTime() - Date.parse(v.publishedAt)) / DAY), seconds: v.seconds, format, publishedAt: v.publishedAt });
    }
  }
  return { videos: out, medians };
}

export interface NicheChannelRow { id: string; title: string; videos: number; medianShort: number | null; medianLong: number | null; readAt: string | null; error?: string }
export interface NicheStudy { niche: Niche; label: string; channels: NicheChannelRow[]; videos: number; top: OutlierVideo[]; patterns: Finding[] }
export interface OutlierStudy { at: string; method: string; niches: Record<Niche, NicheStudy> }

/** Title patterns across the niche, scored on the ratio (not raw views), so big and small channels count alike. */
export const PATTERN_KEYS = ["question", "title-short", "number", "short"];
export const PATTERN_STUDY = { agg: "median" as const, minN: 8, minLiftPct: 30 };

export function nicheStudy(niche: Niche, channels: { ch: CachedChannel | null; id: string; title: string; error?: string }[], now: Date, tz = "Europe/Prague"): NicheStudy {
  const rows: NicheChannelRow[] = [];
  const all: OutlierVideo[] = [];
  for (const c of channels) {
    if (!c.ch) { rows.push({ id: c.id, title: c.title, videos: 0, medianShort: null, medianLong: null, readAt: null, ...(c.error ? { error: c.error } : {}) }); continue; }
    const r = channelRatios(c.ch, now);
    all.push(...r.videos);
    rows.push({ id: c.id, title: c.ch.title || c.title, videos: c.ch.videos.length, medianShort: r.medians.short ?? null, medianLong: r.medians.long ?? null, readAt: c.ch.at, ...(c.error ? { error: c.error } : {}) });
  }
  const top = all.filter((v) => v.ratio >= MIN_RATIO).sort((a, b) => b.ratio - a.ratio || b.views - a.views).slice(0, TOP_N);
  const splits = ytSplits(all, tz).filter((s) => PATTERN_KEYS.includes(s.key));
  const patterns = all.length ? runSplits(all, splits, (v) => v.ratio, PATTERN_STUDY) : [];
  return { niche, label: NICHE_LABEL[niche], channels: rows, videos: all.length, top, patterns };
}

export const STUDY_METHOD = `views ÷ mediaan van hetzelfde kanaal (Shorts tegen Shorts, lang tegen lang), video's van minstens ${MIN_AGE_DAYS} dagen, ` +
  `hoogstens ${MAX_VIDEOS_PER_CHANNEL} recente per kanaal; uitschieter vanaf ${MIN_RATIO}x, bewezen vanaf ${STRONG_RATIO}x`;

// ---------- for the coaches ----------

const fmtViews = (n: number) => (n >= 1e6 ? `${r1(n / 1e6)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));

/** Prompt lines: the niche's top outliers and the title patterns that won, framed as hypotheses (other channels, not us). */
export function coachOutlierLines(s: NicheStudy | null | undefined, n = 8): string {
  if (!s || !s.top.length) return "";
  const top = s.top.slice(0, n).map((v) => `- ${v.ratio}x: "${v.title.slice(0, 90)}" (${v.channelTitle}, ${fmtViews(v.views)} views vs median ${fmtViews(v.median)}, ${v.format}, ${v.ageDays} d old)`);
  const pats = s.patterns.filter((p) => p.verdict !== "unclear").map((p) => `- ${p.question} ${p.verdict === "a" ? p.a : p.b} wins in this niche: median ratio ${p.valueA} vs ${p.valueB} (n ${p.nA}/${p.nB})`);
  return [
    `Outliers at other channels in our niche (${s.channels.length} reference channels; views ÷ that channel's own median). These are hypotheses about topics and packaging, not our results:`,
    ...top,
    ...(pats.length ? ["Title patterns across these channels:", ...pats] : []),
  ].join("\n");
}

/** Evidence for the coach's bank: one item per proven outlier (its video URL is the source). */
export function outlierEvidence(s: NicheStudy | null | undefined, n = 5) {
  return (s?.top ?? []).filter((v) => v.ratio >= STRONG_RATIO).slice(0, n).map((v) => ({
    url: v.url,
    claim: `On ${v.channelTitle}, "${v.title.slice(0, 120)}" got ${v.ratio}x that channel's median views (a proven topic/packaging in the ${NICHE_LABEL[s!.niche]} niche).`,
    numbers: `${v.views} views vs median ${v.median} (${v.format})`,
    dated: v.publishedAt.slice(0, 10),
    topic: "outlier",
  }));
}

// ---------- the hook and title scorer ----------

export const HookSchema = z.object({
  hooks: z.array(z.object({ text: z.string(), score: z.number(), why: z.string() })),
  titles: z.array(z.object({ text: z.string(), score: z.number(), why: z.string() })),
});
export type HookScores = z.infer<typeof HookSchema>;

export function hookPrompt(niche: Niche, topic: string, s: NicheStudy | null | undefined, learnings: string) {
  const out = coachOutlierLines(s, 12);
  return {
    system: `You write and score hooks (first 1-2 seconds, spoken or on screen) and YouTube titles for ${NICHE_LABEL[niche]}, one of our channels. ` +
      "Score each 0-100 for how likely it is to stop the scroll and get clicked, judged against the proven outliers of this niche and our own learnings. " +
      "Honest packaging only: the title and hook promise only what the video shows (no misleading clickbait). English.",
    prompt: `Topic: ${topic.slice(0, 600)}\n\n${out || "No outliers known yet for this niche: score on our learnings."}\n\nOur own learnings (productions/LEARNINGS.md):\n${learnings.slice(0, 3000) || "-"}\n\n` +
      "Write exactly 5 hooks and 10 titles. For each: text, score (0-100), why (one short sentence naming the outlier or learning it borrows from).",
  };
}

/** Clamped to 0-100, best first, at most 5 hooks and 10 titles, no empty or repeated text. */
export function cleanHookScores(raw: HookScores): HookScores {
  const clean = (xs: HookScores["hooks"], n: number) => {
    const seen = new Set<string>();
    return xs
      .map((x) => ({ text: String(x.text ?? "").trim().slice(0, 200), score: Math.max(0, Math.min(100, Math.round(Number(x.score) || 0))), why: String(x.why ?? "").trim().slice(0, 200) }))
      .filter((x) => x.text && !seen.has(x.text.toLowerCase()) && seen.add(x.text.toLowerCase()))
      .sort((a, b) => b.score - a.score)
      .slice(0, n);
  };
  return { hooks: clean(raw.hooks ?? [], 5), titles: clean(raw.titles ?? [], 10) };
}
