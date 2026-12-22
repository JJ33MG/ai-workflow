// Product failure exhibits on crashexplainer.com (Jarne, 21 Dec; lib/productFailure.ts). The page and its quote form
// answer 404 until the setting `page` is on; Jarne (dashboard admin) can preview the page while it is off and switch it.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { assetsBase, siteCsp } from "./lib/crashSite.js";
import { AGENT_ID } from "./lib/crashExplainer.js";
import { urgent } from "./lib/notify.js";
import { pfOutreachView } from "./lib/pfOutreach.js";
import { enqueue as enqueueTask } from "./lib/tasks.js";
import { listQuotes, loadPfSettings, PF_PATH, readQuote, renderPfPage, savePfSettings, saveQuote, type PfQuote, type PfSettings } from "./lib/productFailure.js";
import { perVisitor } from "./lib/rateLimit.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;
const TEMPLATE = path.join(path.dirname(fileURLToPath(import.meta.url)), "crashExplainer", "product-failure-exhibits.html");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const rootOf = (req: Request) => (req.originalUrl.startsWith("/crash-explainer") ? "/crash-explainer" : "");
const notFound = (res: Response) => { res.status(404).type("text/plain").send("Not found"); };

function answer(res: Response, status: number, title: string, text: string, assets: string, back: string) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(title)} · Crash Explainer</title><link rel="stylesheet" href="${esc(assets)}/css/site.css"></head>
<body><main class="sec"><div class="wrap narrow prose"><h2>${esc(title)}</h2><p>${esc(text)}</p><p><a href="${esc(back)}">Back to product failure exhibits</a></p></div></main></body></html>`;
  res.status(status).set({ "cache-control": "no-store", "content-security-policy": siteCsp(html) }).type("html").send(html);
}

export function productFailureRoutes(app: Express, requireAdmin: Mw, o: {
  load?: () => Promise<PfSettings>; notify?: (text: string) => Promise<void>; saveQuote?: (q: PfQuote) => Promise<void>; quotesPerHour?: number;
  enqueue?: (agentId: string, type: string, payload: Record<string, unknown>, opts?: { maxAttempts?: number }) => Promise<unknown>;
} = {}) {
  // Not enqueueOnce: a second list of sites while the first is still being checked must not be dropped.
  const enqueue = o.enqueue ?? ((a, t, p, x) => enqueueTask(a, t, p, x));
  const load = o.load ?? loadPfSettings;
  const notify = o.notify ?? ((text: string) => urgent(text, { kind: "crash_pf_quote" }));
  const save = o.saveQuote ?? saveQuote;
  const render = async (req: Request, s: PfSettings) => renderPfPage(await readFile(TEMPLATE, "utf8"), s, { assets: await assetsBase(), root: rootOf(req) });

  app.get(`/crash-explainer${PF_PATH}`, async (req, res) => {
    const s = await load();
    if (!s.page) return notFound(res);
    const html = await render(req, s);
    res.set({ "content-security-policy": siteCsp(html), "cache-control": "no-cache" });
    res.type("html").send(html);
  });

  app.post(`/crash-explainer${PF_PATH}/quote`, perVisitor("crash-pf-quote", o.quotesPerHour ?? 5, 3_600_000), express.urlencoded({ extended: false, limit: "20kb" }), async (req, res) => {
    const s = await load();
    if (!s.page) return notFound(res);
    const assets = await assetsBase(), back = `${rootOf(req)}${PF_PATH}`;
    const body = (req.body ?? {}) as Record<string, unknown>;
    // A filled honeypot is a bot: thank it and store nothing.
    if (typeof body.website === "string" && body.website.trim()) return answer(res, 200, "Thank you", "We will reply by e-mail.", assets, back);
    const r = readQuote(body);
    if (!r.ok) return answer(res, 400, "Please check your request", r.error, assets, back);
    await save(r.quote);
    await notify(`Crash Explainer · offerte-aanvraag productfalen: ${r.quote.firmName} (${r.quote.email}) · ${r.quote.matter.slice(0, 160)}`).catch(() => undefined);
    answer(res, 200, "Thank you, we have your request",
      "We reply by e-mail within one business day, with questions about the files or a fixed written quote. Please do not send any files until we have agreed the scope and, if you need one, signed your NDA.", assets, back);
  });

  // Jarne: the switches, the quote requests, and a preview of the page while it is still hidden.
  app.get("/api/crash-explainer/product-failure", requireAdmin, async (_req, res) => {
    res.json({ settings: await load(), quotes: await listQuotes(), path: PF_PATH, outreach: await pfOutreachView().catch(() => null) });
  });
  app.post("/api/crash-explainer/product-failure", requireAdmin, express.json({ limit: "10kb" }), async (req, res) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const patch = Object.fromEntries(["page", "outreach", "priceFromUsd", "priceToUsd", "dailyLimit"].filter((k) => k in b).map((k) => [k, b[k]]));
    res.json({ settings: await savePfSettings(patch) });
  });
  // 22 Dec (daily outreach): Claude feeds firm websites found by research; each is checked on its own site (robots.txt,
  // product-liability DEFENSE named, only the firm's general address, crashVerify) by the task pf_gather_sites.
  app.post("/api/crash-explainer/product-failure/leads", requireAdmin, express.json({ limit: "100kb" }), async (req, res) => {
    const b = (req.body ?? {}) as { sites?: unknown; max?: unknown };
    const raw = Array.isArray(b.sites) ? b.sites : String(b.sites ?? "").split(/[\s,]+/);
    const sites = [...new Set(raw.map((x) => String(x).trim()).filter((x) => x && x.length <= 300))].slice(0, 200);
    if (!(await load()).outreach) { res.status(409).json({ error: "Mails naar verdedigers staan uit (outreach): er wordt niets gezocht." }); return; }
    if (!sites.length) { res.status(400).json({ error: "Geen sites" }); return; }
    const max = Math.max(1, Math.min(50, Number(b.max) || 50));
    await enqueue(AGENT_ID, "pf_gather_sites", { sites, max }, { maxAttempts: 1 });
    res.json({ message: `${sites.length} kantoorsites worden nagekeken (alleen de eigen site; product-liability defense, algemeen adres, adrescontrole).` });
  });
  app.get("/api/crash-explainer/product-failure/preview", requireAdmin, async (req, res) => {
    const html = await render(req, { ...(await load()), page: true });
    res.set({ "content-security-policy": siteCsp(html), "cache-control": "no-store", "x-robots-tag": "noindex" });
    res.type("html").send(html);
  });
}
