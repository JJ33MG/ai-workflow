// plotflight.com (Jarne, 24 Dec: "begin maar te bouwen aan de website"; style "2 is goed": From above). The Brain serves
// the static site from productions/plotflight_site/site on that host, plus the order route and the example videos; the
// dashboard and the admin API are never reachable there. www. redirects to the bare domain. Before the domain points
// here the same site is previewable under /plotflight/ on the Brain's own host.
import path from "node:path";
import { existsSync } from "node:fs";
import express, { type Express, type RequestHandler } from "express";
import { getSetting, updateSetting } from "./db.js";
import { agentLogger } from "./lib/logger.js";
import { urgent } from "./lib/notify.js";
import { sitePathFor, validateOrder, type PlotOrder } from "./lib/plotflight.js";

export const PLOTFLIGHT_HOSTS = (process.env.PLOTFLIGHT_HOSTS ?? "plotflight.com").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);
export const SITE_DIR = path.resolve("productions/plotflight_site/site");
export const ORDERS_KEY = "plotflight.orders";

const hostOf = (raw: string | undefined) => (raw ?? "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");

function sendSite(urlPath: string, res: express.Response, next: express.NextFunction) {
  const rel = sitePathFor(urlPath);
  const file = rel ? path.join(SITE_DIR, rel) : null;
  if (file && file.startsWith(SITE_DIR) && existsSync(file)) { res.sendFile(file); return; }
  const notFound = path.join(SITE_DIR, "404.html");
  if (existsSync(notFound)) { res.status(404).sendFile(notFound); return; }
  if (!file) { res.status(404).type("text/plain").send("Not found"); return; }
  next();
}

export function plotflightHost(hosts: string[] = PLOTFLIGHT_HOSTS): RequestHandler {
  const set = new Set(hosts);
  return (req, res, next) => {
    const host = hostOf((req.headers["x-forwarded-host"] as string | undefined) ?? req.headers.host);
    if (host.startsWith("www.") && set.has(host.slice(4))) { res.redirect(301, `https://${host.slice(4)}${req.originalUrl}`); return; }
    if (!set.has(host)) return next();
    const p = req.path;
    if (p === "/api/plotflight/orders" || p.startsWith("/files/videos/")) return next();
    if (req.method !== "GET" && req.method !== "HEAD") { res.status(404).type("text/plain").send("Not found"); return; }
    sendSite(p, res, () => res.status(404).type("text/plain").send("Not found"));
  };
}

export interface StoredOrder extends PlotOrder { id: string; at: string; status: "new" | "checked" | "paid" | "delivered" | "refused" }

const recent = new Map<string, number[]>();
/** At most 5 orders per IP per hour (the form is public). */
function allow(ip: string, now = Date.now()): boolean {
  const list = (recent.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (list.length >= 5) { recent.set(ip, list); return false; }
  list.push(now); recent.set(ip, list);
  return true;
}

export function plotflightRoutes(app: Express) {
  // Preview on the Brain's own host before plotflight.com points here.
  app.get(/^\/plotflight(\/.*)?$/, (req, res, next) => sendSite(req.path.replace(/^\/plotflight/, "") || "/", res, next));

  app.post("/api/plotflight/orders", express.json({ limit: "20kb" }), async (req, res) => {
    const check = validateOrder(req.body);
    if (!check.ok) { if (check.spam) { res.json({ ok: true }); return; } res.status(400).json({ ok: false, error: check.error }); return; }
    if (!allow(req.ip ?? "?")) { res.status(429).json({ ok: false, error: "Too many orders from here; please email hello@plotflight.com." }); return; }
    const order: StoredOrder = { ...check.order, id: `pf_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString(), status: "new" };
    await updateSetting<StoredOrder[]>(ORDERS_KEY, (cur) => [...(cur ?? []), order].slice(-500));
    await agentLogger("marketing").info(`PlotFlight: nieuwe bestelling ${order.id} (${order.package}, ${order.country})`);
    // A new order is money on its way: one short message to Jarne (no personal details beyond the place and package).
    await urgent(`PlotFlight: nieuwe bestelling (${order.package}, ${order.country}${order.county ? `, ${order.county}` : ""}). Claude controleert het perceel en mailt de klant.`, { kind: "plotflight-order" }).catch(() => undefined);
    res.json({ ok: true, id: order.id });
  });
}

/** For the dashboard and Claude's work blocks. */
export async function plotflightOrders(): Promise<StoredOrder[]> {
  return (await getSetting<StoredOrder[]>(ORDERS_KEY)) ?? [];
}
