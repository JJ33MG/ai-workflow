// Jarne's to-do across every business (Jarne, 15 Dec: "Brain always current"). A business module that knows what only
// Jarne can do exports `jarneTodo()` (items derived from its real state, so an item disappears once it is done) and
// `BUSINESS_ID`; it is registered here once and shows up on "Mijn to-do" as its own group. A stopped or parked business
// keeps its group, marked, and the page folds it away. A module may serve several businesses (one entry each; a business
// with several modules gets one group). test/jarne-todo.test.ts fails when a module exports jarneTodo() without being
// registered here.
import { BUSINESSES, statusOf } from "../businesses.js";
import * as apifyStore from "./apifyStore.js";
import * as crashExplainer from "./crashExplainer.js";
import * as siteMarketing from "./siteMarketing.js";

export interface JarneTodoItem { id: string; title: string; detail?: string; section?: string; doc?: string; link?: string }
export interface JarneTodoGroup {
  business: string;
  name: string;
  status: string;
  /** Why the business is stopped or parked (null when active). */
  stopped: string | null;
  items: JarneTodoItem[];
  error: string | null;
}

/** Module file name (src/lib/<module>.ts) -> its business and its to-do. */
export const TODO_PROVIDERS: { module: string; business: string; jarneTodo: () => Promise<JarneTodoItem[]> }[] = [
  { module: "crashExplainer", business: crashExplainer.BUSINESS_ID, jarneTodo: () => crashExplainer.jarneTodo() },
  { module: "apifyStore", business: apifyStore.BUSINESS_ID, jarneTodo: () => apifyStore.jarneTodo() },
  // Marketing & SEO (15 Dec): one entry per business with a website (derived), for the ranking-data proposal.
  ...siteMarketing.siteBusinesses().filter((s) => s.site.kind === "website").map((s) => ({ module: "siteMarketing", business: s.businessId, jarneTodo: () => siteMarketing.jarneTodo(s.businessId) })),
];

/** One group per registered business, in the order of src/businesses.ts; a provider that fails shows its error. */
export async function jarneTodoGroups(providers = TODO_PROVIDERS): Promise<JarneTodoGroup[]> {
  const order = (id: string) => { const i = BUSINESSES.findIndex((b) => b.id === id); return i < 0 ? BUSINESSES.length : i; };
  const groups = await Promise.all(providers.map(async (p): Promise<JarneTodoGroup> => {
    const b = BUSINESSES.find((x) => x.id === p.business);
    const status = statusOf(p.business);
    const stopped = status === "active" ? null : `${b?.name ?? p.business}: ${status}${b?.statusReason ? ` (${b.statusReason})` : ""}`;
    try {
      return { business: p.business, name: b?.name ?? p.business, status, stopped, items: await p.jarneTodo(), error: null };
    } catch (err) {
      return { business: p.business, name: b?.name ?? p.business, status, stopped, items: [], error: (err as Error).message };
    }
  }));
  // One group per business: items of several modules joined, errors joined.
  const merged: JarneTodoGroup[] = [];
  for (const g of groups) {
    const m = merged.find((x) => x.business === g.business);
    if (!m) { merged.push({ ...g, items: [...g.items] }); continue; }
    m.items.push(...g.items);
    if (g.error) m.error = m.error ? `${m.error}; ${g.error}` : g.error;
  }
  return merged.sort((a, b) => order(a.business) - order(b.business));
}
