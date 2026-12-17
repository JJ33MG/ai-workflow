// Datawinkel (Apify Store), Jarne 15 Dec: the dashboard view of our Actors, the live state from the Apify API and the
// public zip download for Apify Console.
import express from "express";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { apifyStoreRoutes } from "../src/apifyStoreRoutes.js";
import { businessById, isActiveBusiness } from "../src/businesses.js";
import { apifyStoreOverview, fetchApifyLive, resetApifyCache, zipPath } from "../src/lib/apifyStore.js";

const root = path.resolve(".");
const reply = (status: number, body: unknown) => ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

afterEach(() => resetApifyCache());

describe("apify store overview", () => {
  it("lists both Actors from actors.json with README, zip, tests and the steps", async () => {
    const v = await apifyStoreOverview(root, { token: "" });
    expect(v.actors.map((a) => a.slug)).toEqual(["top-sights-ranked", "route-corridor-places"]);
    for (const a of v.actors) {
      expect(a.status).toBe("waiting");
      expect(a.statusSource).toBe("actors.json");
      expect(a.zip).toBe(`/apify/${a.slug}.zip`);
      expect(a.logo).toBe(`/apify/${a.slug}-logo.png`);
      expect(a.readme).toMatch(/## (Pricing|How much does it cost\?)/);
      expect(a.tests).toBeGreaterThan(5);
      expect(a.title.length).toBeGreaterThan(10);
    }
    expect(v.steps).toMatch(/APIFY_TOKEN/);
    expect(v.research).toMatch(/Apify/);
    expect(v.api).toEqual({ configured: false, username: null, error: null });
  });

  it("with a token, a public Actor on Apify shows as live with its users", async () => {
    const calls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit) => {
      calls.push(url);
      expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-token");
      if (url.endsWith("/users/me")) return reply(200, { data: { username: "roamdata" } });
      if (url.includes("top-sights-ranked")) return reply(200, { data: { name: "top-sights-ranked", isPublic: true, stats: { totalUsers30Days: 7, totalRuns: 42 } } });
      return reply(404, { error: { type: "record-not-found" } });
    }) as unknown as typeof fetch;
    const v = await apifyStoreOverview(root, { token: "test-token", fetchFn });
    const [sights, route] = v.actors;
    expect(sights.status).toBe("live");
    expect(sights.statusSource).toBe("apify");
    expect(sights.live).toEqual({ isPublic: true, users30d: 7, totalRuns: 42, storeUrl: "https://apify.com/roamdata/top-sights-ranked", title: null });
    expect(route.status).toBe("waiting");
    expect(route.live).toBeNull();
    expect(v.api).toEqual({ configured: true, username: "roamdata", error: null });
    expect(calls[1]).toBe("https://api.apify.com/v2/acts/roamdata~top-sights-ranked");
    // cached: a second view within 10 minutes makes no new calls
    await apifyStoreOverview(root, { token: "test-token", fetchFn });
    expect(calls).toHaveLength(3);
  });

  // 15 Dec: without a token the to-do kept asking Jarne to make an account he already has. Public Actors are readable
  // without a key, so the Brain sees them anyway.
  it("without a token it reads the public Actors of our Apify account, without a key", async () => {
    const calls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit) => {
      calls.push(url);
      expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
      if (url.includes("top-sights-ranked")) return reply(200, { data: { name: "top-sights-ranked", title: "Old title", isPublic: true, stats: { totalUsers30Days: 1, totalRuns: 3 } } });
      return reply(404, { error: { type: "record-or-token-not-found" } });
    }) as unknown as typeof fetch;
    const v = await apifyStoreOverview(root, { token: undefined, publicUser: "waypoint-data", fetchFn });
    const [sights, route] = v.actors;
    expect(sights.status).toBe("live");
    expect(sights.live).toMatchObject({ isPublic: true, storeUrl: "https://apify.com/waypoint-data/top-sights-ranked", title: "Old title" });
    expect(route.live).toBeNull();
    expect(calls[0]).toBe("https://api.apify.com/v2/acts/waypoint-data~top-sights-ranked");
    expect(v.api.configured).toBe(false);
  });

  it("Jarne's to-do: no account step once an Actor is public, a title step when the Store title differs, the index repo first", async () => {
    const { jarneTodo } = await import("../src/lib/apifyStore.js");
    const fetchFn = (async (url: string) => (url.includes("top-sights-ranked")
      ? reply(200, { data: { name: "top-sights-ranked", title: "Old title", isPublic: true, stats: {} } })
      : reply(404, {}))) as unknown as typeof fetch;
    const items = await jarneTodo(root, { token: undefined, publicUser: "waypoint-data", indexUrl: "", fetchFn });
    const ids = items.map((t) => t.id);
    expect(ids).not.toContain("apify-account");
    expect(ids).not.toContain("apify-publish-top-sights-ranked");
    const title = items.find((t) => t.id === "apify-title-top-sights-ranked");
    expect(title?.title).toContain("Tourist Attractions API: Top Sights Ranked");
    expect(title?.link).toMatch(/console\.apify\.com/);
    const index = items.find((t) => t.id === "apify-osm-index");
    expect(index?.detail).toMatch(/github\.com\/new/);
    expect(index?.detail).toMatch(/osm-poi-index/);
  });

  it("a wrong token gives a readable error and keeps the own status", async () => {
    const live = await fetchApifyLive("bad", ["top-sights-ranked"], (async () => reply(401, {})) as unknown as typeof fetch);
    expect(live.error).toMatch(/401/);
    const v = await apifyStoreOverview(root, { token: "bad", fetchFn: (async () => reply(401, {})) as unknown as typeof fetch });
    expect(v.api.error).toMatch(/401/);
    expect(v.actors.every((a) => a.status === "waiting")).toBe(true);
  });

  it("only serves zips of our Actors", () => {
    expect(zipPath(root, "top-sights-ranked.zip")).toBe(path.join(root, "productions/apify/dist/top-sights-ranked.zip"));
    expect(zipPath(root, "route-corridor-places-logo.png")).toMatch(/dist\/route-corridor-places-logo\.png$/);
    for (const bad of ["../package.json", "..%2Fpackage.json", "x.zip", "top-sights-ranked.zip/..", ".zip", "actors.json", "logo.png"]) expect(zipPath(root, bad)).toBeNull();
  });

  it("is a business of its own, active", () => {
    expect(businessById("apify-store")?.name).toBe("Datawinkel (Apify Store)");
    expect(isActiveBusiness("apify-store")).toBe(true);
  });
});

describe("apify store routes", () => {
  it("serves the overview to the admin and the zip to anyone", async () => {
    const app = express();
    let admin = false;
    apifyStoreRoutes(app, (_req, res, next) => (admin ? next() : res.status(401).json({ error: "unauthorized" })), root);
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      expect((await fetch(`${base}/api/apify-store`)).status).toBe(401);
      admin = true;
      const prev = process.env.APIFY_TOKEN;
      delete process.env.APIFY_TOKEN;
      const body = (await (await fetch(`${base}/api/apify-store`)).json()) as { actors: unknown[] };
      if (prev !== undefined) process.env.APIFY_TOKEN = prev;
      expect(body.actors).toHaveLength(2);
      const zip = await fetch(`${base}/apify/route-corridor-places.zip`);
      expect(zip.status).toBe(200);
      expect(zip.headers.get("content-type")).toBe("application/zip");
      expect(Buffer.from(await zip.arrayBuffer()).subarray(0, 2).toString()).toBe("PK");
      const logo = await fetch(`${base}/apify/top-sights-ranked-logo.png`);
      expect(logo.headers.get("content-type")).toBe("image/png");
      expect((await fetch(`${base}/apify/secrets.zip`)).status).toBe(404);
      expect((await fetch(`${base}/apify/..%2F..%2Fpackage.json`)).status).toBe(404);
    } finally {
      server.close();
    }
  });
});
