// Jarne's to-do across every business (Jarne, 15 Dec: "Brain always current"). A business module that knows what only
// Jarne can do exports `jarneTodo()` (items derived from its real state, so an item disappears once it is done) and
// `BUSINESS_ID`; it is registered here once and shows up on "Mijn to-do" as its own group. A stopped or parked business
// keeps its group, marked, and the page folds it away. test/jarne-todo.test.ts fails when a module exports jarneTodo()
// without being registered here.
import { BUSINESSES, statusOf } from "../businesses.js";
import * as apifyStore from "./apifyStore.js";
import * as crashExplainer from "./crashExplainer.js";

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
  return groups.sort((a, b) => order(a.business) - order(b.business));
}
