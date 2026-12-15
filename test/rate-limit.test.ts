// 15 Dec review: the public Crash Explainer forms had no limit per visitor, so one script could fill the day's order cap
// and spam Jarne's Telegram. Pure limiter + the Express wrapper.
import type { AddressInfo } from "node:net";
import express from "express";
import { describe, expect, it } from "vitest";
import { clientIp, perVisitor, rateLimiter } from "../src/lib/rateLimit.js";

describe("rate limiter", () => {
  it("allows max hits per key per window and forgets after the window", () => {
    let t = 0;
    const allow = rateLimiter(3, 1000, () => t);
    expect([1, 2, 3, 4].map(() => allow("a"))).toEqual([true, true, true, false]);
    expect(allow("b")).toBe(true); // another visitor is not affected
    t = 1001;
    expect(allow("a")).toBe(true);
  });

  it("does not grow without bound", () => {
    let t = 0;
    const allow = rateLimiter(1, 1000, () => t, 100);
    for (let i = 0; i < 500; i++) allow(`k${i}`);
    expect(allow.size()).toBeLessThanOrEqual(100);
  });

  it("takes the visitor's address from the edge header, never a list the visitor wrote himself", () => {
    const req = (h: Record<string, string>) => ({ headers: h, socket: { remoteAddress: "10.0.0.1" } }) as never;
    expect(clientIp(req({ "x-real-ip": "203.0.113.9", "x-forwarded-for": "1.2.3.4, 203.0.113.9" }))).toBe("203.0.113.9");
    expect(clientIp(req({ "x-forwarded-for": "1.2.3.4, 198.51.100.7" }))).toBe("198.51.100.7"); // last hop is the edge's
    expect(clientIp(req({}))).toBe("10.0.0.1");
  });

  it("answers 429 with a plain page once a visitor is over the limit", async () => {
    const app = express();
    app.post("/x", perVisitor("x", 2, 60_000), (_q, s) => { s.send("ok"); });
    const server = app.listen(0);
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/x`;
    const codes: number[] = [];
    for (let i = 0; i < 3; i++) codes.push((await fetch(url, { method: "POST" })).status);
    server.close();
    expect(codes).toEqual([200, 200, 429]);
  });
});

describe("JSON body size", async () => {
  const { jsonBodies } = await import("../src/lib/rateLimit.js");
  it("gives the large limit only to an admin on the routes that take attachments; everyone else gets a small one", async () => {
    const app = express();
    app.use(jsonBodies({ big: [/^\/api\/agents\/[^/]+\/chat$/], isAdmin: (req) => req.headers.authorization === "Bearer ok" }));
    app.post(/.*/, (req, res) => { res.json({ n: JSON.stringify(req.body ?? {}).length }); });
    app.use((err: { status?: number }, _q: express.Request, s: express.Response, _n: express.NextFunction) => { s.status(err.status ?? 500).end(); });
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const body = JSON.stringify({ a: "x".repeat(2_000_000) });
    const post = (path: string, auth?: string) => fetch(base + path, { method: "POST", headers: { "content-type": "application/json", ...(auth ? { authorization: auth } : {}) }, body }).then((r) => r.status);
    expect(await post("/api/agents/ceo/chat", "Bearer ok")).toBe(200);
    expect(await post("/api/agents/ceo/chat")).toBe(413);          // not logged in: small limit, even on the chat route
    expect(await post("/api/anything", "Bearer ok")).toBe(413);    // other routes never need megabytes
    expect(await post("/crash-explainer/order")).toBe(413);
    server.close();
  });
});

describe("Crash Explainer public forms", async () => {
  const { crashExplainerRoutes } = await import("../src/crashExplainerRoutes.js");
  it("stops one visitor after the hourly number of order posts, before anything is stored or sent to Telegram", async () => {
    const app = express();
    crashExplainerRoutes(app, (_q, _s, next) => next(), { ordersPerHour: 2 });
    const server = app.listen(0);
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/crash-explainer/order`;
    // The honeypot field makes these posts end before the database, so this needs no test database.
    const post = () => fetch(url, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ website: "bot" }) }).then((r) => r.status);
    const codes = [await post(), await post(), await post()];
    server.close();
    expect(codes[2]).toBe(429);
    expect(codes.slice(0, 2)).not.toContain(429);
  });
});
