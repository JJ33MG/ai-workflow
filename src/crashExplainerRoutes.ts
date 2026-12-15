// Crash Explainer (Jarne, 15 Dec): the public offer page with its order form, and the dashboard's API.
// Public: GET /crash-explainer (English, plain HTML), POST /crash-explainer/order (the form). Admin: the rest.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { db } from "./db.js";
import { AGENT_ID, createOrder, crashView, loadSettings, renderOfferPage, saveSettings, suppress } from "./lib/crashExplainer.js";
import { urgent } from "./lib/notify.js";
import { enqueueOnce } from "./lib/tasks.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;
const PAGE = path.join(path.dirname(fileURLToPath(import.meta.url)), "crashExplainer", "offer.html");
const ORDER_STATUSES = ["new", "accepted", "delivered", "cancelled"];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const notice = (title: string, text: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)} · Crash Explainer</title>
<style>body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0f1218;color:#eef0f3;display:grid;place-items:center;min-height:100vh;margin:0;padding:16px}
main{max-width:560px;background:#171c26;border:1px solid #2a3140;border-radius:14px;padding:28px}a{color:#f0c85a}</style></head>
<body><main><h1>${esc(title)}</h1><p>${esc(text)}</p><p><a href="/crash-explainer">Back to Crash Explainer</a></p></main></body></html>`;

export function crashExplainerRoutes(app: Express, requireAdmin: Mw) {
  app.get("/crash-explainer", async (_req, res) => {
    const html = renderOfferPage(await readFile(PAGE, "utf8"), await loadSettings());
    res.set("content-security-policy", "default-src 'self'; media-src https:; img-src 'self' data:; style-src 'self' 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'");
    res.type("html").send(html);
  });

  app.post("/crash-explainer/order", express.urlencoded({ extended: false, limit: "40kb" }), async (req, res) => {
    const r = await createOrder((req.body ?? {}) as Record<string, unknown>, (text) => urgent(text, { kind: "crash_order" }));
    if (!r.ok) { res.status(400).type("html").send(notice("Please check your order", r.error)); return; }
    res.type("html").send(notice("Thank you, we have your order",
      "We will read the case facts and reply by e-mail within one business day to confirm the scope and the 72-hour delivery time. Nothing is charged before you approve."));
  });

  app.get("/api/crash-explainer", requireAdmin, async (_req, res) => {
    res.json(await crashView());
  });

  app.post("/api/crash-explainer/settings", requireAdmin, async (req, res) => {
    const s = await saveSettings((req.body ?? {}) as Record<string, unknown>);
    res.json({ message: "Crash Explainer-instellingen bewaard", settings: s });
  });

  app.post("/api/crash-explainer/leads", requireAdmin, async (req, res) => {
    const max = Number((req.body as { max?: unknown } | undefined)?.max ?? 25) || 25;
    await enqueueOnce(AGENT_ID, "gather_leads", { max: Math.min(100, max) });
    res.json({ message: "Leads zoeken gestart (een paar minuten; vernieuw daarna)." });
  });

  app.post("/api/crash-explainer/drafts", requireAdmin, async (_req, res) => {
    await enqueueOnce(AGENT_ID, "draft_emails", { max: 10 }, { maxAttempts: 1 });
    res.json({ message: "Concepten schrijven gestart; de eerste 10 komen als één goedkeuring (er wordt niets verstuurd)." });
  });

  app.post("/api/crash-explainer/orders/:id", requireAdmin, async (req, res) => {
    const status = String((req.body as { status?: unknown } | undefined)?.status ?? "");
    if (!ORDER_STATUSES.includes(status)) { res.status(400).json({ error: `status moet ${ORDER_STATUSES.join(", ")} zijn` }); return; }
    const r = await db.crashOrder.updateMany({ where: { id: String(req.params.id) }, data: { status } });
    if (!r.count) { res.status(404).json({ error: "Bestelling niet gevonden" }); return; }
    res.json({ message: `Bestelling: ${status}` });
  });

  app.post("/api/crash-explainer/unsubscribe", requireAdmin, async (req, res) => {
    const email = String((req.body as { email?: unknown } | undefined)?.email ?? "");
    await suppress(email, "by hand (Jarne)");
    res.json({ message: `${email} krijgt nooit meer een mail.` });
  });
}
