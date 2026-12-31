// Video's (split out of server.ts, 16 Dec): the video library and its upload kits, YouTube links, uploads and stats,
// AI pictures and shots, stock clips and music, the second agent's checks and Zelf plaatsen, platform pauses and caps,
// and the Facebook/Instagram link per business.
import { freshnessView, kickRefresh } from "./lib/freshRefresh.js";
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { fetchMusic, fetchStock } from "./lib/stock.js";
import { config } from "./config.js";
import { finishLink, linkedChannels, refreshOnline, remasterLibraryFile, replaceLibraryFile, requestUpload, startLink, uploadQueue, youtubeProjects } from "./agents/youtubeUpload.js";
import { getSetting } from "./db.js";
import { STATS_KEY } from "./lib/youtubeStats.js";
import { SOCIAL_KEY } from "./lib/socialStats.js";
import * as meta from "./integrations/meta.js";
import { dailyCapCents, generateImages, spentTodayCents, startVideo, videoStatus, type ImageRequest, type VideoRequest } from "./lib/imagine.js";
import { approvedVideos, keepVideo, markPosted, saveCaptions, saveThumb, setUploadKit, videoLibrary, requestVideoPost, saveFilm, saveVideo } from "./lib/videoPosts.js";
import { platformPauses, retryFailedAfterReconnect, retryPlatform, setPlatformCap, setPlatformPause } from "./lib/socialVideo.js";
import { AUTONOMY_ROWS, autonomy, setAutonomy } from "./lib/autonomy.js";
import { autopostLog, videoStatuses } from "./lib/autopost.js";
import { agentLogger } from "./lib/logger.js";
import { enqueue } from "./lib/tasks.js";
import { outliersView, saveRefs, scoreHooks } from "./agents/ytOutliers.js";
import { optimiserView } from "./agents/whatifOptimiser.js";
import { dropLibraryVideo, privatizeChannel, privatizeStatus, unprivatizeChannel } from "./agents/youtubeReset.js";
import { deleteUploadedVideo } from "./lib/uploadedVideos.js";
import { NEWCOMERS_KEY } from "./lib/ytNewcomers.js";
import { ODDS_KEY, type OddsState, oddsView, QUICK_KEY, quickResults, type QuickState } from "./lib/ytOdds.js";
import { isNiche } from "./lib/ytOutliers.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;

export function videoRoutes(app: Express, requireAdmin: Mw) {
  // A finished video goes to Jarne on Telegram for approval (with its sound, caption and platforms); approved ones wait here.
  app.post("/api/videos", requireAdmin, async (req, res) => {
    const b = req.body as { agentId?: string; business?: string; title?: string; videoUrl?: string; caption?: string; platforms?: string[]; sound?: string; asap?: boolean };
    try {
      const a = await requestVideoPost({
        agentId: b.agentId ?? "routify", business: b.business ?? "roadgem", title: String(b.title ?? "").slice(0, 120),
        videoUrl: String(b.videoUrl ?? ""), caption: String(b.caption ?? "").slice(0, 2200), platforms: Array.isArray(b.platforms) ? b.platforms : [], sound: String(b.sound ?? ""), asap: b.asap === true,
      });
      res.json({ message: "Naar Jarne gestuurd ter goedkeuring", approvalId: a.id });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Upload a finished mp4 (raw body, Content-Type video/mp4); returns its public address for POST /api/videos.
  app.post("/api/videos/upload", requireAdmin, express.raw({ type: "video/mp4", limit: "46mb" }), async (req, res) => {
    try {
      res.json(await saveVideo(req.body as Buffer));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // 31 Dec: a long film for YouTube (Bad Endings, 22 minutes), streamed to disk; up to 700 MB.
  app.post("/api/videos/upload-film", requireAdmin, async (req, res) => {
    try {
      if (!req.is("video/mp4")) throw new Error("Stuur de film als video/mp4.");
      res.json(await saveFilm(req));
    } catch (err) {
      if (!res.headersSent) res.status(400).json({ error: (err as Error).message });
    }
  });

  // Removes one uploaded mp4 by its exact name (25 Dec); 409 with `usedBy` while anything still uses it.
  app.delete("/api/videos/upload/:name", requireAdmin, async (req, res) => {
    try {
      const out = await deleteUploadedVideo(req.params.name);
      res.status(out.status).json(out.body);
    } catch (err) {
      res.status(500).json({ error: `Niet verwijderd: ${(err as Error).message}` });
    }
  });

  // AI pictures and short AI video shots (12 Dec): generated on the server with xAI's key, kept on our storage, capped per
  // day by the setting imagine.dailyCapCents (default 250 US cents). Video is a start plus a status call (it takes minutes).
  app.post("/api/imagine/image", requireAdmin, async (req, res) => {
    try {
      res.json(await generateImages(req.body as ImageRequest));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post("/api/imagine/video", requireAdmin, async (req, res) => {
    try {
      res.json(await startVideo(req.body as VideoRequest));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get("/api/imagine/video/:id", requireAdmin, async (req, res) => {
    try {
      res.json(await videoStatus(String(req.params.id)));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get("/api/imagine/spend", requireAdmin, async (_req, res) => {
    res.json({ spentTodayCents: await spentTodayCents(), capCents: await dailyCapCents(), currency: "USD" });
  });

  app.post("/api/videos/thumb", requireAdmin, express.raw({ type: ["image/jpeg", "image/png"], limit: "3mb" }), async (req, res) => {
    try {
      res.json(await saveThumb(req.body as Buffer));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Captions (.srt) per video (2 Dec): sent to YouTube with the upload, or added later to a video already online.
  app.post("/api/videos/captions", requireAdmin, express.text({ type: ["application/x-subrip", "text/plain"], limit: "1mb" }), async (req, res) => {
    try {
      res.json(await saveCaptions(String(req.body ?? "")));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Stock footage for the videos (5 Dec): searches Pixabay with the Brain's key, keeps the clips, returns where they are.
  // Look first with { save: false } (links at Pixabay, nothing stored), then keep only the chosen ones with { ids: [...] }.
  app.post("/api/stock/videos", requireAdmin, async (req, res) => {
    const b = req.body as { query?: string; count?: number; save?: boolean; ids?: number[] };
    if (!b.query) { res.status(400).json({ error: "query ontbreekt" }); return; }
    try {
      res.json(await fetchStock(String(b.query), Number(b.count ?? 5), { save: b.save, ids: b.ids }));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Free music (Mixkit) for the video kits (5 Dec): a tag page, the tracks kept on our storage.
  app.post("/api/stock/music", requireAdmin, async (req, res) => {
    const b = req.body as { tag?: string; count?: number };
    if (!b.tag) { res.status(400).json({ error: "tag ontbreekt" }); return; }
    try {
      res.json(await fetchMusic(String(b.tag), Number(b.count ?? 6)));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // YouTube statistics per channel and per video (6 Dec): fetched every hour since 21 Dec; "refresh" fetches them now.
  app.get("/api/youtube/stats", requireAdmin, async (_req, res) => {
    // Fresh on every refresh (Jarne, 23 Dec): older than 30 min (YouTube, within the quota cap) / 60 min (Meta) -> refresh.
    kickRefresh(["youtube", "social"]);
    res.json({ ...((await getSetting<object>(STATS_KEY)) ?? { at: null, channels: [] }), social: (await getSetting(SOCIAL_KEY)) ?? { at: null, pages: [] }, freshness: await freshnessView(["youtube", "social"]) });
  });

  app.post("/api/youtube/stats/refresh", requireAdmin, async (_req, res) => {
    await enqueue("marketing", "youtube_stats", {}, { maxAttempts: 1 });
    await enqueue("marketing", "social_stats", {}, { maxAttempts: 1 });
    res.json({ message: "Ik haal de cijfers nu op; over een minuutje staan ze er." });
  });

  // What If-optimalisatie (22 Dec, agents/whatifOptimiser.ts): views at 1/6/24/48 h per Short, labels, the sweet-spot
  // table per factor, the upload-time rotation and the brief the nightly production reads before it writes new Shorts.
  app.get("/api/whatif/optimiser", requireAdmin, async (_req, res) => { res.json(await optimiserView()); });
  app.post("/api/whatif/optimiser/refresh", requireAdmin, async (_req, res) => {
    await enqueue("yt-whatif", "whatif_optimiser", {}, { maxAttempts: 1 });
    res.json({ message: "Ik reken de What If-optimalisatie nu opnieuw uit; over een minuutje staat het er." });
  });

  // Outliers at other channels (16 Dec, agents/ytOutliers.ts): the reference channels per niche, the latest study and hook sets.
  app.get("/api/youtube/outliers", requireAdmin, async (_req, res) => { res.json(await outliersView()); });

  // Jarne's list for one niche (handles, channel ids or channel links); confirmed through the API when we can read it.
  app.post("/api/youtube/outliers/channels", requireAdmin, async (req, res) => {
    const b = req.body as { niche?: string; channels?: string };
    if (!isNiche(b.niche)) { res.status(400).json({ error: "Onbekende niche" }); return; }
    try { res.json(await saveRefs(b.niche, String(b.channels ?? "").slice(0, 4000))); }
    catch (err) { res.status(400).json({ error: (err as Error).message }); }
  });

  // Young channels that take off (29 Dec, agents/ytNewcomers.ts): what we found so far, and one more search.
  app.get("/api/youtube/newcomers", requireAdmin, async (_req, res) => { res.json((await getSetting(NEWCOMERS_KEY)) ?? { channels: [] }); });
  app.post("/api/youtube/newcomers/scan", requireAdmin, async (req, res) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    if (!Array.isArray(b.queries) || !b.queries.length) { res.status(400).json({ error: "queries: [zoekterm] is verplicht" }); return; }
    await enqueue("marketing", "youtube_newcomers", { queries: b.queries, format: b.format, days: b.days, maxAgeDays: b.maxAgeDays }, { maxAttempts: 1 });
    res.json({ message: "Ik zoek de jonge kanalen nu; dat duurt een paar minuten." });
  });

  // The study behind Black Box's new subject: counts only while it runs, rates and the verdict after its fixed end.
  app.get("/api/youtube/odds", requireAdmin, async (_req, res) => { res.json(oddsView(await getSetting<OddsState>(ODDS_KEY), new Date())); });

  app.get("/api/youtube/odds/quick", requireAdmin, async (_req, res) => { const s = await getSetting<QuickState>(QUICK_KEY); res.json({ ...(s ?? {}), results: quickResults(s?.channels ?? []) }); });
  app.post("/api/youtube/odds/quick", requireAdmin, async (_req, res) => { await enqueue("marketing", "youtube_odds_quick", {}, { maxAttempts: 1 }); res.json({ message: "Ik neem de snelle steekproef nu; dat duurt een paar minuten." }); });

  // The nightly learning step now: search, choose the examples, renew the reference channels.
  app.post("/api/youtube/newcomers/learn", requireAdmin, async (_req, res) => {
    await enqueue("marketing", "youtube_learn", {}, { maxAttempts: 1 });
    res.json({ message: "Ik zoek nieuwe voorbeeldkanalen voor de YouTube-agents; dat duurt een paar minuten." });
  });

  // Read the reference channels now (normally every night at 03:33); a channel read in the last 20 hours costs nothing.
  app.post("/api/youtube/outliers/scan", requireAdmin, async (_req, res) => {
    await enqueue("marketing", "youtube_outliers", {}, { maxAttempts: 1 });
    res.json({ message: "Ik lees de referentiekanalen nu; over een minuutje staan de uitschieters er." });
  });

  // 5 hooks and 10 titles for a topic, scored against the niche's outliers and LEARNINGS.md (cheap model, the coach's daily cap).
  app.post("/api/youtube/outliers/score", requireAdmin, async (req, res) => {
    const b = req.body as { niche?: string; topic?: string };
    const topic = String(b.topic ?? "").trim();
    if (!isNiche(b.niche) || topic.length < 3) { res.status(400).json({ error: "Kies een niche en schrijf een onderwerp" }); return; }
    try { res.json(await scoreHooks(b.niche, topic.slice(0, 600))); }
    catch (err) { res.status(400).json({ error: (err as Error).message }); }
  });

  // Look on the linked channels now for videos that are already online (5 Dec); also runs every 6 hours.
  app.post("/api/videos/youtube/sync", requireAdmin, async (_req, res) => {
    await enqueue("marketing", "youtube_sync", {}, { maxAttempts: 1 });
    res.json({ message: "Ik kijk nu op je kanalen welke video's al online staan." });
  });

  // 7 Dec: bring a video that is already online up to date with its kit (new thumbnail, chapters).
  app.post("/api/videos/youtube/refresh", requireAdmin, async (req, res) => {
    try { await refreshOnline(String((req.body as { videoUrl?: string }).videoUrl ?? "")); res.json({ message: "Bijgewerkt op YouTube." }); }
    catch (err) { res.status(400).json({ error: (err as Error).message }); }
  });

  app.post("/api/videos/youtube/link-shorts", requireAdmin, async (_req, res) => {
    await enqueue("marketing", "youtube_link_shorts", {}, { maxAttempts: 1 });
    res.json({ message: "De Black Box-Shorts krijgen nu de link van hun lange video." });
  });

  app.post("/api/videos/youtube/captions", requireAdmin, async (req, res) => {
    const videoUrl = String((req.body as { videoUrl?: string }).videoUrl ?? "");
    if (!videoUrl) { res.status(400).json({ error: "videoUrl ontbreekt" }); return; }
    await enqueue("marketing", "youtube_captions", { videoUrl }, { maxAttempts: 1 });
    res.json({ ok: true });
  });

  app.post("/api/videos/library/kit", requireAdmin, async (req, res) => {
    // 21 Dec: `social` { videoUrl, caption, sound } = the separate Instagram/Facebook file (RoamGem version B).
    const b = req.body as { videoUrl?: string; thumbUrl?: string; ytTitle?: string; ytDescription?: string; ytTags?: string; captionsUrl?: string; note?: string; social?: { videoUrl: string; caption: string; sound: string } };
    try {
      res.json({ updated: await setUploadKit(String(b.videoUrl ?? ""), b) });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Zelf plaatsen (Jarne, 12 Dec): per business and platform, may a checked video go online without his Approve.
  app.get("/api/autonomy", requireAdmin, async (_req, res) => {
    res.json({ rows: AUTONOMY_ROWS, settings: await autonomy(), pauses: await platformPauses() });
  });

  app.post("/api/autonomy", requireAdmin, async (req, res) => {
    const b = req.body as { business?: string; platform?: string; on?: boolean };
    try {
      const settings = await setAutonomy(String(b.business ?? ""), String(b.platform ?? ""), b.on === true);
      await agentLogger("marketing").info(`Zelf plaatsen ${b.on === true ? "aan" : "uit"}: ${b.business} op ${b.platform}`);
      res.json({ settings });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // The second agent's verdict per library video, and whether it goes on its own (dashboard, Video's).
  app.get("/api/videos/checks", requireAdmin, async (_req, res) => {
    res.json({ videos: await videoStatuses(), log: (await autopostLog()).slice(-50).reverse() });
  });

  app.post("/api/videos/check", requireAdmin, async (req, res) => {
    const videoUrl = String((req.body as { videoUrl?: string }).videoUrl ?? "");
    if (!(await videoLibrary()).some((v) => v.videoUrl === videoUrl)) { res.status(400).json({ error: "Deze video staat niet in de bibliotheek." }); return; }
    await enqueue("marketing", "video_check", { videoUrl, force: true }, { maxAttempts: 1 });
    res.json({ message: "Controle gestart (binnen een minuut klaar; vernieuw daarna)." });
  });

  // 21 Dec (Jarne: "upload eerst wat we hebben"): per YouTube channel what still waits, what is planned and when.
  app.get("/api/videos/upload-queue", requireAdmin, async (_req, res) => {
    res.json(await uploadQueue());
  });

  // The video library (30 Nov): every video made, kept without approval, ready for when posting starts.
  app.get("/api/videos/library", requireAdmin, async (_req, res) => {
    res.json(await videoLibrary());
  });

  app.post("/api/videos/library", requireAdmin, async (req, res) => {
    const b = req.body as { business?: string; title?: string; videoUrl?: string; note?: string };
    if (!b.business || !b.title || !b.videoUrl) { res.status(400).json({ error: "business, title en videoUrl zijn verplicht" }); return; }
    try {
      res.json({ kept: (await keepVideo({ business: b.business, title: b.title, videoUrl: b.videoUrl, note: b.note })).length });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // 12 Dec: a remade file (e.g. a new sound mix) replaces a library video's file; title, note and upload kit stay.
  // 14 Dec: with "remaster": true also for an approved or planned video not online yet: a sound-only remaster (passes the
  // check, same picture, same length) takes its place everywhere and keeps the approval and the planned times.
  app.post("/api/videos/library/replace", requireAdmin, async (req, res) => {
    const b = req.body as { videoUrl?: string; newVideoUrl?: string; remaster?: boolean };
    try {
      if (b.remaster === true) {
        const r = await remasterLibraryFile(String(b.videoUrl ?? ""), String(b.newVideoUrl ?? ""));
        if (!r.replaced) { res.status(404).json({ error: "Deze video staat niet in de bibliotheek." }); return; }
        res.json({ ...r, videoUrl: b.newVideoUrl });
        return;
      }
      const replaced = await replaceLibraryFile(String(b.videoUrl ?? ""), String(b.newVideoUrl ?? ""));
      if (!replaced) { res.status(404).json({ error: "Deze video staat niet in de bibliotheek." }); return; }
      res.json({ replaced, videoUrl: b.newVideoUrl });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post("/api/videos/library/posted", requireAdmin, async (req, res) => {
    const b = req.body as { videoUrl?: string; postedUrl?: string };
    try {
      res.json({ posted: await markPosted(String(b.videoUrl ?? ""), String(b.postedUrl ?? "")) });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // YouTube uploads (Jarne, 1 Dec): link each channel once, then send a library video there after his Approve on Telegram.
  app.get("/api/youtube/links", requireAdmin, async (_req, res) => {
    res.json({ configured: Boolean(config.youtube.clientId && config.youtube.clientSecret), projects: youtubeProjects(), channels: await linkedChannels() });
  });

  // ?project=N links the channel through Google project N (its own upload quota); default project 1.
  app.get("/api/youtube/connect", requireAdmin, async (req, res) => {
    try {
      const n = Number(req.query.project ?? 1);
      res.json({ url: await startLink(Number.isInteger(n) && n >= 1 && n <= 9 ? n : 1) });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get("/api/youtube/callback", async (req, res) => {
    const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
    const page = (msg: string) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font:17px/1.5 system-ui;max-width:560px;margin:48px auto;padding:0 16px">${esc(msg)}</body>`;
    if (req.query.error) { res.status(400).send(page(`Koppelen afgebroken: ${String(req.query.error)}`)); return; }
    try {
      const title = await finishLink(String(req.query.code ?? ""), String(req.query.state ?? ""));
      await agentLogger("marketing").info(`YouTube-kanaal gekoppeld: ${title}`);
      res.send(page(`Gekoppeld: ${title}. Je kunt dit tabblad sluiten. Voor het andere kanaal: klik in het dashboard nog eens op "YouTube-kanaal koppelen" en kies dat kanaal.`));
    } catch (err) {
      res.status(400).send(page(`Koppelen mislukt: ${(err as Error).message}`));
    }
  });

  app.post("/api/videos/youtube", requireAdmin, async (req, res) => {
    try {
      const a = await requestUpload(String((req.body as { videoUrl?: string }).videoUrl ?? ""));
      const quiet = Boolean((a.payload as Record<string, unknown> | null)?.quiet);
      res.json({ ok: true, quiet, message: quiet ? "Wordt gecontroleerd (elk uur om :50); goed = vanzelf ingepland, anders vraagt de Brain het je op Telegram." : "Gevraagd op Telegram ✓" });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete("/api/videos/library", requireAdmin, async (req, res) => {
    const url = String((req.body as { videoUrl?: string } | undefined)?.videoUrl ?? req.query.videoUrl ?? "");
    // 22 Dec: also its planned slot, waiting jobs and open approvals; later videos move forward.
    res.json(await dropLibraryVideo(url));
  });

  // 22 Dec (RoamGem reset), 23 Dec (Black Box to Wild Logic): every public video of the channel ("roamgem" or
  // "black-box-files") private except the new format; recorded so it can be undone; never another channel.
  app.post("/api/youtube/privatize", requireAdmin, async (req, res) => {
    const b = (req.body ?? {}) as { channel?: string; keepVideoIds?: unknown; dryRun?: boolean };
    try {
      const keep = Array.isArray(b.keepVideoIds) ? b.keepVideoIds.map(String).filter((x) => /^[\w-]{6,20}$/.test(x)) : [];
      res.json(await privatizeChannel({ channel: String(b.channel ?? ""), keepVideoIds: keep, dryRun: b.dryRun === true }));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post("/api/youtube/unprivatize", requireAdmin, async (req, res) => {
    const b = (req.body ?? {}) as { channel?: string; videoIds?: unknown };
    try {
      res.json(await unprivatizeChannel({ channel: String(b.channel ?? ""), videoIds: Array.isArray(b.videoIds) ? b.videoIds.map(String) : undefined }));
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get("/api/youtube/privatize", requireAdmin, async (req, res) => {
    try { res.json(await privatizeStatus(String(req.query.channel ?? "roamgem"))); }
    catch (err) { res.status(400).json({ error: (err as Error).message }); }
  });

  app.get("/api/videos/approved", requireAdmin, async (_req, res) => {
    res.json(await approvedVideos());
  });

  // 12 Dec: pause one platform of one business (e.g. RoamGem's Instagram while a suspension appeal runs).
  app.get("/api/social/pause", requireAdmin, async (_req, res) => { res.json(await platformPauses()); });

  app.post("/api/social/pause", requireAdmin, async (req, res) => {
    const b = req.body as { business?: string; platform?: string; reason?: string | null };
    if (!b.business || !b.platform) { res.status(400).json({ error: "business en platform zijn verplicht" }); return; }
    res.json(await setPlatformPause(b.business, b.platform, b.reason ? String(b.reason).slice(0, 200) : null));
  });

  // 12 Dec: a daily cap per business+platform until a date (e.g. RoamGem Instagram 1 a day the first week back).
  app.post("/api/social/cap", requireAdmin, async (req, res) => {
    const b = req.body as { business?: string; platform?: string; perDay?: number | null; until?: string };
    if (!b.business || !b.platform) { res.status(400).json({ error: "business en platform zijn verplicht" }); return; }
    if (b.perDay && !/^\d{4}-\d{2}-\d{2}$/.test(String(b.until))) { res.status(400).json({ error: "until (JJJJ-MM-DD) is verplicht" }); return; }
    res.json(await setPlatformCap(b.business, b.platform, b.perDay ? Math.max(1, Math.floor(Number(b.perDay))) : null, String(b.until ?? "")));
  });

  // 10 Dec: post an approved video again to one platform it is not on yet (e.g. Instagram after a Meta error).
  // Only videos Jarne approved, only platforms approved for them; DRY_RUN queues nothing.
  app.post("/api/videos/retry", requireAdmin, async (req, res) => {
    const b = req.body as { videoUrl?: string; platform?: string };
    try {
      const message = await retryPlatform(String(b.videoUrl ?? ""), String(b.platform ?? ""));
      await agentLogger("marketing").info(`Opnieuw plaatsen gevraagd: ${message}`);
      res.json({ message });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // Instagram + Facebook (one Meta app): open /auth/meta/start?token=ADMIN_TOKEN in a browser once.
  app.get("/auth/meta/start", requireAdmin, async (req, res) => {
    res.redirect(await meta.buildAuthUrl(String(req.query.business ?? "etsy-pod")));
  });

  // 5 Dec: the Facebook login link for one business's own Page (RoamGem: ?business=routify), to send to Jarne.
  app.get("/api/meta/connect", requireAdmin, async (req, res) => {
    if (!meta.isMetaConfigured()) { res.status(400).json({ error: "META_APP_ID en META_APP_SECRET ontbreken in Railway" }); return; }
    const business = String(req.query.business ?? "etsy-pod");
    res.json({ business, page: meta.pageNameFor(business), url: await meta.buildAuthUrl(business), connected: await meta.metaConnectionFor(business) ? true : false });
  });

  app.get("/auth/meta/callback", async (req, res) => {
    try {
      const c = await meta.handleCallback(String(req.query.code ?? ""), String(req.query.state ?? ""));
      const what = c.instagramUsername ? `Facebook-pagina ${c.pageName} en Instagram ${c.instagramUsername}` : `Facebook-pagina ${c.pageName} (geen Instagram gekoppeld)`;
      await agentLogger("marketing").info(`Meta gekoppeld: ${what}`);
      // Only the shop's own Page starts the shop's product posts.
      if (c.pageName === meta.pageNameFor("etsy-pod")) await enqueue("marketing", "meta_posts");
      // 10 Dec: approved Reels that failed on Instagram/Facebook for this business go out now that Meta allows it again.
      const retried = await retryFailedAfterReconnect(c.business);
      if (retried) await agentLogger("marketing").info(`${retried} goedgekeurde video('s) van ${c.pageName} opnieuw ingepland voor Instagram/Facebook na het koppelen`);
      res.send(`Connected: ${what}. You can close this tab.`);
    } catch (err) {
      res.status(400).send(`Instagram/Facebook connection failed: ${(err as Error).message}`);
    }
  });
}
