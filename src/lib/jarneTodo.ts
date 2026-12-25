// Jarne's to-do across every business (Jarne, 15 Dec: "Brain always current"). A business module that knows what only
// Jarne can do exports `jarneTodo()` (items derived from its real state, so an item disappears once it is done) and
// `BUSINESS_ID`; it is registered here once and shows up on "Mijn to-do" as its own group. A stopped or parked business
// keeps its group, marked, and the page folds it away. A module may serve several businesses (one entry each; a business
// with several modules gets one group). test/jarne-todo.test.ts fails when a module exports jarneTodo() without being
// registered here.
// To-do priority (Jarne, 22 Dec: "altijd de prioriteit van hoogst naar laag"): every item carries a level (dringend /
// deze-week / later) and a revenue impact, and every group is ranked by dashboard/js/todoPriority.js. A step no live state
// can prove (`manual`) disappears once Jarne ticks it (setting todo.ticks, POST /api/todo/:id).
import { BUSINESSES, statusOf } from "../businesses.js";
import { getSetting } from "../db.js";
import { priorityOf, rankTodos, type TodoPriority } from "../dashboard/js/todoPriority.js";
import * as apifyStore from "./apifyStore.js";
import * as brainTodo from "./brainTodo.js";
import * as clipping from "./clipping.js";
import * as crashExplainer from "./crashExplainer.js";
import * as games from "./games.js";
import * as plotflightTodo from "./plotflightTodo.js";
import * as siteMarketing from "./siteMarketing.js";
import { bingKeyOf } from "./bingWebmaster.js";
import * as youtubeVerify from "./youtubeVerify.js";

export interface JarneTodoItem {
  id: string; title: string; detail?: string; section?: string; doc?: string; link?: string;
  priority?: TodoPriority; impact?: number; manual?: boolean;
}
export interface JarneTodoGroup {
  business: string;
  name: string;
  status: string;
  /** Why the business is stopped or parked (null when active). */
  stopped: string | null;
  items: (JarneTodoItem & { priority: TodoPriority })[];
  error: string | null;
}

export const TODO_TICKS_KEY = "todo.ticks";

/** Module file name (src/lib/<module>.ts) -> its business and its to-do. */
export const TODO_PROVIDERS: { module: string; business: string; jarneTodo: () => Promise<JarneTodoItem[]> }[] = [
  // 25 Dec: what belongs to the whole Brain (Anthropic balance, open pitches) and, per business, the dated decisions
  // and one-off asks that are Jarne's (lib/brainTodo.ts).
  { module: "brainTodo", business: brainTodo.COMPANY_ID, jarneTodo: () => brainTodo.jarneTodo(brainTodo.COMPANY_ID) },
  ...brainTodo.DECISION_BUSINESSES.map((business) => ({ module: "brainTodo", business, jarneTodo: () => brainTodo.jarneTodo(business) })),
  { module: "crashExplainer", business: crashExplainer.BUSINESS_ID, jarneTodo: () => crashExplainer.jarneTodo() },
  { module: "apifyStore", business: apifyStore.BUSINESS_ID, jarneTodo: () => apifyStore.jarneTodo() },
  { module: "clipping", business: clipping.BUSINESS_ID, jarneTodo: () => clipping.jarneTodo() },
  { module: "games", business: games.BUSINESS_ID, jarneTodo: () => games.jarneTodo() },
  // PlotFlight (24 Dec): domain, Stripe links, Resend, Fiverr/Upwork; derived from the real state.
  { module: "plotflightTodo", business: plotflightTodo.BUSINESS_ID, jarneTodo: () => plotflightTodo.jarneTodo() },
  // 22 Dec: a YouTube channel whose thumbnails come back 403 needs Jarne's phone (one entry per business with a channel).
  ...youtubeVerify.YOUTUBE_BUSINESSES.map((business) => ({ module: "youtubeVerify", business, jarneTodo: () => youtubeVerify.jarneTodo(business) })),
  // Marketing & SEO (15 Dec): one entry per business with a website (derived), for the ranking-data proposal.
  ...siteMarketing.siteBusinesses().filter((s) => s.site.kind === "website").map((s) => ({ module: "siteMarketing", business: s.businessId, jarneTodo: async () => siteMarketing.jarneTodo(s.businessId, process.env, undefined, await getSetting<siteMarketing.BingState>(bingKeyOf(siteMarketing.hostOf(s.site))).catch(() => null)) })),
];

/** One group per registered business (the Agency Brain group first), in the order of src/businesses.ts, each ranked high to low; a provider that fails shows its error. */
export async function jarneTodoGroups(providers = TODO_PROVIDERS, ticks?: Record<string, string>): Promise<JarneTodoGroup[]> {
  const done = ticks ?? (await getSetting<Record<string, string>>(TODO_TICKS_KEY).catch(() => null)) ?? {};
  const order = (id: string) => { if (id === brainTodo.COMPANY_ID) return -1; const i = BUSINESSES.findIndex((b) => b.id === id); return i < 0 ? BUSINESSES.length : i; };
  const nameOf = (id: string) => (id === brainTodo.COMPANY_ID ? brainTodo.COMPANY_NAME : BUSINESSES.find((x) => x.id === id)?.name ?? id);
  const groups = await Promise.all(providers.map(async (p): Promise<JarneTodoGroup> => {
    const b = BUSINESSES.find((x) => x.id === p.business);
    const status = statusOf(p.business);
    const stopped = status === "active" ? null : `${b?.name ?? p.business}: ${status}${b?.statusReason ? ` (${b.statusReason})` : ""}`;
    try {
      const items = (await p.jarneTodo()).filter((i) => !(i.manual && done[i.id] === "done")).map((i) => ({ ...i, priority: priorityOf(i) }));
      return { business: p.business, name: nameOf(p.business), status, stopped, items, error: null };
    } catch (err) {
      return { business: p.business, name: nameOf(p.business), status, stopped, items: [], error: (err as Error).message };
    }
  }));
  // One group per business: items of several modules joined (and ranked), errors joined.
  const merged: JarneTodoGroup[] = [];
  for (const g of groups) {
    const m = merged.find((x) => x.business === g.business);
    if (!m) { merged.push({ ...g, items: [...g.items] }); continue; }
    m.items.push(...g.items);
    if (g.error) m.error = m.error ? `${m.error}; ${g.error}` : g.error;
  }
  for (const m of merged) m.items = rankTodos(m.items);
  return merged.sort((a, b) => order(a.business) - order(b.business));
}
