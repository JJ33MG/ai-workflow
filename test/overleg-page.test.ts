// The Overleg page opens the exact thread a village bubble names (sessionStorage key + "overleg-thread" event) or the
// address names ("#overleg?thread=…"), keeps it in the address while open, and a thread picked in the list wins over an
// old address. Plain DOM faked; no database.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class FakeNode {
  children: FakeNode[] = [];
  attrs: Record<string, string> = {};
  className = "";
  handlers: Record<string, (e: unknown) => void> = {};
  constructor(public tag: string, public text = "") {}
  append(...xs: FakeNode[]) { this.children.push(...xs); }
  replaceChildren(...xs: FakeNode[]) { this.children = xs; }
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  addEventListener(k: string, fn: (e: unknown) => void) { this.handlers[k] = fn; }
  get textContent(): string { return this.text + this.children.map((c) => c.textContent).join(" "); }
  find(pred: (n: FakeNode) => boolean): FakeNode | null {
    if (pred(this)) return this;
    for (const c of this.children) { const f = c.find(pred); if (f) return f; }
    return null;
  }
}

const thread = (id: string) => ({ id, topic: `Onderwerp ${id}`, kind: "question", status: "open", importance: 3, createdAt: "2026-12-16T10:00:00Z", participants: [{ id: "a", name: "Agent A" }], audience: [], pendingFor: [], messages: [{ author: "a", authorName: "Agent A", role: "question", text: `Tekst ${id}`, at: "2026-12-16T10:00:00Z" }] });
const g = globalThis as Record<string, unknown>;
let listeners: Record<string, ((e: unknown) => void)[]>;
let storage: Map<string, string>;
let fetched: string[];

beforeEach(() => {
  vi.resetModules();
  listeners = {};
  storage = new Map();
  fetched = [];
  g.Node = FakeNode;
  g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: () => null };
  g.window = { AGENCY_PREVIEW: { api: async (path: string) => {
    fetched.push(path);
    const m = path.match(/^\/api\/overleg\/threads\/(.+)$/);
    if (m) return thread(decodeURIComponent(m[1]));
    return { members: [], settings: { capCents: 50 }, threads: [{ ...thread("t-list"), messages: 1, updatedAt: "2026-12-16T10:00:00Z" }] };
  } } };
  g.location = { hash: "#today" };
  g.history = { replaceState: (_s: unknown, _t: string, url: string) => { (g.location as { hash: string }).hash = url; } };
  g.sessionStorage = { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v), removeItem: (k: string) => storage.delete(k) };
  g.addEventListener = (k: string, fn: (e: unknown) => void) => { (listeners[k] ??= []).push(fn); };
});
afterEach(() => {
  for (const k of ["Node", "document", "window", "location", "history", "sessionStorage", "addEventListener"]) delete g[k];
});

const load = async () => {
  // @ts-expect-error plain JS module without types
  return (await import("../src/dashboard/js/overleg.js")) as { renderOverleg: (b: unknown) => Promise<void>; threadFromHash: (h: string) => string | null; THREAD_KEY: string };
};
const flush = () => new Promise((r) => setTimeout(r, 0));

describe("Overleg page: open the exact thread", () => {
  it("reads the thread from the address only for the Overleg page", async () => {
    const { threadFromHash } = await load();
    expect(threadFromHash("#overleg?thread=abc")).toBe("abc");
    expect(threadFromHash("#overleg?thread=a%20b")).toBe("a b");
    expect(threadFromHash("#overleg")).toBeNull();
    expect(threadFromHash("#decisions?thread=abc")).toBeNull();
    expect(threadFromHash("")).toBeNull();
  });

  it("a bubble tap (sessionStorage key, then the page opens) shows that thread and puts it in the address", async () => {
    const { renderOverleg, THREAD_KEY } = await load();
    expect(THREAD_KEY).toBe("agency-brain-overleg-thread");
    storage.set(THREAD_KEY, "t-village");
    (g.location as { hash: string }).hash = "#overleg";
    const box = new FakeNode("div");
    await renderOverleg(box);
    expect(fetched).toContain("/api/overleg/threads/t-village");
    expect(box.textContent).toContain("Tekst t-village");
    expect(storage.has(THREAD_KEY)).toBe(false); // read once
    expect((g.location as { hash: string }).hash).toBe("#overleg?thread=t-village");
  });

  it("the overleg-thread event while the page is open switches to that thread", async () => {
    (g.location as { hash: string }).hash = "#overleg";
    const { renderOverleg, THREAD_KEY } = await load();
    const box = new FakeNode("div");
    await renderOverleg(box);
    expect(box.textContent).not.toContain("Tekst t-2");
    storage.set(THREAD_KEY, "t-2");
    for (const fn of listeners["overleg-thread"] ?? []) fn({ detail: "t-2" });
    await flush(); await flush();
    expect(box.textContent).toContain("Tekst t-2");
    expect(storage.has(THREAD_KEY)).toBe(false);
  });

  it("a link with the thread opens it on load; a thread picked in the list then wins; closing clears the address", async () => {
    (g.location as { hash: string }).hash = "#overleg?thread=t-link";
    const { renderOverleg } = await load();
    const box = new FakeNode("div");
    await renderOverleg(box);
    expect(box.textContent).toContain("Tekst t-link");
    const pick = box.find((n) => n.tag === "button" && n.textContent.trim() === "Onderwerp t-list")!;
    pick.handlers.click({});
    await flush(); await flush();
    expect(box.textContent).toContain("Tekst t-list");
    expect((g.location as { hash: string }).hash).toBe("#overleg?thread=t-list");
    const close = box.find((n) => n.tag === "button" && n.textContent.trim() === "Sluiten")!;
    close.handlers.click({});
    await flush(); await flush();
    expect((g.location as { hash: string }).hash).toBe("#overleg");
    expect(box.textContent).not.toContain("Tekst t-list");
  });
});
