// How often does a young channel succeed per subject? (Jarne, 29 Dec, on Black Box's new subject: "zodat een percentage van
// slagen zo hoog mogelijk is"; "de studie zo goed mogelijk … geen fouten"). The newcomers scan only finds winners.
//
// Design, fixed on 29 Dec before the first number came in (reviewed by a second reader; docs/youtube-slaagkans-studie.md):
// every day we enrol young channels from uploads of 2-9 days old, before anybody knows how those do, and 30 days later we
// read exactly those videos again. Deleted or private counts as 0 views. So every video is judged at the same age and a
// channel that stops or disappears still counts. No rates are shown before END: a running score invites a false winner.
import type { ChannelProfile, PublicVideo } from "../integrations/youtube.js";

export const ODDS_KEY = "youtube.odds";
export const ENROL_UNTIL = "2027-01-18";   // last day of new channels
export const END = "2027-02-18";           // every enrolled video has been read again
export const TOPICS_A_DAY = 3;
export const MAX_START = 90;               // days since the channel's first long video
export const FOLLOW_DAYS = 30;
export const WORKS = 5000;                 // median views of the enrolled videos at about 5 weeks
export const ALSO = [1000, 10_000, 25_000];
export const MIN_N = 60;                   // effective number of channels
export const LONG = 240;
export const DAY_UNITS = 2500;             // stop before this many quota units in a run
const DAY = 86_400_000;

/** Candidate subjects, 4 plain search phrases each; no "explained" or "documentary", which would compare formats instead. */
export const TOPICS: { id: string; label: string; about: string; queries: [string, string, string, string] }[] = [
  { id: "battles", label: "Slimme veldslagen en listen", about: "battles, sieges and military cunning in history", queries: ["ancient battle", "battle tactics history", "famous siege", "military deception history"] },
  { id: "escapes", label: "Ontsnappingen", about: "real escapes from prisons, camps and countries", queries: ["prison escape", "great escape history", "escaped from prison camp", "impossible escape"] },
  { id: "maps", label: "Landen en kaarten", about: "countries, borders and geography", queries: ["strange borders", "why this country", "geography of countries", "map history"] },
  { id: "engineering", label: "Bouwwerken en rampen", about: "structures, machines and engineering failures", queries: ["engineering disaster", "how it was built", "megaproject", "bridge collapse"] },
  { id: "survival", label: "Overleven", about: "real survival stories", queries: ["survival story", "lost at sea", "survived alone", "expedition disaster"] },
  { id: "heists", label: "Roof en oplichting", about: "real heists, frauds and con artists", queries: ["bank heist", "con artist", "biggest fraud", "art theft"] },
  { id: "civilizations", label: "Oude beschavingen", about: "ancient civilizations and daily life in the past", queries: ["ancient civilization", "daily life in ancient rome", "ancient egypt history", "medieval life"] },
  { id: "companies", label: "Opkomst en val van bedrijven", about: "how companies rose or failed", queries: ["why company failed", "rise and fall of company", "business history", "how the brand died"] },
  { id: "animals", label: "Dieren", about: "animals and how they live or evolved", queries: ["animal behavior", "why animals", "animal evolution", "deep sea creatures"] },
  { id: "space", label: "Ruimte", about: "space and the universe", queries: ["planets universe", "black hole", "space mission history", "solar system"] },
  { id: "mysteries", label: "Onopgeloste raadsels", about: "unsolved mysteries of history", queries: ["unsolved mystery", "lost treasure", "vanished without a trace", "history mystery"] },
  { id: "mind", label: "Psychologie", about: "psychology and human behaviour", queries: ["psychology of", "human behavior", "why people", "mind tricks"] },
];

export interface Enrolled {
  id: string; topic: string; title: string; startAt: string; enrolledAt: string;
  /** The long videos uploaded in the enrolment window; their number is also how much more often this channel could be found. */
  videoIds: string[];
  /** Two judges that never see a number of views; false or null (they disagree) stays out of the main result. */
  fits: boolean | null;
  result?: { at: string; median: number; gone: number };
}
export interface OddsState { startedAt: string; at: string; channels: Enrolled[]; runs: Record<string, { at: string; n: number }> }

/** The least recently sampled subjects first. */
export const nextTopics = (runs: OddsState["runs"], n = TOPICS_A_DAY) => [...TOPICS].sort((a, b) => (runs[a.id]?.at ?? "").localeCompare(runs[b.id]?.at ?? "")).slice(0, n);
/** Uploads of 2 to 9 days old: fresh enough that search still shows the ones nobody watched. */
export const window = (now: Date) => ({ after: new Date(now.getTime() - 9 * DAY), before: new Date(now.getTime() - 2 * DAY) });
/** Each phrase gets medium (4-20 min) and long (20+) in turn. */
export const lengthFor = (query: number, run: number): "medium" | "long" => ((query + run) % 2 ? "long" : "medium");

/** Worth reading: made recently, or an older channel with so few videos that we can see its real start. */
export const maybeYoung = (list: ChannelProfile[], now: Date) => list.filter((c) => now.getTime() - Date.parse(c.createdAt) <= MAX_START * DAY || (c.videos ?? 999) <= 50);

export function enrol(c: ChannelProfile, topic: string, videos: PublicVideo[], complete: boolean, now: Date): Enrolled | null {
  const long = videos.filter((v) => v.seconds >= LONG).sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
  if (!long.length) return null;
  // When the list is cut at 50 the first upload is out of sight: then the channel's own date must be young.
  const startAt = complete ? long[0].publishedAt : c.createdAt;
  if (now.getTime() - Date.parse(startAt) > MAX_START * DAY) return null;
  const { after, before } = window(now);
  const ids = long.filter((v) => Date.parse(v.publishedAt) >= after.getTime() && Date.parse(v.publishedAt) <= before.getTime()).map((v) => v.id);
  return ids.length ? { id: c.id, topic, title: c.title, startAt, enrolledAt: now.toISOString(), videoIds: ids, fits: null } : null;
}

export const due = (list: Enrolled[], now: Date) => list.filter((c) => !c.result && now.getTime() - Date.parse(c.enrolledAt) >= FOLLOW_DAYS * DAY - 2 * 3_600_000);

export const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };
/** A video YouTube no longer gives (deleted, private, channel gone) had no success: 0 views. */
export function follow(c: Enrolled, views: Map<string, number>, now: Date): Enrolled {
  return { ...c, result: { at: now.toISOString(), median: median(c.videoIds.map((id) => views.get(id) ?? 0)), gone: c.videoIds.filter((id) => !views.has(id)).length } };
}

/** Share that reaches the bar. A channel with m uploads in the window was m times as easy to find, so it weighs 1/m. */
export function rate(list: Enrolled[], bar = WORKS): { n: number; nEff: number; p: number } {
  const xs = list.filter((c) => c.result).map((c) => ({ w: 1 / c.videoIds.length, y: c.result!.median >= bar ? 1 : 0 }));
  const w = xs.reduce((s, x) => s + x.w, 0), w2 = xs.reduce((s, x) => s + x.w * x.w, 0);
  return { n: xs.length, nEff: w2 ? (w * w) / w2 : 0, p: w ? xs.reduce((s, x) => s + x.w * x.y, 0) / w : 0 };
}

/** Wilson interval as fractions. */
export function wilson(p: number, n: number, z = 1.96): [number, number] {
  if (n <= 0) return [0, 1];
  const d = 1 + (z * z) / n, mid = p + (z * z) / (2 * n), w = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [Math.max(0, (mid - w) / d), Math.min(1, (mid + w) / d)];
}
/** Newcombe's interval for the difference a - b. */
export function diffLow(a: { p: number; nEff: number }, b: { p: number; nEff: number }, z: number): number {
  const [la] = wilson(a.p, a.nEff, z), [, ub] = wilson(b.p, b.nEff, z);
  return a.p - b.p - Math.sqrt((a.p - la) ** 2 + (ub - b.p) ** 2);
}
/** Two-sided 5% over the 11 comparisons a leader has to win (Bonferroni). */
export const Z_ALL = 2.84;

export interface TopicResult { id: string; label: string; enrolled: number; unclear: number; n: number; nEff: number; pct: number; low: number; high: number; also: { bar: number; pct: number }[] }
const pct = (x: number) => Math.round(x * 100);
export function results(list: Enrolled[]): TopicResult[] {
  return TOPICS.map((t) => {
    const all = list.filter((c) => c.topic === t.id), yes = all.filter((c) => c.fits === true), r = rate(yes), [lo, hi] = wilson(r.p, r.nEff);
    return { id: t.id, label: t.label, enrolled: yes.length, unclear: all.filter((c) => c.fits === null).length, n: r.n, nEff: Math.round(r.nEff), pct: pct(r.p), low: pct(lo), high: pct(hi),
      also: ALSO.map((bar) => ({ bar, pct: pct(rate(yes, bar).p) })) };
  }).sort((a, b) => b.low - a.low);
}

/** The rule fixed beforehand: a subject wins only when it beats every other one beyond chance and stays first at 1,000 and 10,000 views. */
export function verdict(list: Enrolled[], now: Date): { state: "loopt" | "te weinig" | "winnaar" | "gelijkspel"; ids: string[] } {
  if (now.toISOString().slice(0, 10) < END || list.some((c) => !c.result)) return { state: "loopt", ids: [] };
  const by = (bar: number) => TOPICS.map((t) => ({ id: t.id, ...rate(list.filter((c) => c.topic === t.id && c.fits === true), bar) })).sort((a, b) => b.p - a.p);
  const main = by(WORKS);
  if (main.some((t) => t.nEff < MIN_N)) return { state: "te weinig", ids: main.filter((t) => t.nEff < MIN_N).map((t) => t.id) };
  const [top, ...rest] = main;
  const close = rest.filter((o) => diffLow(top, o, Z_ALL) <= 0).map((o) => o.id);
  return !close.length && [1000, 10_000].every((b) => by(b)[0].id === top.id) ? { state: "winnaar", ids: [top.id] } : { state: "gelijkspel", ids: [top.id, ...close] };
}

/** What the dashboard may show: while the study runs only how many channels are in it, never how they do. */
export function oddsView(s: OddsState | null, now: Date) {
  const list = s?.channels ?? [], v = verdict(list, now), open = v.state === "loopt";
  const rows = results(list);
  return { at: s?.at ?? null, end: END, enrolUntil: ENROL_UNTIL, state: v.state, winners: v.ids.map((id) => TOPICS.find((t) => t.id === id)!.label), minimum: MIN_N,
    topics: open ? TOPICS.map((t) => { const r = rows.find((x) => x.id === t.id)!; return { id: t.id, label: t.label, enrolled: r.enrolled, unclear: r.unclear }; }) : rows };
}

// ---------- The quick look (29 Dec, Jarne: "ik wil dat die studie vandaag gebeurt"), apart from the study above ----------
// Channels are found through uploads of 2-9 days old, never through their views; the outcome is what their long videos of
// 14-120 days old reached. Weaker than the study: channels that already stopped are missing and video ages differ.
export const QUICK_KEY = "youtube.odds.quick";
export const QUICK_TOPICS = ["heists", "escapes", "battles", "survival", "mysteries", "engineering"];
export const QUICK_MAX_START = 180;
export const QUICK_UNITS = 1700;
export interface QuickChannel { id: string; topic: string; title: string; subscribers: number | null; startAt: string; startKnown: boolean; fits: boolean | null; videos: { title: string; days: number; seconds: number; views: number }[] }
export interface QuickState { at: string; units: number; errors: string[]; channels: QuickChannel[] }

export function quickChannel(c: ChannelProfile, topic: string, videos: PublicVideo[], complete: boolean, now: Date): QuickChannel | null {
  const long = videos.filter((v) => v.seconds >= LONG).sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));
  if (!long.length) return null;
  const startAt = complete ? long[0].publishedAt : c.createdAt;
  if (now.getTime() - Date.parse(startAt) > QUICK_MAX_START * DAY) return null;
  return { id: c.id, topic, title: c.title, subscribers: c.subscribers, startAt, startKnown: complete, fits: null,
    videos: long.map((v) => ({ title: v.title.slice(0, 120), days: Math.round(((now.getTime() - Date.parse(v.publishedAt)) / DAY) * 10) / 10, seconds: v.seconds, views: v.views })) };
}
export const quickMedian = (c: QuickChannel) => { const v = c.videos.filter((x) => x.days >= 14 && x.days <= 120).map((x) => x.views); return v.length >= 3 ? median(v) : null; };
export function quickResults(list: QuickChannel[]) {
  return QUICK_TOPICS.map((id) => {
    const all = list.filter((c) => c.topic === id), m = all.filter((c) => c.fits === true).map(quickMedian).filter((x): x is number => x != null), k = m.filter((x) => x >= WORKS).length, [lo, hi] = wilson(m.length ? k / m.length : 0, m.length);
    return { id, label: TOPICS.find((t) => t.id === id)!.label, found: all.length, fits: all.filter((c) => c.fits === true).length, n: m.length, works: k, pct: m.length ? pct(k / m.length) : 0, low: pct(lo), high: pct(hi), median: m.length ? median(m) : null };
  }).sort((a, b) => b.low - a.low);
}
