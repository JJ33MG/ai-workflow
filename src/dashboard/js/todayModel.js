// Vandaag (Jarne, 16 Dec): what the start page shows, derived from /api/dashboard and /api/today. Pure functions (no
// DOM), so the tests run them on plain data. A business added later shows up here without hand edits.
import { priorityOf, rankTodos } from "./todoPriority.js";
import { realNumbers } from "./roamgemReal.js";

const nl = (n) => Number(n ?? 0).toLocaleString("nl-BE");
const euro = (cents) => `€${(cents / 100).toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const plural = (n, one, many) => `${nl(n)} ${n === 1 ? one : many}`;

/** Ids of the businesses Jarne stopped or parked (businessGate status, or the derived stage for older data). */
export function stoppedIds(d) {
  return new Set((d?.businesses ?? []).filter((b) => (b.status && b.status !== "active") || b.stage === "stopped" || b.stage === "parked").map((b) => b.id));
}

/** The business of an agent (null = company-wide). */
const agentBusiness = (d, agentId) => (d?.agents ?? []).find((a) => a.id === agentId)?.businessId ?? null;

/** The YouTube stats name two businesses differently (lib/liveStatus.ts videoKey). */
const VIDEO_KEY = { roadgem: "routify", "cartoon-content": "the-sticks" };
const businessOfChannel = (d, key) => (d?.businesses ?? []).find((b) => (VIDEO_KEY[b.id] ?? b.id) === key) ?? null;

// The leading money signal of a business, per business that has one. Any other active business that earns gets its
// revenue line (so a new business shows up on its own). Each returns { line, section }.
const SIGNALS = {
  "crash-explainer": (b, d, f) => ({
    section: "crash",
    line: f?.crash
      ? `${plural(f.crash.sent7d, "mail", "mails")} verstuurd deze week · ${plural(f.crash.replies, "antwoord", "antwoorden")} · ${plural(f.crash.orders, "bestelling", "bestellingen")}${f.crash.orders ? ` (${nl(f.crash.paidOrders)} betaald)` : ""}`
      : "Cijfers laden…",
  }),
  roadgem: (b, d) => {
    const s = d?.routify?.stats;
    if (!s) return { section: "routify", line: "Nog geen cijfers van de app" };
    // 23 Dec (Jarne: "deze cijfers kloppen toch niet?"): real customers only, never team, test or own traffic.
    const r = realNumbers(s);
    const parts = [`${plural(r.usersNew7d, r.hasBreakdown ? "nieuwe echte gebruiker" : "nieuwe gebruiker", r.hasBreakdown ? "nieuwe echte gebruikers" : "nieuwe gebruikers")} en ${plural(r.trips7d, "trip", "trips")}${r.hasChannels ? " van echte bezoekers" : ""} deze week`, `${nl(r.plusReal)} Plus`];
    if (typeof s.tripPasses === "number") parts.push(plural(s.tripPasses, "trip pass", "trip passes"));
    if (b.revenueMonth) parts.push(`${euro(b.revenueMonth)} deze maand`);
    return { section: "routify", line: parts.join(" · ") };
  },
  "apify-store": (b, d, f) => {
    const s = f?.datawinkel;
    if (!s) return { section: "apify", line: f ? "Apify niet bereikbaar" : "Cijfers laden…" };
    return { section: "apify", line: `${nl(s.live)} van ${nl(s.actors)} Actors openbaar · ${plural(s.users30d, "gebruiker", "gebruikers")} (30 d) · ${plural(s.runs, "run", "runs")}` };
  },
};

/** One line per active business with its leading numbers, and one per YouTube channel (views of the last 7 days). */
export function moneySignals(d, figures) {
  const off = stoppedIds(d);
  const out = [];
  // the businesses with a known signal first, in SIGNALS order; then any other that earns
  const order = (b) => { const i = Object.keys(SIGNALS).indexOf(b.id); return i < 0 ? 99 : i; };
  for (const b of [...(d?.businesses ?? [])].sort((x, y) => order(x) - order(y))) {
    if (off.has(b.id)) continue;
    const make = SIGNALS[b.id];
    if (make) out.push({ key: b.id, label: shortName(b.name), ...make(b, d, figures) });
    else if (b.revenueMonth > 0) out.push({ key: b.id, label: shortName(b.name), section: "businesses", business: b.id, line: `${euro(b.revenueMonth)} deze maand · ${plural(b.salesMonth ?? 0, "verkoop", "verkopen")}` });
  }
  for (const c of figures?.youtube?.channels ?? []) {
    const b = businessOfChannel(d, c.business);
    if (!b || off.has(b.id)) continue;
    out.push({ key: `yt:${c.business}`, label: shortName(b.name), section: "youtube", line: c.error ? `Cijfers niet opgehaald: ${c.error}` : `${c.week > 0 ? "+" : ""}${nl(c.week)} weergaven in 7 dagen` });
  }
  return out;
}

/**
 * RoamGem's paid test (22 Dec, Jarne: elke dag zien hoe de reclame loopt): one line while it has numbers, with a link
 * to the block on the RoamGem page. Null before the test runs.
 */
export function adsTodayLine(d) {
  const s = d?.routify?.ads;
  if (!s || s.status !== "ok") return null;
  const e = (x) => `€${Number(x ?? 0).toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return {
    label: "RoamGem-reclame",
    line: `${e(s.todayEur)} vandaag · ${plural(s.linkClicks ?? 0, "klik", "kliks")} en ${plural(s.results?.trips ?? 0, "trip", "trips")} sinds de start (${e(s.spendEur)} van ${e(s.totalBudgetEur ?? 168)})`,
    section: "routify",
    target: "routify-ads",
  };
}

/** "The Sticks (YouTube)" → "The Sticks". */
export const shortName = (name) => String(name ?? "").replace(/\s*\(.*\)\s*$/, "");

/**
 * At most `max` things only Jarne can do: decisions first (money first, then oldest), then his to-dos ranked by priority
 * (22 Dec: dringend first, then deze week, then later; within a level by revenue impact, then one business at a time so
 * one long list does not push the others out); active businesses only.
 */
export function waitingFor(d, max = 5) {
  const off = stoppedIds(d);
  const live = (id) => !id || !off.has(id);
  const decisions = (d?.approvals ?? [])
    .filter((a) => live(a.businessId ?? agentBusiness(d, a.agentId)))
    .sort((a, b) => Number(b.amountCents != null) - Number(a.amountCents != null) || Date.parse(a.createdAt) - Date.parse(b.createdAt))
    .map((a) => ({ key: `dec:${a.id}`, kind: "decision", title: a.title, createdAt: a.createdAt, amountCents: a.amountCents ?? null, currency: a.currency ?? null, section: "decisions", target: `dec-${a.id}` }));
  const groups = (d?.jarneTodo ?? [])
    .filter((g) => !g.stopped && live(g.business))
    .map((g) => g.items.map((i, n) => ({ key: `todo:${g.business}:${n}`, kind: "todo", title: i.title, business: shortName(g.name), section: i.section ?? "todo", link: i.link ?? null, doc: i.doc ?? null, priority: priorityOf(i), impact: i.impact ?? 0 })));
  groups.push((d?.routify?.items ?? [])
    .filter((i) => i.owner === "jarne" && !i.stopped && i.status !== "done" && i.status !== "waiting")
    .map((i) => ({ key: `launch:${i.id}`, kind: "todo", title: i.title, business: "RoamGem", section: "routify", link: i.link ?? null, priority: priorityOf(i), impact: i.impact ?? 0 })));
  // one step of each business in turn (each list ranked first), then ranked by priority: the turn order is the tie-break
  const ranked = groups.map((g) => rankTodos(g));
  const turns = [];
  for (let n = 0; ranked.some((g) => g.length > n); n++) for (const g of ranked) if (g[n]) turns.push(g[n]);
  return [...decisions, ...rankTodos(turns)].slice(0, max);
}

/** Failed tasks of the last 24 hours (needs-you first, newest first), without stopped or parked businesses. */
export function wentWrong(d, now = Date.now(), max = 5) {
  const off = stoppedIds(d);
  const list = (d?.problems ?? [])
    .filter((p) => now - Date.parse(p.updatedAt) <= 24 * 3600_000)
    .filter((p) => { const b = agentBusiness(d, p.agentId); return !b || !off.has(b); })
    .sort((a, b) => Number(b.state === "needs-you") - Number(a.state === "needs-you") || Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  return {
    total: list.length,
    items: list.slice(0, max).map((p) => ({ key: p.taskId, title: `${p.agentName}: ${p.type}`, detail: p.error ?? "", needsYou: p.state === "needs-you", updatedAt: p.updatedAt, section: "problems" })),
  };
}

/** The shared brain's notes split: those of active businesses (and company-wide) and those of stopped or parked ones. */
export function splitKnowledge(d) {
  const off = stoppedIds(d);
  const all = d?.knowledge ?? [];
  return { active: all.filter((k) => !k.businessId || !off.has(k.businessId)), inactive: all.filter((k) => k.businessId && off.has(k.businessId)) };
}
