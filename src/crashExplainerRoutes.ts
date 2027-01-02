// Crash Explainer (Jarne, 15 Dec): the public offer page with its order form, and the dashboard's API.
// Public: GET /crash-explainer (the 3D page Jarne approved on 15 Dec; its files under /crash-explainer/assets/, see
// lib/crashSite.ts), GET /crash-explainer/classic (the first page, kept a week as a fallback, not linked), POST /crash-explainer/order (the form), and the three documents
// /crash-explainer/terms, /confidentiality and /privacy. Admin: the rest, including the case files (lib/crashFiles.ts:
// encrypted at rest, every access logged, "delete now").
import { perVisitor } from "./lib/rateLimit.js";
import { crashDeliveredMail, crashOrderReceivedMail, crashPreviewReadyMail, crashPreviewReceivedMail, type Mail, sendCrashCustomerMail } from "./lib/crashCustomerMail.js";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { db, updateSetting } from "./db.js";
import { postView } from "./lib/crashPost.js";
import { CRASH_MAILS_KEY } from "./customers.js";
import { loadPfSettings } from "./lib/productFailure.js";
import { addCases, correctApprovedEmail, releaseHeldDraft, AGENT_ID, CASE_STATUSES, createOrder, createPreviewRequest, isPreviewOnly, REFUND_RULE, TIME_IS_TARGET, crashView, DELIVERY_HOURS, DEMO_PATH, GUIDE_PATH, PROCESS_PATH, renderTruckPage, TRUCK_PATH, MOTO_PATH, renderMotoPage, leadPages, leaveWaitlist, loadSettings, lookAlikeOfOurs, orderByToken, payOrigins, redraftRejected, renderDemoPage, renderGuidePage, renderLegalPage, renderOfferPage, renderProcessPage, saveSettings, setCaseStatus, setOrderPaid, setOrderStatus, suppress } from "./lib/crashExplainer.js";
import { COUNTRIES, servedCountries } from "./lib/crashCountries.js";
import { assetsBase, siteAssets, siteCsp } from "./lib/crashSite.js";
import { processInbound } from "./lib/crashIntake.js";
import { loadSendingConfig, resumeMailbox, saveMailbox, saveSendingConfig, sendingView, setMailboxPaused, unsubscribeByToken } from "./lib/crashSending.js";
import { recheckQueue } from "./lib/crashVerify.js";
import { agentLogger } from "./lib/logger.js";
import { filesKeyStatus, purgeCaseFiles, purgeOrderFiles, readCaseFile, storeCaseFile } from "./lib/crashFiles.js";
import { urgent } from "./lib/notify.js";
import { enqueueOnce } from "./lib/tasks.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "crashExplainer");
const PAGE = path.join(DIR, "offer.html");
const CLASSIC = path.join(DIR, "classic.html");
const DEMO = path.join(DIR, "demo.html");
const GUIDE = path.join(DIR, "demonstrative.html");
const PROCESS = path.join(DIR, "how-it-works.html");
const TRUCK = path.join(DIR, "truck-accident-animation.html"), MOTO = path.join(DIR, "motorcycle-accident-animation.html");
/** "" on crashexplainer.com (crashHost maps "/" to /crash-explainer), "/crash-explainer" when the page was opened under
 *  that path (any other host): the pages' own links then stay on the host they were opened on. */
const rootOf = (req: Request) => (req.originalUrl.startsWith("/crash-explainer") ? "/crash-explainer" : "");
const LEGAL = ["terms", "confidentiality", "privacy"] as const;
const CSP = "default-src 'self'; media-src https:; img-src 'self' data:; style-src 'self' 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'";
/** The classic page's CSP: its form may also be redirected to the payment links' origins. */
const classicCsp = (targets: string[]) => CSP.replace("form-action 'self'", ["form-action 'self'", ...targets].join(" "));
const WHO = "Jarne (dashboard)";
const ORDER_STATUSES = ["new", "accepted", "delivered", "cancelled"];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const notice = (title: string, text: string, extra = "") => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)} · Crash Explainer</title>
<style>body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0f1218;color:#eef0f3;display:grid;place-items:center;min-height:100vh;margin:0;padding:16px}
main{max-width:560px;background:#171c26;border:1px solid #2a3140;border-radius:14px;padding:28px}a{color:#f0c85a}</style></head>
<body><main><h1>${esc(title)}</h1><p>${esc(text)}</p>${extra}<p><a href="/crash-explainer">Back to Crash Explainer</a></p></main></body></html>`;
const button = (action: string, label: string) => `<form method="post" action="${esc(action)}"><button type="submit" style="font:inherit;font-weight:700;padding:10px 18px;border-radius:10px;border:0;background:#f0c85a;color:#111;cursor:pointer">${esc(label)}</button></form>`;

/** The pack's "add a case" page, in the offer page's own style (its stylesheet); no script needed. */
function addCasePage(token: string, found: NonNullable<Awaited<ReturnType<typeof orderByToken>>>, assets: string): string {
  const { order, credits } = found;
  const until = order.creditsExpireAt ? order.creditsExpireAt.toISOString().slice(0, 10) : "";
  const closed = order.status === "cancelled" ? "This order was cancelled; no cases can be added."
    : credits.expired ? `The cases of this pack could be sent until ${until}. Please place a new order.`
    : credits.left < 1 ? "All cases of this pack have been sent. Thank you." : "";
  const form = closed ? `<p class="note">${esc(closed)}</p>` : `<form class="order" method="post" action="/crash-explainer/add/${esc(encodeURIComponent(token))}">
      <label>What happened? <span class="hint">Vehicles, directions, signals, speeds, time of day, road conditions. No names and nothing about injuries; "Vehicle 1" and "Driver A" are enough.</span>
        <textarea name="caseSummary" required minlength="30" maxlength="5000"></textarea></label>
      <label>Secure link to the materials <span class="hint">A Dropbox, Google Drive, OneDrive or ShareFile link (https), view access only. Police report, diagram, photos; no medical records.</span>
        <input type="url" name="filesLink" required maxlength="500" placeholder="https://"></label>
      <div class="hp" aria-hidden="true"><label>Leave this empty <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
      <fieldset>
        <legend>Please confirm each of these for this case</legend>
        <label class="check"><input type="checkbox" name="confirmAuthorised" required> <span>My firm is authorized to share these materials with Crash Explainer for the sole purpose of making this animation, including the client's informed consent where our rules or the law require it.</span></label>
        <label class="check"><input type="checkbox" name="confirmMinimised" required> <span>We have removed medical records and personal data the animation does not need (client names, dates of birth, ID, license and policy numbers).</span></label>
        <label class="check"><input type="checkbox" name="confirmTerms" required> <span>I accept the <a href="/crash-explainer/terms" target="_blank" rel="noopener">Terms of Service</a> and the <a href="/crash-explainer/confidentiality" target="_blank" rel="noopener">Confidentiality &amp; Data Processing Terms</a>, and I understand the result is an illustrative animation of the facts we supply, not an expert reconstruction.</span></label>
      </fieldset>
      <button class="btn" type="submit">Send this case</button>
    </form>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Add a case · Crash Explainer</title><link rel="stylesheet" href="${esc(assets)}/css/site.css"></head>
<body><main class="sec"><div class="wrap narrow">
  <div class="sec-head"><h2>Add a case to your pack</h2>
  <p class="sub">${esc(order.firmName)} · ${credits.used} of ${credits.total} cases sent${credits.left ? `, ${credits.left} left` : ""}${until ? ` · until ${esc(until)}` : ""}. Your pack is paid, so we start on a case as soon as it reaches us; you get the first draft within ${DELIVERY_HOURS} hours.</p></div>
  ${form}
</div></main></body></html>`;
}

/** `limits`: public form posts per visitor per hour (15 Dec review); tests that post many orders raise them. */
export function crashExplainerRoutes(app: Express, requireAdmin: Mw, limits: { ordersPerHour?: number; addsPerHour?: number } = {}) {
  app.get("/crash-explainer", async (req, res) => {
    // ?package=pack3 (a pricing card's "Order now" without a payment link) chooses that package in the form.
    const s = await loadSettings();
    const html = renderOfferPage(await readFile(PAGE, "utf8"), s, { assets: await assetsBase(), package: req.query.package, root: rootOf(req), productFailure: (await loadPfSettings()).page });
    res.set({ "content-security-policy": siteCsp(html, payOrigins(s)), "cache-control": "no-cache" });
    res.type("html").send(html);
  });
  // The page the first mail links to (29 Dec); on crashexplainer.com at /demo. Not for search engines.
  // /demo/truck and /demo/motorcycle (2 Jan): the same page with the film of that kind of case.
  for (const kind of [undefined, "truck", "motorcycle"] as const) app.get(`/crash-explainer${DEMO_PATH}${kind ? `/${kind}` : ""}`, async (req, res) => {
    const root = rootOf(req), html = renderDemoPage(await readFile(DEMO, "utf8"), await loadSettings(), { assets: await assetsBase(), root, kind });
    res.set({ "x-robots-tag": "noindex", "cache-control": "no-cache" });
    if (!html) { res.redirect(302, `${root || "/"}#demos`); return; }
    res.set("content-security-policy", siteCsp(html));
    res.type("html").send(html);
  });
  // The demonstrative evidence guide (SEO proposal mkt-crash-explainer~74704c8f, Jarne approved 16 Dec); on
  // crashexplainer.com at /demonstrative-evidence-accident-animation.
  app.get(`/crash-explainer${GUIDE_PATH}`, async (req, res) => {
    const html = renderGuidePage(await readFile(GUIDE, "utf8"), await loadSettings(), { assets: await assetsBase(), root: rootOf(req) });
    res.set({ "content-security-policy": siteCsp(html), "cache-control": "no-cache" });
    res.type("html").send(html);
  });
  // The process page (proposal mkt-crash-explainer~cf17b8cf, Jarne approved 21 Dec); on crashexplainer.com at
  // /how-it-works.
  app.get(`/crash-explainer${PROCESS_PATH}`, async (req, res) => {
    const html = renderProcessPage(await readFile(PROCESS, "utf8"), await loadSettings(), { assets: await assetsBase(), root: rootOf(req) });
    res.set({ "content-security-policy": siteCsp(html), "cache-control": "no-cache" });
    res.type("html").send(html);
  });
  // The pages per kind of case; without a demo of it in the settings such a page leads to the home page.
  for (const [at, file, render] of [[TRUCK_PATH, TRUCK, renderTruckPage], [MOTO_PATH, MOTO, renderMotoPage]] as const) app.get(`/crash-explainer${at}`, async (req, res) => {
    const root = rootOf(req), html = render(await readFile(file, "utf8"), await loadSettings(), { assets: await assetsBase(), root });
    if (!html) { res.redirect(302, root || "/"); return; }
    res.set({ "content-security-policy": siteCsp(html), "cache-control": "no-cache" });
    res.type("html").send(html);
  });
  app.use("/crash-explainer/assets", siteAssets());
  app.get("/crash-explainer/classic", async (_req, res) => {
    const s = await loadSettings();
    const html = renderOfferPage(await readFile(CLASSIC, "utf8"), s, { assets: await assetsBase() });
    res.set({ "content-security-policy": classicCsp(payOrigins(s)), "x-robots-tag": "noindex" });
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

  // One limit per visitor for the order form and the short preview form together.
  const formLimit = perVisitor("crash-order", limits.ordersPerHour ?? 6, 3_600_000);
  /** One customer mail, never in the way of the page; the result stands with the customer on the dashboard. */
  const mailAndNote = (id: string, to: string, m: Mail, what: string) => void sendCrashCustomerMail(to, m).then(async (r) => {
    await updateSetting<Record<string, { sent: boolean; reason?: string }>>(CRASH_MAILS_KEY, (cur) => ({ ...(cur ?? {}), [id]: r }));
    if (!r.sent) void agentLogger("crash-explainer").warn(`Bevestiging ${what} ${id} niet gemaild: ${r.reason}`);
  });
  // 31 Dec: the free still with only a work e-mail and a few lines (lib/crashExplainer.ts createPreviewRequest).
  app.post("/crash-explainer/preview", formLimit, express.urlencoded({ extended: false, limit: "20kb" }), async (req, res) => {
    const r = await createPreviewRequest((req.body ?? {}) as Record<string, unknown>, (text) => urgent(text, { kind: "crash_order" }));
    if (!r.ok) { res.status(400).type("html").send(notice("Please check your request", r.error, `<p>Use your browser's Back button: what you typed is still there.</p>`)); return; }
    mailAndNote(r.id, r.email, crashPreviewReceivedMail(r.id), "gratis beeld");
    res.set({ "cache-control": "no-store", "referrer-policy": "no-referrer" });
    res.type("html").send(notice("Thank you, we'll send you a free still",
      "Within 24 hours we e-mail you one still made from your lines. If a fact is missing, we ask you first. It costs nothing and commits you to nothing; please don't send case files or names yet."));
  });

  app.post("/crash-explainer/order", formLimit, express.urlencoded({ extended: false, limit: "120kb" }), async (req, res) => {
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
    // 24 Dec (Jarne: the customer gets an e-mail): one confirmation, never blocking the way to payment.
    { const body = (req.body ?? {}) as Record<string, unknown>;
      const info = { id: r.id, firmName: String(body.firmName ?? "").trim().slice(0, 200), email: String(body.email ?? "").trim().toLowerCase(), credits: r.credits, preview: Boolean(r.preview), addUrl: r.addUrl ?? null };
      mailAndNote(info.id, info.email, crashOrderReceivedMail(info), "bestelling"); }
    res.set({ "cache-control": "no-store", "referrer-policy": "no-referrer" });
    // Pay first (Jarne, 16 Dec): straight on to the package's Stripe payment link, tied to this order.
    if (r.payUrl) { res.redirect(303, r.payUrl); return; }
    const left = r.credits - r.casesSent;
    // A pack's other cases follow through the order's private link, shown once here (bookmark it) and in our reply.
    const later = r.addUrl && left > 0
      ? `<p>Your pack has ${left} more case${left === 1 ? "" : "s"} to send, within 6 months. Use this private link to add ${left === 1 ? "it" : "them"} at any time (bookmark it; we also put it in our reply):</p><p><a href="${esc(r.addUrl)}">${esc(r.addUrl)}</a></p>`
      : "";
    if (r.preview) {
      res.type("html").send(notice("Thank you, we'll send you a free preview",
        `Within 24 hours we e-mail you a preview still from your own case, together with a secure payment link. If you like it, pay through that link: we start at once and you get the first draft within ${DELIVERY_HOURS} hours of payment. The preview costs nothing and commits you to nothing.`, later));
      return;
    }
    res.type("html").send(notice("Thank you, we have your order",
      `We will e-mail you a secure payment link within one business day. We start as soon as you have paid, and you get the first draft within ${DELIVERY_HOURS} hours of payment, with one round of fact corrections included. ${TIME_IS_TARGET} ${REFUND_RULE}`, later));
  });

  // Where a Stripe payment link sends the firm after paying (set under "After payment" on each link).
  app.get("/crash-explainer/thanks", (_req, res) => {
    res.set({ "cache-control": "no-store", "referrer-policy": "no-referrer", "x-robots-tag": "noindex", "content-security-policy": CSP });
    res.type("html").send(notice("Thank you for your payment",
      `We start on your case now. You get the first draft by e-mail within ${DELIVERY_HOURS} hours; if a fact is unclear, we ask you first. ${TIME_IS_TARGET} One round of fact corrections is included. With a pack, the private link to add your other cases is in our e-mail.`));
  });

  // A pack's "add a case" link (Jarne, 15 Dec): one case per visit, the same rules and confirmations as the order.
  app.get("/crash-explainer/add/:token", async (req, res) => {
    res.set({ "cache-control": "no-store", "referrer-policy": "no-referrer", "x-robots-tag": "noindex", "content-security-policy": CSP });
    const found = await orderByToken(String(req.params.token));
    if (!found) { res.status(404).type("html").send(notice("Link not recognized", "This link to add a case is not valid. Please reply to our e-mail instead.")); return; }
    res.type("html").send(addCasePage(String(req.params.token), found, await assetsBase()));
  });
  app.post("/crash-explainer/add/:token", perVisitor("crash-add", limits.addsPerHour ?? 20, 3_600_000), express.urlencoded({ extended: false, limit: "40kb" }), async (req, res) => {
    res.set({ "cache-control": "no-store", "referrer-policy": "no-referrer", "x-robots-tag": "noindex" });
    const token = String(req.params.token);
    const r = await addCases(token, (req.body ?? {}) as Record<string, unknown>, (text) => urgent(text, { kind: "crash_order" }));
    if (!r.ok) { res.status(r.status ?? 400).type("html").send(notice("Please check this case", r.error, `<p><a href="/crash-explainer/add/${encodeURIComponent(token)}">Back to the form</a></p>`)); return; }
    res.type("html").send(notice("Thank you, we have this case",
      `Your pack is paid, so we start on it now: you get the first draft within ${DELIVERY_HOURS} hours, and if a fact is unclear we ask you first. ${r.left ? `Your pack has ${r.left} more case${r.left === 1 ? "" : "s"} to send.` : "All cases of your pack are now sent."}`,
      r.left ? `<p><a href="/crash-explainer/add/${encodeURIComponent(token)}">Add another case</a></p>` : ""));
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
      : notice("Link not recognized", "Please reply \"unsubscribe\" to our e-mail instead, and we will remove your address."));
  });

  app.get("/crash-explainer/waitlist/remove/:token", (req, res) => {
    res.type("html").send(notice("Remove my address", "Remove your address from our 'tell me when you open in my country' list?", button(`/crash-explainer/waitlist/remove/${encodeURIComponent(String(req.params.token))}`, "Remove my address")));
  });
  app.post("/crash-explainer/waitlist/remove/:token", async (req, res) => {
    await leaveWaitlist({ token: String(req.params.token) });
    res.type("html").send(notice("Removed", "Your address is deleted from our list."));
  });

  app.get("/api/crash-explainer", requireAdmin, async (_req, res) => {
    const [view, sending, post, waitlist] = await Promise.all([crashView(), sendingView(), postView(), db.crashWaitlist.findMany({ orderBy: { createdAt: "desc" }, take: 100 })]);
    const served = servedCountries();
    res.json({
      ...view, sending, post, waitlist: waitlist.filter((w) => !lookAlikeOfOurs(w.email)),   // bots from before the check are not customers
      countries: Object.values(COUNTRIES).map((c) => ({ ...c, served: served.some((x) => x.code === c.code) })),
    });
  });

  // Sending: mailboxes (env var names only), pause/resume, the warm-up settings and the global pause.
  app.post("/api/crash-explainer/mailboxes", requireAdmin, async (req, res) => {
    const r = await saveMailbox((req.body ?? {}) as Record<string, unknown>);
    if (!r.ok) { res.status(400).json({ error: r.error }); return; }
    res.json({ message: `Mailbox ${r.address} bewaard (alleen de namen van de variabelen; wachtwoorden staan op Railway).` });
  });
  // Pausing is direct; resuming always goes through resumeMailbox (17 Dec): the approved queue is checked again first
  // (free address check), the resume is logged with the old reason, and the numbers restart from that moment.
  const resume = async (req: Request, res: Response) => {
    const note = (req.body as { note?: unknown } | undefined)?.note;
    const r = await resumeMailbox(String(req.params.address), { note: typeof note === "string" ? note : undefined, by: WHO });
    if (!r.ok) { res.status(r.status).json({ error: r.error }); return; }
    await agentLogger(AGENT_ID).info(`Crash Explainer: ${r.message}`, { previousReason: r.previousReason, recheck: r.recheck });
    res.json({ message: r.message, recheck: r.recheck });
  };
  app.post("/api/crash-explainer/mailboxes/:address/pause", requireAdmin, async (req, res) => {
    const paused = (req.body as { paused?: unknown } | undefined)?.paused === true;
    if (!paused) { await resume(req, res); return; }
    if (!(await setMailboxPaused(String(req.params.address), true, "door Jarne"))) { res.status(404).json({ error: "Mailbox niet gevonden" }); return; }
    await agentLogger(AGENT_ID).info(`Crash Explainer: mailbox ${String(req.params.address)} gepauzeerd door Jarne`);
    res.json({ message: "Mailbox gepauzeerd" });
  });
  app.post("/api/crash-explainer/mailboxes/:address/resume", requireAdmin, resume);
  // The free address check on every approved e-mail now (no SMTP probing, no paid API); failures leave the queue.
  app.post("/api/crash-explainer/verify", requireAdmin, async (_req, res) => {
    const r = await recheckQueue({ pages: leadPages() });
    await agentLogger(AGENT_ID).info(`Crash Explainer: wachtrij nagekeken: ${r.ok}/${r.checked} ok, ${r.invalid.length} afgekeurd, ${r.unknown} DNS onbekend`, r);
    res.json({ ...r, message: `${r.ok} van ${r.checked} adressen in orde, ${r.invalid.length} afgekeurd (uit de wachtrij), ${r.unknown} nu niet te controleren.` });
  });
  app.post("/api/crash-explainer/sending", requireAdmin, async (req, res) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const patch: Record<string, unknown> = { ...b };
    delete patch.globalHealthFrom;
    // Lifting the global pause restarts the all-mailbox numbers from now (17 Dec), like a mailbox resume; logged.
    if (b.globalPause === false && (await loadSendingConfig()).globalPause) {
      patch.globalPauseReason = null; patch.globalHealthFrom = new Date().toISOString();
      await agentLogger(AGENT_ID).info("Crash Explainer: globale pauze opgeheven door Jarne");
    } else if (b.globalPause === false) patch.globalPauseReason = null;
    const c = await saveSendingConfig(patch);
    res.json({ message: c.globalPause ? "Verzendinstellingen bewaard (alles staat op pauze)" : "Verzendinstellingen bewaard", config: c });
  });

  // 29 Dec: the customer's confirmation mail to an address of ours, to see with our own eyes that it arrives.
  app.post("/api/crash-explainer/test-mail", requireAdmin, async (req, res) => {
    const to = String((req.body as { to?: unknown } | undefined)?.to ?? "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) { res.status(400).json({ error: "to: een e-mailadres" }); return; }
    const m = await sendCrashCustomerMail(to, crashOrderReceivedMail({ id: "TEST", firmName: "Test firm", email: to, credits: 1, preview: false, addUrl: null }));
    res.status(m.sent ? 200 : 503).json(m);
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

  // 15 Dec: rejected drafts are written again with the current prompt; listed addresses are skipped for good.
  app.post("/api/crash-explainer/redraft", requireAdmin, async (req, res) => {
    const skip = (req.body as { skipEmails?: unknown } | undefined)?.skipEmails;
    const out = await redraftRejected({ skipEmails: Array.isArray(skip) ? skip.map(String) : [] });
    res.json({ ...out, message: `${out.requeued} leads krijgen een nieuw concept, ${out.skipped} overgeslagen. Klik daarna op "10 concepten schrijven".` });
  });
  // 22 Dec: fix the text of an approved e-mail before it leaves (footer kept).
  app.post("/api/crash-explainer/emails/:id/text", requireAdmin, async (req, res) => {
    const b = (req.body ?? {}) as { subject?: unknown; text?: unknown };
    const r = await correctApprovedEmail(String(req.params.id), { subject: String(b.subject ?? ""), text: String(b.text ?? "") });
    res.status(r.ok ? 200 : 400).json(r);
  });
  // 25 Dec: a held draft leaves the hold only when every check passes (Claude's work block reads and corrects it).
  app.post("/api/crash-explainer/emails/:id/release", requireAdmin, async (req, res) => {
    const b = (req.body ?? {}) as { subject?: unknown; text?: unknown };
    const r = await releaseHeldDraft(String(req.params.id), { ...(b.subject ? { subject: String(b.subject) } : {}), ...(b.text ? { text: String(b.text) } : {}) });
    res.status(r.ok ? 200 : 400).json(r);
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

  // Paid (by hand for now: Jarne checks Stripe; the order id is the payment's client_reference_id).
  app.post("/api/crash-explainer/orders/:id/paid", requireAdmin, async (req, res) => {
    const paid = (req.body as { paid?: unknown } | undefined)?.paid !== false;
    if (!(await setOrderPaid(String(req.params.id), paid))) { res.status(404).json({ error: "Bestelling niet gevonden" }); return; }
    res.json({ message: paid ? "Bestelling: betaald" : "Bestelling: niet betaald" });
  });

  // 24 Dec: the delivery itself: the download links to the firm's address, then the case is "delivered" (30-day purge).
  app.post("/api/crash-explainer/cases/:id/deliver", requireAdmin, async (req, res) => {
    const b = (req.body ?? {}) as { files?: { label?: string; url?: string }[]; note?: string };
    const files = (b.files ?? []).filter((f) => /^https:\/\//.test(String(f?.url ?? "")) && String(f?.label ?? "").trim()).map((f) => ({ label: String(f.label).slice(0, 80), url: String(f.url) }));
    if (!files.length) { res.status(400).json({ error: "files: [{label, url}] (https)" }); return; }
    const c = await db.crashCase.findUnique({ where: { id: String(req.params.id) }, include: { order: true } });
    if (!c) { res.status(404).json({ error: "Zaak niet gevonden" }); return; }
    const info = { id: c.order.id, firmName: c.order.firmName, email: c.order.email, credits: c.order.credits, preview: false, addUrl: null, caseN: c.n };
    // A short preview request gets its still, not "your animation is ready"; then its lines are wiped 30 days later too.
    const note = String(b.note ?? "").slice(0, 1000);
    const m = await sendCrashCustomerMail(c.order.email, isPreviewOnly(c.order) ? crashPreviewReadyMail(info.id, files, note) : crashDeliveredMail(info, files, note));
    if (m.sent) await setCaseStatus(c.id, "delivered");
    res.status(m.sent ? 200 : 503).json(m);
  });

  app.post("/api/crash-explainer/cases/:id", requireAdmin, async (req, res) => {
    const status = String((req.body as { status?: unknown } | undefined)?.status ?? "");
    if (!(CASE_STATUSES as readonly string[]).includes(status)) { res.status(400).json({ error: `status moet ${CASE_STATUSES.join(", ")} zijn` }); return; }
    if (!(await setCaseStatus(String(req.params.id), status))) { res.status(404).json({ error: "Zaak niet gevonden" }); return; }
    res.json({ message: `Zaak: ${status}${status === "accepted" ? " (72 uur lopen vanaf nu)" : status === "delivered" || status === "cancelled" ? " (bestanden worden over 30 dagen gewist)" : ""}` });
  });

  // Case files, per case (packages, 15 Dec). Download from the firm's link (Dropbox / Google Drive file links) as a
  // task, or upload by hand; both refuse without CRASH_FILES_KEY. Every read is logged; "delete now" purges at once.
  app.post("/api/crash-explainer/cases/:id/fetch-files", requireAdmin, async (req, res) => {
    const key = filesKeyStatus();
    if (!key.ok) { res.status(409).json({ error: key.reason }); return; }
    const id = String(req.params.id);
    if (!(await db.crashCase.findUnique({ where: { id } }))) { res.status(404).json({ error: "Zaak niet gevonden" }); return; }
    await enqueueOnce(AGENT_ID, "fetch_order_files", { caseId: id }, { maxAttempts: 2 });
    res.json({ message: "Downloaden in versleutelde opslag gestart; vernieuw over een minuut." });
  });

  app.post("/api/crash-explainer/cases/:id/files", requireAdmin, express.raw({ type: () => true, limit: "250mb" }), async (req, res) => {
    const name = String(req.get("x-file-name") ?? "case-file");
    const data = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (!data.length) { res.status(400).json({ error: "Leeg bestand" }); return; }
    const r = await storeCaseFile({ caseId: String(req.params.id), name: decodeURIComponent(name), data, who: WHO });
    if (!r.ok) { res.status(409).json({ error: r.error }); return; }
    res.json({ message: `${r.name} versleuteld bewaard` });
  });

  app.get("/api/crash-explainer/cases/:id/files/:name", requireAdmin, async (req, res) => {
    const r = await readCaseFile({ caseId: String(req.params.id), name: String(req.params.name), who: WHO });
    if (!r.ok) { res.status(404).json({ error: r.error }); return; }
    res.set("cache-control", "no-store");
    res.attachment(r.name).type("application/octet-stream").send(r.data);
  });

  app.post("/api/crash-explainer/cases/:id/purge", requireAdmin, async (req, res) => {
    if (!(await purgeCaseFiles(String(req.params.id), WHO, "delete now"))) { res.status(404).json({ error: "Zaak niet gevonden" }); return; }
    res.json({ message: "Bestanden, werkmap en feiten van deze zaak gewist (gelogd)." });
  });

  app.post("/api/crash-explainer/orders/:id/purge", requireAdmin, async (req, res) => {
    const id = String(req.params.id);
    if (!(await db.crashOrder.findUnique({ where: { id } }))) { res.status(404).json({ error: "Bestelling niet gevonden" }); return; }
    const n = await purgeOrderFiles(id, WHO, "delete now");
    res.json({ message: `Bestanden, werkmappen en feiten van ${n} zaak/zaken van deze bestelling gewist (gelogd).` });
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
