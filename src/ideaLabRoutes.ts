// The idea lab on the dashboard's Ideeën page (Jarne, 15 Dec): its view, its settings (cap and pitches a day, within
// bounds), undoing a guidance version, and linking a built idea to the business it became (for its outcome).
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { appScoutView, voteAppIdea } from "./agents/appScout.js";
import { addInboxLink, addInboxVideo, inboxView } from "./agents/ideaInbox.js";
import { MAX_UPLOAD_BYTES, extractUrl } from "./lib/ideaInbox.js";
import { enqueue, enqueueOnce } from "./lib/tasks.js";
import { BUSINESSES } from "./businesses.js";
import { LAB_KEY, labView, loadLabPause, rebuildSteer, resendOpenPitches, revertGuidance } from "./agents/ideaLab.js";
import { pragueClock } from "./lib/notify.js";
import { db, getSetting, setSetting } from "./db.js";
import { LAB_PAUSED_MSG, nextLabSettings } from "./lib/ideaLab.js";
import { manualRun, untilSettings } from "./lib/ideaDiversity.js";
import { parseFeedback } from "./lib/ideaFeedback.js";
import { recordFeedback } from "./lib/ideaVotes.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;

export function ideaLabRoutes(app: Express, requireAdmin: Mw) {
  app.get("/api/idea-lab", requireAdmin, async (_req, res) => {
    res.json(await labView());
  });

  // App-verkenner (Jarne, 29 Dec): what it read, the rising apps and its ideas against the five steps.
  app.get("/api/app-scout", requireAdmin, async (_req, res) => {
    res.json(await appScoutView());
  });

  app.post("/api/app-scout/vote", requireAdmin, async (req, res) => {
    const b = req.body as { title?: unknown; vote?: unknown; why?: unknown };
    try {
      await voteAppIdea(String(b.title ?? ""), b.vote, b.why);
      res.json({ message: "Onthouden: hij neemt dit morgen al mee" });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post("/api/idea-lab/settings", requireAdmin, async (req, res) => {
    const prev = (await getSetting<Record<string, unknown>>(LAB_KEY)) ?? {};
    // A cap of 0 or { paused: true } pauses the lab (Jarne, 25 Dec); { paused: false } or a cap above 0 switches the daily runs back on.
    const next = nextLabSettings(prev, req.body as Record<string, unknown>, pragueClock(new Date()).day);
    await setSetting(LAB_KEY, next);
    res.json({ message: next.paused ? "Ideeënlab staat stil: geen automatische runs, kost €0 tot je zelf een run start"
      : `Ideeënlab draait weer elke dag: max €${(next.capCents / 100).toFixed(2)} per dag, ${next.pitchesPerDay} pitch(es)`, settings: next });
  });

  app.post("/api/idea-lab/guidance/revert", requireAdmin, async (req, res) => {
    try {
      const v = await revertGuidance(Number((req.body as { version?: unknown }).version));
      res.json({ message: `Richtlijnen teruggezet (nu versie ${v})` });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Jarne's feedback on one idea (22 Dec): typed or dictated, with an optional vote (through the normal vote path).
  app.get("/api/idea-lab/ideas/:id/feedback", requireAdmin, async (req, res) => {
    const idea = await db.idea.findUnique({ where: { id: String(req.params.id) } });
    if (!idea) {
      res.status(404).json({ error: "Idee niet gevonden" });
      return;
    }
    const feedback = await db.ideaFeedback.findMany({ where: { ideaId: idea.id }, orderBy: { createdAt: "desc" } });
    res.json({ idea, feedback });
  });

  app.post("/api/idea-lab/ideas/:id/feedback", requireAdmin, async (req, res) => {
    let f;
    try {
      f = parseFeedback(req.body);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
      return;
    }
    try {
      const row = await recordFeedback({ ideaId: String(req.params.id), ...f });
      const VOTE: Record<string, string> = { build: "bouwen", later: "later", no: "nee" };
      res.json({ id: row.id, message: `Genoteerd${f.vote ? ` (${VOTE[f.vote]})` : ""}: het lab past zich aan` });
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  });

  // General feedback: "Wat voor ideeën wil je meer/minder?"
  app.get("/api/idea-lab/feedback", requireAdmin, async (_req, res) => {
    res.json({ feedback: await db.ideaFeedback.findMany({ orderBy: { createdAt: "desc" }, take: 100 }) });
  });

  app.post("/api/idea-lab/feedback", requireAdmin, async (req, res) => {
    let f;
    try {
      f = parseFeedback({ ...(req.body as object), vote: null });
      if (!f.text) throw new Error("Schrijf of spreek kort in wat je wil");
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
      return;
    }
    const row = await recordFeedback({ ideaId: null, text: f.text, source: f.source });
    res.json({ id: row.id, message: "Genoteerd: het lab past zich aan" });
  });

  /** Rebuild "Jarne wil / wil niet" now (normally a task after each feedback). */
  app.post("/api/idea-lab/feedback/learn", requireAdmin, async (_req, res) => {
    const steer = await rebuildSteer({ force: true });
    res.json({ message: steer ? `Bijgewerkt: ${steer.wants.length} wil, ${steer.wantsNot.length} wil niet` : "Nog geen feedback", steer });
  });

  // Jarne, 22 Dec: "stuur mij de pitches nog eens door".
  app.post("/api/idea-lab/pitches/resend", requireAdmin, async (_req, res) => {
    const r = await resendOpenPitches();
    res.json({ message: r.count ? `${r.count} open pitch(es) opnieuw in de wachtrij voor Telegram (binnen de daglimiet, buiten de stille uren)` : "Geen open pitches", ...r });
  });

  app.post("/api/idea-lab/ideas/:id/business", requireAdmin, async (req, res) => {
    const raw = String((req.body as { businessId?: unknown }).businessId ?? "");
    const businessId = raw ? (BUSINESSES.find((b) => b.id === raw)?.id ?? null) : null;
    if (raw && !businessId) {
      res.status(400).json({ error: "Onbekend bedrijf" });
      return;
    }
    const idea = await db.idea.findUnique({ where: { id: String(req.params.id) } });
    if (!idea) {
      res.status(404).json({ error: "Idee niet gevonden" });
      return;
    }
    await db.idea.update({ where: { id: idea.id }, data: { businessId } });
    res.json({ message: businessId ? `${idea.title} telt nu bij ${businessId}` : `${idea.title}: geen bedrijf meer` });
  });

  // "Stuur het naar het lab" (Jarne, 22 Dec): a link or a video from the Ideeën page; the analysis runs as a task.
  app.get("/api/idea-lab/inbox", requireAdmin, async (_req, res) => {
    res.json(await inboxView(30));
  });

  app.post("/api/idea-lab/inbox/link", requireAdmin, async (req, res) => {
    const b = req.body as { url?: unknown; note?: unknown };
    const url = extractUrl(String(b.url ?? ""));
    if (!url) { res.status(400).json({ error: "Plak een http(s)-link" }); return; }
    try {
      const r = await addInboxLink(url, { origin: "dashboard", note: String(b.note ?? "").slice(0, 500) });
      res.json({ id: r.id, message: r.existing ? "Deze link staat al in het lab" : "Naar het lab: het oordeel staat hier binnen een paar minuten" });
    } catch (err) { res.status(400).json({ error: (err as Error).message }); }
  });

  app.post("/api/idea-lab/inbox/video", requireAdmin, express.raw({ type: (r) => String(r.headers["content-type"] ?? "").startsWith("video/"), limit: MAX_UPLOAD_BYTES }), async (req, res) => {
    const buf = req.body as unknown;
    if (!Buffer.isBuffer(buf) || !buf.length) { res.status(400).json({ error: "Stuur een videobestand (mp4, mov, webm)" }); return; }
    const dec = (v: unknown) => { try { return decodeURIComponent(String(v ?? "")); } catch { return String(v ?? ""); } };
    const r = await addInboxVideo(buf, { name: dec(req.headers["x-file-name"]).slice(0, 120) || "video.mp4", origin: "dashboard", note: dec(req.headers["x-note"]).slice(0, 500) });
    res.json({ id: r.id, message: r.existing ? "Deze video staat al in het lab" : "Naar het lab: beelden en gesproken tekst worden bekeken; het oordeel staat hier binnen een paar minuten" });
  });

  app.post("/api/idea-lab/inbox/:id/retry", requireAdmin, async (req, res) => {
    const row = await db.ideaEvidence.findUnique({ where: { id: String(req.params.id) } });
    if (!row || row.kind !== "inbox") { res.status(404).json({ error: "Niet gevonden" }); return; }
    const a = (row.analysis ?? {}) as Record<string, unknown>;
    await db.ideaEvidence.update({ where: { id: row.id }, data: { analysis: { ...a, status: "pending", error: undefined } as object } });
    await enqueue("scout", "idea_inbox", { id: row.id }, { maxAttempts: 2 });
    res.json({ message: "Opnieuw in de wachtrij" });
  });

  // Keep going until N ideas pass (Jarne, 23 Dec: "stop niet tot dat erdoor is"): one run at a time.
  app.post("/api/idea-lab/until", requireAdmin, async (req, res) => {
    // Paused (Jarne, 25 Dec): the keep-going mode (up to €2.40 a run) does not start; one run with a fixed budget does.
    if ((await loadLabPause()).paused) { res.status(409).json({ error: `${LAB_PAUSED_MSG} ("Start één run" kost hoogstens het bedrag op de knop.)` }); return; }
    const s = untilSettings({ target: (req.body as { target?: unknown })?.target });
    const t = await enqueueOnce("scout", "idea_until", { target: s.target }, { maxAttempts: 2 });
    res.json({ message: `Het lab denkt door tot ${s.target} ideeën door alle poorten zijn (hoogstens ${s.maxRounds} rondes)`, taskId: t.id });
  });

  // Re-run the critic on the calibration set now (25 Dec: three gates were added since the last run on 20 Dec).
  // One run on demand (Jarne, 25 Dec: runs only when he asks): kept candidates are judged first, then at most a few
  // rounds until one more idea passes, never above the budget on the button (default €1, at most €3).
  app.post("/api/idea-lab/run-once", requireAdmin, async (req, res) => {
    const b = (req.body ?? {}) as { budgetCents?: unknown; target?: unknown };
    const m = manualRun({ budgetCents: b.budgetCents, target: b.target });
    const t = await enqueueOnce("scout", "idea_until", { manual: true, target: m.target, maxRounds: m.maxRounds, budgetCents: m.budgetCents }, { maxAttempts: 2 });
    res.json({ message: `Eén run gestart: eerst de bewaarde kandidaten beoordelen, dan hoogstens ${m.maxRounds} rondes tot er ${m.target} idee bij is; kost hoogstens €${(m.budgetCents / 100).toFixed(2).replace(".", ",")}`, taskId: t.id });
  });

  app.post("/api/idea-lab/calibrate", requireAdmin, async (_req, res) => {
    if ((await loadLabPause()).paused) { res.status(409).json({ error: LAB_PAUSED_MSG }); return; }
    const t = await enqueueOnce("scout", "idea_calibrate", { reason: "handmatig" }, { maxAttempts: 2 });
    res.json({ message: "IJking gestart: de criticus op de ijkset; het resultaat staat daarna op de Ideeën-pagina", taskId: t.id });
  });

  app.post("/api/idea-lab/trends/run", requireAdmin, async (_req, res) => {
    await enqueueOnce("scout", "trend_scout");
    res.json({ message: "De trendverkenner loopt nu (gratis bronnen)" });
  });
}
