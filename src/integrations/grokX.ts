// Grok as the Brain's eyes on X and the whole web (Jarne, 12 Dec): dormant until XAI_API_KEY is set. X Search costs
// $5 per 1,000 posts fetched and web search $5 per 1,000 calls, plus tokens (the cheapest model, a setting for this
// source only), so a few questions a day, each asking as much as one question can:
// - 3 market questions a day (window: the last 8 hours), with x_search and web_search: warnings (rug, scam, hack, …)
//   about the coins the paper portfolio holds or the trader marked "instappen"/"twijfel" in the last 24 hours, what the
//   web says about them (hacks, delistings, team news, listings, unlocks), and the most important ticker mentions by
//   known accounts (at most 15 posts: followers, likes, paid or not).
// - 1 research question a day: what is new and useful for a learning memecoin trader. Ideas are only shown for review;
//   one that maps to an existing feature becomes a candidate lesson for the walk-forward test, nothing more.
// Order within the cap: warnings first, then mentions, then research; a question is skipped when less than its expected
// cost (the last real cost of that kind, else 6 cents) is left. The cap and the number of questions are the setting
// "learner.grok" (admin only). Its own HTTP client (not Claude), so its cost is
// recorded here as "grok_x" and counts towards the daily API budget. Hard cap: €0.35 a day (about €10 a month).
// Read-only, paper only.
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { assertApiBudget, recordCost } from "../lib/budget.js";
import { grokCostCents, parseGrokResponse } from "../lib/grok.js";
import { startOfDay, toEurCents } from "../lib/money.js";

const API = "https://api.x.ai/v1/responses";
export const GROK_X_CATEGORY = "grok_x";
/** Default hard cap per day in euro cents (€0.35, about €10 a month). */
export const GROK_X_DAILY_CAP_CENTS = 35;
/**
 * The cap and the number of questions a day are one setting, read at run time (Jarne, 12 Dec): only an admin request
 * (POST /api/learner/grok) changes it; the Brain itself never writes it. Defaults: €0.35, 3 market and 1 research question.
 */
export const GROK_SETTINGS_KEY = "learner.grok";
export interface GrokSettings { capCents: number; marketPerDay: number; researchPerDay: number }
export const GROK_DEFAULTS: GrokSettings = { capCents: GROK_X_DAILY_CAP_CENTS, marketPerDay: 3, researchPerDay: 1 };
const LIMITS = { capCents: [0, 2000], marketPerDay: [0, 24], researchPerDay: [0, 24] } as const;
/** A question's expected cost until one of its kind has a real cost. */
export const DEFAULT_EXPECTED_CENTS = 6;
/** Each market question covers the last 8 hours at the default 3 a day (24 hours spread over the questions, at least 1). */
export const WINDOW_MIN = 480;
export const windowMin = (marketPerDay: number) => Math.max(60, Math.round((24 * 60) / Math.max(1, marketPerDay)));
/** The jobs run every hour (market at :14, research at :31) and skip unless due: spread evenly over the day from 02:00 and 12:00 Prague. */
export const MARKET_OFFSET_H = 2;
export const RESEARCH_OFFSET_H = 12;
export const MARKET_MINUTE = 14;
/** At most this many posts per market answer (the most important first), and per research answer. */
export const MAX_POSTS = 15;
export const MAX_RESEARCH_POSTS = 10;
/** At most this many coins asked about for warnings. */
export const MAX_WATCH = 10;
const euro = (c: number) => `€${(c / 100).toFixed(2).replace(".", ",")}`;
/** How the dashboard names the schedule (by default "Grok: 3 marktvragen + 1 onderzoeksvraag per dag, max €0,35/dag, X + hele web"). */
export const scheduleText = (s: GrokSettings = GROK_DEFAULTS) =>
  `Grok: ${s.marketPerDay} marktvra${s.marketPerDay === 1 ? "ag" : "gen"} + ${s.researchPerDay} onderzoeksvra${s.researchPerDay === 1 ? "ag" : "gen"} per dag, max ${euro(s.capCents)}/dag, X + hele web`;
export const GROK_SCHEDULE_TEXT = scheduleText();

/** The setting as stored, with the defaults for anything missing or out of range. */
export async function loadGrokSettings(): Promise<GrokSettings> {
  const raw = (await getSetting<Partial<GrokSettings>>(GROK_SETTINGS_KEY)) ?? {};
  const out = { ...GROK_DEFAULTS };
  for (const k of Object.keys(LIMITS) as (keyof GrokSettings)[]) {
    const v = Number(raw[k]);
    if (raw[k] != null && Number.isFinite(v) && v >= LIMITS[k][0] && v <= LIMITS[k][1]) out[k] = k === "capCents" ? v : Math.round(v);
  }
  return out;
}

/** Only for the admin endpoint: checks every value and stores the whole setting. Throws on a bad value. */
export async function saveGrokSettings(input: Partial<Record<keyof GrokSettings, unknown>>): Promise<GrokSettings> {
  const next = { ...(await loadGrokSettings()) };
  for (const k of Object.keys(LIMITS) as (keyof GrokSettings)[]) {
    if (input[k] === undefined) continue;
    const v = Number(input[k]);
    if (!Number.isFinite(v) || v < LIMITS[k][0] || v > LIMITS[k][1] || (k !== "capCents" && !Number.isInteger(v))) throw new Error(`${k} moet tussen ${LIMITS[k][0]} en ${LIMITS[k][1]} liggen`);
    next[k] = v;
  }
  await setSetting(GROK_SETTINGS_KEY, next);
  return next;
}

export const isGrokXConfigured = () => Boolean(config.grok.apiKey);

/** market = warnings + web findings + mentions; warnings = only the watched coins (when a full market question does not fit); research = ideas. */
export type GrokKind = "market" | "warnings" | "research";

export interface XPost {
  account: string; followers: number | null; ticker: string; contract: string | null; postedAt: Date; url: string | null;
  /** Likes (or other engagement) when the post shows them */
  likes: number | null;
  /** Looks paid or sponsored (#ad, "sponsored", "partner"); null when not known */
  paid: boolean | null;
  sources: string[];
}
/** A coin asked about for warnings: its ticker and/or its contract. */
export interface XWatch { ticker: string | null; contract: string | null }
export interface XWarning { ticker: string | null; contract: string | null; reason: string; url: string | null; postedAt: Date; sources: string[] }
export const FINDING_TYPES = ["hack", "delisting", "team", "listing", "unlock", "other"] as const;
export interface WebFinding { ticker: string | null; contract: string | null; type: (typeof FINDING_TYPES)[number]; finding: string; url: string | null; publishedAt: Date | null; sources: string[] }
export interface MarketAnswer { posts: XPost[]; warnings: XWarning[]; findings: WebFinding[] }
export interface GrokIdea { idea: string; why: string; evidenceUrl: string | null; testableAs: string | null }

const stamp = (d: Date) => `${d.toISOString().slice(0, 16)}Z`;
const watchText = (w: XWatch) => [w.ticker ? `$${w.ticker}` : null, w.contract ? `contract ${w.contract}` : null].filter(Boolean).join(" / ");
const handles = (accounts: string[]) => accounts.slice(0, 10).map((a) => a.replace(/^@/, ""));
const SYSTEM = "You report facts from X posts and web pages only. Never guess: a field you cannot see in a source is null. Answer with JSON only, no other text.";

/**
 * A market question: x_search (from the window's first day) and web_search, at most 2 search rounds. With `mentions`
 * false only the watched coins are asked about (the cheaper question when the cap is nearly used).
 */
export function marketBody(o: { model: string; accounts: string[]; now: Date; watch?: XWatch[]; mentions?: boolean; windowMin?: number }) {
  const from = new Date(o.now.getTime() - (o.windowMin ?? WINDOW_MIN) * 60_000);
  const watch = (o.watch ?? []).filter((w) => w.ticker || w.contract).slice(0, MAX_WATCH);
  const mentions = o.mentions !== false;
  const x: Record<string, unknown> = { type: "x_search", from_date: from.toISOString().slice(0, 10) };
  // Only the accounts in the setting when mentions alone are asked; warnings may come from anyone.
  if (o.accounts.length && !watch.length) x.allowed_x_handles = handles(o.accounts);
  const who = o.accounts.length ? `these accounts: ${handles(o.accounts).map((a) => `@${a}`).join(", ")}` : "well-known crypto accounts (more than 50,000 followers)";
  const span = `between ${stamp(from)} and ${stamp(o.now)} (UTC)`;
  const parts: string[] = [];
  if (watch.length) {
    parts.push(`Coins to check: ${watch.map(watchText).join("; ")}.`,
      `1. Warnings: does any X post ${span} warn about one of these coins? A warning is a post saying it is a rug pull, scam, hack, exploit or honeypot, or that the dev sold or the team dumped. ` +
      `Only warnings a post actually makes; give each in "warnings" with the coin's ticker and contract as listed here.`,
      `2. The web: search the web (news sites, forums, project sites, scam trackers, on-chain explorers you can read) for each of these coins: hacks, delistings, team news, listings, unlock dates. ` +
      `Give each fact in "findings" with "type" one of ${FINDING_TYPES.join(", ")} and the date it was published.`);
  }
  if (mentions) {
    parts.push(`${watch.length ? "3. " : ""}Mentions: which posts on X by ${who} mentioned a crypto ticker or token contract ${span}? ` +
      `Give at most ${MAX_POSTS} posts, the most important first (biggest accounts and most engagement). For each post the likes (or other engagement) if visible, else null, ` +
      `and "paid": true if it looks paid or sponsored (#ad, "sponsored", "partner"), false if it does not, null if you cannot tell.`);
  }
  const shape = "{" + [
    mentions ? `"posts":[{"account":"handle","followers":123,"likes":45,"paid":false,"ticker":"PEPE","contract":"address or null","postedAt":"ISO time","url":"post url","sources":["url"]}]` : null,
    watch.length ? `"warnings":[{"ticker":"PEPE","contract":"address or null","reason":"short reason from the post","url":"post url","postedAt":"ISO time","sources":["url"]}]` : null,
    watch.length ? `"findings":[{"ticker":"PEPE","contract":"address or null","type":"hack","finding":"short fact","url":"page url","publishedAt":"ISO time or null","sources":["url"]}]` : null,
  ].filter(Boolean).join(",") + "}";
  return {
    model: o.model,
    input: [
      { role: "system", content: SYSTEM },
      { role: "user", content: `${parts.join("\n")}\nAnswer as ${shape}. Empty lists if none.` },
    ],
    tools: [x, { type: "web_search" }],
    max_turns: 2,
  };
}

/** Kept for the tests and callers of the X-only form: the market question with mentions (and warnings when coins are given). */
export const xSearchBody = marketBody;

/** The research question: x_search (last 7 days, at most 10 posts) and web_search; ideas with a feature they could be tested as. */
export function researchBody(o: { model: string; now: Date; features: string[] }) {
  const from = new Date(o.now.getTime() - 7 * 86_400_000);
  return {
    model: o.model,
    input: [
      { role: "system", content: SYSTEM },
      { role: "user", content: "Search X (at most 10 posts) and the web for what is new and useful for a learning memecoin and crypto trader that copies wallets and tests its own lessons on paper: " +
        "research, write-ups or data on what comes before pumps, rug pulls and dumps; when to sell; and new free data sources or APIs. Only ideas a source actually supports. " +
        `"testable_as": when the idea can be tested as one of these features, the feature and whether it should win or lose, as "feature=value:win" or "feature=value:lose"; else null. Features: ${o.features.join(", ")}. ` +
        `Answer as {"ideas":[{"idea":"short idea","why":"why it could help","evidence_url":"url","testable_as":"dexboost=ja:lose or null"}]}. At most 5 ideas. Empty list if none.` },
    ],
    tools: [{ type: "x_search", from_date: from.toISOString().slice(0, 10) }, { type: "web_search" }],
    max_turns: 2,
  };
}

const ADDR = /^[0-9A-Za-z]{5,64}$/;
const contractOf = (x: unknown) => (typeof x === "string" && ADDR.test(x) && x !== "null" ? x : null);
const tickerOf = (x: unknown) => { const t = String(x ?? "").replace(/^\$/, "").toUpperCase().trim(); return /^[A-Z0-9]{2,12}$/.test(t) ? t : null; };
const xUrlOf = (x: unknown) => (typeof x === "string" && /^https:\/\/(x|twitter)\.com\//.test(x) ? x : null);
const webUrlOf = (x: unknown) => (typeof x === "string" && /^https?:\/\/[^\s"<>]{3,500}$/.test(x) ? x : null);
const sourcesOf = (x: unknown) => (Array.isArray(x) ? [...new Set(x.map(webUrlOf).filter((u): u is string => Boolean(u)))].slice(0, 5) : []);
const countOf = (x: unknown) => { const n = typeof x === "string" ? Number(x.replace(/[,_\s]/g, "")) : Number(x); return x != null && x !== "" && Number.isFinite(n) && n >= 0 ? Math.round(n) : null; };
const boolOf = (x: unknown) => (x === true || x === "true" ? true : x === false || x === "false" ? false : null);
const textOf = (x: unknown, max: number) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const dateOf = (x: unknown) => { const t = Date.parse(String(x ?? "")); return Number.isFinite(t) ? new Date(t) : null; };

function jsonOf(text: string): Record<string, unknown> | null {
  const m = text.replace(/```(?:json)?/g, "").match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { const r = JSON.parse(m[0]); return r && typeof r === "object" ? (r as Record<string, unknown>) : null; } catch { return null; }
}
const listOf = (r: Record<string, unknown> | null, k: string) => (Array.isArray(r?.[k]) ? (r![k] as unknown[]).map((x) => (x ?? {}) as Record<string, unknown>) : []);

/** The posts, warnings and web findings from a market answer (plain JSON or in a code block); anything incomplete is dropped. */
export function parseMarketAnswer(text: string): MarketAnswer {
  const r = jsonOf(text);
  const posts = listOf(r, "posts").flatMap((o): XPost[] => {
    const account = String(o.account ?? "").replace(/^@/, "").trim();
    const ticker = tickerOf(o.ticker);
    const at = dateOf(o.postedAt);
    if (!/^\w{1,30}$/.test(account) || !ticker || !at) return [];
    return [{ account, followers: countOf(o.followers), ticker, contract: contractOf(o.contract), postedAt: at, url: xUrlOf(o.url), likes: countOf(o.likes), paid: boolOf(o.paid), sources: sourcesOf(o.sources) }];
  }).slice(0, MAX_POSTS);
  const warnings = listOf(r, "warnings").flatMap((o): XWarning[] => {
    const ticker = tickerOf(o.ticker), contract = contractOf(o.contract), reason = textOf(o.reason, 200), at = dateOf(o.postedAt);
    if ((!ticker && !contract) || !reason || !at) return [];
    return [{ ticker, contract, reason, url: xUrlOf(o.url), postedAt: at, sources: sourcesOf(o.sources) }];
  });
  const findings = listOf(r, "findings").flatMap((o): WebFinding[] => {
    const ticker = tickerOf(o.ticker), contract = contractOf(o.contract), finding = textOf(o.finding, 300);
    if ((!ticker && !contract) || !finding) return [];
    const type = (FINDING_TYPES as readonly string[]).includes(String(o.type)) ? (o.type as WebFinding["type"]) : "other";
    return [{ ticker, contract, type, finding, url: webUrlOf(o.url), publishedAt: dateOf(o.publishedAt), sources: sourcesOf(o.sources) }];
  });
  return { posts, warnings, findings };
}

/** Only the posts. */
export const parseXPosts = (text: string): XPost[] => parseMarketAnswer(text).posts;

/** The ideas from a research answer; an idea without text is dropped, "testable_as" kept only in the form feature=value:win|lose. */
export function parseIdeas(text: string): GrokIdea[] {
  return listOf(jsonOf(text), "ideas").flatMap((o): GrokIdea[] => {
    const idea = textOf(o.idea, 300);
    if (!idea) return [];
    const t = textOf(o.testable_as, 80);
    return [{ idea, why: textOf(o.why, 400), evidenceUrl: webUrlOf(o.evidence_url), testableAs: /^[a-z0-9]+=[^:&\s]+:(win|lose)$/.test(t) ? t : null }];
  }).slice(0, 5);
}

/** What this source spent today, in euro cents. */
export async function grokXSpentToday(now = new Date()): Promise<number> {
  const rows = await db.cost.findMany({ where: { category: GROK_X_CATEGORY, occurredAt: { gte: startOfDay(now, config.timezone) } }, select: { amountCents: true, currency: true } });
  return rows.reduce((a, r) => a + toEurCents(r.amountCents, r.currency), 0);
}

/** A question's expected cost in euro cents: the last real cost of that kind, else 6 cents. */
export async function expectedCents(kind: GrokKind): Promise<number> {
  const last = await db.cost.findFirst({ where: { category: GROK_X_CATEGORY, data: { path: ["kind"], equals: kind } }, orderBy: { occurredAt: "desc" }, select: { amountCents: true, currency: true } });
  return last ? toEurCents(last.amountCents, last.currency) : DEFAULT_EXPECTED_CENTS;
}

/** The hour and minute in Prague (the scheduler's time zone). */
function localTime(now: Date): { h: number; m: number } {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: config.timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  return { h: Number(parts.find((p) => p.type === "hour")?.value ?? 0), m: Number(parts.find((p) => p.type === "minute")?.value ?? 0) };
}

/** The Prague hours of n questions a day, spread evenly from the offset (3 market questions: 02, 10 and 18). */
export function slotHours(perDay: number, offset: number): number[] {
  const n = Math.max(0, Math.min(24, Math.round(perDay)));
  return [...new Set(Array.from({ length: n }, (_, k) => Math.floor(offset + (k * 24) / n) % 24))].sort((a, b) => a - b);
}

/** Is a question due in this hour (Prague)? */
export const isDue = (now: Date, perDay: number, offset: number) => slotHours(perDay, offset).includes(localTime(now).h);

/** Market questions still to come today (after now). Research leaves room for them. */
export function marketQuestionsLeft(now: Date, perDay = GROK_DEFAULTS.marketPerDay): number {
  const { h, m } = localTime(now);
  return slotHours(perDay, MARKET_OFFSET_H).filter((x) => x > h || (x === h && MARKET_MINUTE > m)).length;
}

/** A question of these kinds already asked in the last 55 minutes (a re-run of the same hour asks nothing). */
async function askedRecently(kinds: GrokKind[], now: Date) {
  const since = new Date(now.getTime() - 55 * 60_000);
  for (const kind of kinds) {
    if (await db.cost.findFirst({ where: { category: GROK_X_CATEGORY, occurredAt: { gte: since, lte: now }, data: { path: ["kind"], equals: kind } }, select: { id: true } })) return true;
  }
  return false;
}

/**
 * Pure: which question fits within the cap. Warnings first: the full market question when it fits, else only the
 * watched coins when that fits. Research only when it fits next to the market questions still to come today.
 */
export function planQuestion(i: { want: "market" | "research"; spentCents: number; expected: Record<GrokKind, number>; watched: number; marketLeft: number; capCents?: number }): GrokKind | null {
  const cap = i.capCents ?? GROK_X_DAILY_CAP_CENTS;
  const fits = (c: number) => i.spentCents + c <= cap;
  if (i.want === "research") return fits(i.expected.research + i.marketLeft * i.expected.market) ? "research" : null;
  if (fits(i.expected.market)) return "market";
  return i.watched > 0 && fits(i.expected.warnings) ? "warnings" : null;
}

async function ask(kind: GrokKind, body: object, agentId: string, now: Date, fetchImpl?: typeof fetch, businessId?: string) {
  await assertApiBudget();
  const res = await (fetchImpl ?? fetch)(API, {
    method: "POST",
    headers: { authorization: `Bearer ${config.grok.apiKey}`, "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) throw new Error(`Grok-${kind === "research" ? "onderzoeksvraag" : "marktvraag"} ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
  const json = (await res.json()) as Parameters<typeof parseGrokResponse>[0] & { usage?: { cost_in_usd_ticks?: number } };
  const costCents = grokCostCents(json.usage);
  const note = kind === "research" ? "Grok-onderzoeksvraag (lerende trader)" : kind === "warnings" ? "Grok: waarschuwingen over gevolgde coins (lerende trader)" : "Grok: X en web over crypto (lerende trader)";
  await recordCost({ agentId, category: GROK_X_CATEGORY, amountCents: costCents, currency: "USD", note, data: { usage: json.usage, kind }, occurredAt: now, ...(businessId ? { businessId } : {}) });
  return { text: parseGrokResponse(json).text, costCents };
}

export type MarketResult = { status: "no_key" } | { status: "not_due" } | { status: "cap"; spentCents: number; capCents: number } | ({ status: "ok"; kind: "market" | "warnings"; costCents: number } & MarketAnswer);

/** One market question (or only the warnings when the full one does not fit), within the daily cap. Without a key it does nothing. */
export async function fetchMarket(o: { agentId: string; businessId?: string; accounts: string[]; watch: XWatch[]; now?: Date; fetchImpl?: typeof fetch; settings?: GrokSettings }): Promise<MarketResult> {
  if (!isGrokXConfigured()) return { status: "no_key" };
  const now = o.now ?? new Date();
  const s = o.settings ?? (await loadGrokSettings());
  if (!isDue(now, s.marketPerDay, MARKET_OFFSET_H) || (await askedRecently(["market", "warnings"], now))) return { status: "not_due" };
  const spent = await grokXSpentToday(now);
  const expected = { market: await expectedCents("market"), warnings: await expectedCents("warnings"), research: 0 };
  const kind = planQuestion({ want: "market", spentCents: spent, expected, watched: o.watch.length, marketLeft: 0, capCents: s.capCents });
  if (!kind || kind === "research") return { status: "cap", spentCents: spent, capCents: s.capCents };
  const body = marketBody({ model: config.grok.sourcesModel, accounts: o.accounts, now, watch: o.watch, mentions: kind === "market", windowMin: windowMin(s.marketPerDay) });
  const r = await ask(kind, body, o.agentId, now, o.fetchImpl, o.businessId);
  return { status: "ok", kind, costCents: r.costCents, ...parseMarketAnswer(r.text) };
}

export type ResearchResult = { status: "no_key" } | { status: "not_due" } | { status: "cap"; spentCents: number; capCents: number } | { status: "ok"; ideas: GrokIdea[]; costCents: number };

/** The research question, only when it fits next to the market questions still to come today. */
export async function fetchResearch(o: { agentId: string; businessId?: string; features: string[]; now?: Date; fetchImpl?: typeof fetch; settings?: GrokSettings }): Promise<ResearchResult> {
  if (!isGrokXConfigured()) return { status: "no_key" };
  const now = o.now ?? new Date();
  const s = o.settings ?? (await loadGrokSettings());
  if (!isDue(now, s.researchPerDay, RESEARCH_OFFSET_H) || (await askedRecently(["research"], now))) return { status: "not_due" };
  const spent = await grokXSpentToday(now);
  const expected = { market: await expectedCents("market"), warnings: 0, research: await expectedCents("research") };
  if (!planQuestion({ want: "research", spentCents: spent, expected, watched: 0, marketLeft: marketQuestionsLeft(now, s.marketPerDay), capCents: s.capCents })) return { status: "cap", spentCents: spent, capCents: s.capCents };
  const r = await ask("research", researchBody({ model: config.grok.sourcesModel, now, features: o.features }), o.agentId, now, o.fetchImpl, o.businessId);
  return { status: "ok", ideas: parseIdeas(r.text), costCents: r.costCents };
}
