// The YouTube coaches (Every agent learns, Jarne 15 Dec; ROLLOUT.md step 1): one learning agent per channel (What If,
// The Sticks, RoamGem YouTube) on the shared loop. Pure parts: the channels, KPIs read from the stored YouTube numbers
// (youtube.stats, set by the marketing agent's youtube_stats task) of the coach's own channel only, the paper study on
// its own videos (title, length, upload time), the research lenses and the hard rules. No database, no network.
import type { KpiDef, SeedLesson } from "./learningLoop.js";
import { type PaperStudy, type SplitDef, median, runSplits } from "./paperStudy.js";

export interface CoachChannel {
  slug: "whatif" | "sticks" | "roamgem";
  agentId: string;
  businessId: string;
  name: string;
  /** youtube.stats channel.business values (lib/youtube.ts businessForChannel) and video-library business values. */
  channelKeys: string[];
  titleRe: RegExp;
  /** Its section in productions/LEARNINGS.md. */
  heading: string;
  about: string;
  lenses: string[];
  hardLessons: SeedLesson[];
}

const COMMON_LENSES = [
  "YouTube Shorts algorithm 2026: what the Shorts feed rewards (viewed vs swiped away, loops, average percentage viewed); official YouTube statements and creator data with numbers",
  "Best upload times and posting frequency for small YouTube channels in 2026: studies with data, Shorts vs long videos, US/UK audiences",
  "YouTube title length and question vs statement titles 2026: click-through and retention studies with numbers",
  "Shorts to subscriber conversion 2026: what turns Shorts viewers into subscribers (series, pinned comment, related video link), numbers and case studies",
];

export const COACH_CHANNELS: CoachChannel[] = [
  {
    slug: "whatif", agentId: "yt-whatif", businessId: "whatif", name: "What If-coach", channelKeys: ["whatif"], titleRe: /what\s*if/i, heading: "What If",
    about: "What If, a faceless English YouTube channel: one 'what if' question per Short, really calculated (physics, Earth, space), shown as a simulation in its own style, " +
      "with the assumptions on screen. About 1 Short a day. Goal: views and subscribers from the Shorts feed, worldwide, English-first.",
    lenses: [
      ...COMMON_LENSES,
      "Faceless science and 'what if' YouTube channels 2025-2026 (e.g. What If, Kurzgesagt Shorts, Science Shorts): hooks, lengths, topics that grew fastest, with view numbers",
      "Science Shorts hooks 2026: first-second openings that keep viewers (question on screen, visual payoff first), retention data",
      "Space and physics topics trending on YouTube and Google in 2026: search volume and view numbers for space, Earth and physics questions",
      "Simulation and 3D-style science Shorts 2026: which visual styles hold attention, case studies with numbers",
      "How science channels grow from 0 to 10k subscribers in 2025-2026: upload rhythm, series, collaborations, numbers",
    ],
    hardLessons: [{ key: "hard-yt-whatif-checked", kind: "hard", polarity: "prefer", pattern: null, why: "Jarne 8 dec: elke berekening nagerekend.",
      rule: "Elke berekening nagerekend, met de aannames in beeld; nooit een onderwerp kiezen omdat het spectaculair klinkt als de fysica het niet draagt." }],
  },
  {
    slug: "sticks", agentId: "yt-sticks", businessId: "cartoon-content", name: "The Sticks-coach", channelKeys: ["the-sticks", "cartoon-content"], titleRe: /sticks/i, heading: "The Sticks",
    about: "The Sticks, an English animated YouTube series about one family (Rob, Lena, Mia, Finn and dog Biscuit), told by little Finn (6). Shorts of about one minute that " +
      "build on each other; every episode has an ending and a meaning. Not made for kids (for families and adults). Goal: views, returning viewers and subscribers.",
    lenses: [
      ...COMMON_LENSES,
      "Animated family and slice-of-life YouTube Shorts series 2025-2026: which channels grew fastest, episode length, recurring characters, numbers",
      "Episodic Shorts series on YouTube 2026: does numbering episodes or cliffhangers raise returning viewers and subscribers? data and case studies",
      "Relatable family humour Shorts 2026: topics and hooks (parenting, siblings, pets) that drive shares and comments, with numbers",
      "Simple 2D animation channels on YouTube 2026: production rhythm vs growth, what small animation channels learned, numbers",
      "Thumbnails and first frames for animated Shorts 2026: character faces, text on screen, colour; studies with click and retention data",
    ],
    hardLessons: [{ key: "hard-yt-sticks-not-kids", kind: "hard", polarity: "avoid", why: "Jarne 1 dec: niet voor kinderen gemaakt; YouTube-regels voor kindercontent.",
      pattern: "\\b(made for kids|for (toddlers|children)|nursery rhymes?|kids'? songs?|cocomelon)\\b",
      rule: "Geen content die op jonge kinderen mikt (made for kids, kinderliedjes): de serie is voor gezinnen en volwassenen." }],
  },
  {
    slug: "roamgem", agentId: "yt-roamgem", businessId: "roadgem", name: "RoamGem YouTube-coach", channelKeys: ["routify", "roadgem"], titleRe: /roam\s*gem/i, heading: "RoamGem",
    about: "The RoamGem YouTube channel: English Shorts about road trips in Europe (costs, vignettes and tolls, low-emission zones, hidden gems on the way, campervan and EV tips) " +
      "that bring viewers to roamgem.com, a road-trip planner. Goal: views from the Shorts feed and search, subscribers, and visits to the app.",
    lenses: [
      ...COMMON_LENSES,
      "Road-trip and travel Shorts on YouTube 2025-2026: which formats grow (costs, 'do you need a vignette', hidden places, mistakes), channels and view numbers",
      "Travel search on YouTube 2026: what road-trip questions people search (tolls, vignettes, LEZ, routes), volumes and which videos rank",
      "Campervan and EV road-trip content in Europe 2026: audience size, what gets shared, case studies with numbers",
      "Travel app channels on YouTube 2026 (Roadtrippers, Polarsteps, Wanderlog): what their Shorts do, views, links to the app, conversion data",
      "Map and route animation styles for travel Shorts 2026: what keeps viewers, retention numbers",
    ],
    hardLessons: [{ key: "hard-yt-roamgem-facts", kind: "hard", polarity: "prefer", pattern: null, why: "RoamGem: prijzen en regels veranderen per jaar.",
      rule: "Prijzen, tolls, vignetten en milieuzones altijd met een officiële bron van dit jaar; nooit een cijfer gokken voor een betere titel." }],
  },
];

export const YT_KPIS: KpiDef[] = [
  { key: "views_day", label: "Views (laatste dag, hele kanaal)", better: "up" },
  { key: "recent_views", label: "Views per nieuwe video (mediaan laatste 5, ≥2 dagen oud)", better: "up" },
  { key: "avg_view_pct", label: "% bekeken (gewogen)", unit: "%", better: "up" },
  { key: "avg_view_sec", label: "Gemiddelde kijkduur (s, gewogen)", unit: " s", better: "up" },
  { key: "shorts_feed_pct", label: "% views uit de Shorts-feed", unit: "%", better: "up" },
  { key: "subscribers", label: "Abonnees", better: "up" },
  { key: "uploads_7d", label: "Uploads (7 dagen)", better: "up" },
];

/** 22 Dec (What If-optimalisatie): views at 48 h per Short, measured by agents/whatifOptimiser.ts (What If only). */
export const VIEWS_48H_KPI: KpiDef = { key: "views_48h", label: "Views na 48 u per Short (mediaan, laatste week)", better: "up" };
export const kpisFor = (slug: CoachChannel["slug"]): KpiDef[] => (slug === "whatif" ? [...YT_KPIS, VIEWS_48H_KPI] : YT_KPIS);

/** Every coach: honest, own work, no bought views. The loop adds no-spend, no-post and sources. */
export const YT_HARD_LESSONS: SeedLesson[] = [
  { key: "hard-yt-no-fake", kind: "hard", polarity: "avoid", why: "CLAUDE.md: geen ban-risico.",
    pattern: "\\b(buy (followers|views|likes|subscribers)|(volgers|views|likes|abonnees) kopen|sub4sub|bot accounts?|view bots?|engagement pods?|spam\\w*)\\b",
    rule: "Geen gekochte views, abonnees of likes, sub4sub, bots of spam (ban-risico)." },
  { key: "hard-yt-honest", kind: "hard", polarity: "avoid", why: "YouTube-regels over misleidende metadata; Jarne: kwaliteit boven aantal.",
    pattern: "\\b(misleading|clickbait|fake (thumbnail|title)|nep-?(titel|thumbnail)|misleidend\\w*)\\b",
    rule: "Titel en thumbnail beloven alleen wat de video echt laat zien; geen misleidende clickbait." },
  { key: "hard-yt-own-work", kind: "hard", polarity: "avoid", why: "Auteursrecht en YouTube-regels over hergebruikte content.",
    pattern: "\\b(re-?upload\\w*|stolen|steal\\w*|copyright(ed)? (music|clip|footage)|from another channel|van een ander kanaal)\\b",
    rule: "Alleen eigen werk en rechtenvrije muziek; nooit clips van anderen opnieuw uploaden." },
  { key: "hard-yt-check", kind: "hard", polarity: "prefer", pattern: null, why: "CLAUDE.md, Autonomy (12 dec).",
    rule: "Een testvideo gaat online zoals elke video: door de videocontrole (geluid, LUFS, formaat, tekst) en de autonomie-schakelaar of Jarnes Approve." },
];

// ---------- the stored numbers ----------

export interface StatVideo {
  id?: string; title?: string; publishedAt?: string; privacy?: string; seconds?: number; views: number; day?: number | null; week?: number | null;
  avgPercent?: number; avgSeconds?: number; traffic?: { source: string; views: number; share: number }[];
}
export interface StatChannel { business?: string | null; title?: string; subscribers?: number; list?: StatVideo[] }
export interface YtStatsLike { channels?: StatChannel[] }

export function channelOf(yt: YtStatsLike | null | undefined, c: Pick<CoachChannel, "channelKeys" | "titleRe">): StatChannel | null {
  const list = yt?.channels ?? [];
  return list.find((ch) => c.channelKeys.includes(ch.business ?? "")) ?? list.find((ch) => c.titleRe.test(ch.title ?? "")) ?? null;
}

const DAY = 86_400_000;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const r1 = (x: number) => Math.round(x * 10) / 10;
const isPublic = (v: StatVideo) => !v.privacy || v.privacy === "public";
const ageDays = (v: StatVideo, now: Date) => (v.publishedAt ? (now.getTime() - Date.parse(v.publishedAt)) / DAY : null);
const weighted = (vs: StatVideo[], f: (v: StatVideo) => number | undefined) => {
  const w = vs.filter((v) => typeof f(v) === "number" && v.views > 0);
  return w.length ? r1(sum(w.map((v) => f(v)! * v.views)) / sum(w.map((v) => v.views))) : null;
};

/** Today's KPI values of one channel (null where a number is missing). */
export function ytMetrics(ch: StatChannel | null, now: Date): Record<string, number | null> {
  const vids = ch?.list ?? [];
  const pub = vids.filter(isPublic);
  const days = vids.map((v) => v.day).filter((d): d is number => typeof d === "number");
  const withTraffic = vids.filter((v) => v.traffic?.length);
  const tv = sum(withTraffic.flatMap((v) => v.traffic!.map((t) => t.views)));
  const shorts = sum(withTraffic.flatMap((v) => v.traffic!.filter((t) => t.source === "SHORTS").map((t) => t.views)));
  const dated = pub.filter((v) => ageDays(v, now) != null);
  const recent = dated.filter((v) => ageDays(v, now)! >= 2).sort((a, b) => Date.parse(b.publishedAt!) - Date.parse(a.publishedAt!)).slice(0, 5);
  return {
    views_day: ch && days.length ? sum(days) : null,
    recent_views: recent.length ? median(recent.map((v) => v.views)) : null,
    avg_view_pct: weighted(vids, (v) => v.avgPercent),
    avg_view_sec: weighted(vids, (v) => v.avgSeconds),
    shorts_feed_pct: tv > 0 ? r1((shorts / tv) * 100) : null,
    subscribers: typeof ch?.subscribers === "number" ? ch.subscribers : null,
    uploads_7d: ch && dated.length ? dated.filter((v) => ageDays(v, now)! <= 7).length : null,
  };
}

// ---------- the paper study ----------

const localClock = (iso: string, tz: string) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23", weekday: "short" }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { hour: Number(p.hour), weekend: p.weekday === "Sat" || p.weekday === "Sun" };
};
export const isQuestion = (t: string) => /\?\s*$/.test(t.trim()) || /^(what|why|how|can|could|would|do|does|is|are|should|will|who|where|which)\b/i.test(t.trim());
export const TITLE_SHORT = 32;

/** Videos the study compares: public, 3 to 90 days old (younger ones are still growing). */
export function studyVideos(ch: StatChannel | null, now: Date): StatVideo[] {
  return (ch?.list ?? []).filter((v) => isPublic(v) && v.title && v.publishedAt && ageDays(v, now)! >= 3 && ageDays(v, now)! <= 90);
}

export function ytSplits(vids: StatVideo[], tz: string): SplitDef<StatVideo>[] {
  const secs = vids.map((v) => v.seconds).filter((s): s is number => typeof s === "number" && s > 0);
  const cut = Math.round(median(secs) ?? 0);
  return [
    { key: "question", question: "Titel als vraag?", a: "vraag", b: "geen vraag", side: (v) => (isQuestion(v.title!) ? "a" : "b"),
      ruleA: "Titels als vraag halen meer views (papierstudie op onze eigen video's).", ruleB: "Titels als stelling halen meer views dan vragen (papierstudie op onze eigen video's)." },
    { key: "title-short", question: `Korte titel (≤${TITLE_SHORT} tekens)?`, a: "kort", b: "lang", side: (v) => (v.title!.trim().length <= TITLE_SHORT ? "a" : "b"),
      ruleA: `Korte titels (≤${TITLE_SHORT} tekens) halen meer views.`, ruleB: `Langere titels (>${TITLE_SHORT} tekens) halen meer views.` },
    { key: "number", question: "Getal in de titel?", a: "met getal", b: "zonder getal", side: (v) => (/\d/.test(v.title!) ? "a" : "b"),
      ruleA: "Een getal in de titel haalt meer views.", ruleB: "Titels zonder getal halen meer views." },
    { key: "short", question: `Video korter dan de helft (≤${cut} s)?`, a: `≤${cut} s`, b: `>${cut} s`, side: (v) => (typeof v.seconds === "number" && v.seconds > 0 && cut > 0 ? (v.seconds <= cut ? "a" : "b") : null),
      ruleA: `Kortere video's (≤${cut} s) halen meer views.`, ruleB: `Langere video's (>${cut} s) halen meer views.` },
    { key: "evening", question: "Geüpload 17:00-23:59 (Praag)?", a: "avond", b: "overdag/nacht", side: (v) => (localClock(v.publishedAt!, tz).hour >= 17 ? "a" : "b"),
      ruleA: "Uploads 's avonds (17-24 u Praag, middag VS) halen meer views.", ruleB: "Uploads vóór 17 u Praag halen meer views dan 's avonds." },
    { key: "weekend", question: "Geüpload in het weekend?", a: "weekend", b: "werkdag", side: (v) => (localClock(v.publishedAt!, tz).weekend ? "a" : "b"),
      ruleA: "Uploads in het weekend halen meer views.", ruleB: "Uploads op werkdagen halen meer views." },
  ];
}

/** At least 4 videos per side and 30% difference in median views; else "unclear". */
export const YT_STUDY = { agg: "median" as const, minN: 4, minLiftPct: 30 };

export function ytStudy(ch: StatChannel | null, now: Date, tz = "Europe/Prague"): PaperStudy {
  const vids = studyVideos(ch, now);
  return {
    at: now.toISOString(),
    sample: `${vids.length} openbare video's van 3 tot 90 dagen oud`,
    metric: "views per video (mediaan)",
    findings: runSplits(vids, ytSplits(vids, tz), (v) => v.views, YT_STUDY),
    groups: [],
  };
}

/** The best and the worst videos (3+ days old for the worst), as short lines for prompts. */
export function videoLines(ch: StatChannel | null, now: Date, n = 5, tz = "Europe/Prague"): { top: string[]; bottom: string[] } {
  const pub = (ch?.list ?? []).filter((v) => isPublic(v) && v.title);
  const line = (v: StatVideo) => {
    const s = v.traffic?.find((t) => t.source === "SHORTS");
    const age = ageDays(v, now);
    return `${v.title!.slice(0, 80)}: ${v.views} views${age != null ? `, ${Math.floor(age)} d old` : ""}${v.seconds ? `, ${v.seconds}s` : ""}` +
      `${typeof v.avgPercent === "number" ? `, ${v.avgPercent}% watched` : ""}${s ? `, Shorts feed ${s.share}%` : ""}${v.publishedAt ? `, uploaded ${localClock(v.publishedAt, tz).hour}:00 Prague` : ""}`;
  };
  const top = [...pub].sort((a, b) => b.views - a.views).slice(0, n);
  const bottom = pub.filter((v) => (ageDays(v, now) ?? 0) >= 3).sort((a, b) => a.views - b.views).slice(0, n);
  return { top: top.map(line), bottom: bottom.map(line) };
}

/** Ready videos of this channel in the library that are not online yet (the next choices). */
export function waitingVideos(lib: { business: string; title: string; ytTitle?: string; postedUrl?: string }[], c: Pick<CoachChannel, "channelKeys">, n = 12): string[] {
  return lib.filter((v) => c.channelKeys.includes(v.business) && !v.postedUrl).slice(0, n).map((v) => (v.ytTitle ?? v.title).slice(0, 100));
}

/** The channel's own section of productions/LEARNINGS.md (its last `max` characters). */
export function learningsSection(md: string, heading: string, max = 2000): string {
  const m = new RegExp(`^## ${heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "m").exec(md);
  if (!m) return "";
  const rest = md.slice(m.index + m[0].length);
  const end = rest.search(/\n## /);
  return (end >= 0 ? rest.slice(0, end) : rest).trim().slice(-max);
}
