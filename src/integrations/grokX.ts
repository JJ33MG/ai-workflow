// X (Twitter) mentions of crypto tickers via Grok's live X search (Jarne, 12 Dec): dormant until XAI_API_KEY is set.
// Every 30 minutes one question: which accounts mentioned a ticker in the last 30 minutes (account, followers, ticker,
// contract, post time). Its own HTTP client (not Claude), so its cost is recorded here as "grok_x" in the daily cost
// records and counts towards the daily API budget. Hard cap: €0.35 a day (about €10 a month). Read-only, paper only.
import { config } from "../config.js";
import { db } from "../db.js";
import { assertApiBudget, recordCost } from "../lib/budget.js";
import { grokCostCents, parseGrokResponse } from "../lib/grok.js";
import { startOfDay, toEurCents } from "../lib/money.js";

const API = "https://api.x.ai/v1/responses";
export const GROK_X_CATEGORY = "grok_x";
/** Hard cap per day in euro cents (€0.35, about €10 a month). */
export const GROK_X_DAILY_CAP_CENTS = 35;
/** Before a question, at least this much must be left of the cap (a guess of one question's cost until one is known). */
const MIN_LEFT_CENTS = 3;
export const WINDOW_MIN = 30;

export const isGrokXConfigured = () => Boolean(config.grok.apiKey);

export interface XPost { account: string; followers: number | null; ticker: string; contract: string | null; postedAt: Date; url: string | null }

const hhmm = (d: Date) => d.toISOString().slice(11, 16);

/** The request: X search from today, only the given accounts when a list is set (xAI allows 10), one search round. */
export function xSearchBody(o: { model: string; accounts: string[]; now: Date }) {
  const from = new Date(o.now.getTime() - WINDOW_MIN * 60_000);
  const tool: Record<string, unknown> = { type: "x_search", from_date: from.toISOString().slice(0, 10) };
  if (o.accounts.length) tool.allowed_x_handles = o.accounts.slice(0, 10).map((a) => a.replace(/^@/, ""));
  const who = o.accounts.length ? `these accounts: ${o.accounts.slice(0, 10).map((a) => `@${a.replace(/^@/, "")}`).join(", ")}` : "well-known crypto accounts (more than 50,000 followers)";
  return {
    model: o.model,
    input: [
      { role: "system", content: "You report facts from X posts only. Never guess. Answer with JSON only." },
      { role: "user", content: `Which posts on X by ${who} mentioned a crypto ticker or token contract between ${hhmm(from)} and ${hhmm(o.now)} UTC on ${o.now.toISOString().slice(0, 10)}? ` +
        `Answer as {"posts":[{"account":"handle","followers":123,"ticker":"PEPE","contract":"address or null","postedAt":"ISO time","url":"post url"}]}. Empty list if none.` },
    ],
    tools: [tool],
    max_turns: 1,
  };
}

/** The posts from Grok's answer (plain JSON or inside a code block); anything without an account or ticker is dropped. */
export function parseXPosts(text: string): XPost[] {
  const m = text.replace(/```(?:json)?/g, "").match(/\{[\s\S]*\}/);
  if (!m) return [];
  let raw: unknown;
  try { raw = JSON.parse(m[0]); } catch { return []; }
  const posts = (raw as { posts?: unknown })?.posts;
  if (!Array.isArray(posts)) return [];
  return posts.flatMap((p) => {
    const o = (p ?? {}) as Record<string, unknown>;
    const account = String(o.account ?? "").replace(/^@/, "").trim();
    const ticker = String(o.ticker ?? "").replace(/^\$/, "").toUpperCase().trim();
    const at = Date.parse(String(o.postedAt ?? ""));
    if (!/^\w{1,30}$/.test(account) || !/^[A-Z0-9]{2,12}$/.test(ticker) || !Number.isFinite(at)) return [];
    const followers = Number(o.followers);
    const contract = typeof o.contract === "string" && /^[0-9A-Za-z]{5,64}$/.test(o.contract) && o.contract !== "null" ? o.contract : null;
    const url = typeof o.url === "string" && /^https:\/\/(x|twitter)\.com\//.test(o.url) ? o.url : null;
    return [{ account, followers: Number.isFinite(followers) ? followers : null, ticker, contract, postedAt: new Date(at), url }];
  });
}

/** What this source spent today, in euro cents. */
export async function grokXSpentToday(now = new Date()): Promise<number> {
  const rows = await db.cost.findMany({ where: { category: GROK_X_CATEGORY, occurredAt: { gte: startOfDay(now, config.timezone) } }, select: { amountCents: true, currency: true } });
  return rows.reduce((a, r) => a + toEurCents(r.amountCents, r.currency), 0);
}

export type XResult = { status: "no_key" } | { status: "cap"; spentCents: number } | { status: "ok"; posts: XPost[]; costCents: number };

/** One question to Grok about the last 30 minutes, within the daily cap. Without a key it does nothing. */
export async function fetchXMentions(o: { agentId: string; accounts: string[]; now?: Date; fetchImpl?: typeof fetch }): Promise<XResult> {
  if (!isGrokXConfigured()) return { status: "no_key" };
  const now = o.now ?? new Date();
  const spent = await grokXSpentToday(now);
  if (spent + MIN_LEFT_CENTS > GROK_X_DAILY_CAP_CENTS) return { status: "cap", spentCents: spent };
  await assertApiBudget();
  const res = await (o.fetchImpl ?? fetch)(API, {
    method: "POST",
    headers: { authorization: `Bearer ${config.grok.apiKey}`, "content-type": "application/json" },
    body: JSON.stringify(xSearchBody({ model: config.grok.model, accounts: o.accounts, now })),
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`Grok X-zoekvraag ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
  const body = (await res.json()) as Parameters<typeof parseGrokResponse>[0] & { usage?: { cost_in_usd_ticks?: number } };
  const costCents = grokCostCents(body.usage);
  await recordCost({ agentId: o.agentId, category: GROK_X_CATEGORY, amountCents: costCents, currency: "USD", note: "X-vermeldingen van crypto (lerende trader)", data: { usage: body.usage } });
  return { status: "ok", posts: parseXPosts(parseGrokResponse(body).text), costCents };
}
