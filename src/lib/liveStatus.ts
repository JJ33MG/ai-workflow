// Brain always current (Jarne, 15 Dec: "Wanneer er aanpassingen gebeuren, moet alles automatisch aangepast worden in de
// agency brain"). One place that derives what the dashboard shows per business, from the data only:
//   - Jarne's status in src/businesses.ts (stopped / parked, with the reason),
//   - social.paused per business and platform (a channel whose every platform is paused is paused),
//   - the agents of the business (paused, failing, when they last ran),
//   - real activity: videos that went online (YouTube stats and the video library), sales, games.json,
//   - and which outside integrations only serve one business (so they show "niet nodig" once it is stopped).
// Hand-written plan text is context only: shown with its date, and marked stale when the facts are newer.
// Every page (Het brein, Overzicht, Alle bedrijven, Systemen, Agents, Kosten) reads this; a new business in
// src/businesses.ts gets a status everywhere without extra edits. The daily check (live_check) compares it to reality.
import path from "node:path";
import { statusLine, type BusinessDefinition } from "../businesses.js";
import { AUTONOMY_ROWS } from "./autonomy.js";

/** (22 Dec, audit) The businesses that post on Instagram or Facebook, from the autonomy rows (video ids → business ids):
 *  Meta is needed while any of them runs, not only the stopped Etsy shop. */
export const META_BUSINESSES = [...new Set(AUTONOMY_ROWS.filter((r) => r.platforms.some((p) => p === "instagram" || p === "facebook"))
  .map((r) => (r.business === "routify" ? "roadgem" : r.business)))];

export type LiveState = "stopped" | "parked" | "paused" | "problem" | "earning" | "live" | "running" | "review" | "quiet" | "building" | "planned";
/** The light it gets: the same words as the brain map's node states. */
export type Tone = "live" | "test" | "warn" | "error" | "off" | "planned" | "parked";

export interface LiveStatus {
  state: LiveState;
  label: string;
  tone: Tone;
  /** One Dutch line with the facts behind the state. */
  detail: string;
  /** Extra facts (paused platforms, views, games). */
  facts: string[];
  /** Shown on the closed building's sign: "Gesloten", "Geparkeerd" or "Gepauzeerd"; null while it works. */
  closed: "Gesloten" | "Geparkeerd" | "Gepauzeerd" | null;
  /** Newest real activity (post, sale, game, agent run), ISO. */
  lastActivityAt: string | null;
  pausedPlatforms: { platform: string; reason: string }[];
  /** The hand-written plan as context, with the newest date it mentions; stale when the facts are newer. */
  note: { text: string; date: string | null; stale: boolean } | null;
}

export const STATE_META: Record<LiveState, { label: string; tone: Tone; closed?: LiveStatus["closed"] }> = {
  stopped: { label: "Gestopt", tone: "off", closed: "Gesloten" },
  parked: { label: "Geparkeerd", tone: "parked", closed: "Geparkeerd" },
  paused: { label: "Gepauzeerd", tone: "parked", closed: "Gepauzeerd" },
  problem: { label: "Probleem", tone: "error" },
  earning: { label: "Verdient", tone: "live" },
  live: { label: "Live", tone: "live" },
  running: { label: "Draait", tone: "live" },
  review: { label: "In review", tone: "warn" },
  quiet: { label: "Stil", tone: "warn" },
  building: { label: "In opbouw", tone: "test" },
  planned: { label: "Gepland", tone: "planned" },
};

export interface LiveAgent { id: string; businessId: string | null; enabled: boolean; health: string; lastRunAt: Date | string | null; reason?: string; name?: string; /** AgentDefinition.learningOnly: not part of the business's work. */ learningOnly?: boolean }
export interface LiveGame { name: string; status: string; crazygamesId: string | null; added: string; note: string | null }
export interface LiveInputs {
  now: Date;
  businesses: Pick<BusinessDefinition, "id" | "name" | "plan" | "status" | "statusSince" | "statusReason" | "liveSince" | "launching">[];
  agents: LiveAgent[];
  /** social.paused: "business:platform" → reason (business as the video channels name it). */
  pauses: Record<string, string>;
  /** The autonomy setting: per video channel the platforms the Brain posts to. */
  autonomy: Record<string, Record<string, boolean>>;
  /** youtube.stats channels. */
  channels: { business: string; title?: string; views?: number; list: { publishedAt: string; views?: number }[] }[];
  /** The video library: what went online, per channel. */
  library: { business: string; postedAt?: string }[];
  /** Sales of the last 30 days, per business. */
  sales: { businessId: string; at: Date | string }[];
  /** productions/games/games.json (business "games"). */
  games: LiveGame[];
  /** Products per status, per business. */
  products: Record<string, Record<string, number>>;
}

const DAY = 86_400_000;
/** The video channels name two businesses differently (lib/autonomy.ts, youtube stats). */
const VIDEO_KEY: Record<string, string> = { roadgem: "routify", "cartoon-content": "the-sticks" };
export const videoKey = (businessId: string) => VIDEO_KEY[businessId] ?? businessId;
export const GAMES_BUSINESS = "games";
const PLATFORM: Record<string, string> = { youtube: "YouTube", instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok" };
const GAME_WORD: Record<string, string> = { submitted: "ingediend", rejected: "afgewezen", ready: "klaar", testing: "in test", building: "in bouw", shelved: "aan de kant", live: "live", basic: "Basic Launch", full: "Full Launch" };
const GAME_LIVE = new Set(["live", "basic", "full", "published"]);
const MONTHS = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const MONTH_OF: Record<string, number> = { jan: 1, feb: 2, mrt: 3, maa: 3, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, dec: 12 };

const iso = (d: Date | string | null | undefined) => (d == null ? null : new Date(d).toISOString());
const newest = (xs: (string | null | undefined)[]) => xs.filter((x): x is string => !!x).sort().at(-1) ?? null;
/** "15 dec" */
export const shortDate = (s: string) => { const d = new Date(s); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
/** The business name without its "(YouTube)" or "(Apify Store)" tail, for short lines. */
export const shortName = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, "").trim() || name;

/** All dates a text mentions ("9 dec", "15 Dec", "2026-12-15") as YYYY-MM-DD, in the year that keeps them in the past. */
export function datesIn(text: string, now: Date): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) out.push(`${m[1]}-${m[2]}-${m[3]}`);
  for (const m of text.matchAll(/\b(\d{1,2})\s+(jan|feb|mrt|maa|mar|apr|mei|may|jun|jul|aug|sep|okt|oct|nov|dec)[a-z]*\.?(?![a-z])/gi)) {
    const d = Number(m[1]), mo = MONTH_OF[m[2].toLowerCase()];
    if (!mo || d < 1 || d > 31) continue;
    let y = now.getUTCFullYear();
    if (Date.UTC(y, mo - 1, d) > now.getTime() + 31 * DAY) y -= 1;
    out.push(`${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  }
  return out;
}

/** The plan as context: its newest date, stale when the newest fact is from a later day. */
export function noteOf(text: string | undefined, lastActivityAt: string | null, now: Date): LiveStatus["note"] {
  if (!text?.trim()) return null;
  const date = datesIn(text, now).sort().at(-1) ?? null;
  const stale = Boolean(date && lastActivityAt && lastActivityAt.slice(0, 10) > date);
  return { text, date, stale };
}

function make(state: LiveState, detail: string, rest: Partial<LiveStatus> = {}): LiveStatus {
  const m = STATE_META[state];
  return { state, label: m.label, tone: m.tone, closed: m.closed ?? null, detail, facts: [], lastActivityAt: null, pausedPlatforms: [], note: null, ...rest };
}

function gamesSummary(games: LiveGame[]): string {
  games = games.filter((g) => g.status !== "shelved");
  const order = ["live", "basic", "full", "published", "submitted", "testing", "ready", "rejected", "building"];
  const sorted = [...games].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  const named = sorted.filter((g) => g.status !== "ready").map((g) => `${g.name} ${GAME_WORD[g.status] ?? g.status}${g.crazygamesId && g.status === "submitted" ? ` (ID ${g.crazygamesId})` : ""}`);
  const ready = games.filter((g) => g.status === "ready").length;
  return [...named, ...(ready ? [`${ready} klaar om in te dienen`] : [])].join(" · ");
}

/**
 * The posts of a channel, each video once (21 Dec: The Sticks showed 14 videos in 7 days for 7): a library entry marked
 * posted within 3 hours of a YouTube upload not yet matched is that same video.
 */
export function samePosts(youtube: (string | null)[], library: (string | null)[]): string[] {
  const yt = youtube.filter((x): x is string => !!x);
  const free = new Set(yt.map((_, n) => n));
  const out = [...yt];
  for (const p of library.filter((x): x is string => !!x).sort()) {
    const t = Date.parse(p);
    let best = -1;
    for (const n of free) if (Math.abs(Date.parse(yt[n]) - t) <= 3 * 3600_000 && (best < 0 || Math.abs(Date.parse(yt[n]) - t) < Math.abs(Date.parse(yt[best]) - t))) best = n;
    if (best >= 0) free.delete(best);
    else out.push(p);
  }
  return out;
}

/** Per business in `businesses`, what it is now. */
export function deriveLive(i: LiveInputs): Record<string, LiveStatus> {
  const now = i.now.getTime();
  const out: Record<string, LiveStatus> = {};
  for (const b of i.businesses) {
    const vk = videoKey(b.id);
    const team = i.agents.filter((a) => a.businessId === b.id && !a.learningOnly);
    const platforms = Object.keys(i.autonomy[vk] ?? {});
    const pausedPlatforms = Object.entries(i.pauses)
      .filter(([k]) => k.startsWith(`${vk}:`))
      .map(([k, reason]) => ({ platform: k.slice(vk.length + 1), reason }));
    const ch = i.channels.find((c) => c.business === vk);
    const posts = samePosts((ch?.list ?? []).map((v) => iso(v.publishedAt)), i.library.filter((v) => v.business === vk).map((v) => iso(v.postedAt)));
    const lastPost = newest(posts);
    const posts7 = posts.filter((p) => now - Date.parse(p) <= 7 * DAY).length;
    const sales = i.sales.filter((s) => s.businessId === b.id);
    const lastSale = newest(sales.map((s) => iso(s.at)));
    const games = b.id === GAMES_BUSINESS ? i.games : [];
    const lastGame = newest(games.flatMap((g) => [g.added, ...datesIn(g.note ?? "", i.now)].filter(Boolean).map((d) => `${d.slice(0, 10)}T12:00:00.000Z`)));
    const lastRun = newest(team.map((a) => iso(a.lastRunAt)));
    const lastActivityAt = newest([lastPost, lastSale, lastGame]) ?? null;
    const facts: string[] = [];
    for (const p of pausedPlatforms) facts.push(`${PLATFORM[p.platform] ?? p.platform} gepauzeerd: ${p.reason}`);
    if (ch?.views) facts.push(`${ch.views.toLocaleString("nl-BE")} weergaven op YouTube`);
    if (lastPost) facts.push(`laatste video ${shortDate(lastPost)}`);
    const base = { facts, pausedPlatforms, lastActivityAt: newest([lastActivityAt, lastRun]) };
    const withNote = (s: LiveStatus) => ({ ...s, note: s.closed ? null : noteOf(b.plan, lastActivityAt, i.now) });
    const failing = team.find((a) => ["failing", "blocked"].includes(a.health));
    const active = team.length > 0 && team.some((a) => a.enabled);
    const ranRecently = (days: number) => Boolean(lastRun && now - Date.parse(lastRun) <= days * DAY);
    const products = i.products[b.id] ?? {};

    let s: LiveStatus;
    if (b.status === "stopped" || b.status === "parked") s = make(b.status, statusLine(b), base);
    else if (platforms.length && platforms.every((p) => pausedPlatforms.some((x) => x.platform === p))) {
      s = make("paused", pausedPlatforms.map((p) => `${PLATFORM[p.platform] ?? p.platform} gepauzeerd: ${p.reason}`).join(" · "), base);
    } else if (team.length && !active && team.every((a) => !a.enabled)) s = make("paused", `${team.map((a) => a.name ?? a.id).join(", ")} gepauzeerd: geplande taken worden overgeslagen`, base);
    else if (failing) s = make("problem", `${failing.name ?? failing.id}: ${failing.reason ?? "faalt"}`, base);
    else if (lastSale && now - Date.parse(lastSale) <= 30 * DAY) s = make("earning", `${sales.length} verkoop/verkopen in 30 dagen, laatste ${shortDate(lastSale)}`, base);
    else if (lastPost && now - Date.parse(lastPost) <= 7 * DAY) {
      s = make("live", `${posts7} video('s) online in 7 dagen, laatste ${shortDate(lastPost)}${ch?.views ? ` · ${ch.views.toLocaleString("nl-BE")} weergaven` : ""}`, base);
    } else if (games.length) {
      const summary = gamesSummary(games);
      facts.push(summary);
      s = games.some((g) => GAME_LIVE.has(g.status))
        ? make("live", summary, base)
        : games.some((g) => g.status === "submitted")
          ? make("review", summary, base)
          : make("building", summary, base);
    } else if (b.launching) s = make("building", b.launching, base);
    else if (lastPost) s = make("quiet", `Geen nieuwe video sinds ${shortDate(lastPost)}`, base);
    else if (b.liveSince && active && ranRecently(3)) s = make("live", `Online sinds ${shortDate(b.liveSince)}; agent liep ${shortDate(lastRun!)}`, base);
    else if (b.liveSince && now - Date.parse(b.liveSince) <= 3 * DAY) s = make("live", `Online sinds ${shortDate(b.liveSince)}`, base);
    else if (b.liveSince) s = make("quiet", `Online sinds ${shortDate(b.liveSince)}; geen activiteit in 3 dagen`, base);
    else if ((products.active ?? 0) > 0) s = make("live", `${products.active} product(en) live`, base);
    else if (active && lastRun) s = make("running", `${team.filter((a) => a.enabled).map((a) => a.name ?? a.id).join(", ")} liep ${shortDate(lastRun)}`, base);
    else if (team.length) s = make("building", "Agent gebouwd; wacht op de eerste geplande taak", base);
    else s = make("planned", "Nog niet gestart", base);
    out[b.id] = withNote(s);
  }
  return out;
}

// ---------- integrations ----------

/** Health checks (lib/health.ts) that only serve these businesses (found in the code, 15 Dec). */
export const INTEGRATION_OF: Record<string, string[]> = {
  etsy: ["etsy-pod"],
  printful: ["etsy-pod"],
  pinterest: ["etsy-pod"], // pins the shop's listings (marketing:pinterest_pins)
  catalog: ["etsy-pod"], // the shop's product range (mugs, hoodies …)
  meta: META_BUSINESSES, // All You Can Wish, RoamGem and clipzss post through Meta (derived from the autonomy rows)
  ebay: ["ebay"],
  routify: ["roadgem"],
};
/** Brain-map service nodes → the businesses they serve. */
export const SERVICE_OF: Record<string, string[]> = {
  "svc:etsy": INTEGRATION_OF.etsy,
  "svc:printful": INTEGRATION_OF.printful,
  "svc:pinterest": INTEGRATION_OF.pinterest,
  "svc:meta": INTEGRATION_OF.meta,
  "svc:kdp": ["kdp-coloring"],
};

type Biz = Pick<BusinessDefinition, "id" | "name" | "status" | "statusSince" | "statusReason">;
function retiredBy(ids: string[] | undefined, businesses: Biz[]): string | null {
  if (!ids?.length) return null;
  const bs = ids.map((id) => businesses.find((b) => b.id === id));
  if (bs.some((b) => !b || !b.status || b.status === "active")) return null;
  return bs.map((b) => `${b!.name} ${statusLine(b!).split(":")[0].toLowerCase()}`).join(", ");
}

/** Why a brain-map service node is not needed any more, or null. */
export const retiredService = (nodeId: string, businesses: Biz[]) => retiredBy(SERVICE_OF[nodeId], businesses);

/** Health checks with the ones that only serve stopped or parked businesses shown as not needed (never as working or broken). */
export function retireChecks<T extends { id: string; status: string; label: string; detail: string; fix?: string }>(checks: T[], businesses: Biz[]): (T & { retired?: string })[] {
  return checks.map((c) => {
    const why = retiredBy(INTEGRATION_OF[c.id], businesses);
    if (!why) return c;
    const { fix: _fix, ...rest } = c;
    return { ...(rest as T), status: "off", detail: `Niet nodig: ${why}.`, retired: why };
  });
}

// ---------- the daily check ----------

/** One short line per place where the shown state and reality disagree (for the morning digest). */
export function liveMismatches(i: LiveInputs, live: Record<string, LiveStatus>): string[] {
  const now = i.now.getTime();
  const lines: string[] = [];
  const cut = (s: string) => (s.length > 200 ? `${s.slice(0, 199)}…` : s);
  for (const b of i.businesses) {
    const s = live[b.id];
    if (!s) continue;
    const name = shortName(b.name);
    const vk = videoKey(b.id);
    const inactive = b.status === "stopped" || b.status === "parked";
    for (const a of i.agents.filter((x) => x.businessId === b.id && x.enabled)) {
      if (inactive) lines.push(cut(`Agent ${a.id} staat nog aan terwijl ${b.name} ${STATE_META[b.status as LiveState].label.toLowerCase()} is`));
    }
    if (inactive) continue;
    const posts = [...(i.channels.find((c) => c.business === vk)?.list ?? []).map((v) => v.publishedAt), ...i.library.filter((v) => v.business === vk).map((v) => v.postedAt)].filter((x): x is string => !!x);
    const lastPost = newest(posts.map((p) => iso(p)));
    if (s.state === "paused") {
      const since = Date.parse(`${i.now.toISOString().slice(0, 10)}T00:00:00Z`) - DAY;
      if (lastPost && Date.parse(lastPost) >= since) lines.push(cut(`${name} staat op gepauzeerd, maar er ging op ${shortDate(lastPost)} een video online`));
      continue;
    }
    const auto = Object.entries(i.autonomy[vk] ?? {}).filter(([p, on]) => on && !i.pauses[`${vk}:${p}`]).map(([p]) => p);
    if (auto.length && (!lastPost || now - Date.parse(lastPost) > 7 * DAY)) {
      lines.push(cut(`${name}: geen nieuwe video in 7 dagen${lastPost ? ` (laatste ${shortDate(lastPost)})` : ""}, terwijl zelf plaatsen aan staat`));
      continue;
    }
    if (b.launching || s.state === "planned") continue;
    const lastRun = newest(i.agents.filter((a) => a.businessId === b.id).map((a) => iso(a.lastRunAt)));
    const last = newest([s.lastActivityAt, lastRun]);
    // Handed in elsewhere (a games portal): quiet is normal, so it only counts as stuck after six weeks (30 Dec).
    const days = s.state === "review" ? 45 : 14;
    if (!last || now - Date.parse(last) > days * DAY) lines.push(cut(`${name}: ${days} dagen geen activiteit${last ? ` (laatste ${shortDate(last)})` : ""}, toch getoond als ${s.label}`));
  }
  return lines;
}

// ---------- loading from the database ----------

/** Everything deriveLive needs, from the settings, the database and games.json. Agents can be passed in (dashboard). */
export async function loadLiveInputs(now = new Date(), o: { agents?: LiveAgent[]; products?: Record<string, Record<string, number>> } = {}): Promise<LiveInputs> {
  const { BUSINESSES } = await import("../businesses.js");
  const { db, getSetting } = await import("../db.js");
  const { autonomy } = await import("./autonomy.js");
  const { videoLibrary } = await import("./videoPosts.js");
  const { gamesOverview } = await import("./games.js");
  const { loadPosted } = await import("./clipping.js");
  const { agents: registry } = await import("../agents/index.js");
  const businessOf = (agentId: string) => registry.get(agentId)?.businessId ?? null;
  const agents =
    o.agents ??
    (await db.agent.findMany()).filter((r) => registry.has(r.id)).map((r) => ({
      id: r.id, name: r.name, businessId: businessOf(r.id), enabled: r.enabled, health: r.enabled ? "ok" : "paused", lastRunAt: r.lastRunAt, learningOnly: registry.get(r.id)?.learningOnly,
    }));
  const sales = (await db.sale.findMany({ where: { occurredAt: { gte: new Date(now.getTime() - 30 * DAY), lte: now } }, select: { agentId: true, occurredAt: true } }))
    .map((s) => ({ businessId: businessOf(s.agentId) ?? "", at: s.occurredAt }))
    .filter((s) => s.businessId);
  const stats = await getSetting<{ channels?: LiveInputs["channels"] }>("youtube.stats");
  const games = await gamesOverview(path.resolve("productions/games")).catch(() => []);
  return {
    now,
    businesses: BUSINESSES,
    agents,
    pauses: (await getSetting<Record<string, string>>("social.paused")) ?? {},
    autonomy: await autonomy(),
    channels: (stats?.channels ?? []).map((c) => ({ business: c.business, title: c.title, views: Math.max(c.views ?? 0, (c.list ?? []).reduce((n, v) => n + (v.views ?? 0), 0)), list: (c.list ?? []).map((v) => ({ publishedAt: v.publishedAt, views: v.views })) })),
    // clipzss' Instagram reels live in its own clip list, not in the video library (28 Dec: "stil sinds 21 dec" while 3 went online).
    library: [...(await videoLibrary()).map((v) => ({ business: v.business as string, postedAt: v.postedAt })),
      ...(await loadPosted()).filter((p) => p.platform === "instagram" && p.liveAt).map((p) => ({ business: "clipping", postedAt: p.liveAt }))],
    sales,
    games: games.map((g) => ({ name: g.name, status: g.status, crazygamesId: g.crazygamesId, added: g.added, note: g.note })),
    products: o.products ?? {},
  };
}

/** The daily check (ceo:live_check, 08:31 Prague): one digest line per mismatch, never an urgent message. */
export async function liveCheckTask(now = new Date()): Promise<{ mismatches: string[] }> {
  const { toDigest } = await import("./notify.js");
  const { setSetting } = await import("../db.js");
  const i = await loadLiveInputs(now);
  const lines = liveMismatches(i, deriveLive(i));
  for (const [n, line] of lines.entries()) await toDigest("systeem", `Brein klopt niet: ${line}`, { kind: "live_check", key: `live_check.${n}`, now });
  await setSetting("live.check", { at: now.toISOString(), mismatches: lines });
  return { mismatches: lines };
}
