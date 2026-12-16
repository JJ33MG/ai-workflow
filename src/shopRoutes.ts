// The stopped shops (split out of server.ts, 16 Dec): the Etsy shop (stopped 15 Dec; its OAuth link stays for the
// order handling that still runs), its stats upload, pricing report, listing review and catalog; eBay (stopped 12 Dec:
// OAuth and the account-deletion hook its developer app requires); Pinterest's OAuth; and the public privacy page.
import type { Express, NextFunction, Request, Response } from "express";
import { type Attachment, AttachmentError } from "./lib/attachments.js";
import { importEtsyStats } from "./lib/etsyStats.js";
import { config } from "./config.js";
import { db, getSetting } from "./db.js";
import * as etsy from "./integrations/etsy.js";
import * as ebay from "./integrations/ebay.js";
import * as pinterest from "./integrations/pinterest.js";
import { decideAll } from "./lib/approvals.js";
import { getCatalog } from "./lib/catalogSetup.js";
import { agentLogger } from "./lib/logger.js";
import { enqueue } from "./lib/tasks.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;

export function shopRoutes(app: Express, requireAdmin: Mw) {
  // Jarne uploads Etsy Stats / Etsy Ads exports (CSV, Excel, screenshots, PDF) and/or a note.
  app.post("/api/marketing/etsy-stats", requireAdmin, async (req, res) => {
    const body = req.body as { attachments?: Attachment[]; note?: string };
    const files = Array.isArray(body.attachments) ? body.attachments : [];
    const note = String(body.note ?? "").trim().slice(0, 1000);
    if (!files.length && !note) {
      res.status(400).json({ error: "Kies een bestand of schrijf een notitie" });
      return;
    }
    try {
      const stats = await importEtsyStats(files, note);
      res.json({ message: `Verwerkt (${stats.period}). De marketing-agent past de strategie nu aan.`, stats });
    } catch (err) {
      res.status(err instanceof AttachmentError ? 400 : 500).json({ error: (err as Error).message });
    }
  });

  // The latest pricing report (etsy-pod:pricing_report): real profit per product and market.
  app.get("/api/pricing", requireAdmin, async (_req, res) => {
    res.json((await getSetting("pricing.report")) ?? { rows: [], problems: ["Nog geen prijscheck gedaan: start etsy-pod:pricing_report"] });
  });

  // Reviewing listings one by one (Etsy requires individual human oversight): publish or reject a draft.
  app.post("/api/listings/:id/:action", requireAdmin, async (req, res) => {
    const { id, action } = req.params as { id: string; action: string };
    const listing = await db.listing.findUnique({ where: { id } });
    if (!listing || !["publish", "reject"].includes(action) || listing.status !== "uploaded") {
      res.status(400).json({ error: "Deze listing kan niet (meer) gepubliceerd of afgekeurd worden" });
      return;
    }
    if (action === "reject") {
      await db.listing.update({ where: { id }, data: { status: "rejected" } });
      res.json({ message: `Afgekeurd: ${listing.title}. Het concept blijft onzichtbaar op Etsy; verwijder het daar als je wilt.` });
      return;
    }
    await enqueue("etsy-pod", "publish_listings", { listingIds: [id] });
    res.json({ message: `Wordt gepubliceerd: ${listing.title}` });
  });

  // Print sizes per product type (read-only, for checking layouts).
  app.get("/api/catalog", requireAdmin, (_req, res) => {
    res.json(
      getCatalog().map((e) => ({
        type: e.typeId,
        layout: e.layout,
        enabled: e.enabled,
        printAreas: [...new Set(e.variants.map((v) => `${v.placement} ${v.width}x${v.height}`))],
      })),
    );
  });

  // All pending "publish listings" decisions at once.
  app.post("/api/approvals-all/etsy_publish", requireAdmin, async (_req, res) => {
    res.json({ message: await decideAll("etsy_publish") });
  });

  // Etsy OAuth: open /auth/etsy/start?token=ADMIN_TOKEN in a browser once.
  app.get("/auth/etsy/start", requireAdmin, async (_req, res) => {
    res.redirect(await etsy.buildAuthUrl());
  });

  app.get("/auth/etsy/callback", async (req, res) => {
    try {
      await etsy.handleCallback(String(req.query.code ?? ""), String(req.query.state ?? ""));
      // Look up the shop's settings and pull the shop in right away instead of waiting for the hourly sync.
      await enqueue("etsy-pod", "etsy_setup");
      await enqueue("etsy-pod", "sync_listings");
      await enqueue("etsy-pod", "sync_sales");
      res.send("Etsy connected. You can close this tab.");
    } catch (err) {
      res.status(400).send(`Etsy connection failed: ${(err as Error).message}`);
    }
  });

  // Public privacy policy: Pinterest and Meta ask for one when you create a developer app.
  // Also under /privacy/<brand>: Pinterest wants the company name in the URL.
  app.get(["/privacy", "/privacy/:brand"], (_req, res) => {
    res.type("html").send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Privacy policy · All You Can Wish</title><style>body{font:16px/1.6 system-ui,sans-serif;max-width:680px;margin:40px auto;padding:0 16px;color:#222}</style></head><body>
<h1>Privacy policy</h1>
<p>This app is the private marketing and shop tool of All You Can Wish (AllyouwishDesigns, <a href="https://www.etsy.com/shop/AllyouwishDesigns">our Etsy shop</a>). It is used only by the shop owner.</p>
<h2>What it does</h2>
<p>With the owner's permission it publishes posts about our own products to the owner's own Pinterest, Facebook and Instagram accounts, lists our own products in the owner's own Etsy and eBay shops, and reads those shops' data (listings, orders) to run them.</p>
<h2>Data</h2>
<p>We store only the access tokens the owner grants and the IDs of the posts we create. We do not collect, sell or share personal data of other users. Order details from Etsy are used only to fulfil those orders.</p>
<h2>Removing access</h2>
<p>The owner can revoke access at any time in the settings of Pinterest, Facebook, Instagram or Etsy. To have any stored data deleted, contact us through our Etsy shop.</p>
</body></html>`);
  });

  // Pinterest OAuth: open /auth/pinterest/start?token=ADMIN_TOKEN in a browser once.
  app.get("/auth/pinterest/start", requireAdmin, async (_req, res) => {
    res.redirect(await pinterest.buildAuthUrl());
  });

  app.get("/auth/pinterest/callback", async (req, res) => {
    try {
      const user = await pinterest.handleCallback(String(req.query.code ?? ""), String(req.query.state ?? ""));
      await agentLogger("marketing").info(`Pinterest gekoppeld: ${user}`);
      // Asks Jarne's go-ahead first (new platform), then pins daily.
      await enqueue("marketing", "pinterest_pins");
      res.send(`Pinterest connected (${user}). You can close this tab.`);
    } catch (err) {
      res.status(400).send(`Pinterest connection failed: ${(err as Error).message}`);
    }
  });

  // eBay OAuth: open /auth/ebay/start?token=ADMIN_TOKEN in a browser once.
  app.get("/auth/ebay/start", requireAdmin, async (_req, res) => {
    res.redirect(await ebay.buildAuthUrl());
  });

  app.get("/auth/ebay/callback", async (req, res) => {
    try {
      await ebay.handleCallback(String(req.query.code ?? ""), String(req.query.state ?? ""));
      await agentLogger("ebay").info("eBay gekoppeld");
      await enqueue("ebay", "ebay_setup");
      res.send("eBay connected. You can close this tab.");
    } catch (err) {
      res.status(400).send(`eBay connection failed: ${(err as Error).message}`);
    }
  });

  // What to enter in eBay's developer portal (Alerts & Notifications → Marketplace account deletion).
  app.get("/auth/ebay/info", requireAdmin, (_req, res) => {
    res.json({
      deletionEndpoint: ebay.deletionEndpoint(),
      verificationToken: ebay.verificationToken(),
      acceptUrl: `${config.publicUrl}/auth/ebay/callback`,
      privacyPolicyUrl: `${config.publicUrl}/privacy/AllyouwishDesigns`,
    });
  });

  // eBay's marketplace account deletion notifications (required for every production app). We keep no
  // eBay user data beyond orders, so a notification only needs acknowledging.
  app.get(["/hooks/ebay/deletion", "/hooks/ebay/deletion/"], (req, res) => {
    const code = String(req.query.challenge_code ?? "");
    if (!code) {
      res.status(400).json({ error: "challenge_code missing" });
      return;
    }
    // Hash with the address eBay called; it matches what was typed in eBay's portal character for character.
    const endpoint = ebay.calledEndpoint(String(req.get("host") ?? ""), req.originalUrl);
    console.log(`[ebay] deletion check for ${endpoint} (configured: ${ebay.deletionEndpoint()})`);
    res.status(200).type("application/json").json({ challengeResponse: ebay.challengeResponse(code, ebay.verificationToken(), endpoint) });
  });

  app.post(["/hooks/ebay/deletion", "/hooks/ebay/deletion/"], (_req, res) => {
    res.status(200).end();
  });
}
