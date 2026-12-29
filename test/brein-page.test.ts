// "Tweede brein": a thought is filed by itself and is never an order until he taps; only the owner reaches the routes.
import type { AddressInfo } from "node:net";
import { readFileSync } from "node:fs";
import express from "express";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
// @ts-expect-error plain JS module without types
import { dayNl, fromNl, targetFromHash, tidy, todosOf } from "../src/dashboard/js/breinModel.js";

describe("what the page shows", () => {
  const now = new Date("2026-12-29T12:00:00Z");
  it("dates, sources and links in plain Dutch", () => {
    expect(dayNl("2026-12-05", now)).toBe("5 dec");
    expect(dayNl("2027-01-15", now)).toBe("15 jan 2027");
    expect(dayNl(null, now)).toBe("zonder datum");
    expect(fromNl({ kind: "besluit", said: true })).toBe("Jouw beslissing");
    expect(fromNl({ kind: "les" })).toBe("Les van een agent");
    expect(targetFromHash("#brein?note=what-if")).toBe("n:what-if");
    expect(targetFromHash("#brein?over=plotflight")).toBe("plotflight");
    expect(targetFromHash("#overleg?thread=x")).toBeNull();
  });
  it("cleans the edges of a passage", () => {
    expect(tidy('terug naar 2"): no third slot;')).toBe('"terug naar 2": no third slot');
    expect(tidy("a rule (with `code`")).toBe("a rule (with code)");
    expect(tidy('elke dag mails (Jarne: "voor klanten;')).toBe('elke dag mails (Jarne: "voor klanten")');
    expect(tidy("post: src/lib/crashPost.ts reads the inbox (/api/x).")).toBe("post: reads the inbox.");
    expect(tidy("gewoon een zin.")).toBe("gewoon een zin.");
  });
  it("his open steps of one business, never of a stopped one", () => {
    const d = { jarneTodo: [{ business: "plotflight", items: [{ title: "Postadres" }] }, { business: "etsy-pod", stopped: "gestopt", items: [{ title: "Oud" }] }], routify: { items: [{ owner: "jarne", status: "todo", title: "IČO" }, { owner: "claude", status: "todo", title: "Code" }] } };
    expect(todosOf(d, "plotflight")).toEqual(["Postadres"]);
    expect(todosOf(d, "etsy-pod")).toEqual([]);
    expect(todosOf(d, "roadgem")).toEqual(["IČO"]);
    expect(todosOf(null, "roadgem")).toEqual([]);
  });
  it("never puts text in as HTML", () => {
    expect(readFileSync("src/dashboard/js/brein.js", "utf8")).not.toMatch(/innerHTML|insertAdjacentHTML|outerHTML/);
  });
});

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
describe.skipIf(!url)("the routes", async () => {
  const { db } = await import("../src/db.js");
  const { breinRoutes } = await import("../src/breinRoutes.js");
  const { summarise } = await import("../src/breinPage.js");
  const { resetBrein } = await import("../src/lib/breinData.js");
  const app = express().use(express.json());
  breinRoutes(app, (req, res, next) => (req.headers.authorization === "Bearer t" ? next() : void res.status(401).json({ error: "unauthorized" })));
  let base = "";
  const server = app.listen(0);
  const call = async (method: string, path: string, body?: unknown, auth = "Bearer t") => {
    const r = await fetch(`${base}${path}`, { method, headers: { authorization: auth, "content-type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: r.status, body: (await r.json()) as any };
  };
  const wipe = async () => {
    await db.breinNote.deleteMany({ where: { text: { contains: "zz-page" } } });
    await db.ceoRule.deleteMany({ where: { rule: { contains: "zz-page" } } });
    const old = await db.ceoMessage.findMany({ where: { text: { contains: "zz-page" } } });
    await db.ceoTask.deleteMany({ where: { messageId: { in: old.map((m) => m.id) } } });
    await db.ceoMessage.deleteMany({ where: { id: { in: old.map((m) => m.id) } } });
    resetBrein();
  };
  beforeAll(async () => { base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`; await wipe(); });
  afterAll(async () => { await wipe(); server.close(); await db.$disconnect(); });
  const save = async (text: string) => (await call("POST", "/api/brein/thoughts", { text })).body;

  it("are for the owner only", async () => {
    for (const [m, p] of [["GET", "/api/brein"], ["GET", "/api/brein/ask?q=x"], ["POST", "/api/brein/summary"], ["GET", "/api/brein/about?id=whatif"], ["GET", "/api/brein/rule?note=x&name=y"],
      ["POST", "/api/brein/thoughts"], ["POST", "/api/brein/thoughts/x/business"], ["POST", "/api/brein/thoughts/x/rule"], ["POST", "/api/brein/thoughts/x/task"], ["DELETE", "/api/brein/thoughts/x"]]) {
      expect((await call(m, p, undefined, "")).status, p).toBe(401);
    }
  });
  it("files a thought on the business it names with what belongs to it, once, and moves it with a tap", async () => {
    const t = await save("zz-page de what if video's mogen drie per dag");
    expect(t).toMatchObject({ businessId: "whatif", business: expect.stringMatching(/What If/), status: "open" });
    expect(t.links.length).toBeGreaterThan(0);
    expect(t.links.length).toBeLessThanOrEqual(5);
    expect((await save("zz-page de what if video's mogen drie per dag")).id).toBe(t.id);
    // Saving alone gives nobody an order.
    expect(await db.ceoRule.count({ where: { rule: { contains: "zz-page" } } })).toBe(0);
    expect(await db.ceoTask.count({ where: { title: { contains: "zz-page" } } })).toBe(0);
    expect((await call("POST", `/api/brein/thoughts/${t.id}/business`, { businessId: "roadgem" })).body.businessId).toBe("roadgem");
    expect((await call("POST", `/api/brein/thoughts/${t.id}/business`, { businessId: "nope" })).status).toBe(400);
    expect((await call("GET", "/api/brein/about?id=roadgem")).body.thoughts.map((x: { id: string }) => x.id)).toContain(t.id);
  });
  it("one tap makes a confirmed rule, two taps never two", async () => {
    const t = await save("zz-page nooit meer een logo eerst");
    await Promise.all([call("POST", `/api/brein/thoughts/${t.id}/rule`), call("POST", `/api/brein/thoughts/${t.id}/rule`)]);
    const rules = await db.ceoRule.findMany({ where: { rule: { contains: "logo eerst" } } });
    expect(rules).toHaveLength(1);
    expect(rules[0]).toMatchObject({ status: "bevestigd", quote: "zz-page nooit meer een logo eerst" });
  });
  it("one tap makes work for Claude; what is his alone stays advice", async () => {
    const a = await save("zz-page maak de site sneller");
    expect((await call("POST", `/api/brein/thoughts/${a.id}/task`)).body.status).toBe("taak");
    expect(await db.ceoTask.findFirst({ where: { title: { contains: "site sneller" } } })).toMatchObject({ owner: "claude", kind: "werklijst", status: "bezig" });
    const b = await save("zz-page verhoog het reclamebudget en geef 500 euro uit");
    const r = (await call("POST", `/api/brein/thoughts/${b.id}/task`)).body;
    expect(r.status).toBe("advies");
    expect(r.note).toBeTruthy();
  });
  it("removes a thought from the page and from what the agents read", async () => {
    const t = await save("zz-page dit mag weg");
    expect((await call("DELETE", `/api/brein/thoughts/${t.id}`)).status).toBe(200);
    expect((await call("GET", "/api/brein")).body.thoughts.map((x: { id: string }) => x.id)).not.toContain(t.id);
  });
  it("answers, opens a business and a theme, and gives the whole rule", async () => {
    const a = (await call("GET", `/api/brein/ask?q=${encodeURIComponent("plattegrond niet verplicht")}`)).body.answers[0];
    expect(a.title).toMatch(/^PlotFlight needs one complete example film/);
    expect((await call("GET", `/api/brein/rule?note=${a.note}&name=${encodeURIComponent(a.title)}`)).body.text.length).toBeGreaterThan(200);
    expect((await call("GET", "/api/brein/ask?q=")).status).toBe(400);
    const w = (await call("GET", "/api/brein/about?id=whatif")).body;
    expect(w.rules.length).toBeGreaterThan(3);
    expect((await call("GET", "/api/brein/about?id=n:what-if")).body.id).toBe("whatif");
    expect((await call("GET", "/api/brein/about?id=n:CLAUDE.md")).body.name).toBe("Geldt altijd");
    expect((await call("GET", "/api/brein/about?id=n:../x")).status).toBe(400);
    for (const p of [...(await call("GET", "/api/brein")).body.businesses, ...(await call("GET", "/api/brein")).body.themes]) expect((await call("GET", `/api/brein/about?id=${encodeURIComponent(p.id)}`)).status, p.id).toBe(200);
  });
  it("sums up only from what was found, and spends nothing when there is nothing", async () => {
    let prompt = "", calls = 0;
    const fake = (async (o: { prompt: string }) => { calls++; prompt = o.prompt; return "Kort antwoord"; }) as unknown as Parameters<typeof summarise>[1];
    expect(await summarise("plattegrond niet verplicht", fake)).toMatchObject({ text: "Kort antwoord" });
    expect(prompt).toMatch(/plattegrond met maten is niet verplicht/);
    expect(prompt).toMatch(/VANDAAG: \d{4}-\d\d-\d\d/);
    await summarise("hoe laat vertrekt de trein naar Oostende", fake);
    expect(calls).toBe(1);
  });
});
