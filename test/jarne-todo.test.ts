// "Mijn to-do" follows every business (Jarne, 15 Dec: "Brain always current"): every module that exports jarneTodo()
// is registered, every active registered business gets its own group, a stopped one is marked so the page folds it
// away, and the Datawinkel items come from the real state (Actors not live, no token, the map index not set).
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BUSINESSES, isActiveBusiness } from "../src/businesses.js";
import { jarneTodo as apifyTodo } from "../src/lib/apifyStore.js";
import { COMPANY_ID } from "../src/lib/brainTodo.js";
import { jarneTodoGroups, TODO_PROVIDERS } from "../src/lib/jarneTodo.js";

const SRC = path.resolve("src");
async function filesExportingJarneTodo(dir = SRC): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "dashboard") out.push(...(await filesExportingJarneTodo(p))); continue; }
    if (e.name.endsWith(".ts") && /export (async )?function jarneTodo\b|export const jarneTodo\b/.test(await readFile(p, "utf8"))) out.push(p);
  }
  return out;
}

describe("Jarne's to-do across businesses (guard)", () => {
  it("every module that exports jarneTodo() is registered, with a business that exists", async () => {
    const files = await filesExportingJarneTodo();
    expect(files.length).toBeGreaterThanOrEqual(2);
    const registered = [...new Set(TODO_PROVIDERS.map((p) => p.module))].sort();
    expect(files.map((f) => path.basename(f, ".ts")).sort()).toEqual(registered);
    // the one group that is no business: what belongs to the whole Brain (25 Dec)
    for (const p of TODO_PROVIDERS) expect(p.business === COMPANY_ID || BUSINESSES.some((b) => b.id === p.business), p.business).toBe(true);
  });

  it("every active business with a jarneTodo() appears as its own group; a stopped one is marked; a failing one shows why", async () => {
    const providers = [
      ...TODO_PROVIDERS.map((p) => ({ ...p, jarneTodo: async () => [{ id: `${p.business}-x`, title: "step" }] })),
      { module: "x", business: "ebay", jarneTodo: async () => [{ id: "ebay-x", title: "old step" }] },
      { module: "y", business: "beleggen", jarneTodo: async () => { throw new Error("boom"); } },
    ];
    const groups = await jarneTodoGroups(providers);
    for (const p of TODO_PROVIDERS.filter((x) => isActiveBusiness(x.business))) {
      const g = groups.find((x) => x.business === p.business);
      expect(g, p.business).toBeDefined();
      expect(g).toMatchObject({ stopped: null });
      // one group per business, with the items of every module that serves it
      expect(g!.items.map((i) => i.title)).toEqual(TODO_PROVIDERS.filter((x) => x.business === p.business).map(() => "step"));
      expect(g!.name).toBe(BUSINESSES.find((b) => b.id === p.business)?.name ?? "Agency Brain");
    }
    expect(new Set(groups.map((g) => g.business)).size).toBe(groups.length);
    expect(groups.find((g) => g.business === "ebay")?.stopped).toMatch(/stopped/);
    expect(groups.find((g) => g.business === "beleggen")).toMatchObject({ items: [], error: "boom" });
    // in the order of src/businesses.ts
    const idx = groups.map((g) => BUSINESSES.findIndex((b) => b.id === g.business));
    expect(groups[0].business).toBe(COMPANY_ID);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
  });
});

describe("Datawinkel to-do from its state", () => {
  it("no token and nothing live: account, one publish step per Actor, the token, the map index", async () => {
    const items = await apifyTodo(path.resolve("."), { token: undefined, indexUrl: undefined });
    const ids = items.map((i) => i.id);
    // 25 Dec: the route Actor's publish step waits until its map index exists; the index step comes first
    expect(ids).toEqual(["apify-account", "apify-publish-top-sights-ranked", "apify-token", "apify-osm-index"]);
    expect(items.find((i) => i.id === "apify-osm-index")).toMatchObject({ priority: "deze-week" });
    expect(items.every((i) => i.section === "apify" && (i.doc === "apify-steps" || i.doc === "apify-index"))).toBe(true);
    // Plain to-do wording (22 Dec): where and how long, a link on every step, no file name he has to look up
    for (const i of items) { expect(i.link, i.id).toMatch(/^https:\/\//); expect(i.title, i.id).not.toMatch(/STEPS|\.md/); }
    expect(items.find((i) => i.id === "apify-token")!.title).toMatch(/Railway/);
    expect(items.find((i) => i.id === "apify-osm-index")!.title).toMatch(/GitHub/);
  });
  it("with the index URL set the index step is gone; with a token and live Actors only what is left", async () => {
    const fetchFn = (async (u: string) => {
      if (u.endsWith("/users/me")) return new Response(JSON.stringify({ data: { username: "acme" } }), { status: 200 });
      if (u.includes("top-sights-ranked")) return new Response(JSON.stringify({ data: { isPublic: true, stats: { totalUsers30Days: 3, totalRuns: 10 } } }), { status: 200 });
      return new Response(JSON.stringify({ data: { isPublic: false, stats: {} } }), { status: 200 });
    }) as typeof fetch;
    const { resetApifyCache } = await import("../src/lib/apifyStore.js");
    resetApifyCache();
    const items = await apifyTodo(path.resolve("."), { token: "t", indexUrl: "https://pub-x.r2.dev", fetchFn, now: 1 });
    resetApifyCache();
    // 22 Dec: with an Actor live, the manual KYC and logo steps (Klaar on Mijn to-do) follow, both "later".
    expect(items.map((i) => i.id)).toEqual(["apify-publish-route-corridor-places", "apify-kyc", "apify-logo"]);
    expect(items.filter((i) => i.manual).map((i) => i.priority)).toEqual(["later", "later"]);
  });
});
