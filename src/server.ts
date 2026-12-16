import { todayFigures } from "./lib/today.js";
import { toEurCents } from "./lib/money.js";
import { loadEconomics } from "./lib/economics.js";
import { fetchMusic, fetchStock, musicDir, stockDir } from "./lib/stock.js";
import { clipsDir, fetchSource, fetchStream, videoSource, listDriveFolder } from "./lib/clipSource.js";
import { transcribe } from "./lib/transcribe.js";
import { type Campaign, appendPosted, loadCampaigns, loadPosted, markLive, markSubmitted, submitList, updateCampaigns, updatePosted } from "./lib/clipping.js";
import { listCampaigns } from "./lib/crScout.js";
import { timingSafeEqual } from "node:crypto";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import express, { type NextFunction, type Request, type Response } from "express";
import { collectBriefingData, formatBriefing } from "./agents/ceo.js";
import { agents, syncAgents } from "./agents/index.js";
import { handleCommand } from "./commands.js";
import { type Attachment, AttachmentError } from "./lib/attachments.js";
import { importEtsyStats } from "./lib/etsyStats.js";
import { loadPrintifyCatalog } from "./agents/printifyFlow.js";
import { isPrintifyConfigured } from "./integrations/printify.js";
import { config } from "./config.js";
import { buildClipsAuthUrl, clipsInstagram, clipsRedirectUri, finishClipsLink, probe } from "./integrations/instagramClips.js";
import { isPublishing, publishInstagramClip } from "./agents/clipping.js";
import { setPlanStatus } from "./brain.js";
import { ChatUnavailableError, chatHistory, sendChat } from "./chat.js";
import { buildBusinessDetail, buildDashboard } from "./dashboard.js";
import { depositPlan, loadBook, loadRadar, saveBook } from "./agents/invest.js";
import { loadBacktest, loadSnapshots } from "./agents/investCrypto.js";
import { signalCheck, watchlist } from "./lib/cryptoReport.js";
import { loadAiVisibility } from "./agents/aiVisibility.js";
import { finishLink, linkedChannels, postClip, publishClip, refreshOnline, remasterLibraryFile, replaceLibraryFile, requestUpload, startLink, youtubeProjects } from "./agents/youtubeUpload.js";
import { db, getSetting, setSetting, updateSetting } from "./db.js";
import { coinbasePortfolio } from "./integrations/coinbase.js";
import { gamesOverview } from "./lib/games.js";
import { DOCS, docPath } from "./lib/docsPage.js";
import { addEntry, buildCalendar, dayOf, type CalendarEntry } from "./lib/calendar.js";
import { STATS_KEY } from "./lib/youtubeStats.js";
import { SOCIAL_KEY } from "./lib/socialStats.js";
import { LAUNCH, LAUNCH_KEY, type LaunchStatus } from "./routifyLaunch.js";
import { routifyEventMessage, routifyTokenOk } from "./lib/routifyEvents.js";
import * as etsy from "./integrations/etsy.js";
import * as ebay from "./integrations/ebay.js";
import * as meta from "./integrations/meta.js";
import * as pinterest from "./integrations/pinterest.js";
import { decide, decideAll } from "./lib/approvals.js";
import { getCatalog, loadCatalog } from "./lib/catalogSetup.js";
import { addCampaign } from "./lib/marketing.js";
import { dailyCapCents, generateImages, spentTodayCents, startVideo, videoStatus, type ImageRequest, type VideoRequest } from "./lib/imagine.js";
import { approvedVideos, dropVideo, keepVideo, markPosted, saveCaptions, saveThumb, setUploadKit, videoLibrary, requestVideoPost, saveVideo, videosDir } from "./lib/videoPosts.js";
import { platformPauses, retryFailedAfterReconnect, retryPlatform, setPlatformCap, setPlatformPause } from "./lib/socialVideo.js";
import { AUTONOMY_ROWS, autonomy, setAutonomy } from "./lib/autonomy.js";
import { autopostLog, videoStatuses } from "./lib/autopost.js";
import { cardsDir } from "./lib/approvalCard.js";
import { resendPending } from "./lib/approvals.js";
import { businessById, isActiveBusiness } from "./businesses.js";
import { loadEtsySetup } from "./lib/etsySetup.js";
import { agentLogger } from "./lib/logger.js";
import { loadPrintfulSetup } from "./lib/printfulSetup.js";
import { hasPrintfulToken } from "./integrations/printful.js";
import { designsDir } from "./lib/design.js";
import { enqueue, enqueueOnce, requeueInterrupted } from "./lib/tasks.js";
import { startCommandPolling } from "./lib/telegram.js";
import { savePolicy, telegramOverview, toDigest, urgent } from "./lib/notify.js";
import { createPitch, parsePitch } from "./lib/pitches.js";
import { ideaLabRoutes } from "./ideaLabRoutes.js";
import { apifyStoreRoutes } from "./apifyStoreRoutes.js";
import { datawinkelRoutes } from "./datawinkelRoutes.js";
import { learningRoutes } from "./learningRoutes.js";
import { marketingRoutes } from "./marketingRoutes.js";
import { crashExplainerRoutes } from "./crashExplainerRoutes.js";
import { crashHost } from "./crashHost.js";
import { startScheduler } from "./scheduler.js";
import { copyTradeReport, listReports, startCopyFeed } from "./agents/copytrade.js";
import { learnerReport } from "./agents/learnerView.js";
import { learnerSim } from "./agents/learnerSim.js";
import { swingReport } from "./agents/swingView.js";
import { loadGrokSettings, saveGrokSettings, scheduleText } from "./integrations/grokX.js";
import { jsonBodies } from "./lib/rateLimit.js";
import { paperView } from "./agents/paperPortfolio.js";
import { parseSimParams } from "./lib/learnerSim.js";

export const app = express();
function isAdmin(req: Request): boolean {
  // ?token= only for the OAuth start pages opened in a browser; everywhere else it would end up in history and logs.
  const fromUrl = req.path.startsWith("/auth/") ? String(req.query.token ?? "") : "";
  const given = Buffer.from(req.header("authorization")?.replace(/^Bearer /, "") ?? fromUrl);
  const expected = Buffer.from(config.adminToken);
  // Byte lengths: timingSafeEqual throws on buffers of different size.
  return expected.length > 0 && given.length === expected.length && timingSafeEqual(given, expected);
}

// 30 MB (a screenshot or a PDF sent to an agent in chat, an Etsy export) only for the logged-in admin on those two
// routes; 1 MB for everything else, so nobody can make the server parse megabytes without logging in.
app.use(jsonBodies({ big: [/^\/api\/agents\/[^/]+\/chat$/, /^\/api\/marketing\/etsy-stats$/], isAdmin }));

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const ok = isAdmin(req);
  if (!ok) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }
  next();
}

// crashexplainer.com (15 Dec): only the Crash Explainer pages on that host, never the dashboard or the API.
app.use(crashHost());

app.get("/health", async (_req, res) => {
  await db.$queryRaw`SELECT 1`;
  res.json({ ok: true, dryRun: config.dryRun });
});

// Design files must be publicly reachable: Printful downloads them to print.
app.use("/files/designs", express.static(designsDir(), { index: false }));
// Finished videos: Telegram plays them from here before Jarne approves them (30 Nov).
app.use("/files/videos", express.static(videosDir(), { index: false }));
// Picture cards of approvals (30 Nov): every approval is visible on Telegram.
app.use("/files/cards", express.static(cardsDir(), { index: false }));
// Free stock clips (Pixabay) for the video kits (5 Dec).
app.use("/files/stock", express.static(stockDir(), { index: false }));
// Clipping (6 Dec): campaign footage and the speech model, fetched only from Drive, Dropbox or Hugging Face; admin only.
app.use("/files/clips", requireAdmin, express.static(clipsDir(), { index: false }));
app.use("/files/music", express.static(musicDir(), { index: false }));

// The dashboard page itself holds no data; it asks for the admin token and calls /api/dashboard.
const dashboardDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "dashboard");
app.get("/", (_req, res) => res.redirect("/dashboard/"));
// Browser games (Jarne, 10 Dec): every game playable and its CrazyGames kit downloadable from the dashboard.
const gamesDir = path.resolve("productions/games");
app.use("/games", express.static(gamesDir, { index: false, dotfiles: "deny" }));
app.use("/dashboard", express.static(dashboardDir));

app.get("/api/dashboard", requireAdmin, async (_req, res) => {
  res.json(await buildDashboard());
});
// Vandaag (Jarne, 16 Dec): the few money signals the start page needs beyond /api/dashboard (read-only counts).
app.get("/api/today", requireAdmin, async (_req, res) => {
  res.json(await todayFigures());
});

app.get("/api/copytrade", requireAdmin, async (_req, res) => {
  res.json(await copyTradeReport());
});

// The learning trader (Jarne, 12 Dec): scoreboard, readiness, lessons, post-mortems, scored signals and activity.
app.get("/api/learner", requireAdmin, async (_req, res) => {
  res.json(await learnerReport());
});

// "Wat als je had ingezet?" (Jarne, 12 Dec): a stake per trade over 7/30/90 days, the trader's out-of-sample picks
// against copying everything and plain BTC.
app.get("/api/learner/sim", requireAdmin, async (req, res) => {
  const p = parseSimParams({ stake: req.query.stake, days: req.query.days });
  if (!p.ok) {
    res.status(400).json({ error: p.error });
    return;
  }
  res.json(await learnerSim({ stake: p.stake, days: p.days }));
});

// The paper portfolio of €100 (Jarne, 12 Dec): value, against BTC, the curve, open positions, every trade and the exits.
app.get("/api/learner/paper", requireAdmin, async (_req, res) => {
  res.json(await paperView());
});

// The swing test on paper (Jarne, 15 Dec): next to the learner and BTC from the same start, positions with their exit plan.
app.get("/api/swing", requireAdmin, async (_req, res) => {
  res.json(await swingReport());
});

// Grok's cap and questions per day (Jarne, 12 Dec): one setting, read at run time. Only this admin request changes it;
// the Brain never raises its own cap.
app.get("/api/learner/grok", requireAdmin, async (_req, res) => {
  const settings = await loadGrokSettings();
  res.json({ settings, text: scheduleText(settings) });
});
app.post("/api/learner/grok", requireAdmin, async (req, res) => {
  const b = (req.body ?? {}) as { capCents?: unknown; marketPerDay?: unknown; researchPerDay?: unknown };
  try {
    const settings = await saveGrokSettings({ capCents: b.capCents, marketPerDay: b.marketPerDay, researchPerDay: b.researchPerDay });
    await agentLogger("learner").info(`Grok-instelling gewijzigd door de beheerder: ${scheduleText(settings)}`);
    res.json({ settings, text: scheduleText(settings) });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

app.get("/api/copytrade/reports", requireAdmin, async (_req, res) => {
  res.json(await listReports());
});

app.get("/api/copytrade/reports/:id", requireAdmin, async (req, res) => {
  const r = await db.copyReport.findUnique({ where: { id: String(req.params.id) } });
  if (!r) {
    res.status(404).json({ error: "No such report" });
    return;
  }
  res.json(r);
});

app.get("/api/businesses/:id", requireAdmin, async (req, res) => {
  const detail = await buildBusinessDetail(String(req.params.id));
  if (!detail) {
    res.status(404).json({ error: "No such business" });
    return;
  }
  res.json(detail);
});

// Chat with an agent. A reply can take up to a minute when the agent uses tools.
app.get("/api/agents/:id/chat", requireAdmin, async (req, res) => {
  const { id } = req.params as { id: string };
  if (!agents.has(id)) {
    res.status(404).json({ error: "No such agent" });
    return;
  }
  res.json(await chatHistory(id));
});

app.post("/api/agents/:id/chat", requireAdmin, async (req, res) => {
  const { id } = req.params as { id: string };
  const text = String((req.body as { message?: string }).message ?? "").trim();
  const voice = (req.body as { voice?: boolean }).voice === true;
  const attachments = Array.isArray((req.body as { attachments?: unknown }).attachments) ? ((req.body as { attachments: Attachment[] }).attachments) : [];
  if (!agents.has(id)) {
    res.status(404).json({ error: "No such agent" });
    return;
  }
  if (!text && !attachments.length) {
    res.status(400).json({ error: "Type a message first" });
    return;
  }
  try {
    res.json(await sendChat(id, text, { voice, attachments }));
  } catch (err) {
    if (err instanceof AttachmentError) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (err instanceof ChatUnavailableError) {
      res.status(503).json({ error: err.message });
      return;
    }
    throw err;
  }
});

// Jarne ticks off his own steps in the build plan.
// Routify's launch list: Jarne ticks a step (steps Routify reports on tick themselves).
app.post("/api/routify/launch/:id", requireAdmin, async (req, res) => {
  const status = String((req.body as { status?: string }).status ?? "");
  const item = LAUNCH.find((i) => i.id === req.params.id);
  if (!item || !["done", "doing", "waiting", "todo"].includes(status)) {
    res.status(400).json({ error: "Onbekende stap of status" });
    return;
  }
  const ticks = (await getSetting<Record<string, LaunchStatus>>(LAUNCH_KEY)) ?? {};
  ticks[item.id] = status as LaunchStatus;
  await setSetting(LAUNCH_KEY, ticks);
  res.json({ message: status === "done" ? `Afgevinkt: ${item.title}` : `Bijgewerkt: ${item.title}` });
});

// The idea lab (15 Dec): GET /api/idea-lab and its settings, guidance undo and built-idea business link.
ideaLabRoutes(app, requireAdmin);
// Datawinkel (Apify Store), Jarne 15 Dec: the Actors page API and the Actor zips for Apify Console.
apifyStoreRoutes(app, requireAdmin);
datawinkelRoutes(app, requireAdmin);
learningRoutes(app, requireAdmin);
marketingRoutes(app, requireAdmin);
// Crash Explainer (Jarne, 15 Dec): the public offer page /crash-explainer with its order form, and the dashboard API.
crashExplainerRoutes(app, requireAdmin);

// A written pitch (Jarne, 14 Dec): stored as an idea (origin "pitch") and queued for Telegram like Scout's ideas.
app.post("/api/ideas", requireAdmin, async (req, res) => {
  let pitch;
  try {
    pitch = parsePitch(req.body);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
    return;
  }
  const idea = await createPitch(pitch);
  res.json({ id: idea.id, message: `In de wachtrij voor Telegram: ${idea.title}` });
});

app.post("/api/ideas/:id/:vote", requireAdmin, async (req, res) => {
  const { id, vote } = req.params as { id: string; vote: string };
  if (!["build", "later", "no", "done", "new"].includes(vote)) {
    res.status(400).json({ error: "stem moet build, later, no, done of new zijn" });
    return;
  }
  const feedback = String((req.body as { feedback?: string }).feedback ?? "").trim().slice(0, 300);
  const idea = await db.idea.findUnique({ where: { id } });
  if (!idea) {
    res.status(404).json({ error: "Idee niet gevonden" });
    return;
  }
  await db.idea.update({
    where: { id },
    data: { status: vote, decidedAt: vote === "new" ? null : new Date(), ...(feedback ? { feedback } : {}) },
  });
  res.json({ message: `Bijgewerkt: ${idea.title}` });
});

// Jarne uploads Etsy Stats / Etsy Ads exports (CSV, Excel, screenshots, PDF) and/or a note.
// Routify reports tester feedback and server errors here (signed with the stats token); Jarne gets them on Telegram.
app.post("/api/routify/event", async (req, res) => {
  if (!routifyTokenOk(req.headers["x-stats-token"], config.routify.statsToken)) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }
  const text = routifyEventMessage((req.body ?? {}) as Record<string, unknown>);
  if (!text) {
    res.status(400).json({ error: "kind must be feedback or error, with a message" });
    return;
  }
  // 12 Dec: feedback and errors are a line in the next digest (not urgent unless the site is down: Railway's hook says so).
  await toDigest("roamgem", `${text.split("\n")[0]}: ${text.split("\n")[1]?.slice(0, 60) ?? ""}`, { kind: "routify_event" });
  await agentLogger("routify").info(text.slice(0, 500));
  res.json({ ok: true });
});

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

// Costs vs. revenue per business per ISO week (Prague) with the verdict over the last 4 complete weeks (dashboard "Kosten vs. opbrengst").
app.get("/api/economics/weekly", requireAdmin, async (req, res) => {
  const weeks = Math.min(52, Math.max(1, Number(req.query.weeks) || 8));
  res.json(await loadEconomics(new Date(), weeks));
});

// What the API money goes to: per purpose (task), per agent and per model, over the last N days.
app.get("/api/costs/breakdown", requireAdmin, async (req, res) => {
  const days = Math.min(30, Math.max(1, Number(req.query.days) || 3));
  const rows = await db.cost.findMany({
    where: { category: { in: ["claude_api", "grok_api"] }, occurredAt: { gte: new Date(Date.now() - days * 86_400_000) } },
    select: { agentId: true, note: true, amountCents: true, currency: true, data: true, occurredAt: true },
  });
  const sum = new Map<string, { cents: number; calls: number; input: number; output: number }>();
  for (const r of rows) {
    const d = (r.data ?? {}) as { model?: string; usage?: { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number } };
    const key = `${r.agentId} | ${r.note ?? "?"} | ${d.model ?? "grok"}`;
    const e = sum.get(key) ?? { cents: 0, calls: 0, input: 0, output: 0 };
    e.cents += toEurCents(r.amountCents, r.currency);
    e.calls++;
    e.input += d.usage?.input_tokens ?? 0;
    e.output += d.usage?.output_tokens ?? 0;
    sum.set(key, e);
  }
  const total = [...sum.values()].reduce((n, e) => n + e.cents, 0);
  res.json({
    days,
    totalEur: +(total / 100).toFixed(2),
    rows: [...sum.entries()].map(([k, e]) => ({ key: k, eur: +(e.cents / 100).toFixed(2), calls: e.calls, avgIn: Math.round(e.input / e.calls), avgOut: Math.round(e.output / e.calls) })).sort((a, b) => b.eur - a.eur),
  });
});

app.post("/api/plan/:id", requireAdmin, async (req, res) => {
  const status = String((req.body as { status?: string }).status ?? "");
  if (!["done", "doing", "todo"].includes(status)) {
    res.status(400).json({ error: "status moet done, doing of todo zijn" });
    return;
  }
  try {
    const item = await setPlanStatus(String(req.params.id), status as "done" | "doing" | "todo");
    res.json({ message: status === "done" ? `Afgevinkt: ${item.title}` : `Bijgewerkt: ${item.title}`, item });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// A seasonal campaign started by hand (the marketing agent starts its own through plays).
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
// Sends the open approvals that only had text again, each with its picture card (30 Nov).
app.post("/api/approvals/resend", requireAdmin, async (req, res) => {
  const ids = (req.body as { ids?: unknown } | undefined)?.ids;
  res.json({ resent: await resendPending(Array.isArray(ids) ? ids.map(String) : undefined) });
});
app.post("/api/videos/upload", requireAdmin, express.raw({ type: "video/mp4", limit: "46mb" }), async (req, res) => {
  try {
    res.json(await saveVideo(req.body as Buffer));
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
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
app.post("/api/stock/videos", requireAdmin, async (req, res) => {
  const b = req.body as { query?: string; count?: number };
  if (!b.query) { res.status(400).json({ error: "query ontbreekt" }); return; }
  try {
    res.json(await fetchStock(String(b.query), Number(b.count ?? 5)));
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
// YouTube statistics per channel and per video (6 Dec): fetched every 6 hours; "refresh" fetches them now.
app.get("/api/youtube/stats", requireAdmin, async (_req, res) => {
  res.json({ ...((await getSetting<object>(STATS_KEY)) ?? { at: null, channels: [] }), social: (await getSetting(SOCIAL_KEY)) ?? { at: null, pages: [] } });
});
app.post("/api/youtube/stats/refresh", requireAdmin, async (_req, res) => {
  await enqueue("marketing", "youtube_stats", {}, { maxAttempts: 1 });
  await enqueue("marketing", "social_stats", {}, { maxAttempts: 1 });
  res.json({ message: "Ik haal de cijfers nu op; over een minuutje staan ze er." });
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
  const b = req.body as { videoUrl?: string; thumbUrl?: string; ytTitle?: string; ytDescription?: string; ytTags?: string; captionsUrl?: string; note?: string };
  try {
    res.json({ updated: await setUploadKit(String(b.videoUrl ?? ""), b) });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});
// AI visibility (2 Dec): does ChatGPT, Perplexity or Claude name the businesses, and which sites do they lean on.
app.get("/api/aivis", requireAdmin, async (_req, res) => {
  res.json(await loadAiVisibility());
});
// The investment radar (Jarne, 1 Dec): the weekly picks, his plan and holdings, and how to split a deposit.
app.get("/api/invest", requireAdmin, async (_req, res) => {
  res.json({ radar: await loadRadar(), book: await loadBook() });
});
// Run the weekly radar scan now (6 Dec: after the caveat checks were added).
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
app.post("/api/invest/scan", requireAdmin, async (_req, res) => {
  await enqueue("invest", "radar_scan", {}, { maxAttempts: 1 });
  res.json({ message: "De radar scant nu opnieuw; over ongeveer een kwartier staat het resultaat op Telegram en in Beleggen." });
});
app.post("/api/invest/holdings", requireAdmin, async (req, res) => {
  const b = req.body as { ticker?: string; name?: string; valueEur?: number; core?: boolean };
  const ticker = String(b.ticker ?? "").trim().toUpperCase().slice(0, 20);
  const valueEur = Number(b.valueEur);
  if (!ticker || !Number.isFinite(valueEur) || valueEur < 0) { res.status(400).json({ error: "ticker en bedrag (€) zijn verplicht" }); return; }
  const book = await loadBook();
  book.holdings = [...book.holdings.filter((h) => h.ticker !== ticker), { ticker, name: String(b.name ?? "").slice(0, 80) || undefined, valueEur: Math.round(valueEur), core: Boolean(b.core) }];
  await saveBook(book);
  res.json(book);
});
app.delete("/api/invest/holdings", requireAdmin, async (req, res) => {
  const ticker = String((req.body as { ticker?: string } | undefined)?.ticker ?? req.query.ticker ?? "").toUpperCase();
  const book = await loadBook();
  book.holdings = book.holdings.filter((h) => h.ticker !== ticker);
  await saveBook(book);
  res.json(book);
});
app.post("/api/invest/deposit", requireAdmin, async (req, res) => {
  const amount = Number((req.body as { amount?: number }).amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) { res.status(400).json({ error: "een bedrag in euro" }); return; }
  res.json(await depositPlan(amount));
});
// The video library (30 Nov): every video made, kept without approval, ready for when posting starts.
// The calendar (Jarne, 9 Dec): ?from=YYYY-MM-DD&to=YYYY-MM-DD (default: this month). Claude and the nightly jobs add entries.
// Jarne's crypto on Coinbase (read-only key): holdings in euro for the investment page.
app.get("/api/invest/coinbase", requireAdmin, async (_req, res) => {
  const { keyName, privateKey } = config.coinbase;
  if (!keyName || !privateKey) { res.json({ linked: false }); return; }
  try {
    res.json({ linked: true, ...(await coinbasePortfolio(keyName, privateKey)) });
  } catch (err) {
    res.json({ linked: true, error: (err as Error).message });
  }
});
app.get("/api/docs", requireAdmin, (_req, res) => { res.json(DOCS.map(({ id, title }) => ({ id, title }))); });
app.get("/api/docs/:id", requireAdmin, async (req, res) => {
  const file = docPath(path.resolve("."), String(req.params.id));
  if (!file) { res.status(404).json({ error: "onbekend document" }); return; }
  try { res.json({ text: await readFile(file, "utf8") }); } catch { res.status(404).json({ error: "niet gevonden" }); }
});
app.get("/api/games", requireAdmin, async (_req, res) => {
  try {
    res.json(await gamesOverview(gamesDir));
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});
// Crypto (Jarne, 9 Dec): the latest scores, the last 60 daily snapshots, the watchlist and the weekly backtest.
app.get("/api/invest/crypto", requireAdmin, async (_req, res) => {
  const history = await loadSnapshots(60);
  res.json({
    latest: history.at(-1) ?? null,
    history: history.map((s) => ({ day: s.day, top5: s.top5, portfolioEur: s.portfolio?.totalEur ?? null, scores: Object.fromEntries(s.coins.map((c) => [c.product, c.score])) })),
    watchlist: watchlist(history, 1),
    signalCheck: signalCheck(history, 7),
    backtest: await loadBacktest(),
  });
});
// Update the crypto numbers now (the first run fetches about 4 years of daily prices), then the backtest.
app.post("/api/invest/crypto/run", requireAdmin, async (_req, res) => {
  await enqueue("invest", "crypto_daily", {}, { maxAttempts: 1 });
  await enqueue("invest", "crypto_backtest", {}, { maxAttempts: 1, runAfter: new Date(Date.now() + 60_000) });
  res.json({ message: "De crypto-cijfers worden nu bijgewerkt (de eerste keer 4 jaar terug, een paar minuten); het bericht komt op Telegram en hier. De backtest volgt erna." });
});
// The daily crypto research (Jarne, 10 Dec): Claude reads the numbers and the news each morning and writes why coins
// move and what that means for buying; kept 60 days, shown on Beleggen and sent on Telegram.
app.get("/api/invest/crypto/notes", requireAdmin, async (_req, res) => {
  res.json((await getSetting<{ day: string; text: string; at: string }[]>("crypto.notes")) ?? []);
});
app.post("/api/invest/crypto/notes", requireAdmin, async (req, res) => {
  const text = String((req.body as { text?: string })?.text ?? "").trim().slice(0, 6000);
  if (!text) { res.status(400).json({ error: "text is verplicht" }); return; }
  const day = dayOf(new Date());
  const list = ((await getSetting<{ day: string; text: string; at: string }[]>("crypto.notes")) ?? []).filter((n) => n.day !== day);
  await setSetting("crypto.notes", [{ day, text, at: new Date().toISOString() }, ...list].slice(0, 60));
  // 12 Dec: one line in the morning digest; the full note is on Beleggen.
  if ((req.body as { notify?: boolean })?.notify !== false) await toDigest("beleggen", `Crypto-notitie: ${text.split("\n").find((l) => /€/.test(l))?.replace(/^\W+/, "").slice(0, 70) ?? "nieuw"} → Beleggen`, { kind: "crypto_note", key: "crypto-note" });
  res.json({ ok: true, day });
});
app.get("/api/calendar", requireAdmin, async (req, res) => {
  const today = dayOf(new Date());
  const from = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.from)) ? String(req.query.from) : `${today.slice(0, 8)}01`;
  const to = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.to)) ? String(req.query.to) : today;
  if (to < from || Date.parse(to) - Date.parse(from) > 62 * 86_400_000) { res.status(400).json({ error: "hoogstens 62 dagen" }); return; }
  const entries = (await getSetting<CalendarEntry[]>("calendar.entries")) ?? [];
  const sales = await db.sale.findMany({ where: { occurredAt: { gte: new Date(Date.parse(from) - 86_400_000), lte: new Date(Date.parse(to) + 2 * 86_400_000) } }, select: { agentId: true, amountCents: true, occurredAt: true } });
  const businessOf = (agentId: string) => agents.get(agentId)?.businessId ?? "company";
  res.json({ from, to, days: buildCalendar({ entries, videos: await videoLibrary(), sales: sales.map((s) => ({ business: businessOf(s.agentId), amountCents: s.amountCents, occurredAt: s.occurredAt })), from, to }) });
});
app.post("/api/calendar", requireAdmin, async (req, res) => {
  try {
    const list = await updateSetting<CalendarEntry[]>("calendar.entries", (cur) => addEntry(cur ?? [], req.body as Omit<CalendarEntry, "id">));
    res.json(list[list.length - 1]);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});
app.delete("/api/calendar/:id", requireAdmin, async (req, res) => {
  await updateSetting<CalendarEntry[]>("calendar.entries", (cur) => (cur ?? []).filter((e) => e.id !== req.params.id));
  res.json({ ok: true });
});
// Zelf plaatsen (Jarne, 12 Dec): per business and platform, may a checked video go online without his Approve.
// Jarne's Telegram (12 Dec): what went out today, what waits for a digest, and the settings (quiet hours, cap, digest times).
app.get("/api/telegram", requireAdmin, async (_req, res) => { res.json(await telegramOverview()); });
app.post("/api/telegram", requireAdmin, async (req, res) => {
  try { res.json({ policy: await savePolicy((req.body ?? {}) as Record<string, unknown>) }); } catch (err) { res.status(400).json({ error: (err as Error).message }); }
});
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
  res.json({ removed: await dropVideo(url) });
});
app.get("/api/videos/approved", requireAdmin, async (_req, res) => {
  res.json(await approvedVideos());
});
// 10 Dec: post an approved video again to one platform it is not on yet (e.g. Instagram after a Meta error).
// Only videos Jarne approved, only platforms approved for them; DRY_RUN queues nothing.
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

app.post("/api/marketing/campaigns", requireAdmin, async (req, res) => {
  const b = req.body as { businessId?: string; name?: string; direction?: string; from?: string; until?: string };
  if (!b.businessId || !businessById(b.businessId) || !b.name || !b.direction || !b.from || !b.until) {
    res.status(400).json({ error: "businessId, name, direction, from en until zijn verplicht" });
    return;
  }
  try {
    const c = await addCampaign({ businessId: b.businessId, name: b.name.slice(0, 80), direction: b.direction.slice(0, 1500), from: b.from, until: b.until });
    await agentLogger("marketing").info(`Campagne gestart: ${c.name} (${c.from} t/m ${c.until})`, c);
    res.json({ message: `Campagne gestart: ${c.name}`, campaign: c });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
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

// Jarne's marketing to-dos: "done" starts the clock (judged at a later review), "skip" drops it.
app.post("/api/marketing/plays/:id", requireAdmin, async (req, res) => {
  const action = String((req.body as { action?: string }).action ?? "");
  const play = await db.marketingPlay.findUnique({ where: { id: String(req.params.id) } });
  if (!play || play.status !== "todo" || !["done", "skip"].includes(action)) {
    res.status(400).json({ error: "Deze actie kan niet (meer) worden aangepast" });
    return;
  }
  await db.marketingPlay.update({
    where: { id: play.id },
    data: action === "done" ? { status: "running", startedAt: new Date() } : { status: "skipped", note: "Overgeslagen door Jarne" },
  });
  res.json({ message: action === "done" ? `Gedaan: ${play.title}. Wordt bij een volgende review beoordeeld.` : `Overgeslagen: ${play.title}` });
});

// Failed task actions. Retry starts it fresh; dismiss hides it from problems.
app.post("/api/tasks/:id/:action", requireAdmin, async (req, res) => {
  const { id, action } = req.params as { id: string; action: string };
  const task = await db.task.findUnique({ where: { id } });
  if (!task) {
    res.status(404).json({ error: "No such task" });
    return;
  }
  if (!["failed", "escalated", "pending"].includes(task.status)) {
    res.status(409).json({ error: `Task is ${task.status}` });
    return;
  }
  if (action === "retry") {
    await db.task.update({
      where: { id },
      data: { status: "pending", attempts: 0, runAfter: new Date(), finishedAt: null },
    });
    res.json({ message: `Queued ${task.agentId}:${task.type} to run again` });
  } else if (action === "dismiss") {
    await db.task.update({ where: { id }, data: { status: "dismissed", finishedAt: new Date() } });
    res.json({ message: "Dismissed" });
  } else {
    res.status(400).json({ error: "action must be retry or dismiss" });
  }
});

app.post(["/api/agents/:id/pause", "/api/agents/:id/resume"], requireAdmin, async (req, res) => {
  const { id } = req.params as { id: string };
  const action = req.path.endsWith("/resume") ? "resume" : "pause";
  if (!agents.has(id)) {
    res.status(404).json({ error: "No such agent" });
    return;
  }
  await db.agent.update({ where: { id }, data: { enabled: action === "resume" } });
  res.json({ message: `${id} ${action === "resume" ? "resumed" : "paused"}` });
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

app.get("/api/status", requireAdmin, async (_req, res) => {
  res.json(await collectBriefingData());
});

app.get("/api/briefing/preview", requireAdmin, async (_req, res) => {
  res.type("text/plain").send(formatBriefing(await collectBriefingData()));
});

app.get("/api/approvals", requireAdmin, async (_req, res) => {
  res.json(await db.approval.findMany({ where: { status: "pending" }, orderBy: { createdAt: "asc" } }));
});

// All pending "publish listings" decisions at once.
app.post("/api/approvals-all/etsy_publish", requireAdmin, async (_req, res) => {
  res.json({ message: await decideAll("etsy_publish") });
});

app.post("/api/approvals/:id/:decision", requireAdmin, async (req, res) => {
  const { id, decision } = req.params as { id: string; decision: string };
  if (decision !== "approve" && decision !== "reject") {
    res.status(400).json({ error: "decision must be approve or reject" });
    return;
  }
  res.json({ message: await decide(id, decision === "approve") });
});

app.post("/api/agents/:id/tasks", requireAdmin, async (req, res) => {
  const { id } = req.params as { id: string };
  const { type, payload } = req.body as { type?: string; payload?: Record<string, unknown> };
  if (!type || !agents.get(id)?.handlers[type]) {
    res.status(400).json({ error: `Unknown task ${id}:${type}` });
    return;
  }
  const task = await enqueue(id, type, payload ?? {});
  res.status(201).json({ message: `Queued ${id}:${type}; it starts within 15 seconds`, task });
});

app.get("/api/logs", requireAdmin, async (req, res) => {
  res.json(
    await db.log.findMany({
      where: req.query.agent ? { agentId: String(req.query.agent) } : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  );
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

// Railway calls this when a deploy fails or the server crashes, so Jarne hears it in Telegram.
// The secret in the path (RAILWAY_HOOK_SECRET) keeps strangers from sending fake alerts.
app.post("/hooks/railway/:secret", async (req, res) => {
  const secret = process.env.RAILWAY_HOOK_SECRET ?? "";
  const given = String(req.params.secret);
  if (!secret || given.length !== secret.length || !timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    res.status(404).end();
    return;
  }
  const body = req.body as { type?: string; resource?: { service?: { name?: string } }; details?: { status?: string } };
  const what = String(body.type ?? "event").replace("Deployment.", "deploy ");
  await urgent(`🚨 Railway: ${what}${body.resource?.service?.name ? ` (${body.resource.service.name})` : ""}. Zeg het me in de chat, dan los ik het op.`, { kind: "site_down" });
  res.json({ ok: true });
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

app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  // A request the parser refused (too large, broken JSON) is the sender's mistake: 4xx, and no error in the log.
  if (err.status && err.status >= 400 && err.status < 500) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  console.error("[http]", err);
  res.status(500).json({ error: err.message });
});

async function main() {
  if (!config.adminToken) console.warn("ADMIN_TOKEN is not set: the /api routes will refuse every request.");
  await syncAgents();
  const cut = await requeueInterrupted();
  if (cut.requeued) console.log(`Requeued ${cut.requeued} task(s) cut off by the last restart`);
  if (cut.failed) console.log(`${cut.failed} task(s) that may run only once were cut off by the restart: marked failed, not run again`);
  // Printful product and print size: loaded if found before (also needed to handle an Etsy order), otherwise looked up
  // in the background; not while Jarne has the Etsy shop stopped (15 Dec, businesses.ts).
  const shopOn = isActiveBusiness("etsy-pod");
  if (!(await loadPrintfulSetup()) && hasPrintfulToken() && shopOn) await enqueueOnce("etsy-pod", "printful_setup");
  if (!(await loadEtsySetup()) && (await etsy.isEtsyConnected()) && shopOn) await enqueueOnce("etsy-pod", "etsy_setup");
  // Product range (mugs, shirts, totes …): loaded if found before, otherwise looked up once both shops are known.
  if (!(await loadCatalog()) && hasPrintfulToken() && (await etsy.isEtsyConnected()) && shopOn) await enqueueOnce("etsy-pod", "catalog_setup");
  if (!(await loadPrintifyCatalog()).length && isPrintifyConfigured() && shopOn) await enqueueOnce("etsy-pod", "printify_setup");
  const stopScheduler = startScheduler();
  const stopFeed = startCopyFeed();
  const stopPolling = startCommandPolling(handleCommand, async (caption, files) => (await sendChat("ceo", caption, { attachments: files })).reply.content);
  const server = app.listen(config.port, () => {
    console.log(`AI Agency Brain listening on :${config.port} (dryRun=${config.dryRun})`);
  });

  // Clean exit on a deploy or restart: stop taking work, close connections, exit 0. Open
  // keep-alive connections would hold server.close() open, so they are closed too, and a
  // fallback exits after 8 s (Railway kills the container after 10 s, which reads as a crash).
  const shutdown = () => {
    console.log("Shutting down");
    stopScheduler();
    stopPolling();
    stopFeed();
    setTimeout(() => process.exit(0), 8000).unref();
    server.close(() => void db.$disconnect().finally(() => process.exit(0)));
    server.closeAllConnections();
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

// Tests import the app without starting cron, the worker or Telegram polling (review, 16 Dec: test/api-auth.test.ts).
if (!process.env.VITEST) void main();
