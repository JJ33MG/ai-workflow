// The company's own dashboard API (split out of server.ts, 16 Dec): the overview, a business, the agents (chat, tasks,
// pause), approvals, logs, Jarne's plan and ideas, money, the calendar, Telegram, docs, games, and RoamGem's launch list
// and events.
import { customersView } from "./customers.js";
import { todayFigures } from "./lib/today.js";
import type { Express, NextFunction, Request, Response } from "express";
import { toEurCents } from "./lib/money.js";
import { loadEconomics } from "./lib/economics.js";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { collectBriefingData, formatBriefing } from "./agents/ceo.js";
import { agents } from "./agents/index.js";
import { type Attachment, AttachmentError } from "./lib/attachments.js";
import { config } from "./config.js";
import { setPlanStatus } from "./brain.js";
import { ChatUnavailableError, chatHistory, sendChat } from "./chat.js";
import { buildBusinessDetail, buildDashboard } from "./dashboard.js";
import { db, getSetting, setSetting, updateSetting } from "./db.js";
import { realAdsDeps } from "./agents/roamgemAds.js";
import { searchAdLibrary } from "./lib/adLibrary.js";
import { gamesOverview } from "./lib/games.js";
import { DOCS, docPath } from "./lib/docsPage.js";
import { addEntry, buildCalendar, dayOf, type CalendarEntry } from "./lib/calendar.js";
import { LAUNCH, LAUNCH_KEY, type LaunchStatus } from "./routifyLaunch.js";
import { TODO_TICKS_KEY, jarneTodoGroups } from "./lib/jarneTodo.js";
import { adsFullView } from "./agents/roamgemAdsView.js";
import { leadSetupView, requestLeadStart } from "./agents/roamgemLead.js";
import { leadRunning } from "./lib/roamgemLead.js";
import { parseCreditBody, plannerWatchView } from "./agents/plannerWatch.js";
import { ANTHROPIC_CREDIT_KEY } from "./lib/plannerWatch.js";
import { type ChosenAdVideo, appendChosenVideos, mergeAdPlans, parseChosenVideos, pickAdVideos } from "./lib/roamgemAdsPlan.js";
import { ADS_SETTINGS_KEY, adsSettings, type AdsSettings } from "./lib/roamgemAds.js";
import { routifyEventMessage, routifyTokenOk } from "./lib/routifyEvents.js";
import { decide, resendPending } from "./lib/approvals.js";
import { videoLibrary } from "./lib/videoPosts.js";
import { agentLogger } from "./lib/logger.js";
import { enqueue, enqueueOnce } from "./lib/tasks.js";
import { savePolicy, telegramOverview, toDigest } from "./lib/notify.js";
import { createPitch, parsePitch } from "./lib/pitches.js";
import { VOTES, applyVote } from "./lib/ideaVotes.js";
import { freshnessView, kickRefresh } from "./lib/freshRefresh.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;

const gamesDir = path.resolve("productions/games");

export function companyRoutes(app: Express, requireAdmin: Mw) {
  // Fresh on every refresh (Jarne, 23 Dec): reading the page refreshes too-old numbers in the background (lib/freshRefresh.ts).
  app.get("/api/dashboard", requireAdmin, async (_req, res) => {
    kickRefresh(["roamgem-stats", "roamgem-ads"]);
    const [data, freshness] = await Promise.all([buildDashboard(), freshnessView()]);
    res.json({ ...data, freshness });
  });
  // Visitor to euro (Jarne, 29 Dec): the chain per business, the shared scoreboard per agent, the topics YouTube and SEO share.
  app.get("/api/money-chain", requireAdmin, async (_req, res) => {
    const { moneyChain, readTopics } = await import("./moneyChain.js");
    const [chain, topics] = await Promise.all([moneyChain(), readTopics().catch(() => [])]);
    res.json({ ...chain, topics });
  });

  // Klanten (Jarne, 29 Dec): every buyer and order with a check per step.
  app.get("/api/customers", requireAdmin, async (_req, res) => { res.json(await customersView()); });

  // Vandaag (Jarne, 16 Dec): the few money signals the start page needs beyond /api/dashboard (read-only counts).
  app.get("/api/today", requireAdmin, async (_req, res) => {
    kickRefresh(["youtube"]);
    const [figures, freshness] = await Promise.all([todayFigures(), freshnessView(["youtube"])]);
    res.json({ ...figures, freshness });
  });

  app.get("/api/businesses/:id", requireAdmin, async (req, res) => {
    if (req.params.id === "roadgem") kickRefresh(["roamgem-stats", "roamgem-ads"]);
    const detail = await buildBusinessDetail(String(req.params.id));
    if (!detail) {
      res.status(404).json({ error: "No such business" });
      return;
    }
    res.json(req.params.id === "roadgem" ? { ...detail, freshness: await freshnessView(["roamgem-stats", "roamgem-ads"]) } : detail);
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

  // Routify's launch list: Jarne ticks a step (steps Routify reports on tick themselves).
  // A manual step of another business (22 Dec: Apify KYC, logo): Klaar on Mijn to-do. Derived steps cannot be ticked.
  app.post("/api/todo/:id", requireAdmin, async (req, res) => {
    const status = String((req.body as { status?: string }).status ?? "");
    const id = String(req.params.id);
    const groups = await jarneTodoGroups(undefined, {});
    const item = groups.flatMap((g) => g.items).find((i) => i.id === id);
    if (!item?.manual || !["done", "todo"].includes(status)) {
      res.status(400).json({ error: "Onbekende stap, of een stap die vanzelf verdwijnt" });
      return;
    }
    await updateSetting<Record<string, string>>(TODO_TICKS_KEY, (cur) => ({ ...(cur ?? {}), [id]: status }));
    res.json({ message: status === "done" ? `Afgevinkt: ${item.title}` : `Terug open: ${item.title}` });
  });

  app.post("/api/routify/launch/:id", requireAdmin, async (req, res) => {
    const status = String((req.body as { status?: string }).status ?? "");
    const item = LAUNCH.find((i) => i.id === req.params.id);
    if (!item || !["done", "doing", "waiting", "todo"].includes(status)) {
      res.status(400).json({ error: "Onbekende stap of status" });
      return;
    }
    // 22 Dec: a step with a live check is done only on live proof, never by a tick.
    if (item.liveCheck && status === "done") {
      res.status(400).json({ error: "Deze stap vinkt zichzelf af zodra de live controle het bewijst" });
      return;
    }
    const ticks = (await getSetting<Record<string, LaunchStatus>>(LAUNCH_KEY)) ?? {};
    ticks[item.id] = status as LaunchStatus;
    await setSetting(LAUNCH_KEY, ticks);
    res.json({ message: status === "done" ? `Afgevinkt: ${item.title}` : `Bijgewerkt: ${item.title}` });
  });

  // 22 Dec: the RoamGem ads watcher (agents/roamgemAds.ts): its last state, and the few fields Claude may set (the start
  // day, the ad account, the campaign name). The budget (€8 a day, 21 days) is Jarne's and is not changed here.
  app.get("/api/roamgem/ads", requireAdmin, async (_req, res) => {
    // `preview` (22 Dec, "Wat live gaat"): the exact ads and campaign the manager would build, from the settings.
    kickRefresh(["roamgem-ads", "roamgem-stats"]);
    const [view, freshness] = await Promise.all([adsFullView(), freshnessView(["roamgem-ads", "roamgem-stats"])]);
    res.json({ ...view, freshness });
  });
  // 30 Dec: competitors' ads through Meta's official Ad Library API (lib/adLibrary.ts); read only, nothing stored.
  app.get("/api/ads/library", requireAdmin, async (req, res) => {
    const q = String(req.query.q ?? "").trim().slice(0, 100), token = await realAdsDeps().token();
    if (!q) { res.status(400).json({ error: "q (zoekwoord) is verplicht" }); return; }
    if (!token) { res.status(503).json({ error: "geen Meta-sleutel" }); return; }
    const countries = String(req.query.countries ?? "").toUpperCase().split(",").filter((c) => /^[A-Z]{2}$/.test(c));
    try { res.json({ q, ads: await searchAdLibrary({ q, countries, active: req.query.all !== "1" }, token) }); }
    catch (err) { res.status(502).json({ error: (err as Error).message }); }
  });
  // 22 Dec (Jarne: "1 keer instellen, daarna doet de Brain het"): the one action. The €168 was approved by Jarne, so no
  // approval card; the manager refuses a total above that (lib/roamgemAdsPlan.ts budgetGuard).
  app.post("/api/roamgem/ads/start", requireAdmin, async (_req, res) => {
    if (leadRunning(await leadSetupView())) { res.status(409).json({ error: "De test op geplande reizen loopt; pauzeer die eerst (samen nooit boven €8 per dag)" }); return; }
    await enqueueOnce("routify", "ads_start", { requestedAt: new Date().toISOString() }, { maxAttempts: 4 });
    res.json({ message: "De reclametest wordt opgebouwd en gestart (een paar minuten: Meta verwerkt eerst de video's)" });
  });
  // 31 Dec: the campaign that asks Meta for planned trips. Build = PAUSED at Meta; start only puts the question to Jarne.
  app.post("/api/roamgem/ads/lead/build", requireAdmin, async (_req, res) => {
    await enqueueOnce("routify", "ads_lead_build", {}, { maxAttempts: 3 });
    res.json({ message: "De test op geplande reizen wordt klaargezet bij Meta, gepauzeerd" });
  });
  app.post("/api/roamgem/ads/lead/start", requireAdmin, async (_req, res) => {
    const r = await requestLeadStart();
    res.status(r.ok ? 200 : 409).json(r.ok ? { message: r.message } : { error: r.message });
  });
  app.post("/api/roamgem/ads/pause", requireAdmin, async (_req, res) => {
    await enqueueOnce("routify", "ads_pause", {}, { maxAttempts: 3 });
    res.json({ message: "De reclametest wordt gepauzeerd" });
  });
  // 24 Dec (Jarne: "dit mag echt niet nog eens gebeuren"): the planner/credit watch. GET its view; POST the balance after a
  // top-up (EUR) so the Brain can estimate what is left and warn below 3 days. The real fix is Anthropic's auto-reload.
  app.get("/api/anthropic/credit", requireAdmin, async (_req, res) => {
    res.json(await plannerWatchView());
  });
  app.post("/api/anthropic/credit", requireAdmin, async (req, res) => {
    const parsed = parseCreditBody(req.body);
    if ("error" in parsed) {
      res.status(400).json(parsed);
      return;
    }
    await setSetting(ANTHROPIC_CREDIT_KEY, parsed);
    await agentLogger("routify").info(`Anthropic-tegoed gezet op €${parsed.balanceEur.toFixed(2)}${parsed.note ? ` (${parsed.note})` : ""}`);
    await enqueueOnce("routify", "planner_watch", {}, { maxAttempts: 2 });
    res.json({ message: `Tegoed gezet op €${parsed.balanceEur.toFixed(2)}; de schatting telt vanaf nu`, ...(await plannerWatchView()) });
  });
  // 24 Dec (Jarne: "doe alles maar ja", marketing point 4): build the retargeting set inside the same campaign and €168.
  app.post("/api/roamgem/ads/retarget", requireAdmin, async (_req, res) => {
    await enqueueOnce("routify", "ads_retarget", {}, { maxAttempts: 3 });
    res.json({ message: "Retargeting wordt opgebouwd (binnen dezelfde campagne en dezelfde €168; aan zodra de doelgroep groot genoeg is)" });
  });
  // Rule "Ad videos first" (22 Dec): read the live campaign back from Meta now (result in GET /api/roamgem/ads setup.verify).
  app.post("/api/roamgem/ads/verify", requireAdmin, async (_req, res) => {
    await enqueueOnce("routify", "ads_verify", {}, { maxAttempts: 2 });
    res.json({ message: "De campagne wordt nagekeken in Meta (resultaat binnen een minuut op deze pagina)" });
  });
  app.post("/api/roamgem/ads", requireAdmin, async (req, res) => {
    const b = (req.body ?? {}) as { start?: unknown; adAccountId?: unknown; campaign?: unknown };
    const cur = adsSettings(await getSetting<Partial<AdsSettings>>(ADS_SETTINGS_KEY));
    const next = adsSettings({
      ...cur,
      ...(b.start === null || typeof b.start === "string" ? { start: b.start as string | null } : {}),
      ...(b.adAccountId === null || typeof b.adAccountId === "string" ? { adAccountId: b.adAccountId as string | null } : {}),
      ...(typeof b.campaign === "string" ? { campaign: b.campaign } : {}),
      dailyEur: cur.dailyEur,
      days: cur.days,
    });
    // Keep what adsSettings does not know (pixelId, the chosen videos, Jarne's approvedTotalEur).
    const raw = (await getSetting<Record<string, unknown>>(ADS_SETTINGS_KEY)) ?? {};
    await setSetting(ADS_SETTINGS_KEY, { ...raw, ...next });
    res.json(next);
  });
  // The ad videos Jarne approved (22 Dec: the story videos replace the mix videos before the campaign starts).
  // 23 Dec: each video may carry its route ({ from, to, days, vehicle }); the ad then lands on the planner with it filled in.
  app.post("/api/roamgem/ads/videos", requireAdmin, async (req, res) => {
    const list = Array.isArray((req.body as { videos?: unknown })?.videos) ? ((req.body as { videos: unknown[] }).videos) : null;
    if (!list) { res.status(400).json({ error: "videos: [{ name, videoUrl, primaryText, plan? }] is verplicht" }); return; }
    const parsed = parseChosenVideos(list);
    if (!parsed.ok) { res.status(400).json({ error: parsed.error }); return; }
    const raw = (await getSetting<Record<string, unknown>>(ADS_SETTINGS_KEY)) ?? {};
    await setSetting(ADS_SETTINGS_KEY, { ...raw, videos: parsed.videos });
    res.json({ videos: pickAdVideos([], parsed.videos).videos });
  });
  // 24 Dec (Jarne, "Ja, dat is goed. Doe maar." on RoamGem 48-50): APPEND approved videos ({ videos: [{ name, videoUrl,
  // primaryText, plan? }] }) after the stored ones, which stay as they are; a name already there is refused. Then POST
  // /api/roamgem/ads/add builds only the missing ads in the running ad set (same budget, cap and targeting).
  app.post("/api/roamgem/ads/videos/add", requireAdmin, async (req, res) => {
    const list = Array.isArray((req.body as { videos?: unknown })?.videos) ? ((req.body as { videos: unknown[] }).videos) : null;
    if (!list) { res.status(400).json({ error: "videos: [{ name, videoUrl, primaryText, plan? }] is verplicht" }); return; }
    const raw = (await getSetting<Record<string, unknown>>(ADS_SETTINGS_KEY)) ?? {};
    const r = appendChosenVideos(Array.isArray(raw.videos) ? (raw.videos as ChosenAdVideo[]) : [], list);
    if (!r.ok) { res.status(400).json({ error: r.error }); return; }
    await setSetting(ADS_SETTINGS_KEY, { ...raw, videos: r.videos });
    res.json({ added: pickAdVideos([], r.added).videos, names: r.videos.map((v) => v.name) });
  });
  app.post("/api/roamgem/ads/add", requireAdmin, async (_req, res) => {
    await enqueueOnce("routify", "ads_add", {}, { maxAttempts: 3 });
    res.json({ message: "De nieuwe advertenties worden toegevoegd aan de lopende test (zelfde budget en limiet; daarna nagekeken in Meta)" });
  });
  // 29 Dec: only these ads ({ names }) run from now on; the others are paused. Then POST /api/roamgem/ads/start.
  app.post("/api/roamgem/ads/only", requireAdmin, async (req, res) => {
    const names = (req.body as { names?: unknown })?.names;
    if (!Array.isArray(names) || !names.length || !names.every((n) => typeof n === "string")) { res.status(400).json({ error: "names: [advertentienaam] is verplicht" }); return; }
    await enqueueOnce("routify", "ads_only", { names }, { maxAttempts: 3 });
    res.json({ message: `Alleen ${names.join(", ")} blijft over; de andere advertenties gaan op pauze` });
  });
  // 24 Dec (Jarne: "doe alles maar ja", marketing point 1): add each ad's ready trip (plans { name: { from, to, days,
  // vehicle, tripId } }) to the approved videos; the text and video stay as approved. Then POST /api/roamgem/ads/links.
  app.post("/api/roamgem/ads/plans", requireAdmin, async (req, res) => {
    const plans = (req.body as { plans?: unknown })?.plans;
    if (!plans || typeof plans !== "object") { res.status(400).json({ error: "plans: { <advertentienaam>: { to, days, vehicle, tripId? } } is verplicht" }); return; }
    const raw = (await getSetting<Record<string, unknown>>(ADS_SETTINGS_KEY)) ?? {};
    const r = mergeAdPlans((raw.videos as ChosenAdVideo[] | undefined) ?? [], plans as Record<string, unknown>);
    if (!r.ok) { res.status(400).json({ error: r.error }); return; }
    await setSetting(ADS_SETTINGS_KEY, { ...raw, videos: r.videos });
    res.json({ videos: r.videos.map((v) => ({ name: v.name, plan: v.plan ?? null })), unknown: r.unknown });
  });
  // 23 Dec (Jarne: "puntje 1 moet je aanpassen"): move the running ads to their video's landing link (a new creative per
  // changed ad, Meta reviews it again). Never switches anything on or off, never touches budget, cap or targeting.
  app.post("/api/roamgem/ads/links", requireAdmin, async (_req, res) => {
    await enqueueOnce("routify", "ads_links", {}, { maxAttempts: 3 });
    res.json({ message: "De advertenties krijgen hun nieuwe link (de planner met de route van hun video)" });
  });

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
    const idea = await applyVote(id, vote as (typeof VOTES)[number], feedback);
    if (!idea) {
      res.status(404).json({ error: "Idee niet gevonden" });
      return;
    }
    res.json({ message: `Bijgewerkt: ${idea.title}` });
  });

  // Routify reports tester feedback and server errors here (signed with the stats token); Jarne gets them on Telegram.
  app.post("/api/routify/event", async (req, res) => {
    if (!routifyTokenOk(req.headers["x-stats-token"], config.routify.statsToken)) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    // 29 Dec: somebody paid: read the payments now instead of at the next 10-minute round.
    if ((req.body as { kind?: unknown } | undefined)?.kind === "payment") {
      await enqueueOnce("routify", "customers", {}, { maxAttempts: 3 });
      res.json({ ok: true });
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
      // Fractional: one cheap call costs less than a cent, and rounding each row made 39 calls show as €0 (25 Dec).
      e.cents += r.amountCents * (r.currency.toUpperCase() === "USD" ? config.budget.usdToEur : 1);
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

  // Jarne ticks off his own steps in the build plan.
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

  // Sends the open approvals that only had text again, each with its picture card (30 Nov).
  app.post("/api/approvals/resend", requireAdmin, async (req, res) => {
    const ids = (req.body as { ids?: unknown } | undefined)?.ids;
    res.json({ resent: await resendPending(Array.isArray(ids) ? ids.map(String) : undefined) });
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

  // The calendar (Jarne, 9 Dec): ?from=YYYY-MM-DD&to=YYYY-MM-DD (default: this month). Claude and the nightly jobs add entries.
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

  // Jarne's Telegram (12 Dec): what went out today, what waits for a digest, and the settings (quiet hours, cap, digest times).
  app.get("/api/telegram", requireAdmin, async (_req, res) => { res.json(await telegramOverview()); });

  app.post("/api/telegram", requireAdmin, async (req, res) => {
    try { res.json({ policy: await savePolicy((req.body ?? {}) as Record<string, unknown>) }); } catch (err) { res.status(400).json({ error: (err as Error).message }); }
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

  app.get("/api/status", requireAdmin, async (_req, res) => {
    res.json(await collectBriefingData());
  });

  app.get("/api/briefing/preview", requireAdmin, async (_req, res) => {
    res.type("text/plain").send(formatBriefing(await collectBriefingData()));
  });

  app.get("/api/approvals", requireAdmin, async (_req, res) => {
    res.json(await db.approval.findMany({ where: { status: "pending" }, orderBy: { createdAt: "asc" } }));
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
}
