// Crash Explainer (Jarne, 15 Dec): the public offer page with its order form, and the dashboard's API.
// Public: GET /crash-explainer (the 3D page Jarne approved on 15 Dec; its files under /crash-explainer/assets/, see
// lib/crashSite.ts), GET /crash-explainer/classic (the first page, kept a week as a fallback, not linked), POST /crash-explainer/order (the form), and the three documents
// /crash-explainer/terms, /confidentiality and /privacy. Admin: the rest, including the case files (lib/crashFiles.ts:
// encrypted at rest, every access logged, "delete now").
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { db } from "./db.js";
import { AGENT_ID, createOrder, crashView, leaveWaitlist, loadSettings, renderLegalPage, renderOfferPage, saveSettings, setOrderStatus, suppress } from "./lib/crashExplainer.js";
import { COUNTRIES, servedCountries } from "./lib/crashCountries.js";
import { assetsBase, siteAssets, siteCsp } from "./lib/crashSite.js";
import { processInbound } from "./lib/crashIntake.js";
import { saveMailbox, saveSendingConfig, sendingView, setMailboxPaused, unsubscribeByToken } from "./lib/crashSending.js";
import { filesKeyStatus, purgeOrderFiles, readOrderFile, storeOrderFile } from "./lib/crashFiles.js";
import { urgent } from "./lib/notify.js";
import { enqueueOnce } from "./lib/tasks.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "crashExplainer");
const PAGE = path.join(DIR, "offer.html");
const CLASSIC = path.join(DIR, "classic.html");
const LEGAL = ["terms", "confidentiality", "privacy"] as const;
const CSP = "default-src 'self'; media-src https:; img-src 'self' data:; style-src 'self' 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'";
const WHO = "Jarne (dashboard)";
const ORDER_STATUSES = ["new", "accepted", "delivered", "cancelled"];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const notice = (title: string, text: string, extra = "") => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)} · Crash Explainer</title>
<style>body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0f1218;color:#eef0f3;display:grid;place-items:center;min-height:100vh;margin:0;padding:16px}
main{max-width:560px;background:#171c26;border:1px solid #2a3140;border-radius:14px;padding:28px}a{color:#f0c85a}</style></head>
<body><main><h1>${esc(title)}</h1><p>${esc(text)}</p>${extra}<p><a href="/crash-explainer">Back to Crash Explainer</a></p></main></body></html>`;
const button = (action: string, label: string) => `<form method="post" action="${esc(action)}"><button type="submit" style="font:inherit;font-weight:700;padding:10px 18px;border-radius:10px;border:0;background:#f0c85a;color:#111;cursor:pointer">${esc(label)}</button></form>`;

export function crashExplainerRoutes(app: Express, requireAdmin: Mw) {
  app.get("/crash-explainer", async (_req, res) => {
    const html = renderOfferPage(await readFile(PAGE, "utf8"), await loadSettings(), { assets: await assetsBase() });
    res.set({ "content-security-policy": siteCsp(html), "cache-control": "no-cache" });
    res.type("html").send(html);
  });
  app.use("/crash-explainer/assets", siteAssets());
  app.get("/crash-explainer/classic", async (_req, res) => {
    const html = renderOfferPage(await readFile(CLASSIC, "utf8"), await loadSettings());
    res.set({ "content-security-policy": CSP, "x-robots-tag": "noindex" });
    res.type("html").send(html);
  });

  for (const doc of LEGAL) {
    app.get(`/crash-explainer/${doc}`, async (_req, res) => {
      const html = renderLegalPage(await readFile(path.join(DIR, `${doc}.html`), "utf8"), await loadSettings());
      res.set("content-security-policy", CSP);
      res.type("html").send(html);
    });
  }

  // The form's country select: shows the "not yet" message and the waitlist box at once. The server checks again.
  app.get("/crash-explainer/order.js", async (_req, res) => {
    res.type("application/javascript").set("cache-control", "public, max-age=300").send(await readFile(path.join(DIR, "order.js"), "utf8"));
  });

  app.post("/crash-explainer/order", express.urlencoded({ extended: false, limit: "40kb" }), async (req, res) => {
    const r = await createOrder((req.body ?? {}) as Record<string, unknown>, (text) => urgent(text, { kind: "crash_order" }));
    if (!r.ok && r.notServed) {
      const more = r.waitlisted
        ? "We saved your address only to tell you once when we open there. You can remove it at any time with the button below."
        : "Nothing was stored.";
      res.status(400).type("html").send(notice(`We don't serve firms in ${r.notServed.name} yet`, `${r.error} ${more}`,
        r.removeToken ? button(`/crash-explainer/waitlist/remove/${encodeURIComponent(r.removeToken)}`, "Remove my address now") : ""));
      return;
    }
    if (!r.ok) { res.status(400).type("html").send(notice("Please check your order", r.error)); return; }
    res.type("html").send(notice("Thank you, we have your order",
      "We will read the case facts and reply by e-mail within one business day to confirm the scope and the 72-hour delivery time. Nothing is charged before you approve."));
  });

  // One-click opt-out (RFC 8058): mail clients POST here; a person opening the link sees a button (a GET never opts
  // out, so link scanners cannot unsubscribe someone by accident).
  app.get("/crash-explainer/u/:token", (req, res) => {
    res.set("content-security-policy", CSP);
    res.type("html").send(notice("Unsubscribe", "Click the button and we will never e-mail this address again.", button(`/crash-explainer/u/${encodeURIComponent(String(req.params.token))}`, "Unsubscribe")));
  });
  app.post("/crash-explainer/u/:token", express.urlencoded({ extended: false, limit: "2kb" }), async (req, res) => {
    const r = await unsubscribeByToken(String(req.params.token));
    res.status(r.ok ? 200 : 404).type("html").send(r.ok
      ? notice("You are unsubscribed", "We will not e-mail this address again.")
      : notice("Link not recognised", "Please reply \"unsubscribe\" to our e-mail instead, and we will remove your address."));
  });

  app.get("/crash-explainer/waitlist/remove/:token", (req, res) => {
    res.type("html").send(notice("Remove my address", "Remove your address from our 'tell me when you open in my country' list?", button(`/crash-explainer/waitlist/remove/${encodeURIComponent(String(req.params.token))}`, "Remove my address")));
  });
  app.post("/crash-explainer/waitlist/remove/:token", async (req, res) => {
    await leaveWaitlist({ token: String(req.params.token) });
    res.type("html").send(notice("Removed", "Your address is deleted from our list."));
  });

  app.get("/api/crash-explainer", requireAdmin, async (_req, res) => {
    const [view, sending, waitlist] = await Promise.all([crashView(), sendingView(), db.crashWaitlist.findMany({ orderBy: { createdAt: "desc" }, take: 100 })]);
    const served = servedCountries();
    res.json({
      ...view, sending, waitlist,
      countries: Object.values(COUNTRIES).map((c) => ({ ...c, served: served.some((x) => x.code === c.code) })),
    });
  });

  // Sending: mailboxes (env var names only), pause/resume, the warm-up settings and the global pause.
  app.post("/api/crash-explainer/mailboxes", requireAdmin, async (req, res) => {
    const r = await saveMailbox((req.body ?? {}) as Record<string, unknown>);
    if (!r.ok) { res.status(400).json({ error: r.error }); return; }
    res.json({ message: `Mailbox ${r.address} bewaard (alleen de namen van de variabelen; wachtwoorden staan op Railway).` });
  });
  app.post("/api/crash-explainer/mailboxes/:address/pause", requireAdmin, async (req, res) => {
    const paused = (req.body as { paused?: unknown } | undefined)?.paused === true;
    if (!(await setMailboxPaused(String(req.params.address), paused, paused ? "door Jarne" : null))) { res.status(404).json({ error: "Mailbox niet gevonden" }); return; }
    res.json({ message: paused ? "Mailbox gepauzeerd" : "Mailbox hervat" });
  });
  app.post("/api/crash-explainer/sending", requireAdmin, async (req, res) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const patch: Record<string, unknown> = { ...b };
    if (b.globalPause === false) patch.globalPauseReason = null;
    const c = await saveSendingConfig(patch);
    res.json({ message: c.globalPause ? "Verzendinstellingen bewaard (alles staat op pauze)" : "Verzendinstellingen bewaard", config: c });
  });

  // Bounces and replies: with pasted raw messages they are processed at once; without, every mailbox with IMAP
  // credentials is read (a task); without credentials nothing happens.
  app.post("/api/crash-explainer/inbox", requireAdmin, async (req, res) => {
    const b = (req.body ?? {}) as { raw?: unknown; mailbox?: unknown };
    if (Array.isArray(b.raw) && b.raw.length) {
      const box = await db.crashMailbox.findUnique({ where: { address: String(b.mailbox ?? "") } });
      const counts = await processInbound(b.raw.map(String).slice(0, 100), box ?? { address: String(b.mailbox ?? "manual"), domain: String(b.mailbox ?? "manual").split("@")[1] ?? "manual" });
      res.json({ message: `Verwerkt: ${Object.entries(counts).filter(([, n]) => n).map(([k, n]) => `${k} ${n}`).join(", ") || "niets herkend"}` });
      return;
    }
    await enqueueOnce(AGENT_ID, "process_inbox", {}, { maxAttempts: 1 });
    res.json({ message: "Mailboxen met IMAP-variabelen worden gelezen; zonder variabelen gebeurt er niets. Vernieuw over een minuut." });
  });

  app.post("/api/crash-explainer/sites", requireAdmin, async (req, res) => {
    const b = (req.body ?? {}) as { sites?: unknown; country?: unknown; region?: unknown };
    const sites = String(b.sites ?? "").split(/[\s,]+/).map((x) => x.trim()).filter(Boolean).slice(0, 500);
    const country = String(b.country ?? "US").toUpperCase();
    if (!sites.length) { res.status(400).json({ error: "Geen sites" }); return; }
    if (!servedCountries().some((c) => c.code === country)) { res.status(400).json({ error: `${country} staat niet open in de landentabel` }); return; }
    await enqueueOnce(AGENT_ID, "gather_sites", { sites, country, region: b.region ? String(b.region) : null, max: 100 }, { maxAttempts: 1 });
    res.json({ message: `${sites.length} sites worden nagekeken (alleen de eigen site van elk kantoor).` });
  });

  app.post("/api/crash-explainer/waitlist/:id/delete", requireAdmin, async (req, res) => {
    await leaveWaitlist({ id: String(req.params.id) });
    res.json({ message: "Adres van de wachtlijst gewist." });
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
    if (!(await setOrderStatus(String(req.params.id), status))) { res.status(404).json({ error: "Bestelling niet gevonden" }); return; }
    res.json({ message: `Bestelling: ${status}${status === "delivered" || status === "cancelled" ? " (bestanden worden over 30 dagen gewist)" : ""}` });
  });

  // Case files. Download from the firm's link (Dropbox / Google Drive file links) as a task, or upload by hand; both
  // refuse without CRASH_FILES_KEY. Every read is logged; "delete now" purges at once.
  app.post("/api/crash-explainer/orders/:id/fetch-files", requireAdmin, async (req, res) => {
    const key = filesKeyStatus();
    if (!key.ok) { res.status(409).json({ error: key.reason }); return; }
    const id = String(req.params.id);
    if (!(await db.crashOrder.findUnique({ where: { id } }))) { res.status(404).json({ error: "Bestelling niet gevonden" }); return; }
    await enqueueOnce(AGENT_ID, "fetch_order_files", { orderId: id }, { maxAttempts: 2 });
    res.json({ message: "Downloaden in versleutelde opslag gestart; vernieuw over een minuut." });
  });

  app.post("/api/crash-explainer/orders/:id/files", requireAdmin, express.raw({ type: () => true, limit: "250mb" }), async (req, res) => {
    const name = String(req.get("x-file-name") ?? "case-file");
    const data = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (!data.length) { res.status(400).json({ error: "Leeg bestand" }); return; }
    const r = await storeOrderFile({ orderId: String(req.params.id), name: decodeURIComponent(name), data, who: WHO });
    if (!r.ok) { res.status(409).json({ error: r.error }); return; }
    res.json({ message: `${r.name} versleuteld bewaard` });
  });

  app.get("/api/crash-explainer/orders/:id/files/:name", requireAdmin, async (req, res) => {
    const r = await readOrderFile({ orderId: String(req.params.id), name: String(req.params.name), who: WHO });
    if (!r.ok) { res.status(404).json({ error: r.error }); return; }
    res.set("cache-control", "no-store");
    res.attachment(r.name).type("application/octet-stream").send(r.data);
  });

  app.post("/api/crash-explainer/orders/:id/purge", requireAdmin, async (req, res) => {
    const id = String(req.params.id);
    if (!(await db.crashOrder.findUnique({ where: { id } }))) { res.status(404).json({ error: "Bestelling niet gevonden" }); return; }
    await purgeOrderFiles(id, WHO, "delete now");
    res.json({ message: "Bestanden en werkmap van deze bestelling gewist (gelogd)." });
  });

  app.get("/api/crash-explainer/orders/:id/access", requireAdmin, async (req, res) => {
    res.json(await db.crashFileAccess.findMany({ where: { orderId: String(req.params.id) }, orderBy: { at: "desc" }, take: 100 }));
  });

  app.post("/api/crash-explainer/unsubscribe", requireAdmin, async (req, res) => {
    const email = String((req.body as { email?: unknown } | undefined)?.email ?? "");
    await suppress(email, "by hand (Jarne)");
    res.json({ message: `${email} krijgt nooit meer een mail.` });
  });
}
