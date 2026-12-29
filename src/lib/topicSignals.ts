// One topic list for YouTube and SEO (Jarne, 29 Dec: "een route die op YouTube scoort krijgt een kostenpagina, en
// omgekeerd: kostenpagina's met zoekvolume krijgen een Short"). Joins RoamGem's own video numbers, the cost pages in
// roamgem.com's sitemap and Bing's real queries. The RoamGem YouTube coach, mkt-roadgem and roamgem-growth read the same
// list; an open signal is a Verbeterlijst item Claude's work block carries out, and it closes by itself once the page or
// the video exists. Pure; src/moneyChain.ts reads the sources.

export interface TopicVideo { title: string; views: number | null; url?: string; privacy?: string | null; publishedAt?: string }
export interface TopicQuery { query: string; impressions: number; clicks?: number }
export interface TopicInput { videos: TopicVideo[]; costSlugs: string[]; queries: TopicQuery[] }
export interface TopicSignal { key: string; topic: string; want: "cost-page" | "short"; why: string; score: number; url?: string }

/** A video scores from this many views; our Shorts' median is far lower. */
export const VIDEO_MIN_VIEWS = 300;
/** A query counts from this many impressions in Bing's window. */
export const QUERY_MIN_IMPRESSIONS = 5;

export const slugOf = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const PLACE = "[A-ZÀ-Þ][\\p{L}'’-]*(?:\\s+(?:di|de|del|da|la|le|the|of)?\\s*[A-ZÀ-Þ][\\p{L}'’-]*)*";
const ROUTE_RE = new RegExp(`(${PLACE})\\s+(?:to|→)\\s+(${PLACE})`, "u");
const PLACE_RE = new RegExp(`(?:goes to|trip to|plan to|costs? to|hours? from)\\s+(?:the\\s+)?(${PLACE})`, "u");
const trim = (s: string) => s.replace(/[.\s]+$/, "");

/** "Zagreb to Split: the toll-free road…" -> { from, to }; "Everyone goes to Hallstatt." -> { to }; else null. */
export function topicOf(title: string): { from?: string; to: string } | null {
  const place = PLACE_RE.exec(title);
  if (place) return { to: trim(place[1]) };
  const r = ROUTE_RE.exec(title);
  return r ? { from: trim(r[1]), to: trim(r[2]) } : null;
}

const pair = (slug: string) => { const k = slug.indexOf("-to-"); return k < 0 ? null : { from: slug.slice(0, k), to: slug.slice(k + 4) }; };

export function topicSignals(i: TopicInput): TopicSignal[] {
  const pages = i.costSlugs.map(pair).filter((p): p is { from: string; to: string } => p !== null);
  const out: TopicSignal[] = [];
  const add = (s: TopicSignal) => { const had = out.find((x) => x.key === s.key); if (!had) out.push(s); else if (s.score > had.score) Object.assign(had, s); };
  const seen = i.videos.map((v) => ({ v, t: topicOf(v.title) })).filter((x) => x.t !== null) as { v: TopicVideo; t: { from?: string; to: string } }[];
  for (const { v, t } of seen) {
    if ((v.views ?? 0) < VIDEO_MIN_VIEWS || (v.privacy && v.privacy !== "public")) continue;
    const to = slugOf(t.to), from = t.from ? slugOf(t.from) : null;
    if (pages.some((p) => p.to === to && (!from || p.from === from))) continue;
    add({ key: `cost-page:${from ? `${from}-to-` : ""}${to}`, topic: t.from ? `${t.from} to ${t.to}` : t.to, want: "cost-page", score: v.views ?? 0, url: v.url,
      why: `"${v.title}" haalde ${(v.views ?? 0).toLocaleString("nl-BE")} weergaven en er is geen kostenpagina ${t.from ? "van deze route" : `met ${t.to} als eindpunt`}` });
  }
  for (const q of i.queries) {
    if (q.impressions < QUERY_MIN_IMPRESSIONS) continue;
    const text = slugOf(q.query);
    // The cost page whose start and destination both stand in the query.
    const hit = pages.find((p) => text.includes(p.to) && text.includes(p.from));
    if (!hit || seen.some(({ t }) => slugOf(t.to) === hit.to && (!t.from || slugOf(t.from) === hit.from))) continue;
    add({ key: `short:${hit.from}-to-${hit.to}`, topic: `${hit.from} to ${hit.to}`, want: "short", score: q.impressions, url: `https://roamgem.com/costs/${hit.from}-to-${hit.to}`,
      why: `"${q.query}" had ${q.impressions} vertoningen in Bing, de kostenpagina bestaat, en er is nog geen Short over` });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** The same block in every prompt that picks a topic; "" without a signal. */
export function topicLines(list: TopicSignal[], n = 6): string {
  if (!list.length) return "";
  return `Shared topic list of YouTube and SEO (own numbers; pick from here before inventing a topic):\n${list.slice(0, n).map((s) => `- ${s.topic}: needs ${s.want === "cost-page" ? "a cost page" : "a Short"}. ${s.why}`).join("\n")}`;
}
