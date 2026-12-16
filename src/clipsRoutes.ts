// clipzss (split out of server.ts, 16 Dec): campaign footage, making, posting and submitting clips, and the Instagram
// link of the clips account.
import type { Express, NextFunction, Request, Response } from "express";
import { fetchSource, fetchStream, videoSource, listDriveFolder } from "./lib/clipSource.js";
import { transcribe } from "./lib/transcribe.js";
import { type Campaign, appendPosted, loadCampaigns, loadPosted, markLive, markSubmitted, submitList, updateCampaigns, updatePosted } from "./lib/clipping.js";
import { listCampaigns } from "./lib/crScout.js";
import path from "node:path";
import { config } from "./config.js";
import { buildClipsAuthUrl, clipsInstagram, clipsRedirectUri, finishClipsLink, probe } from "./integrations/instagramClips.js";
import { isPublishing, publishInstagramClip } from "./agents/clipping.js";
import { postClip, publishClip } from "./agents/youtubeUpload.js";
import { getSetting } from "./db.js";
import { videoLibrary, videosDir } from "./lib/videoPosts.js";
import { agentLogger } from "./lib/logger.js";
import { enqueue } from "./lib/tasks.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;

export function clipsRoutes(app: Express, requireAdmin: Mw) {
  app.post("/api/clips/fetch", requireAdmin, async (req, res) => {
    const b = req.body as { url?: string; name?: string; from?: number; to?: number };
    try { res.json(videoSource(String(b.url ?? "")) ? await fetchStream(String(b.url), b.name ?? "", Number(b.from ?? 0), Number(b.to ?? 60)) : await fetchSource(String(b.url ?? ""), b.name)); } catch (err) { res.status(400).json({ error: (err as Error).message }); }
  });

  app.post("/api/clips/post", requireAdmin, async (req, res) => {
    try { await postClip(String((req.body as { videoUrl?: string }).videoUrl ?? "")); res.json({ message: "De clip gaat nu naar clipzss." }); }
    catch (err) { res.status(400).json({ error: (err as Error).message }); }
  });

  // The campaigns the clipping agent works for (6 Dec): list, add or update one (by id), and make one clip now.
  app.get("/api/clips/campaigns", requireAdmin, async (_req, res) => { res.json(await loadCampaigns()); });

  // 15 Dec: the open Content Rewards campaigns that fit clipzss right now, best first (read-only; never joins).
  app.get("/api/clips/scout/list", requireAdmin, async (_req, res) => { res.json(await listCampaigns({ get: (k) => getSetting(k) })); });

  app.post("/api/clips/campaigns", requireAdmin, async (req, res) => {
    const c = req.body as Campaign;
    if (!c?.id || !c.name || !c.url || !Array.isArray(c.footage)) { res.status(400).json({ error: "id, name, url en footage zijn verplicht" }); return; }
    const list = await updateCampaigns((all) => [...all.filter((x) => x.id !== c.id), c]);
    res.json({ campaigns: list.length });
  });

  app.post("/api/clips/make", requireAdmin, async (req, res) => {
    const b = req.body as { platform?: string; campaignId?: string } | undefined;
    // 15 Dec: { campaignId } makes a test clip for that campaign only, always for YouTube (private upload): an Instagram clip
    // would be posted by the autopost at the next reel moment before Jarne saw it.
    const ig = b?.platform === "instagram" && !b?.campaignId;
    await enqueue("clipping", ig ? "clip_make_ig" : "clip_make", b?.campaignId ? { campaignId: String(b.campaignId) } : {}, { maxAttempts: 1 });
    res.json({ message: "Er wordt nu een clip gemaakt." });
  });

  // A clip made by hand (6 Dec: the first two) joins the list for the daily message.
  app.post("/api/clips/posted", requireAdmin, async (req, res) => {
    const b = req.body as { campaignId?: string; videoUrl?: string; title?: string };
    if (!b.campaignId || !b.videoUrl) { res.status(400).json({ error: "campaignId en videoUrl zijn verplicht" }); return; }
    const posted = await appendPosted({ campaignId: b.campaignId, videoUrl: b.videoUrl, postedUrl: null, at: new Date().toISOString(), title: String(b.title ?? "") });
    res.json({ clips: posted.length });
  });

  // Jarne, 7 Dec: submit the clips from the PC: the list with link and campaign, and tick one off as submitted.
  app.get("/api/clips/submit", requireAdmin, async (_req, res) => {
    const posted = await loadPosted();
    const lib = await videoLibrary();
    for (const p of posted) if (!p.postedUrl) p.postedUrl = lib.find((v) => v.videoUrl === p.videoUrl)?.postedUrl ?? null;
    res.json(submitList(posted, await loadCampaigns()).map((r) => ({ ...r, publishing: isPublishing(r.videoUrl) })));
  });

  // Publish all (Jarne, 7 Dec): every waiting clip goes public at once; he then submits them one after the other.
  app.post("/api/clips/publish-all", requireAdmin, async (_req, res) => {
    // YouTube clips only: Instagram Reels go one at a time (a new account posts a few a day, each with its own half hour).
    const ready = submitList(await loadPosted(), await loadCampaigns()).filter((r) => r.state === "ready" && r.platform === "youtube");
    const done: string[] = [];
    const failed: string[] = [];
    for (const r of ready) {
      try { await publishClip(r.videoUrl); done.push(r.videoUrl); } catch (err) { failed.push(`${r.title}: ${(err as Error).message}`); }
    }
    if (done.length) await updatePosted((posted) => done.reduce((p, v) => markLive(p, v), posted));
    res.json({ message: `${done.length} clip${done.length === 1 ? "" : "s"} openbaar: dien ze nu in, binnen 30 minuten.${failed.length ? ` Niet gelukt: ${failed.join("; ")}` : ""}` });
  });

  // Publish: the clip goes public now and Jarne has 30 minutes to submit it.
  app.post("/api/clips/publish", requireAdmin, async (req, res) => {
    const videoUrl = String((req.body as { videoUrl?: string }).videoUrl ?? "");
    try {
      if ((await loadPosted()).find((p) => p.videoUrl === videoUrl)?.platform === "instagram") {
        res.json({ message: await publishInstagramClip(videoUrl) });
        return;
      }
      await publishClip(videoUrl);
      await updatePosted((p) => markLive(p, videoUrl));
      res.json({ message: "Openbaar: dien hem nu in, binnen 30 minuten." });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post("/api/clips/submit", requireAdmin, async (req, res) => {
    const b = req.body as { videoUrl?: string; done?: boolean };
    if (!b.videoUrl) { res.status(400).json({ error: "videoUrl is verplicht" }); return; }
    await updatePosted((p) => markSubmitted(p, String(b.videoUrl), b.done !== false));
    res.json({ ok: true });
  });

  // 8 Dec: try the speech to text on one of our own videos (first minute); the podcast clips use the same.
  app.post("/api/clips/transcribe-test", requireAdmin, async (req, res) => {
    try {
      const url = String((req.body as { videoUrl?: string }).videoUrl ?? "");
      const file = path.join(videosDir(), path.basename(new URL(url).pathname));
      const t0 = Date.now();
      const segs = await transcribe(file, config.storageDir, 60);
      res.json({ seconds: Math.round((Date.now() - t0) / 1000), segments: segs.slice(0, 12) });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post("/api/clips/scout", requireAdmin, async (_req, res) => {
    await enqueue("clipping", "clip_scout", {}, { maxAttempts: 1 });
    res.json({ message: "De Brain zoekt nu nieuwe campagnes; wat nieuw is, komt op Telegram." });
  });

  app.post("/api/clips/digest", requireAdmin, async (_req, res) => {
    await enqueue("clipping", "clip_digest", {}, { maxAttempts: 1 });
    res.json({ message: "Het dagbericht gaat nu naar Telegram." });
  });

  app.get("/api/clips/folder", requireAdmin, async (req, res) => {
    try { res.json(await listDriveFolder(String(req.query.url ?? ""))); } catch (err) { res.status(400).json({ error: (err as Error).message }); }
  });

  // Instagram for the clips account (9 Dec): Meta's login link (Unified login) ends here with a code.
  app.get("/api/instagram/callback", async (req, res) => {
    const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
    const page = (msg: string) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font:17px/1.5 system-ui;max-width:560px;margin:48px auto;padding:0 16px">${esc(msg)}</body>`;
    if (req.query.error) { res.status(400).send(page(`Koppelen afgebroken: ${String(req.query.error_description ?? req.query.error)}`)); return; }
    try {
      const link = await finishClipsLink(String(req.query.code ?? ""), String(req.query.state ?? ""));
      const who = link.username ? `@${link.username}` : "het account (Instagram-id nog niet gevonden, Claude kijkt het na)";
      await agentLogger("clipping").info(`Instagram gekoppeld voor clips: ${who}`);
      res.send(page(`Instagram gekoppeld: ${who}. Je kunt dit tabblad sluiten.`));
    } catch (err) {
      res.status(400).send(page(`Koppelen mislukt: ${(err as Error).message}`));
    }
  });

  // Review (16 Dec): the login link for the clips account, with an OAuth state the callback checks.
  app.get("/api/instagram/clips/connect", requireAdmin, async (_req, res) => {
    try {
      res.json({ url: await buildClipsAuthUrl() });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get("/api/instagram/clips/status", requireAdmin, async (_req, res) => {
    const link = await clipsInstagram();
    if (!link) { res.json({ linked: false, redirectUri: clipsRedirectUri(), connect: "/api/instagram/clips/connect" }); return; }
    res.json({ linked: true, igId: link.igId, username: link.username, at: link.at, seen: await probe(link.token) });
  });
}
