// PlotFlight outreach (25 Dec): the dashboard API Claude's work block uses (prospects, drafts, approval after reading,
// the switch) and the public unsubscribe page plotflight.com/u/<token> (plotflightHost maps it to /plotflight/u/).
import express, { type Express, type RequestHandler, type Response } from "express";
import {
  addMail, addProspect, approveMail, dropMail, editMail, mailboxRound, markHandled, outreachView, ownStillJpeg, saveOutreach, setOwnStill, setPaused, testMailbox, unsubscribeToken, type Result,
} from "./lib/plotSending.js";
import { toDigest } from "./lib/notify.js";
import { enqueueOnce } from "./lib/tasks.js";

const page = (title: string, text: string, button = "") => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title} · PlotFlight</title>
<style>body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f6f4ee;color:#1d2420;display:grid;place-items:center;min-height:100vh;margin:0;padding:16px}
main{max-width:520px;background:#fff;border:1px solid #d9d5c8;border-radius:12px;padding:28px}button{font:inherit;font-weight:700;padding:12px 20px;border-radius:8px;border:0;background:#1d2420;color:#fff;cursor:pointer}a{color:#1d2420}</style></head>
<body><main><h1>${title}</h1><p>${text}</p>${button}<p><a href="https://plotflight.com/">plotflight.com</a></p></main></body></html>`;

const reply = (res: Response, r: Result<object>) => { if (r.ok) { res.json(r); return; } res.status(r.status).json({ ok: false, error: r.error }); };
const digest = (t: string) => toDigest("focus", t, { kind: "plotflight_inbox" });

export function plotflightOutreachRoutes(app: Express, requireAdmin: RequestHandler) {
  // A GET only shows the button: link scanners open every link and must not opt anybody out. Mail clients POST (RFC 8058).
  app.get("/plotflight/u/:token", (_req, res) => {
    res.set("cache-control", "no-store").type("html").send(page("Unsubscribe", "Click the button and we will never email this address again.", '<form method="post"><button type="submit">Unsubscribe</button></form>'));
  });
  app.post("/plotflight/u/:token", express.urlencoded({ extended: false, limit: "2kb" }), async (req, res) => {
    const ok = await unsubscribeToken(String(req.params.token));
    res.status(ok ? 200 : 404).type("html").send(ok ? page("You are unsubscribed", "We will not email this address again.")
      : page("Link not recognised", "Please reply &quot;unsubscribe&quot; to our email instead, and we will remove your address."));
  });

  const json = express.json({ limit: "50kb" }), at = "/api/plotflight/outreach";
  const body = (req: { body?: unknown }) => (req.body ?? {}) as Record<string, unknown>;
  app.get(at, requireAdmin, async (_req, res) => { res.json(await outreachView()); });
  app.post(`${at}/settings`, requireAdmin, json, async (req, res) => { res.json(await saveOutreach(body(req))); });
  app.post(`${at}/test-login`, requireAdmin, async (_req, res) => { const s = await testMailbox(); res.json({ ok: s.login?.ok === true, login: s.login, dns: s.dns }); });
  app.post(`${at}/pause`, requireAdmin, json, async (req, res) => { await setPaused(`door Jarne of Claude: ${String(body(req).note ?? "geen reden gegeven").slice(0, 200)}`); res.json({ ok: true }); });
  app.post(`${at}/resume`, requireAdmin, json, async (req, res) => { await setPaused(null, new Date(), String(body(req).by ?? "Jarne of Claude").slice(0, 60)); res.json({ ok: true }); });
  app.post(`${at}/prospects`, requireAdmin, json, async (req, res) => { reply(res, await addProspect(body(req))); });
  // One run of the finder now, up to `max` new drafts (default 10); the result stands in GET …/outreach under `feed`.
  app.post(`${at}/find`, requireAdmin, json, async (req, res) => {
    const max = Math.min(100, Math.max(1, Math.floor(Number(body(req).max)) || 10));
    const country = body(req).country === "BE" ? { country: "BE" } : {};   // Flanders
    await enqueueOnce("plotflight", "find_prospects", { max, ...country }, { maxAttempts: 1 });
    res.json({ ok: true, max, ...country });
  });
  app.post(`${at}/mails`, requireAdmin, json, async (req, res) => { reply(res, await addMail(body(req))); });
  app.post(`${at}/mails/:id`, requireAdmin, json, async (req, res) => { reply(res, await editMail(String(req.params.id), body(req))); });
  app.post(`${at}/mails/:id/approve`, requireAdmin, json, async (req, res) => { reply(res, await approveMail(String(req.params.id), body(req).read)); });
  app.post(`${at}/mails/:id/drop`, requireAdmin, async (req, res) => { reply(res, await dropMail(String(req.params.id))); });
  // A still of their OWN listing for this mail: { jpegBase64, place, listedAcres, officialAcres, parcelIds, proof, placed? }.
  // The parcel must be proven (lib/plotStills.ts checkOwnStill). The mail then waits to be read again.
  app.post(`${at}/mails/:id/still`, requireAdmin, express.json({ limit: "400kb" }), async (req, res) => { reply(res, await setOwnStill(String(req.params.id), body(req))); });
  app.delete(`${at}/mails/:id/still`, requireAdmin, async (req, res) => { reply(res, await setOwnStill(String(req.params.id), null)); });
  app.get(`${at}/mails/:id/still`, requireAdmin, async (req, res) => {
    const jpeg = await ownStillJpeg(String(req.params.id));
    if (!jpeg) { res.status(404).json({ ok: false, error: "geen eigen beeld bij deze mail" }); return; }
    res.set("cache-control", "no-store").type("jpeg").send(jpeg);
  });
  app.post(`${at}/inbox/read`, requireAdmin, async (_req, res) => { res.json(await mailboxRound({ digest })); });
  app.post(`${at}/inbox/:id/handled`, requireAdmin, async (req, res) => { const ok = await markHandled(String(req.params.id)); res.status(ok ? 200 : 404).json({ ok }); });
}
