// The visit counter through the real routes on plotflight.com's host and a real PostgreSQL (skipped without one).
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("PlotFlight visit counter (DB)", () => {
  it("stores a beacon as a count, ignores bots and junk, and keeps the numbers off the public host", async () => {
    const { db } = await import("../src/db.js");
    await db.setting.deleteMany({ where: { key: "plotflight.visits" } });
    const express = (await import("express")).default, http = await import("node:http");
    const { plotflightHost, plotflightRoutes } = await import("../src/plotflightHost.js");
    const app = express();
    app.use(plotflightHost(["plotflight.com"]));
    plotflightRoutes(app, (_q, _r, next) => next());
    const srv = app.listen(0), port = (srv.address() as AddressInfo).port;
    const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";
    const call = (method: string, path: string, body = "", ua = UA, host = "plotflight.com") => new Promise<{ status: number; text: string }>((ok, bad) => {
      const q = http.request({ host: "127.0.0.1", port, path, method, headers: { host, "user-agent": ua, "content-type": "text/plain;charset=UTF-8", "content-length": Buffer.byteLength(body) } }, (r) => { let t = ""; r.on("data", (c) => (t += c)); r.on("end", () => ok({ status: r.statusCode!, text: t })); });
      q.on("error", bad); q.end(body);
    });
    const P = "/api/plotflight/visit", ad = { utm_source: "google", utm_medium: "cpc", utm_term: "land video" };
    try {
      for (const step of ["visit", "play"]) expect((await call("POST", P, JSON.stringify({ step, source: ad }))).status).toBe(204);
      expect((await call("POST", P, JSON.stringify({ step: "visit" }), "AdsBot-Google")).status).toBe(204);
      expect((await call("POST", P, "{broken")).status).toBe(204);
      const read = async () => JSON.parse((await call("GET", "/api/plotflight/visits", "", UA, "brain.example")).text);
      await expect.poll(async () => (await read()).ads).toEqual({ visit: 1, stay_10s: 0, play: 1, order_open: 0, form_start: 0 });
      expect((await read()).other.visit).toBe(0);
      expect((await call("GET", "/api/plotflight/visits")).status).toBe(404);
    } finally { srv.close(); srv.closeAllConnections(); await db.setting.deleteMany({ where: { key: "plotflight.visits" } }); }
  });
});
