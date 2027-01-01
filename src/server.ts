import { musicDir, stockDir } from "./lib/stock.js";
import { clipsDir } from "./lib/clipSource.js";
import { timingSafeEqual } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { type NextFunction, type Request, type Response } from "express";
import { syncAgents } from "./agents/index.js";
import { handleCommand } from "./commands.js";
import { config } from "./config.js";
import { sendChat } from "./chat.js";
import { db, getSetting } from "./db.js";
import { loadCatalog } from "./lib/catalogSetup.js";
import { videosDir } from "./lib/videoPosts.js";
import { cardsDir } from "./lib/approvalCard.js";
import { loadEtsySetup } from "./lib/etsySetup.js";
import { loadPrintfulSetup } from "./lib/printfulSetup.js";
import { designsDir } from "./lib/design.js";
import { requeueInterrupted } from "./lib/tasks.js";
import { startCommandPolling } from "./lib/telegram.js";
import { labFromTelegram } from "./agents/ideaInbox.js";
import { urgent } from "./lib/notify.js";
import { ideaLabRoutes } from "./ideaLabRoutes.js";
import { apifyStoreRoutes } from "./apifyStoreRoutes.js";
import { datawinkelRoutes } from "./datawinkelRoutes.js";
import { learningRoutes } from "./learningRoutes.js";
import { marketingRoutes } from "./marketingRoutes.js";
import { overlegRoutes } from "./overlegRoutes.js";
import { ceoTalkRoutes } from "./ceoTalkRoutes.js";
import { archiveKnowledge } from "./lib/knowledge.js";
import { breinRoutes } from "./breinRoutes.js";
import { selfImproveRoutes } from "./selfImproveRoutes.js";
import { crashExplainerRoutes } from "./crashExplainerRoutes.js";
import { CRASH_HOSTS, crashHost } from "./crashHost.js";
import { bingAuthFile } from "./lib/bingConnect.js";
import { PLOTFLIGHT_HOSTS, plotflightHost, plotflightRoutes } from "./plotflightHost.js";
import { plotflightPhotoRoutes } from "./plotflightPhotoRoutes.js";
import { plotflightOutreachRoutes } from "./plotflightOutreachRoutes.js";
import { productFailureHost } from "./lib/productFailure.js";
import { productFailureRoutes } from "./productFailureRoutes.js";
import { startScheduler } from "./scheduler.js";
import { startCopyFeed } from "./agents/copytrade.js";
import { jsonBodies } from "./lib/rateLimit.js";
import { errorAnswer, securityHeaders } from "./lib/httpSafety.js";
import { routifyTokenOk as sameSecret } from "./lib/routifyEvents.js";
import { companyRoutes } from "./companyRoutes.js";
import { tradingRoutes } from "./tradingRoutes.js";
import { investRoutes } from "./investRoutes.js";
import { roboRoutes } from "./roboRoutes.js";
import { estateRoutes } from "./estateRoutes.js";
import { videoRoutes } from "./videoRoutes.js";
import { clipsRoutes } from "./clipsRoutes.js";
import { shopRoutes } from "./shopRoutes.js";

export const app = express();
app.disable("x-powered-by");
app.use(securityHeaders());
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
// Product failure exhibits (Jarne, 21 Dec): its short path, and the sitemap entry only while the page is switched on.
app.use(productFailureHost());
// Bing's proof of ownership for our own sites (28 Dec, lib/bingConnect.ts), before the hosts close everything else.
app.use(bingAuthFile([...CRASH_HOSTS, ...PLOTFLIGHT_HOSTS], (k) => getSetting<string>(k)));
app.use(crashHost());
// plotflight.com (Jarne, 24 Dec): only the PlotFlight site, its order route and the example videos on that host.
app.use(plotflightHost());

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

// The dashboard API, by part of the company (split out of this file on 16 Dec; same paths and admin check).
companyRoutes(app, requireAdmin);
tradingRoutes(app, requireAdmin);

// The idea lab (15 Dec): GET /api/idea-lab and its settings, guidance undo and built-idea business link.
ideaLabRoutes(app, requireAdmin);
// Datawinkel (Apify Store), Jarne 15 Dec: the Actors page API and the Actor zips for Apify Console.
apifyStoreRoutes(app, requireAdmin);
datawinkelRoutes(app, requireAdmin);
learningRoutes(app, requireAdmin);
marketingRoutes(app, requireAdmin);
overlegRoutes(app, requireAdmin);
// Praat met de CEO (Jarne, 22 Dec): his conversations with the CEO agent, its plans per agent, and Claude reading along.
ceoTalkRoutes(app, requireAdmin);
// The Verbeterlijst (Jarne, 17 Dec): what the Brain found about itself, ranked by revenue; the work blocks read it first.
selfImproveRoutes(app, requireAdmin);
// Tweede brein (Jarne, 29 Dec): his thoughts filed by themselves, questions answered from his own rules, all per business.
breinRoutes(app, requireAdmin);
// Crash Explainer (Jarne, 15 Dec): the public offer page /crash-explainer with its order form, and the dashboard API.
crashExplainerRoutes(app, requireAdmin);
// Before the site preview under /plotflight/: it holds the unsubscribe page /plotflight/u/<token> (25 Dec).
plotflightOutreachRoutes(app, requireAdmin);
plotflightRoutes(app, requireAdmin);
plotflightPhotoRoutes(app, requireAdmin);
// Product failure exhibits for product-liability defense counsel (Jarne, 21 Dec): 404 until its `page` setting is on.
productFailureRoutes(app, requireAdmin);
investRoutes(app, requireAdmin);
roboRoutes(app, requireAdmin);
estateRoutes(app, requireAdmin);
videoRoutes(app, requireAdmin);
clipsRoutes(app, requireAdmin);
// The stopped Etsy shop, eBay and Pinterest: OAuth links and hooks that must keep answering, and the shop's history.
shopRoutes(app, requireAdmin);

// Railway calls this when a deploy fails or the server crashes, so Jarne hears it in Telegram.
// The secret in the path (RAILWAY_HOOK_SECRET) keeps strangers from sending fake alerts.
app.post("/hooks/railway/:secret", async (req, res) => {
  const secret = process.env.RAILWAY_HOOK_SECRET ?? "";
  const given = String(req.params.secret);
  if (!sameSecret(given, secret)) {
    res.status(404).end();
    return;
  }
  const body = req.body as { type?: string; resource?: { service?: { name?: string } }; details?: { status?: string } };
  const what = String(body.type ?? "event").replace("Deployment.", "deploy ");
  await urgent(`🚨 Railway: ${what}${body.resource?.service?.name ? ` (${body.resource.service.name})` : ""}. Zeg het me in de chat, dan los ik het op.`, { kind: "site_down" });
  res.json({ ok: true });
});

app.use(errorAnswer(isAdmin));

async function main() {
  if (!config.adminToken) console.warn("ADMIN_TOKEN is not set: the /api routes will refuse every request.");
  await syncAgents();
  await archiveKnowledge();
  const cut = await requeueInterrupted();
  if (cut.requeued) console.log(`Requeued ${cut.requeued} task(s) cut off by the last restart`);
  if (cut.failed) console.log(`${cut.failed} task(s) that may run only once were cut off by the restart: marked failed, not run again`);
  // Printful store and print sizes, the Etsy shop settings and the product range, as found before: still needed to
  // handle an Etsy order while Jarne has the shop stopped (15 Dec, businesses.ts keepRunning). Looking them up anew was
  // a job of the shop agent, archived on 16 Dec with the rest of the shop (archive/README.md).
  await loadPrintfulSetup();
  await loadEtsySetup();
  await loadCatalog();
  const stopScheduler = startScheduler();
  const stopFeed = startCopyFeed();
  const stopPolling = startCommandPolling(handleCommand, async (caption, files) => (await sendChat("ceo", caption, { attachments: files })).reply.content,
    (route, download) => labFromTelegram(route, download));
  const server = app.listen(config.port, () => {
    console.log(`AI Agency Brain listening on :${config.port} (dryRun=${config.dryRun})`);
  });
  server.requestTimeout = 15 * 60_000; // 31 Dec: a long film (hundreds of MB) may take longer than Node's 5 minutes
  // Longer than the edge proxy's idle timeout (23 Dec, "Praat met de CEO" hapert): with Node's 5 s default the proxy
  // could reuse a connection Node had just closed, and the request (a question to the CEO) failed with a 502.
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;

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
