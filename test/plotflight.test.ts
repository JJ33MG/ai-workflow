import { describe, expect, it } from "vitest";
import { validateOrder, sitePathFor } from "../src/lib/plotflight.js";

// PlotFlight (Jarne, 24 Dec: "begin maar te bouwen aan de website"): the order form and the host's clean URLs.
describe("PlotFlight order form", () => {
  const ok = { name: "Ann Lee", email: "ann@example.com", role: "investor", country: "US", address: "APN 22548, Blanco County, TX", package: "land", consent: true };
  it("accepts a complete order and trims it", () => {
    const r = validateOrder({ ...ok, name: "  Ann Lee ", notes: "x".repeat(5000) });
    expect(r.ok).toBe(true);
    if (r.ok) { expect(r.order.name).toBe("Ann Lee"); expect(r.order.notes!.length).toBeLessThanOrEqual(2000); }
  });
  it("refuses a missing email, address, unknown package or no consent", () => {
    expect(validateOrder({ ...ok, email: "nope" }).ok).toBe(false);
    expect(validateOrder({ ...ok, address: " " }).ok).toBe(false);
    expect(validateOrder({ ...ok, package: "gold" }).ok).toBe(false);
    expect(validateOrder({ ...ok, consent: false }).ok).toBe(false);
  });
  it("drops a filled honeypot (bots) silently", () => {
    const r = validateOrder({ ...ok, website: "http://spam" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.spam).toBe(true);
  });
});

describe("PlotFlight clean URLs", () => {
  it("maps paths to static files and refuses escapes", () => {
    expect(sitePathFor("/")).toBe("index.html");
    expect(sitePathFor("/pricing")).toBe("pricing/index.html");
    expect(sitePathFor("/land-video/texas/")).toBe("land-video/texas/index.html");
    expect(sitePathFor("/img/a.jpg")).toBe("img/a.jpg");
    expect(sitePathFor("/sitemap.xml")).toBe("sitemap.xml");
    expect(sitePathFor("/../.env")).toBeNull();
    expect(sitePathFor("/%2e%2e/secret")).toBeNull();
  });
});

describe("plotflight.com host", () => {
  it("serves the site, keeps the dashboard and admin API off the host, redirects www", async () => {
    const express = (await import("express")).default;
    const { plotflightHost } = await import("../src/plotflightHost.js");
    const app = express();
    app.use(plotflightHost(["plotflight.com"]));
    app.get("/dashboard/", (_q, r) => { r.send("DASH"); });
    app.get("/api/dashboard", (_q, r) => { r.send("ADMIN"); });
    app.post("/api/plotflight/orders", (_q, r) => { r.json({ ok: true }); });
    const srv = app.listen(0);
    const port = (srv.address() as { port: number }).port;
    const http = await import("node:http");
    // fetch cannot set the Host header, so a plain http request
    const get = (p: string, host: string, method = "GET") => new Promise<{ status: number; headers: { get: (k: string) => string | null }; text: () => Promise<string> }>((ok, bad) => {
      const rq = http.request({ host: "127.0.0.1", port, path: p, method, headers: { host } }, (rs) => {
        let body = ""; rs.on("data", (c) => (body += c)); rs.on("end", () => ok({ status: rs.statusCode ?? 0, headers: { get: (k) => (rs.headers[k] as string) ?? null }, text: async () => body }));
      });
      rq.on("error", bad); rq.end();
    });
    try {
      expect((await get("/dashboard/", "plotflight.com")).status).toBe(404);
      expect((await get("/api/dashboard", "plotflight.com")).status).toBe(404);
      expect((await get("/api/plotflight/orders", "plotflight.com", "POST")).status).toBe(200);
      const w = await get("/pricing", "www.plotflight.com");
      expect(w.status).toBe(301);
      expect(w.headers.get("location")).toBe("https://plotflight.com/pricing");
      expect(await (await get("/dashboard/", "brain.example")).text()).toBe("DASH");
    } finally { srv.close(); }
  });
});
