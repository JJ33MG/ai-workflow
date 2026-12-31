// RoamGem traction test, the ads MANAGER (Jarne, 22 Dec: set Meta up ONCE, then the Brain runs the paid test itself).
// "Start de test" on the dashboard (POST /api/roamgem/ads/start → task routify:ads_start) builds, idempotently, the
// campaign roamgem-test-jan (PAUSED, daily budget €8, spend cap €168 = the hard brake), its ad set and one ad per mix
// video (RoamGem 39-43, version B), then switches them on and records the start day. The €168 was approved by Jarne on
// 22 Dec, so there is no approval card; a larger total is refused until he gives a new amount (lib/roamgemAdsPlan.ts).
// The watcher (agents/roamgemAds.ts) then pauses losing ads itself via pauseObject(). The manager never raises a budget
// or a cap, respects DRY_RUN (logs the exact payloads, calls nothing), and never writes the token anywhere.
//
// Token: META_ADS_TOKEN (a Railway variable: a system-user token, if Jarne ever makes one) or else the long-lived user
// token of the RoamGem Meta connection (setting meta.connection.routify, from "RoamGem opnieuw koppelen" on the Video's
// page, which since 22 Dec asks ads_management for RoamGem). It needs ads_management on the ad account.
import { config } from "../config.js";
import { getSetting, setSetting } from "../db.js";
import { metaConnectionFor } from "../integrations/meta.js";
import { toDigest, pragueClock } from "../lib/notify.js";
import { videoLibrary } from "../lib/videoPosts.js";
import { enqueueOnce } from "../lib/tasks.js";
import { ADS_SETTINGS_KEY, adsSettings } from "../lib/roamgemAds.js";
import {
  ADS_SETUP_KEY, ADSET_NAME, DEFAULT_PIXEL_ID, LANDING_URL, type AdVideo, type Fields, type LiveAd, type LiveAdset, type LiveCampaign,
  type ManagerSettings, type Mismatch, type ReviewLine,
  adFields, adsetFields, budgetGuard, campaignFields, capFix, compareLive, creativeFields, expectedLive, pickAdVideos, reviewOf,
} from "../lib/roamgemAdsPlan.js";
import { LEAD_SETUP_KEY, type LeadSetup, leadRunning, parseSpendCents, sharedBudget } from "../lib/roamgemLead.js";
import type { TaskContext } from "./types.js";
import { type RetargetSetup, readRetargetLive, retargetMismatches } from "./roamgemRetarget.js";
import { RETARGET_SOURCE_AD } from "../lib/roamgemRetarget.js";

export const ADS_GRAPH = () => `https://graph.facebook.com/${process.env.META_ADS_GRAPH_VERSION?.trim() || "v25.0"}`;

export interface AdsSetup {
  status: "idle" | "building" | "active" | "paused" | "blocked" | "dry_run";
  note?: string;
  updatedAt: string;
  adAccountId?: string;
  campaignId?: string;
  adsetId?: string;
  videos: Record<string, string>;
  creatives: Record<string, string>;
  ads: Record<string, string>;
  /**
   * The landing link each ad's current creative carries (23 Dec: the planner with its video's route). A missing entry is
   * LANDING_URL: every ad built before 23 Dec has that plain link.
   */
  links?: Record<string, string>;
  startedAt?: string;
  pausedAt?: string;
  /** 28 Dec: Meta refused the pause (account locked after a failed payment); retried every 5 minutes until it holds. */
  pausePending?: { at: string; reason: string };
  /** What the Brain paused itself (stop rules), newest first. */
  paused?: { at: string; level: string; id: string; reason: string }[];
  /** DRY_RUN: the exact calls it would have made (no token). */
  dryRun?: { method: string; path: string; fields: Fields }[];
  /** The last read-back from Meta (verifyAdsLive): what differs from what Jarne approved, and Meta's review per ad. */
  verify?: VerifyResult;
  /** 24 Dec: the retargeting ad set inside the same campaign (agents/roamgemRetarget.ts). */
  retarget?: RetargetSetup;
}

export interface VerifyResult {
  at: string;
  ok: boolean;
  mismatches: Mismatch[];
  review: ReviewLine[];
  /** What this check paused itself ("ad rg41-croatia", "campagne roamgem-test-jan"). */
  paused?: string[];
  note?: string;
}

export interface ManagerDeps {
  fetchFn: typeof fetch;
  now: Date;
  dryRun: boolean;
  token: () => Promise<string | null>;
  connection: () => Promise<{ pageId: string; instagramId: string | null } | null>;
  library: () => Promise<{ title: string; social?: { videoUrl: string; caption: string } }[]>;
  digest: (line: string) => Promise<void>;
  sleep: (ms: number) => Promise<void>;
  /** How often to look whether Meta finished processing an uploaded video (default 18 × 10 s). */
  pollTries?: number;
  /** Right after a successful start: queue the read-back from Meta (task routify:ads_verify). */
  afterStart?: () => Promise<void>;
}

/** Queue the read-back (routify:ads_verify): after a start, from the dashboard, and once a day from the watcher. */
export const enqueueAdsVerify = async () => void (await enqueueOnce("routify", "ads_verify", {}, { maxAttempts: 2 }));

export const realManagerDeps = (): ManagerDeps => ({
  fetchFn: fetch,
  now: new Date(),
  dryRun: config.dryRun,
  token: async () => process.env.META_ADS_TOKEN?.trim() || (await metaConnectionFor("routify"))?.userToken || null,
  connection: async () => {
    const c = await metaConnectionFor("routify");
    return c ? { pageId: c.pageId, instagramId: c.instagramId } : null;
  },
  library: () => videoLibrary(),
  digest: (line) => toDigest("roamgem", line, { kind: "roamgem_ads", key: "roamgem-ads-manager" }),
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  afterStart: enqueueAdsVerify,
});

const scrub = (msg: string, token: string) => (token ? msg.split(token).join("***") : msg).slice(0, 300);

export class GraphError extends Error {
  constructor(message: string, readonly code?: number) { super(message); }
}

export async function call<T>(deps: ManagerDeps, token: string, method: "GET" | "POST", path: string, fields: Fields = {}): Promise<T> {
  const url = `${ADS_GRAPH()}/${path}`;
  // The token goes in the query for a GET (never logged) and in the body for a POST.
  const res = method === "GET"
    ? await deps.fetchFn(`${url}?${new URLSearchParams({ ...fields, access_token: token })}`, { signal: AbortSignal.timeout(30_000) })
    : await deps.fetchFn(url, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ ...fields, access_token: token }), signal: AbortSignal.timeout(60_000) });
  const body = (await res.json().catch(() => ({}))) as T & { error?: { message?: string; code?: number; error_user_msg?: string } };
  if (!res.ok || body.error) throw new GraphError(scrub(`${body.error?.error_user_msg || body.error?.message || `HTTP ${res.status}`}`, token), body.error?.code);
  return body;
}

/** The link an ad's stored creative carries (missing = the plain planner, what every ad before 23 Dec was built with). */
export const linkOf = (setup: Pick<AdsSetup, "links">, name: string) => setup.links?.[name] ?? LANDING_URL;

export const emptySetup = (now: Date): AdsSetup => ({ status: "idle", updatedAt: now.toISOString(), videos: {}, creatives: {}, ads: {} });
export const adsSetupView = async () => (await getSetting<AdsSetup>(ADS_SETUP_KEY)) ?? emptySetup(new Date(0));

export async function managerSettings(): Promise<ManagerSettings> {
  const raw = (await getSetting<Partial<ManagerSettings>>(ADS_SETTINGS_KEY)) ?? {};
  return { ...adsSettings(raw), pixelId: raw.pixelId, dsaBeneficiary: raw.dsaBeneficiary, dsaPayor: raw.dsaPayor, approvedTotalEur: raw.approvedTotalEur, videos: Array.isArray(raw.videos) ? raw.videos : [] };
}

/** "Start de test": build (or find) everything, then switch it on. Safe to re-run: every object is looked up by name first. */
export async function startAdsTest(ctx: Pick<TaskContext, "log" | "taskId">, deps: ManagerDeps = realManagerDeps(), opts: { requestedAt?: string } = {}): Promise<AdsSetup> {
  // When Jarne pressed Start (a retry of the same task keeps this time): a pause pressed after it wins.
  const since = Date.parse(opts.requestedAt ?? "") || deps.now.getTime();
  const prev = (await getSetting<AdsSetup>(ADS_SETUP_KEY)) ?? emptySetup(deps.now);
  const setup: AdsSetup = { ...prev, videos: { ...prev.videos }, creatives: { ...prev.creatives }, ads: { ...prev.ads }, links: { ...prev.links }, dryRun: undefined, updatedAt: deps.now.toISOString() };
  const save = async (patch: Partial<AdsSetup>) => {
    // A pause Jarne pressed after this run began is never overwritten by the build's own progress saves.
    const stored = await getSetting<AdsSetup>(ADS_SETUP_KEY);
    if (stored?.status === "paused" && stored.pausedAt && Date.parse(stored.pausedAt) >= since && patch.status !== "paused") {
      Object.assign(setup, { status: "paused", pausedAt: stored.pausedAt, note: stored.note, paused: stored.paused ?? setup.paused });
      const { status: _s, note: _n, ...rest } = patch;
      Object.assign(setup, rest, { updatedAt: deps.now.toISOString() });
      await setSetting(ADS_SETUP_KEY, setup);
      return setup;
    }
    Object.assign(setup, patch, { updatedAt: deps.now.toISOString() });
    await setSetting(ADS_SETUP_KEY, setup);
    return setup;
  };
  const block = async (note: string) => {
    await ctx.log.warn(`RoamGem-reclame niet gestart: ${note}`, undefined, ctx.taskId);
    return save({ status: "blocked", note });
  };

  // 31 Dec: the two campaigns share one budget, so this one never starts next to the test on planned trips.
  const lead = await getSetting<LeadSetup>(LEAD_SETUP_KEY);
  if (leadRunning(lead)) {
    await ctx.log.warn("RoamGem-reclame niet gestart: de test op geplande reizen loopt; pauzeer die eerst", undefined, ctx.taskId);
    return prev;
  }
  const settings = await managerSettings();
  let budget = budgetGuard(settings);
  if (!budget.ok) return block(budget.reason);
  const { videos, missing } = pickAdVideos(await deps.library(), settings.videos ?? []);
  if (!videos.length) return block(`geen video's in de bibliotheek (${missing.join(", ")})`);
  const pixelId = settings.pixelId?.trim() || DEFAULT_PIXEL_ID;
  const name = settings.campaign ?? "roamgem-test-jan";

  // DRY_RUN: no network at all; the exact payloads go to the log and the setup state.
  if (deps.dryRun) {
    const ph = (x: string) => `<${x}>`;
    const plan: { method: string; path: string; fields: Fields }[] = [
      { method: "POST", path: `${settings.adAccountId ?? ph("act_id")}/campaigns`, fields: campaignFields(name, budget.dailyCents, budget.capCents) },
      { method: "POST", path: `${settings.adAccountId ?? ph("act_id")}/adsets`, fields: adsetFields(ph("campaign_id"), settings) },
    ];
    for (const v of videos) {
      // An ad that exists already: only a new creative + the ad update when its link changed (23 Dec), else nothing.
      if (prev.ads[v.name]) {
        if (linkOf(prev, v.name) !== v.link) plan.push(...relinkPlan(v, prev, settings.adAccountId ?? ph("act_id")));
        continue;
      }
      plan.push({ method: "POST", path: `${settings.adAccountId ?? ph("act_id")}/advideos`, fields: { file_url: v.videoUrl, name: v.name } });
      plan.push({ method: "POST", path: `${settings.adAccountId ?? ph("act_id")}/adcreatives`, fields: creativeFields(v, { videoId: ph(`video_${v.name}`), imageUrl: ph("thumbnail"), pageId: ph("page_id"), instagramId: ph("instagram_user_id") }) });
      plan.push({ method: "POST", path: `${settings.adAccountId ?? ph("act_id")}/ads`, fields: adFields(v.name, ph("adset_id"), ph(`creative_${v.name}`), pixelId) });
    }
    for (const p of plan) await ctx.log.info(`DRY_RUN RoamGem-reclame ${p.method} ${p.path} ${JSON.stringify(p.fields)}`, undefined, ctx.taskId);
    return save({ status: "dry_run", note: `DRY_RUN: ${plan.length} aanroepen gelogd, niets naar Meta gestuurd${missing.length ? ` (ontbreekt: ${missing.join(", ")})` : ""}`, dryRun: plan });
  }

  const token = await deps.token();
  if (!token) return block("geen Meta-token: koppel RoamGem opnieuw op de pagina Video's (met reclamerechten)");
  const conn = await deps.connection();
  if (!conn?.pageId) return block("geen Facebook-pagina RoamGem gekoppeld: koppel RoamGem opnieuw op de pagina Video's");
  const g = <T>(method: "GET" | "POST", path: string, fields?: Fields) => call<T>(deps, token, method, path, fields);

  try {
    const perms = await g<{ data?: { permission: string; status: string }[] }>("GET", "me/permissions").catch(() => ({ data: undefined }));
    // A system-user token lists its permissions too; only refuse when the list is there and lacks ads_management.
    if (perms.data && !perms.data.some((p) => p.permission === "ads_management" && p.status === "granted")) {
      return block("de Meta-koppeling mist het recht ads_management: koppel RoamGem opnieuw op de pagina Video's en zet bij Facebook alle vinkjes aan");
    }
    let account = settings.adAccountId;
    if (!account) {
      const list = await g<{ data?: { id: string; name?: string }[] }>("GET", "me/adaccounts", { fields: "id,name,currency", limit: "200" });
      const all = list.data ?? [];
      account = all.find((a) => /roam\s*gem/i.test(a.name ?? ""))?.id ?? (all.length === 1 ? all[0].id : null);
      if (!account) return block(all.length ? `welk advertentieaccount? ${all.length} gevonden, geen met RoamGem in de naam` : "geen advertentieaccount zichtbaar voor de koppeling");
      await setSetting(ADS_SETTINGS_KEY, { ...settings, adAccountId: account });
    }
    const acct = await g<{ currency?: string; account_status?: number }>("GET", account, { fields: "currency,account_status" });
    if (acct.currency && acct.currency !== "EUR") return block(`het advertentieaccount rekent in ${acct.currency}, niet in EUR`);
    if (acct.account_status !== undefined && acct.account_status !== 1) return block(`het advertentieaccount is niet actief (status ${acct.account_status}): kijk de betaalkaart na in Meta`);
    if (lead?.campaignId) {
      const live = await g<{ status?: string }>("GET", lead.campaignId, { fields: "status" });
      const other = live.status === "PAUSED" ? await readSpendCents(g, lead.campaignId) : null;
      if (other === null) return block("Meta bevestigt niet dat de test op geplande reizen uit staat of wat die uitgaf");
      const today = await readSpendCents(g, lead.campaignId, "today");
      if (today !== "none" && today !== 0) return block("de test op geplande reizen gaf vandaag al geld uit; samen nooit boven €8 per dag, dus start morgen opnieuw");
      budget = sharedBudget(settings, other === "none" ? 0 : other);
      if (!budget.ok) return block(budget.reason);
    }
    await save({ status: "building", note: "bezig met opbouwen", adAccountId: account });

    // 1. Campaign (by name), PAUSED with the cap; an existing one only gets its cap/budget lowered, never raised.
    const filt = (field: string, value: string) => JSON.stringify([{ field, operator: "EQUAL", value }]);
    const found = await g<{ data?: { id: string; name: string; spend_cap?: string; daily_budget?: string }[] }>("GET", `${account}/campaigns`, { fields: "id,name,status,spend_cap,daily_budget", filtering: filt("name", name) });
    let campaignId = found.data?.find((c) => c.name === name)?.id;
    if (campaignId) {
      const fix = capFix(found.data!.find((c) => c.id === campaignId)!, budget.dailyCents, budget.capCents);
      if (fix) await g("POST", campaignId, fix);
    } else {
      campaignId = (await g<{ id: string }>("POST", `${account}/campaigns`, campaignFields(name, budget.dailyCents, budget.capCents))).id;
    }
    await save({ campaignId });

    // 2. Ad set (by name, inside the campaign).
    const sets = await g<{ data?: { id: string; name: string }[] }>("GET", `${campaignId}/adsets`, { fields: "id,name" });
    const adsetId = sets.data?.find((s) => s.name === ADSET_NAME)?.id ?? (await g<{ id: string }>("POST", `${account}/adsets`, adsetFields(campaignId, settings))).id;
    await save({ adsetId });

    // 3. One ad per video (by name, inside the ad set): video upload → thumbnail → creative → ad.
    const existing = await g<{ data?: { id: string; name: string }[] }>("GET", `${adsetId}/ads`, { fields: "id,name" });
    for (const v of videos) {
      const hit = existing.data?.find((a) => a.name === v.name);
      if (hit) {
        setup.ads[v.name] = hit.id;
        // 23 Dec: an existing ad whose link changed gets a new creative (same uploaded video) and points to it.
        if (linkOf(setup, v.name) !== v.link) await relinkAd(v, hit.id, account, conn, setup, g, deps);
        else setup.links = { ...setup.links, [v.name]: v.link };
        await save({});
        continue;
      }
      // A creative left from an earlier run is only reused when it carries this video's current link.
      const cached = setup.creatives[v.name] && linkOf(setup, v.name) === v.link ? setup.creatives[v.name] : null;
      const creativeId = cached ?? (await makeCreative(v, account, conn, setup, g, deps));
      setup.creatives[v.name] = creativeId;
      setup.links = { ...setup.links, [v.name]: v.link };
      await save({});
      setup.ads[v.name] = (await g<{ id: string }>("POST", `${account}/ads`, adFields(v.name, adsetId, creativeId, settings.pixelId?.trim() || DEFAULT_PIXEL_ID))).id;
      await save({});
    }

    // 4. Switch on: ads, ad set, then the campaign last (nothing spends before the whole tree is there).
    //    What a stop rule paused stays paused (a restart never brings a losing ad back).
    //    Jarne's pause wins (22 Dec: he pressed Start, then wanted to see the videos first): a pause pressed after this
    //    run began leaves everything built but switched off, until he presses Start again.
    const latest = await getSetting<AdsSetup>(ADS_SETUP_KEY);
    if (latest?.status === "paused" && latest.pausedAt && Date.parse(latest.pausedAt) >= since) {
      await ctx.log.info(`RoamGem-reclame opgebouwd maar niet aangezet: gepauzeerd tijdens het opbouwen (${Object.keys(setup.ads).length} advertenties klaar)`, undefined, ctx.taskId);
      return save({ status: "paused", pausedAt: latest.pausedAt, paused: latest.paused ?? setup.paused, note: `klaar, gepauzeerd tijdens het opbouwen; Start de test zet het aan` });
    }
    if (leadRunning(await getSetting<LeadSetup>(LEAD_SETUP_KEY))) return block("de test op geplande reizen loopt; samen nooit boven €8 per dag");
    const ruled = new Set((setup.paused ?? []).filter((p) => p.level !== "campaign").map((p) => p.id));
    for (const id of Object.values(setup.ads)) if (!ruled.has(id)) await g("POST", id, { status: "ACTIVE" });
    if (!ruled.has(adsetId)) await g("POST", adsetId, { status: "ACTIVE" });
    await g("POST", campaignId, { status: "ACTIVE" });
    const today = pragueClock(deps.now).day;
    const raw = (await getSetting<Record<string, unknown>>(ADS_SETTINGS_KEY)) ?? {};
    if (!adsSettings(raw).start) await setSetting(ADS_SETTINGS_KEY, { ...raw, start: today, adAccountId: account });
    await ctx.log.info(`RoamGem-reclame gestart: campagne ${name}, ${Object.keys(setup.ads).length} advertenties, €${settings.dailyEur}/dag, limiet €${budget.capCents / 100}`, undefined, ctx.taskId);
    await deps.digest(`RoamGem-reclame gestart: ${Object.keys(setup.ads).length} advertenties, €${settings.dailyEur} per dag, harde limiet €${budget.capCents / 100}${missing.length ? ` (ontbreekt: ${missing.join(", ")})` : ""}`);
    const done = await save({ status: "active", startedAt: setup.startedAt ?? deps.now.toISOString(), note: `loopt sinds ${today}`, pausedAt: undefined, pausePending: undefined });
    // Rule "Ad videos first" (22 Dec): read the live campaign back from Meta right after every start.
    if (deps.afterStart) await deps.afterStart().catch((err) => ctx.log.warn(`RoamGem-reclame: nakijken niet ingepland (${(err as Error).message.slice(0, 160)})`, undefined, ctx.taskId));
    return done;
  } catch (err) {
    const e = err as GraphError;
    await ctx.log.warn(`RoamGem-reclame: Meta weigerde: ${e.message}`, undefined, ctx.taskId);
    await save({ status: "blocked", note: `Meta weigerde: ${e.message}` });
    // A permission or validation error will not pass by retrying; a network hiccup does (the task is retried).
    if (e.code !== undefined) return setup;
    throw err;
  }
}

/** Lifetime spend of one campaign (lib/roamgemLead.ts parseSpendCents). */
export const readSpendCents = async (g: Graph, campaignId: string, date_preset: "maximum" | "today" = "maximum") => parseSpendCents(await g("GET", `${campaignId}/insights`, { fields: "spend", date_preset }));

export async function makeCreative(
  v: AdVideo, account: string, conn: { pageId: string; instagramId: string | null }, setup: Pick<AdsSetup, "videos">, g: Graph, deps: ManagerDeps,
  persist: () => Promise<unknown> = () => setSetting(ADS_SETUP_KEY, setup), over: Fields = {},
): Promise<string> {
  let videoId = setup.videos[v.name];
  if (!videoId) {
    const listed = await g<{ data?: { id: string; title?: string }[] }>("GET", `${account}/advideos`, { fields: "id,title", limit: "100" });
    videoId = listed.data?.find((x) => x.title === v.name)?.id ?? (await g<{ id: string }>("POST", `${account}/advideos`, { file_url: v.videoUrl, name: v.name, title: v.name })).id;
    setup.videos[v.name] = videoId;
    await persist();
  }
  // Meta processes the upload first; the creative needs a thumbnail from it.
  let imageUrl = "";
  for (let i = 0; i < (deps.pollTries ?? 18); i++) {
    const s = await g<{ status?: { video_status?: string } }>("GET", videoId, { fields: "status" });
    if (s.status?.video_status === "ready") {
      const th = await g<{ data?: { uri: string; is_preferred?: boolean }[] }>("GET", `${videoId}/thumbnails`, { fields: "uri,is_preferred" });
      imageUrl = (th.data?.find((t) => t.is_preferred) ?? th.data?.[0])?.uri ?? "";
      if (imageUrl) break;
    }
    if (s.status?.video_status === "error") throw new GraphError(`Meta kon video ${v.name} niet verwerken`, 0);
    await deps.sleep(10_000);
  }
  if (!imageUrl) throw new Error(`video ${v.name} is nog niet verwerkt door Meta; de taak probeert het straks opnieuw`);
  return (await g<{ id: string }>("POST", `${account}/adcreatives`, { ...creativeFields(v, { videoId, imageUrl, pageId: conn.pageId, instagramId: conn.instagramId }), ...over })).id;
}

export type Graph = <T>(method: "GET" | "POST", path: string, fields?: Fields) => Promise<T>;

/** The two calls that move an existing ad to its new link: a new creative from the same uploaded video, then the ad update. */
function relinkPlan(v: AdVideo, setup: AdsSetup, account: string): { method: string; path: string; fields: Fields }[] {
  return [
    { method: "POST", path: `${account}/adcreatives`, fields: creativeFields(v, { videoId: setup.videos[v.name] ?? `<video_${v.name}>`, imageUrl: "<thumbnail>", pageId: "<page_id>", instagramId: "<instagram_user_id>" }) },
    { method: "POST", path: setup.ads[v.name], fields: { creative: JSON.stringify({ creative_id: `<creative_${v.name}>` }) } },
  ];
}

/**
 * Point an existing ad at a new creative with the video's current link (23 Dec). Only the creative changes: no status,
 * budget, targeting or pixel is sent, so a paused ad stays paused. Meta reviews the ad again after this.
 */
async function relinkAd(v: AdVideo, adId: string, account: string, conn: { pageId: string; instagramId: string | null }, setup: AdsSetup, g: Graph, deps: ManagerDeps): Promise<void> {
  const creativeId = await makeCreative(v, account, conn, setup, g, deps);
  await g("POST", adId, { creative: JSON.stringify({ creative_id: creativeId }) });
  setup.creatives[v.name] = creativeId;
  setup.links = { ...setup.links, [v.name]: v.link };
}

/**
 * Move the running ads to their video's landing link (Jarne, 23 Dec: "puntje 1 moet je aanpassen": land on the planner
 * with the route of the ad's video, not the empty planner). Task routify:ads_links, POST /api/roamgem/ads/links. Only for
 * ads that exist and whose stored link differs: a new creative (same uploaded video) and the ad update. It never switches
 * anything on or off and never touches the campaign, ad set, budget, cap or targeting; a re-run with the same links does
 * nothing. DRY_RUN lists the calls. Afterwards the read-back from Meta is queued.
 */
export async function updateAdLinks(ctx: Pick<TaskContext, "log" | "taskId">, deps: ManagerDeps = realManagerDeps()): Promise<AdsSetup> {
  const setup = await getSetting<AdsSetup>(ADS_SETUP_KEY);
  if (!setup?.adsetId || !Object.keys(setup.ads ?? {}).length) {
    await ctx.log.info("RoamGem-reclame: geen advertenties om een nieuwe link te geven", undefined, ctx.taskId);
    return setup ?? emptySetup(deps.now);
  }
  const work: AdsSetup = { ...setup, videos: { ...setup.videos }, creatives: { ...setup.creatives }, ads: { ...setup.ads }, links: { ...setup.links } };
  const settings = await managerSettings();
  const { videos } = pickAdVideos(await deps.library(), settings.videos ?? []);
  const todo = videos.filter((v) => work.ads[v.name] && linkOf(work, v.name) !== v.link);
  for (const v of videos) if (work.ads[v.name] && !todo.includes(v)) work.links![v.name] = v.link;
  // Store only what this run owns: a status or pause written meanwhile (Jarne's pause button) always stays.
  const save = async (extra: Partial<AdsSetup> = {}) => {
    const cur = (await getSetting<AdsSetup>(ADS_SETUP_KEY)) ?? setup;
    const next = { ...cur, videos: work.videos, creatives: work.creatives, links: work.links, ...extra, updatedAt: deps.now.toISOString() };
    await setSetting(ADS_SETUP_KEY, next);
    return next;
  };
  const account = work.adAccountId ?? settings.adAccountId;
  if (!todo.length) {
    await ctx.log.info("RoamGem-reclame: alle advertenties hebben al hun link", undefined, ctx.taskId);
    return save();
  }
  if (!account) {
    await ctx.log.warn("RoamGem-reclame: geen advertentieaccount bekend, links niet bijgewerkt", undefined, ctx.taskId);
    return setup;
  }
  if (deps.dryRun) {
    const plan = todo.flatMap((v) => relinkPlan(v, work, account));
    for (const p of plan) await ctx.log.info(`DRY_RUN RoamGem-reclame ${p.method} ${p.path} ${JSON.stringify(p.fields)}`, undefined, ctx.taskId);
    const cur = (await getSetting<AdsSetup>(ADS_SETUP_KEY)) ?? setup;
    const next = { ...cur, dryRun: plan, updatedAt: deps.now.toISOString() };
    await setSetting(ADS_SETUP_KEY, next);
    return next;
  }
  const token = await deps.token();
  const conn = await deps.connection();
  if (!token || !conn?.pageId) {
    await ctx.log.warn(`RoamGem-reclame: links niet bijgewerkt (${!token ? "geen Meta-token" : "geen Facebook-pagina gekoppeld"})`, undefined, ctx.taskId);
    return setup;
  }
  const g: Graph = (method, path, fields) => call(deps, token, method, path, fields);
  const done: string[] = [];
  try {
    for (const v of todo) {
      await relinkAd(v, work.ads[v.name], account, conn, work, g, deps);
      done.push(v.name);
      await save();
    }
  } catch (err) {
    const e = err as GraphError;
    await ctx.log.warn(`RoamGem-reclame: nieuwe link geweigerd door Meta: ${e.message}${done.length ? ` (al klaar: ${done.join(", ")})` : ""}`, undefined, ctx.taskId);
    if (e.code === undefined) throw err; // a network hiccup or a video still processing: the task is retried
    return save();
  }
  const line = `RoamGem-reclame: ${done.length} advertentie${done.length === 1 ? "" : "s"} landen nu op de planner met de route van hun video (${done.join(", ")}); Meta keurt ze opnieuw`;
  await ctx.log.info(line, undefined, ctx.taskId);
  await deps.digest(line);
  if (deps.afterStart) await deps.afterStart().catch((err) => ctx.log.warn(`RoamGem-reclame: nakijken niet ingepland (${(err as Error).message.slice(0, 160)})`, undefined, ctx.taskId));
  return save();
}

/**
 * Add the approved videos that have no ad yet to the RUNNING ad set (24 Dec, Jarne: "Ja, dat is goed. Doe maar." on
 * RoamGem 48-50, inside the same €8/day and €168). Task routify:ads_add, POST /api/roamgem/ads/add, after the videos were
 * appended with POST /api/roamgem/ads/videos/add. Per missing ad (looked up by name in the ad set first, so a re-run or
 * an ad an earlier crashed run made is never created twice): upload the video (or reuse one by title), the creative with
 * the same headline, button, UTM and pixel as the story ads and its own link (adLandingUrl), the ad PAUSED; then only
 * that new ad is switched on, and only while the test runs (setup "active"); a paused test keeps it paused until Start.
 * Unlike ads_start it never sends anything to the campaign, the ad set or the existing ads (no status, budget, cap or
 * targeting), so a pause by Jarne or the planner watch stays. DRY_RUN lists the calls. Then the read-back is queued.
 */
export async function addMissingAds(ctx: Pick<TaskContext, "log" | "taskId">, deps: ManagerDeps = realManagerDeps()): Promise<AdsSetup> {
  const setup = await getSetting<AdsSetup>(ADS_SETUP_KEY);
  if (!setup?.campaignId || !setup.adsetId) {
    await ctx.log.info("RoamGem-reclame: geen lopende campagne om advertenties aan toe te voegen (eerst Start de test)", undefined, ctx.taskId);
    return setup ?? emptySetup(deps.now);
  }
  const settings = await managerSettings();
  const account = setup.adAccountId ?? settings.adAccountId;
  const { videos, missing } = pickAdVideos(await deps.library(), settings.videos ?? []);
  const work: AdsSetup = { ...setup, videos: { ...setup.videos }, creatives: { ...setup.creatives }, ads: { ...setup.ads }, links: { ...setup.links } };
  const todo = videos.filter((v) => !work.ads[v.name]);
  // Store only what this run owns: a status or pause written meanwhile (Jarne's pause button) always stays.
  const save = async (extra: Partial<AdsSetup> = {}) => {
    const cur = (await getSetting<AdsSetup>(ADS_SETUP_KEY)) ?? setup;
    const next = { ...cur, videos: work.videos, creatives: work.creatives, ads: { ...cur.ads, ...work.ads }, links: work.links, ...extra, updatedAt: deps.now.toISOString() };
    await setSetting(ADS_SETUP_KEY, next);
    return next;
  };
  if (!todo.length) {
    await ctx.log.info(`RoamGem-reclame: geen nieuwe advertenties toe te voegen${missing.length ? ` (ongeldig: ${missing.join(", ")})` : ""}`, undefined, ctx.taskId);
    return setup;
  }
  if (!account) {
    await ctx.log.warn("RoamGem-reclame: geen advertentieaccount bekend, niets toegevoegd", undefined, ctx.taskId);
    return setup;
  }
  const pixelId = settings.pixelId?.trim() || DEFAULT_PIXEL_ID;
  if (deps.dryRun) {
    const plan = todo.flatMap((v) => [
      { method: "POST", path: `${account}/advideos`, fields: { file_url: v.videoUrl, name: v.name, title: v.name } },
      { method: "POST", path: `${account}/adcreatives`, fields: creativeFields(v, { videoId: `<video_${v.name}>`, imageUrl: "<thumbnail>", pageId: "<page_id>", instagramId: "<instagram_user_id>" }) },
      { method: "POST", path: `${account}/ads`, fields: adFields(v.name, setup.adsetId!, `<creative_${v.name}>`, pixelId) },
    ]);
    for (const p of plan) await ctx.log.info(`DRY_RUN RoamGem-reclame ${p.method} ${p.path} ${JSON.stringify(p.fields)}`, undefined, ctx.taskId);
    const cur = (await getSetting<AdsSetup>(ADS_SETUP_KEY)) ?? setup;
    const next = { ...cur, dryRun: plan, updatedAt: deps.now.toISOString() };
    await setSetting(ADS_SETUP_KEY, next);
    return next;
  }
  const token = await deps.token();
  const conn = await deps.connection();
  if (!token || !conn?.pageId) {
    await ctx.log.warn(`RoamGem-reclame: niets toegevoegd (${!token ? "geen Meta-token" : "geen Facebook-pagina gekoppeld"})`, undefined, ctx.taskId);
    return setup;
  }
  const g: Graph = (method, path, fields) => call(deps, token, method, path, fields);
  const added: string[] = [];
  const found: string[] = [];
  try {
    const existing = await g<{ data?: { id: string; name: string }[] }>("GET", `${setup.adsetId}/ads`, { fields: "id,name", limit: "100" });
    for (const v of todo) {
      const hit = existing.data?.find((a) => a.name === v.name);
      if (hit) {
        // Made by an earlier run that stopped before recording it: recorded, never touched (ads_links fixes its link).
        work.ads[v.name] = hit.id;
        found.push(v.name);
        await save();
        continue;
      }
      const cached = work.creatives[v.name] && linkOf(work, v.name) === v.link ? work.creatives[v.name] : null;
      const creativeId = cached ?? (await makeCreative(v, account, conn, work, g, deps, () => save()));
      work.creatives[v.name] = creativeId;
      work.links = { ...work.links, [v.name]: v.link };
      await save();
      const adId = (await g<{ id: string }>("POST", `${account}/ads`, adFields(v.name, setup.adsetId, creativeId, pixelId))).id;
      work.ads[v.name] = adId;
      await save();
      // Switched on only while the test runs (read fresh: a pause pressed meanwhile wins).
      const latest = await getSetting<AdsSetup>(ADS_SETUP_KEY);
      if (latest?.status === "active") await g("POST", adId, { status: "ACTIVE" });
      added.push(v.name);
    }
  } catch (err) {
    const e = err as GraphError;
    await ctx.log.warn(`RoamGem-reclame: advertentie toevoegen geweigerd door Meta: ${e.message}${added.length ? ` (al klaar: ${added.join(", ")})` : ""}`, undefined, ctx.taskId);
    if (e.code === undefined) throw err; // a network hiccup or a video still processing: the task is retried
    return save();
  }
  const done = await save();
  const on = done.status === "active";
  const line = `RoamGem-reclame: ${added.length} advertentie${added.length === 1 ? "" : "s"} toegevoegd aan de lopende test (${added.join(", ") || "geen"})${found.length ? `; al in Meta: ${found.join(", ")}` : ""}; ${on ? "aan, Meta keurt ze eerst" : "staan op pauze zoals de test"}; zelfde €${settings.dailyEur} per dag en limiet`;
  await ctx.log.info(line, undefined, ctx.taskId);
  await deps.digest(line);
  if (deps.afterStart) await deps.afterStart().catch((err) => ctx.log.warn(`RoamGem-reclame: nakijken niet ingepland (${(err as Error).message.slice(0, 160)})`, undefined, ctx.taskId));
  return done;
}

const REPLACED = "vervangen door: ";
/**
 * Only these ads run (29 Dec, Jarne: "zet de reclame dingen weer aan met de nieuwe video"): every other ad of the main ad
 * set is paused and stays off at the next Start; the trip rules judge the new round only. Never switches anything on. An
 * ad replaced earlier and named now may run again at the next Start (one a stop rule paused may not).
 */
export async function onlyTheseAds(names: string[], ctx: Pick<TaskContext, "log" | "taskId">, deps: ManagerDeps = realManagerDeps()): Promise<string[]> {
  const setup = await getSetting<AdsSetup>(ADS_SETUP_KEY);
  const unknown = names.filter((n) => !setup?.ads?.[n]);
  if (!setup || !names.length || unknown.length) throw new Error(`geen advertentie met deze naam: ${unknown.join(", ") || "(leeg)"}`);
  const back = new Set(names.map((n) => setup.ads[n]));
  const kept = (setup.paused ?? []).filter((p) => !(back.has(p.id) && p.reason.startsWith(REPLACED)));
  await setSetting(ADS_SETUP_KEY, { ...setup, paused: kept });
  const off = new Set(kept.filter((p) => p.level !== "campaign").map((p) => p.id));
  const done: string[] = [];
  for (const [name, id] of Object.entries(setup.ads)) {
    if (back.has(id) || off.has(id)) continue;
    if (await pauseObject(id, `${REPLACED}${names.join(", ")}`, ctx, deps, "ad")) done.push(name);
  }
  const raw = (await getSetting<Record<string, unknown>>(ADS_SETTINGS_KEY)) ?? {};
  await setSetting(ADS_SETTINGS_KEY, { ...raw, round: { start: pragueClock(deps.now).day, ads: names } });
  return done;
}

/** Pause one object (stop rule or Jarne's pause button). Only ever sets PAUSED. DRY_RUN logs instead. */
export async function pauseObject(id: string, reason: string, ctx: Pick<TaskContext, "log" | "taskId">, deps: ManagerDeps = realManagerDeps(), level = "ad"): Promise<boolean> {
  if (deps.dryRun) {
    await ctx.log.info(`DRY_RUN RoamGem-reclame POST ${id} {"status":"PAUSED"} (${reason})`, undefined, ctx.taskId);
    return false;
  }
  const token = await deps.token();
  if (!token) return false;
  await call(deps, token, "POST", id, { status: "PAUSED" });
  const setup = (await getSetting<AdsSetup>(ADS_SETUP_KEY)) ?? emptySetup(deps.now);
  const paused = [{ at: deps.now.toISOString(), level, id, reason: reason.slice(0, 200) }, ...(setup.paused ?? [])].slice(0, 30);
  await setSetting(ADS_SETUP_KEY, { ...setup, paused, ...(level === "campaign" ? { status: "paused", pausedAt: deps.now.toISOString(), note: reason.slice(0, 200), pausePending: undefined } : {}), updatedAt: deps.now.toISOString() });
  await ctx.log.info(`RoamGem-reclame: ${level} ${id} gepauzeerd (${reason.slice(0, 160)})`, undefined, ctx.taskId);
  return true;
}

/**
 * Jarne's pause button: the whole campaign off. `reason` is given by the planner watch (24 Dec: "planner down: credit"),
 * which resumes only a campaign that still carries exactly its own reason.
 */
export async function pauseAdsTest(ctx: Pick<TaskContext, "log" | "taskId">, deps: ManagerDeps = realManagerDeps(), reason = "gepauzeerd met de knop op het dashboard"): Promise<AdsSetup> {
  const setup = (await getSetting<AdsSetup>(ADS_SETUP_KEY)) ?? emptySetup(deps.now);
  if (!setup.campaignId) return setup;
  try {
    await pauseObject(setup.campaignId, reason, ctx, deps, "campaign");
  } catch (err) {
    // 28 Dec: with a failed payment Meta locks the account for changes, yet the ads run again by themselves once it is paid.
    const cur = (await getSetting<AdsSetup>(ADS_SETUP_KEY)) ?? setup;
    await setSetting(ADS_SETUP_KEY, { ...cur, pausePending: cur.pausePending ?? { at: deps.now.toISOString(), reason }, updatedAt: deps.now.toISOString() });
    if (!cur.pausePending) await ctx.log.warn(`RoamGem-reclame: Meta weigert de pauze nog (${(err as Error).message.slice(0, 160)}); elke 5 minuten opnieuw tot het lukt`, undefined, ctx.taskId);
  }
  return (await getSetting<AdsSetup>(ADS_SETUP_KEY)) ?? setup;
}

/** Every 5 minutes (with the planner watch): a pause Meta refused is tried again until it holds. */
export async function retryPendingPause(ctx: Pick<TaskContext, "log" | "taskId">, deps: ManagerDeps = realManagerDeps()): Promise<void> {
  const setup = await getSetting<AdsSetup>(ADS_SETUP_KEY);
  if (setup?.pausePending) await pauseAdsTest(ctx, deps, setup.pausePending.reason);
}

/**
 * Read the live campaign back from Meta and check it against what Jarne approved (rule "Ad videos first", 22 Dec:
 * placements, countries, ages, budget, cap, texts, button, link, UTM, pixel). Only GETs, then on a real mismatch that can
 * spend wrongly it pauses the affected ad (or the campaign for a campaign/ad set mismatch) with pauseObject. It never
 * switches anything on and never raises a budget or cap. Stored as setup.verify; one log line; a digest line when it
 * paused something or the mismatches changed. A refusal from Meta is stored as a note, not thrown.
 */
export async function verifyAdsLive(ctx: Pick<TaskContext, "log" | "taskId">, deps: ManagerDeps = realManagerDeps()): Promise<VerifyResult> {
  const at = deps.now.toISOString();
  const setup = await getSetting<AdsSetup>(ADS_SETUP_KEY);
  if (!setup?.campaignId) return { at, ok: false, mismatches: [], review: [], note: "geen campagne om na te kijken" };
  const store = async (v: VerifyResult) => {
    const cur = (await getSetting<AdsSetup>(ADS_SETUP_KEY)) ?? setup;
    await setSetting(ADS_SETUP_KEY, { ...cur, verify: v });
    return v;
  };
  const token = await deps.token();
  if (!token) {
    await ctx.log.warn("RoamGem-reclame niet nagekeken in Meta: geen Meta-token", undefined, ctx.taskId);
    return store({ at, ok: false, mismatches: [], review: [], note: "geen Meta-token" });
  }
  const g = <T>(path: string, fields: Fields) => call<T>(deps, token, "GET", path, fields);
  let campaign: LiveCampaign | null;
  let adset: LiveAdset | null = null;
  let ads: LiveAd[] = [];
  let rtLive: Awaited<ReturnType<typeof readRetargetLive>> = null;
  try {
    campaign = await g<LiveCampaign>(setup.campaignId, { fields: "status,effective_status,objective,daily_budget,spend_cap" });
    campaign = { ...campaign, id: setup.campaignId };
    if (setup.adsetId) {
      adset = { ...(await g<LiveAdset>(setup.adsetId, { fields: "status,effective_status,optimization_goal,targeting,dsa_beneficiary,dsa_payor" })), id: setup.adsetId };
      ads = (await g<{ data?: LiveAd[] }>(`${setup.adsetId}/ads`, { fields: "name,status,effective_status,issues_info,ad_review_feedback,creative{object_story_spec,url_tags},tracking_specs", limit: "100" })).data ?? [];
    }
    // 24 Dec: the retargeting set inside the same campaign is read back too (agents/roamgemRetarget.ts).
    rtLive = await readRetargetLive(g, setup);
  } catch (err) {
    const e = err as GraphError;
    await ctx.log.warn(`RoamGem-reclame niet nagekeken in Meta: ${e.message}`, undefined, ctx.taskId);
    if (e.code === undefined) throw err; // a network hiccup: the task is retried once
    return store({ at, ok: false, mismatches: [], review: [], note: `Meta weigerde: ${e.message}` });
  }

  const settings = await managerSettings();
  const { videos } = pickAdVideos(await deps.library(), settings.videos ?? []);
  const expected = expectedLive({ settings, videos, setup });
  const live = { campaign, adset, ads };
  const main = compareLive(expected, live);
  const rtAd = expected.ads.find((a) => a.name === RETARGET_SOURCE_AD) ?? null;
  const rtMis = rtLive ? retargetMismatches(setup, rtLive, campaign?.status === "ACTIVE", rtAd, expected) : [];
  const mismatches = [...main, ...rtMis];
  const review = reviewOf({ ...live, ads: [...ads, ...(rtLive?.ads ?? [])] });

  // Pause what can spend wrongly: the ad itself, or the whole campaign for a campaign/ad set mismatch.
  const paused: string[] = [];
  const toPause = main.filter((m) => m.pause);
  const why = (ms: Mismatch[]) => `nagekeken in Meta: ${ms.map((m) => `${m.name} ${m.field}`).join(", ")} wijkt af van wat Jarne goedkeurde`;
  const top = toPause.filter((m) => m.level !== "ad");
  if (top.length) {
    if (await pauseObject(setup.campaignId, why(top), ctx, deps, "campaign").catch(() => false)) paused.push(`campagne ${settings.campaign ?? "roamgem-test-jan"}`);
  } else {
    const byAd = new Map<string, Mismatch[]>();
    for (const m of toPause) if (m.id) byAd.set(m.id, [...(byAd.get(m.id) ?? []), m]);
    for (const [id, ms] of byAd) if (await pauseObject(id, why(ms), ctx, deps, "ad").catch(() => false)) paused.push(`ad ${ms[0].name}`);
  }
  // The retargeting set or its ad is paused on its own; the prospecting part keeps running.
  const rtBy = new Map<string, Mismatch[]>();
  for (const m of rtMis) if (m.pause && m.id) rtBy.set(m.id, [...(rtBy.get(m.id) ?? []), m]);
  for (const [id, ms] of rtBy) if (await pauseObject(id, why(ms), ctx, deps, ms[0].level).catch(() => false)) paused.push(`${ms[0].level} ${ms[0].name}`);

  const n = mismatches.length;
  const result: VerifyResult = { at, ok: n === 0, mismatches, review, ...(paused.length ? { paused } : {}) };
  const pending = review.filter((r) => r.effectiveStatus === "PENDING_REVIEW").length;
  const list = mismatches.slice(0, 6).map((m) => `${m.name}: ${m.field}`).join(", ");
  const line = n === 0
    ? `RoamGem-reclame nagekeken in Meta: alles klopt (${ads.length} advertenties${pending ? `; ${pending} in controle bij Meta` : ""})`
    : `RoamGem-reclame nagekeken in Meta: ${n} afwijking${n === 1 ? "" : "en"} (${list})${paused.length ? `; zelf gepauzeerd: ${paused.join(", ")}` : ""}`;
  await (n ? ctx.log.warn(line, undefined, ctx.taskId) : ctx.log.info(line, undefined, ctx.taskId));
  const key = (ms: Mismatch[]) => ms.map((m) => `${m.id ?? m.name}:${m.field}`).sort().join("|");
  if (n && (paused.length || key(mismatches) !== key(setup.verify?.mismatches ?? []))) await deps.digest(line);
  return store(result);
}

/** Once a day from the watcher run: queue the read-back when the Brain runs a campaign and it was not checked today. */
export async function verifyDueToday(now: Date, enqueue: () => Promise<void> = enqueueAdsVerify): Promise<boolean> {
  const s = await getSetting<AdsSetup>(ADS_SETUP_KEY);
  if (!s?.campaignId || (s.status !== "active" && s.status !== "paused" && !leadRunning(await getSetting<LeadSetup>(LEAD_SETUP_KEY)))) return false;
  if (s.verify?.at && pragueClock(new Date(s.verify.at)).day === pragueClock(now).day) return false;
  await enqueue();
  return true;
}
