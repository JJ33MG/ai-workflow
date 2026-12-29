// App-verkenner (Jarne, 29 Dec: "als we nog eens een app zouden maken, zouden we deze stappen denk ik moeten volgen. Ik wil
// ook een agent die hierover nadenkt 24/7"). Day and night it reads Apple's public charts and reviews for free; once a day
// it thinks up a few app ideas, under a small fixed cap. Only one that passes every step of the playbook becomes a proposal.
// Pure: no database, no network.

/** The most it may spend a day, in EUR cents. */
export const APP_CAP_CENTS = 15;
/** The dear call only starts with this much of the cap left, so its worst case (an answer asked twice) stays under it. */
export const DEAR_CALL_CENTS = 13;
/** The same for the second try of a day, whose answer may be shorter. */
export const SECOND_TRY_CENTS = 11;
export const YOUNG_DAYS = 540;
/** What its first ideas were (29 Dec): shapes the stores are full of. */
export const CROWDED = "translators, recipes or meal planning from a photo, language practice, habit, mood or budget trackers, subscription finders, note summarisers, generic assistants, photo filters, workout plans";

export interface PlaybookStep { id: "oneFeature" | "newWay" | "showable" | "valueFirst" | "paid"; nl: string; en: string }
/** Steps 1-4 from the video Jarne sent, step 5 ours. The order is the order on the dashboard. */
export const PLAYBOOK: PlaybookStep[] = [
  { id: "oneFeature", nl: "Eén ding, en verder niets", en: "ONE narrow feature and nothing else; a second feature is a fail" },
  { id: "newWay", nl: "Een makkelijkere manier om bestaande AI te gebruiken", en: "a new, clearly easier way to use an existing AI model (camera, voice, a message), never an own model and never just a chat box" },
  { id: "showable", nl: "In 5 seconden video te begrijpen, met een gratis weg naar de eerste gebruikers", en: "a stranger gets it from 5 seconds of screen video, and there is a named FREE road to the first 100 users (we have no ad budget and no creators to pay)" },
  { id: "valueFirst", nl: "Eerst laten zien wat het kan, pas daarna een account", en: "the user sees a real result before any sign-up or payment" },
  { id: "paid", nl: "Mensen betalen er al voor, en een gebruiker kost ons weinig", en: "a cited app in the DATA already earns money with something close, and our AI cost per paying user stays under 20% of the price" },
];
export const PASS_SCORE = 7;
/** The dream it works towards (Jarne, 29 Dec: "dat hij mij een idee geeft voor een app … dat we dat kunnen verkopen voor een paar miljoen"). Ranks the ideas; never replaces a step. */
export const POTENTIAL = "could it grow into a company someone buys for millions: a large worldwide audience, a reason to come back every day or week, recurring revenue, and something that gets harder to copy the more people use it (own data, habit, community)";

const GENRES: [number, string][] = [[6007, "Productivity"], [6013, "Health & Fitness"], [6012, "Lifestyle"], [6017, "Education"], [6002, "Utilities"],
  [6008, "Photo & Video"], [6003, "Travel"], [6000, "Business"], [6015, "Finance"], [6023, "Food & Drink"]];
export interface Chart { key: string; country: string; kind: "grossing" | "free"; genre: string; url: string }
export const CHARTS: Chart[] = ["us", "gb"].flatMap((country) => (["grossing", "free"] as const).flatMap((kind) => GENRES.map(([id, genre]) => ({
  key: `${country}:${kind}:${id}`, country, kind, genre, url: `https://itunes.apple.com/${country}/rss/top${kind}applications/limit=100/genre=${id}/json`,
}))));
/** The next charts in turn, wrapping round. */
export const nextCharts = (cursor: number, n = 2) => Array.from({ length: n }, (_, i) => CHARTS[(cursor + i) % CHARTS.length]);

export interface ChartApp { id: string; name: string; maker: string; url: string; genre: string; released: string | null; rank: number; about: string }
type Node = { label?: string; attributes?: Record<string, string> };
const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v : v ? [v] : []) as Record<string, unknown>[];
const entries = (body: unknown) => list((body as { feed?: { entry?: unknown } } | null)?.feed?.entry);
const text = (v: unknown) => String((v as Node | undefined)?.label ?? "").replace(/\s+/g, " ").trim();

export function parseChart(body: unknown, c: Chart): ChartApp[] {
  if (!(body as { feed?: unknown } | null)?.feed) throw new Error("geen lijst in het antwoord (formaat veranderd?)");
  return entries(body).flatMap((e, i) => {
    const id = (e.id as Node | undefined)?.attributes?.["im:id"];
    const name = text(e["im:name"]);
    if (!id || !name) return [];
    const t = Date.parse(text(e["im:releaseDate"]));
    return [{ id, name: name.slice(0, 80), maker: text(e["im:artist"]).slice(0, 60), url: `https://apps.apple.com/${c.country}/app/id${id}`, genre: c.genre,
      released: Number.isNaN(t) ? null : new Date(t).toISOString().slice(0, 10), rank: i + 1, about: text(e.summary).slice(0, 220) }];
  });
}

export const reviewsUrl = (country: string, id: string) => `https://itunes.apple.com/${country}/rss/customerreviews/page=1/id=${id}/sortby=mostrecent/json`;
/** Complaints only (1-2 stars), without who wrote them. */
export function parseComplaints(body: unknown, max = 4): string[] {
  return entries(body).filter((e) => { const r = Number(text(e["im:rating"])); return r >= 1 && r <= 2; })
    .map((e) => `${text(e.title)}: ${text(e.content)}`.slice(0, 220)).filter((t) => t.length > 40).slice(0, max);
}

export interface TrackedApp extends Omit<ChartApp, "rank"> { firstSeen: string; firstRank: number; best: number; last: number; lastSeen: string; grossing: boolean }
export interface Complaint { id: string; name: string; genre: string; url: string; at: string; quotes: string[] }
export interface AppIdea {
  title: string; pitch: string; feature: string; proofUrl: string; price: string; firstUsers: string;
  scores: Record<PlaybookStep["id"], number>; potential?: number; /** facts in its text the data does not show */ unconfirmed?: string[]; vote?: "goed" | "slecht"; voteWhy?: string; why: string; passed: boolean; failed: string[]; at: string;
}
export interface ScoutState {
  cursor: number; apps: Record<string, TrackedApp>; complaints: Complaint[]; ideas: AppIdea[];
  reads: number; since: string | null; lastReadAt: string | null; lastError: string | null; lastThinkDay: string | null;
  /** Rules it made for itself from Jarne's votes, the critic and what really happened to the apps it followed. */
  lessons: string[]; learnedAt: string | null;
}
export const emptyState = (): ScoutState => ({ cursor: 0, apps: {}, complaints: [], ideas: [], reads: 0, since: null, lastReadAt: null, lastError: null, lastThinkDay: null, lessons: [], learnedAt: null });

const days = (from: string, now: Date) => (now.getTime() - Date.parse(from)) / 86_400_000;

/** Puts one chart in the memory: only young apps are followed, and one not seen for 30 days is forgotten. */
export function track(apps: Record<string, TrackedApp>, found: ChartApp[], c: Chart, now: Date): Record<string, TrackedApp> {
  const at = now.toISOString();
  const out = Object.fromEntries(Object.entries(apps).filter(([, a]) => days(a.lastSeen, now) <= 30));
  for (const { rank, ...f } of found) {
    if (!f.released || days(f.released, now) > YOUNG_DAYS) continue;
    const old = out[f.id];
    out[f.id] = old
      ? { ...old, ...f, best: Math.min(old.best, rank), last: rank, lastSeen: at, grossing: old.grossing || c.kind === "grossing" }
      : { ...f, firstSeen: at, firstRank: rank, best: rank, last: rank, lastSeen: at, grossing: c.kind === "grossing" };
  }
  return out;
}

/** Young, high and earning first. */
export function risers(apps: Record<string, TrackedApp>, now: Date, max = 15): TrackedApp[] {
  const score = (a: TrackedApp) => (101 - a.best) + (a.grossing ? 60 : 0) + Math.max(0, 60 - days(a.released ?? "2000-01-01", now) / 6) + Math.max(0, a.firstRank - a.last) / 2;
  return Object.values(apps).sort((a, b) => score(b) - score(a)).slice(0, max);
}

/** Whose complaints to read next: the top 10 of a grossing chart, each at most once in 14 days. */
export const nextToRead = (found: ChartApp[], c: Chart, done: Complaint[], now: Date) =>
  c.kind !== "grossing" ? null : found.slice(0, 10).find((f) => !done.some((d) => d.id === f.id && days(d.at, now) < 14)) ?? null;

export const canThink = (s: ScoutState, day: string, now: Date) => s.lastThinkDay !== day && risers(s.apps, now, 5).length >= 5 && s.complaints.some((c) => c.quotes.length);

/** The critic's scores against the playbook: every step must hold, and the proof must be an app we really saw. */
export function judge(scores: Record<PlaybookStep["id"], number>, proofUrl: string, known: Set<string>): { passed: boolean; failed: string[] } {
  const failed = PLAYBOOK.filter((p) => !(scores[p.id] >= PASS_SCORE)).map((p) => p.nl);
  if (!known.has(proofUrl)) failed.push("Het bewijs is geen app die we zelf in de lijsten zagen");
  return { passed: !failed.length, failed };
}
export const stepsPassed = (i: Pick<AppIdea, "scores">) => PLAYBOOK.filter((p) => i.scores[p.id] >= PASS_SCORE).length;

/** What really happened: apps followed for 21 days or more that climbed, and those that sank or left the charts. */
export function outcomes(apps: Record<string, TrackedApp>, now: Date, max = 8): { up: TrackedApp[]; down: TrackedApp[] } {
  const old = Object.values(apps).filter((a) => days(a.firstSeen, now) >= 21);
  const gone = (a: TrackedApp) => days(a.lastSeen, now) > 7;
  const change = (a: TrackedApp) => (gone(a) ? -100 : a.firstRank - a.last);
  return { up: old.filter((a) => change(a) >= 15).sort((a, b) => change(b) - change(a)).slice(0, max), down: old.filter((a) => change(a) <= -15).sort((a, b) => change(a) - change(b)).slice(0, max) };
}

/** Is it getting better? Average steps passed (of 5) in the last 14 days against the 14 days before. */
export function progress(ideas: AppIdea[], now: Date): { now: number | null; before: number | null } {
  const avg = (from: number, to: number) => { const l = ideas.filter((i) => { const d = days(i.at, now); return d >= from && d < to; }); return l.length ? l.reduce((n, i) => n + stepsPassed(i), 0) / l.length : null; };
  return { now: avg(-1, 14), before: avg(14, 28) };
}

/** What the daily thinking carries over: its own lessons and Jarne's votes, his words first. */
export function memoryForModel(s: ScoutState): string {
  const votes = s.ideas.filter((i) => i.vote).slice(0, 15).map((i) => `- ${i.vote === "goed" ? "LIKED" : "REJECTED"} "${i.title}" (${i.pitch})${i.voteWhy ? `: "${i.voteWhy}"` : ""}`);
  const fell = s.ideas.filter((i) => !i.passed && !i.vote).slice(0, 9).map((i) => `- ${i.title}: ${i.why}`);
  return `${votes.length ? `THE FOUNDER'S OWN VOTES (heaviest weight):\n${votes.join("\n")}\n\n` : ""}${s.lessons.length ? `YOUR LESSONS SO FAR:\n${s.lessons.map((l) => `- ${l}`).join("\n")}\n\n` : ""}${fell.length ? `WHY YOUR LATEST IDEAS FELL (do not make these mistakes again):\n${fell.join("\n")}\n\n` : ""}`;
}

export const knownUrls = (s: ScoutState) => new Set([...Object.values(s.apps).map((a) => a.url), ...s.complaints.map((c) => c.url)]);

export function dataForModel(s: ScoutState, now: Date): string {
  return `RISING YOUNG APPS (public App Store charts):\n${risers(s.apps, now).map((a) => `- ${a.name} (${a.genre}, released ${a.released}, best rank ${a.best}${a.grossing ? " in top grossing" : " in top free"}) ${a.url} : ${a.about}`).join("\n")}\n\n` +
    `COMPLAINTS ABOUT APPS PEOPLE ALREADY PAY FOR (1-2 star reviews):\n${s.complaints.filter((c) => c.quotes.length).slice(0, 14).map((c) => `- ${c.name} (${c.genre}) ${c.url}\n${c.quotes.map((q) => `  "${q}"`).join("\n")}`).join("\n")}`;
}
