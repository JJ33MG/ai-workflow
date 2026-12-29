// Review (16 Dec): every /api route refuses a request without the admin token, except an explicit list of public ones
// (OAuth callbacks, signed hooks, the public Crash Explainer and file routes). A new route that forgets requireAdmin
// fails here. The app is imported without starting cron, the worker or Telegram polling.
import { describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";

process.env.ADMIN_TOKEN = "test-admin-token";

/** Public on purpose, each with its own check: OAuth state, a shared secret in the request, or a public page. */
const PUBLIC = new Set([
  "GET /api/youtube/callback",        // Google OAuth: state checked (youtubeUpload.finishLink)
  "GET /api/instagram/callback",      // Meta OAuth: state checked (instagramClips.finishClipsLink)
  "POST /api/routify/event",          // RoamGem events: its own token (routifyTokenOk)
  "POST /api/plotflight/orders",      // PlotFlight order form: validated, honeypot, 5 per IP per hour (plotflightHost)
  "POST /api/plotflight/visit",       // PlotFlight visit counter: five fixed steps, counts only, 60 per IP per hour, always an empty 204
  // House film photos: only with that one order's upload token (x-upload-token); a wrong or missing one, or an unknown order, gets 403;
  // 404 while the house film is off (plotflightPhotoRoutes, tested in plotflight-house-db.test.ts).
  "GET /api/plotflight/orders/:id/photos", "POST /api/plotflight/orders/:id/photos", "POST /api/plotflight/orders/:id/photos/done",
  "POST /api/plotflight/orders/:id/photos/:fid", "DELETE /api/plotflight/orders/:id/photos/:fid",
]);

type Layer = { route?: { path: string | string[]; methods: Record<string, boolean> }; name?: string; handle?: { stack?: Layer[] } };
function routes(stack: Layer[]): { method: string; path: string }[] {
  const out: { method: string; path: string }[] = [];
  for (const l of stack) {
    if (l.route) {
      for (const p of Array.isArray(l.route.path) ? l.route.path : [l.route.path]) {
        for (const m of Object.keys(l.route.methods).filter((k) => l.route!.methods[k] && k !== "_all")) out.push({ method: m.toUpperCase(), path: p });
      }
    } else if (l.handle?.stack) out.push(...routes(l.handle.stack));
  }
  return out;
}

describe("every /api route needs the admin token", async () => {
  const { app } = await import("../src/server.js");
  const all = routes((app as unknown as { router: { stack: Layer[] } }).router.stack);
  const api = all.filter((r) => typeof r.path === "string" && r.path.startsWith("/api/"));

  it("finds the routes", () => {
    expect(api.length).toBeGreaterThan(100);
    for (const p of PUBLIC) expect(api.map((r) => `${r.method} ${r.path}`)).toContain(p);
  });

  it("answers 401 without a token on every non-public /api route", async () => {
    const server = app.listen(0);
    const port = (server.address() as AddressInfo).port;
    const open: string[] = [];
    try {
      for (const r of api) {
        const key = `${r.method} ${r.path}`;
        if (PUBLIC.has(key)) continue;
        const url = `http://127.0.0.1:${port}${r.path.replace(/:(\w+)/g, "x")}`;
        const res = await fetch(url, { method: r.method, headers: { "content-type": "application/json" }, body: r.method === "GET" || r.method === "HEAD" ? undefined : "{}" });
        await res.arrayBuffer();
        if (res.status !== 401) open.push(`${key} → ${res.status}`);
      }
    } finally {
      server.close();
      server.closeAllConnections();
    }
    expect(open).toEqual([]);
  });
});
