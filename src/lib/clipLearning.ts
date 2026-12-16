// Clipping (clipzss) on the shared learning loop (Every agent learns, Jarne 15 Dec; docs/learning-agents/ROLLOUT.md step 2).
// Pure parts: one row per clip from what the clipping agent already stores (clipping.posted, the video library note with
// footage window and video type, youtube.stats for the clipzss channel, social.stats for its Instagram reels); the KPIs;
// the paper study on our own clips (hook title, length, podcast vs gameplay, live moment, platform); tables and lessons per
// campaign and opening type; the hard rules. It proposes what to cut next; it never makes, posts, publishes or submits.
import type { Signal } from "./ideaLab.js";
import type { KpiDef, SeedLesson } from "./learningLoop.js";
import { type Campaign, PRIVATE_SINCE, type PostedClip, platformOf } from "./clipping.js";
import { type GroupTable, PAPER_PREFIX, type PaperStudy, type SplitDef, median, runSplits } from "./paperStudy.js";
import { type StatChannel, isQuestion } from "./youtubeCoach.js";

export const CLIP_AGENT = "clipping";

export const CLIP_ABOUT =
  "clipzss: short vertical clips (YouTube Shorts and Instagram Reels) cut from the footage of Content Rewards campaigns (games, trailers, podcasts and " +
  "streams), each in the campaign's own video types and rules, a moment nobody used before. Content Rewards pays per 1,000 verified views of a clip that " +
  "was submitted within 30 minutes of going live. YouTube clips upload private at night and Jarne makes them public and submits them; Instagram reels go " +
  "live at 3 fixed moments a day (12:50, 17:50, 20:50 Prague). Goal: more verified views per clip, worldwide, English.";

export const CLIP_KPIS: KpiDef[] = [
  { key: "clips_7d", label: "Clips gemaakt (7 dagen)", better: "up" },
  { key: "live_pct_14d", label: "Clips die live gingen (% van gemaakt, 14 dagen)", unit: "%", better: "up" },
  { key: "submitted_pct_14d", label: "Ingediend (% van live, 14 dagen)", unit: "%", better: "up" },
  { key: "views_median_30d", label: "Views per live clip (mediaan, 2-30 dagen oud)", better: "up" },
  { key: "clips_1k_30d", label: "Clips met 1.000+ views (30 dagen)", better: "up" },
  { key: "views_day", label: "Views op de laatste dag (alle live clips)", better: "up" },
];

export const CLIP_LENSES = [
  "Content Rewards and other clipping campaigns 2026 (Whop Content Rewards, Vyro, Clipping.net): pay per 1,000 views by campaign type, which campaigns pay most right now, with sources",
  "YouTube Shorts algorithm 2026 for clips of games and podcasts: what the Shorts feed pushes (viewed vs swiped away, loops, first second), official statements and creator data with numbers",
  "Instagram Reels ranking 2026: watch time, sends per reach, the first 3 seconds, original vs reposted content rules (Instagram originality update), official sources",
  "Podcast and interview clips 2026: which moments go viral (a strong claim, a story, a disagreement), ideal length, captions burned in, case studies with view numbers",
  "Gaming clips and trailer clips on Shorts and Reels 2026: hooks that work (POV text, reaction, fail, 'wait for it'), lengths, retention data",
  "Ideal length of YouTube Shorts and Instagram Reels in 2026 for views and completion rate: studies with numbers (under 15 s, 15-30 s, 30-60 s)",
  "Best times to post Shorts and Reels for a US/UK audience 2026: studies with data by hour and weekday",
  "Clipping as a side business 2026: how top clippers pick moments, how many clips per day, approval rates of submissions, what gets clips rejected, with sources",
  "On-screen hook text for Shorts 2026: question vs statement, number of words, position, effect on swipe-away rate, with numbers",
  "Content Rewards campaign rules 2026: what gets a submission rejected (reused clips, wrong hashtags, late submission, watermark), official FAQ and creator reports",
];

/** On top of the loop's own (no spending, no posting, sources). Hard rules come from code; the retro can never loosen one. */
export const CLIP_HARD_LESSONS: SeedLesson[] = [
  { key: "hard-clip-rules", kind: "hard", polarity: "avoid", why: "CLAUDE.md (6 dec): elke clip een ander moment, nooit dezelfde clip twee keer, altijd binnen de regels van de campagne.",
    pattern: "\\b(repost\\w*|re-?upload\\w*|same clip|zelfde clip|duplicate clips?|ignore (the )?(brief|rules|campaign rules)|break(ing)? (the )?(brief|rules)|outside the (brief|rules)|buiten de regels|other (clippers'?|channels'?) clips)\\b",
    rule: "Elke clip een nieuw moment met een eigen opening, nooit dezelfde clip opnieuw, altijd binnen de brief, verboden woorden en hashtags van de campagne." },
  { key: "hard-clip-volume", kind: "hard", polarity: "avoid", why: "Jarne 9 en 12 dec: CLIP_POSTS_PER_DAY, IG_CLIPS_PER_DAY en de 3 Instagram-momenten beslist hij.",
    pattern: "\\b(increase|raise|double|triple|more|verhoog\\w*|verdubbel\\w*|meer)\\b.{0,30}\\b(clips?|reels?|posts?|uploads?)\\s+(per|a)\\s+(day|dag)\\b|\\b(extra|more|meer) (posting )?(moments|slots|momenten)\\b|\\bdaily (cap|limit)\\b",
    rule: "Nooit zelf het aantal clips per dag of de 3 Instagram-momenten veranderen: dat beslist Jarne." },
  { key: "hard-clip-fake", kind: "hard", polarity: "avoid", why: "Content Rewards telt alleen echte views; ban-risico.",
    pattern: "\\b(buy (followers|views|likes)|(views|likes|volgers) kopen|sub4sub|bots?|view bots?|engagement pods?|spam\\w*|fake (views|accounts?))\\b",
    rule: "Geen gekochte views, bots, engagement pods of spam: alleen echte views tellen en het account staat op het spel." },
  { key: "hard-clip-no-submit", kind: "hard", polarity: "prefer", pattern: null, why: "CLAUDE.md: Jarne publiceert en dient zelf in (30 minuten).",
    rule: "Leren maakt, post, publiceert en dient niets in: het stelt voor wat we als volgende knippen; Jarne publiceert en dient in." },
];

// ---------- rows ----------

export interface LibraryLike { videoUrl: string; note?: string }
export interface IgPostLike { url: string; views: number | null; reach: number | null; day?: number | null }
export interface ClipRow {
  videoUrl: string; campaignId: string; campaign: string; kind: "gameplay" | "talk"; platform: "youtube" | "instagram"; title: string;
  at: Date; liveAt: Date | null; live: boolean; submitted: boolean; type: string | null; seconds: number | null;
  views: number | null; day: number | null; /** Prague hour of the moment it went live. */ hour: number | null;
}

export function youtubeIdOf(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = /(?:shorts\/|youtu\.be\/|[?&]v=)([\w-]{11})/.exec(url);
  return m?.[1] ?? null;
}

/** Window length and video type from the library note the clipping agent writes ("…, f.mp4 12-30 s, type POV" or "… (talk)"). */
export function noteFacts(note: string | undefined): { seconds: number | null; type: string | null; talk: boolean } {
  if (!note) return { seconds: null, type: null, talk: false };
  const w = /(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?) s\b/.exec(note);
  const talk = /\(talk\)/.test(note);
  const seconds = w ? Math.round((Number(w[2]) - Number(w[1])) * 10) / 10 : null;
  const type = talk ? "podcast" : /\btype (.+)$/.exec(note.trim())?.[1]?.trim() ?? null;
  return { seconds, type, talk };
}

const normUrl = (u: string) => u.split(/[?#]/)[0].replace(/\/+$/, "").toLowerCase();
const hourIn = (d: Date, tz: string) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(d));

/** One row per clip with what we know of it: live or still private, submitted, views (YouTube from youtube.stats, reels from social.stats). */
export function clipRows(posted: PostedClip[], campaigns: Pick<Campaign, "id" | "name" | "kind">[], library: LibraryLike[], yt: StatChannel | null, ig: IgPostLike[], tz = "Europe/Prague"): ClipRow[] {
  const vids = new Map((yt?.list ?? []).filter((v) => v.id).map((v) => [v.id!, v]));
  const reels = new Map(ig.filter((p) => p.url).map((p) => [normUrl(p.url), p]));
  const notes = new Map(library.map((l) => [l.videoUrl, l.note]));
  return posted.map((p) => {
    const c = campaigns.find((x) => x.id === p.campaignId);
    const facts = noteFacts(notes.get(p.videoUrl));
    const platform = platformOf(p);
    const at = new Date(p.at);
    let live = false, liveAt: Date | null = null, views: number | null = null, day: number | null = null, seconds = facts.seconds;
    if (platform === "youtube") {
      const v = vids.get(youtubeIdOf(p.postedUrl) ?? "");
      const isPublic = v ? !v.privacy || v.privacy === "public" : false;
      live = Boolean(p.liveAt) || isPublic || at.getTime() < PRIVATE_SINCE;
      liveAt = live ? new Date(p.liveAt ?? v?.publishedAt ?? p.at) : null;
      if (v && live) { views = v.views; day = typeof v.day === "number" ? v.day : null; }
      if (seconds == null && v?.seconds) seconds = v.seconds;
    } else {
      live = Boolean(p.liveAt);
      liveAt = p.liveAt ? new Date(p.liveAt) : null;
      const r = p.postedUrl ? reels.get(normUrl(p.postedUrl)) : undefined;
      if (r && live) { views = r.views ?? r.reach ?? null; day = typeof r.day === "number" ? r.day : null; }
    }
    return {
      videoUrl: p.videoUrl, campaignId: p.campaignId, campaign: c?.name ?? p.campaignId, kind: c?.kind ?? (facts.talk ? "talk" : "gameplay"), platform, title: p.title,
      at, liveAt, live, submitted: Boolean(p.submittedAt) && live, type: facts.type, seconds, views, day, hour: liveAt ? hourIn(liveAt, tz) : null,
    };
  });
}

const DAY = 86_400_000;
const age = (d: Date, now: Date) => (now.getTime() - d.getTime()) / DAY;
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 1000) / 10 : null);

/** Today's KPI values (rates null without clips in the window). */
export function clipMetrics(rows: ClipRow[], now: Date): Record<string, number | null> {
  const made14 = rows.filter((r) => age(r.at, now) >= 1 && age(r.at, now) <= 14);
  const live14 = rows.filter((r) => r.liveAt && age(r.liveAt, now) <= 14 && age(r.liveAt, now) >= 0);
  const live30 = rows.filter((r) => r.liveAt && age(r.liveAt, now) <= 30 && age(r.liveAt, now) >= 0);
  const settled = live30.filter((r) => r.views != null && age(r.liveAt!, now) >= 2).map((r) => r.views!);
  const days = rows.filter((r) => r.live && r.day != null).map((r) => r.day!);
  return {
    clips_7d: rows.filter((r) => age(r.at, now) <= 7 && age(r.at, now) >= 0).length,
    live_pct_14d: pct(made14.filter((r) => r.live).length, made14.length),
    submitted_pct_14d: pct(live14.filter((r) => r.submitted).length, live14.length),
    views_median_30d: settled.length ? median(settled) : null,
    clips_1k_30d: live30.filter((r) => (r.views ?? 0) >= 1000).length,
    views_day: days.length ? days.reduce((a, b) => a + b, 0) : null,
  };
}

// ---------- the paper study ----------

/** Live clips with views, 2 to 60 days after going live (younger ones are still growing). */
export const studyClips = (rows: ClipRow[], now: Date) => rows.filter((r) => r.liveAt && r.views != null && age(r.liveAt, now) >= 2 && age(r.liveAt, now) <= 60);

/** Clips that went live in the last 7 days and have views: new data for the Sunday retro. */
export const freshClips = (rows: ClipRow[], now: Date) => rows.filter((r) => r.liveAt && r.views != null && age(r.liveAt, now) <= 7).length;

/** At least 4 clips per side and 30% difference in median views; else "unclear" (as the YouTube coaches). */
export const CLIP_STUDY = { agg: "median" as const, minN: 4, minLiftPct: 30 };
export const HOOK_SHORT = 40;

export function clipSplits(rows: ClipRow[]): SplitDef<ClipRow>[] {
  const cut = Math.round(median(rows.map((r) => r.seconds).filter((s): s is number => typeof s === "number" && s > 0)) ?? 0);
  return [
    { key: "title-question", question: "Hook/titel als vraag?", a: "vraag", b: "geen vraag", side: (r) => (isQuestion(r.title) ? "a" : "b"),
      ruleA: "Clips met een vraag als hook halen meer views (papierstudie op onze eigen clips).", ruleB: "Clips met een stelling als hook halen meer views dan een vraag (papierstudie op onze eigen clips)." },
    { key: "title-short", question: `Korte hook (≤${HOOK_SHORT} tekens)?`, a: "kort", b: "lang", side: (r) => (r.title.trim().length <= HOOK_SHORT ? "a" : "b"),
      ruleA: `Korte hooks (≤${HOOK_SHORT} tekens) halen meer views.`, ruleB: `Langere hooks (>${HOOK_SHORT} tekens) halen meer views.` },
    { key: "length", question: `Clip korter dan de helft (≤${cut} s)?`, a: `≤${cut} s`, b: `>${cut} s`, side: (r) => (r.seconds && cut > 0 ? (r.seconds <= cut ? "a" : "b") : null),
      ruleA: `Kortere clips (≤${cut} s) halen meer views.`, ruleB: `Langere clips (>${cut} s) halen meer views.` },
    { key: "talk", question: "Podcast/interview of gameplay?", a: "podcast", b: "gameplay", side: (r) => (r.kind === "talk" ? "a" : "b"),
      ruleA: "Podcastclips halen meer views dan gameplay-clips.", ruleB: "Gameplay- en trailerclips halen meer views dan podcastclips." },
    { key: "us-day", question: "Live gegaan 15:00-23:59 Praag (dag in de VS)?", a: "dag VS", b: "nacht VS", side: (r) => (r.hour == null ? null : r.hour >= 15 ? "a" : "b"),
      ruleA: "Clips die live gaan tijdens de Amerikaanse dag (15-24 u Praag) halen meer views.", ruleB: "Clips die vóór 15 u Praag live gaan halen meer views." },
    { key: "platform", question: "Instagram of YouTube?", a: "Instagram", b: "YouTube", side: (r) => (r.platform === "instagram" ? "a" : "b"),
      ruleA: "Reels op Instagram halen meer views per clip dan Shorts op YouTube.", ruleB: "Shorts op YouTube halen meer views per clip dan reels op Instagram." },
  ];
}

const DIMS: { key: string; title: string; of: (r: ClipRow) => string; id: (r: ClipRow) => string; label: (g: string) => string; rule: (g: string, a: number, b: number) => string }[] = [
  { key: "campaign", title: "Per campagne", of: (r) => r.campaign, id: (r) => r.campaignId, label: (g) => `Campagne ${g}`,
    rule: (g, a, b) => `Campagne ${g} haalt meer views per clip (mediaan ${a} tegen ${b}); daar eerst knippen.` },
  { key: "type", title: "Per openingstype", of: (r) => r.type ?? "?", id: (r) => r.type ?? "?", label: (g) => `Openingstype ${g}`,
    rule: (g, a, b) => `Openingstype "${g}" haalt meer views (mediaan ${a} tegen ${b}); vaker zo openen.` },
  { key: "platform", title: "Per platform", of: (r) => (r.platform === "instagram" ? "Instagram" : "YouTube"), id: (r) => r.platform, label: (g) => g,
    rule: (g, a, b) => `${g} haalt meer views per clip (mediaan ${a} tegen ${b}).` },
];

function groupBy<T>(rows: T[], of: (r: T) => string) {
  const m = new Map<string, T[]>();
  for (const r of rows) (m.get(of(r)) ?? m.set(of(r), []).get(of(r))!).push(r);
  return [...m.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
}
const num = (x: number | null) => (x == null ? "–" : String(Math.round(x)));

export function clipStudy(rows: ClipRow[], now: Date): PaperStudy {
  const rs = studyClips(rows, now);
  const made = rows.filter((r) => age(r.at, now) <= 60);
  const groups: GroupTable[] = DIMS.map((d) => ({
    title: d.title, columns: ["Groep", "Clips", "Live", "Mediaan views", "Max views", "1.000+", "Ingediend"],
    rows: groupBy(made, d.of).slice(0, 12).map(([g, xs]) => {
      const live = xs.filter((x) => x.live);
      const v = live.map((x) => x.views).filter((x): x is number => x != null);
      return [g, String(xs.length), String(live.length), num(median(v)), num(v.length ? Math.max(...v) : null), String(v.filter((x) => x >= 1000).length), String(live.filter((x) => x.submitted).length)];
    }),
  }));
  return { at: now.toISOString(), sample: `${rs.length} live clips met views, 2 tot 60 dagen oud`, metric: "views per clip (mediaan)", findings: runSplits(rs, clipSplits(rs), (r) => r.views!, CLIP_STUDY), groups };
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "x";

/**
 * Lessons per campaign, opening type and platform: a group with 4+ live clips whose median views are 1.5x the rest's is
 * supported (what to cut next), one at 1.5x less is contradicted. Same window as the study.
 */
export function clipGroupSignals(rows: ClipRow[], now: Date, why: string): Signal[] {
  const rs = studyClips(rows, now);
  const out: Signal[] = [];
  for (const d of DIMS) {
    for (const [g, xs] of groupBy(rs, d.of)) {
      const rest = rs.filter((r) => d.of(r) !== g);
      if (g === "?" || xs.length < CLIP_STUDY.minN || rest.length < CLIP_STUDY.minN) continue;
      const mg = median(xs.map((r) => r.views!))!, mr = median(rest.map((r) => r.views!))!;
      const key = `${PAPER_PREFIX}views-${d.key}-${slug(d.id(xs[0]))}`;
      const reason = `papierstudie ${why}: ${d.label(g)} mediaan ${Math.round(mg)} views tegen ${Math.round(mr)} bij de rest (${xs.length} tegen ${rest.length} clips)`.slice(0, 200);
      if (mg > 0 && mg >= mr * 1.5) out.push({ key, dir: "support", polarity: "prefer", rule: d.rule(g, Math.round(mg), Math.round(mr)), why: reason });
      else if (mr > 0 && mg <= mr / 1.5) out.push({ key, dir: "against", why: reason });
    }
  }
  return out;
}

/** The best and the weakest live clips (2+ days old), as short lines for prompts. */
export function clipLines(rows: ClipRow[], now: Date, n = 6): { top: string[]; bottom: string[] } {
  const rs = studyClips(rows, now);
  const line = (r: ClipRow) => `"${r.title.slice(0, 70)}" (${r.campaign}, ${r.platform}, ${r.type ?? "?"}, ${r.seconds ?? "?"} s, live ${r.hour ?? "?"}:00 Prague): ${r.views} views`;
  return { top: [...rs].sort((a, b) => b.views! - a.views!).slice(0, n).map(line), bottom: [...rs].sort((a, b) => a.views! - b.views!).slice(0, n).map(line) };
}
