// RoamGem, the campaign that asks Meta for a planned trip (31 Dec; rules and payloads in lib/roamgemLead.ts).
//   ads_lead_build  (POST /api/roamgem/ads/lead/build)  builds campaign, ad set and ad, all PAUSED. Never switches on.
//   POST /api/roamgem/ads/lead/start                    only asks Jarne (approval kind roamgem_lead_start).
//   ads_lead_start  (queued by his yes)                 checks the approval, reads everything at Meta, pauses the first
//                                                       campaign, confirms that, and only then switches this one on.
//   ads_lead_resume (planner watch)                     back on after a planner outage, same approval and same window.
// Money first: a missing, failed or odd answer from Meta means nothing is switched on. No schedule starts any of these.
import { db, getSetting, updateSetting } from "../db.js";
import { requestApproval } from "../lib/approvals.js";
import { urgent } from "../lib/notify.js";
import { PAUSE_REASON, PLANNER_INCIDENT_KEY } from "../lib/plannerWatch.js";
import { ADS_STATE_KEY, type AdsState } from "../lib/roamgemAds.js";
import {
  ADS_SETUP_KEY, DEFAULT_PIXEL_ID, type ExpectedLive, type Fields, type LiveAd, type LiveAdset, type LiveCampaign, type LiveTree, type Mismatch, type VerifyLike,
  adFields, capFix, compareLive, expectedLive, pickAdVideos, reviewOf,
} from "../lib/roamgemAdsPlan.js";
import {
  LEAD_AD_NAME, LEAD_APPROVAL_KIND, LEAD_APPROVAL_MAX_AGE_MS, LEAD_SETUP_KEY, LEAD_SOURCE_AD, LEAD_TEST, type LeadSetup,
  leadAdsetFields, leadCampaignFields, leadCampaignName, leadCreativeFields, leadCreativeOver, leadDetails, leadRunning, leadStop, leadVariant, sharedBudget,
  testWindow, windowFields, windowMismatch,
} from "../lib/roamgemLead.js";
import { type AdsSetup, type Graph, GraphError, type ManagerDeps, call, makeCreative, managerSettings, pauseObject, readSpendCents, realManagerDeps } from "./roamgemAdsManager.js";
import type { TaskContext } from "./types.js";

type Ctx = Pick<TaskContext, "log" | "taskId">;
const NONE: LeadSetup = { status: "none" };
/** A reason not to go on: nothing is switched on and the reason is shown. */
class Refuse extends Error {}

export const leadSetupView = async () => (await getSetting<LeadSetup>(LEAD_SETUP_KEY)) ?? NONE;
const update = (now: Date, fn: (cur: LeadSetup) => Partial<LeadSetup>) =>
  updateSetting<LeadSetup>(LEAD_SETUP_KEY, (cur) => ({ ...(cur ?? NONE), ...fn(cur ?? NONE), updatedAt: now.toISOString() }));

async function graphOf(deps: ManagerDeps): Promise<Graph> {
  const token = await deps.token();
  if (!token) throw new Refuse("geen Meta-token");
  return (method, path, fields) => call(deps, token, method, path, fields);
}

/** The approved video with its text and link, the settings, and the first campaign's setup. */
async function plan(deps: ManagerDeps) {
  const [settings, old] = [await managerSettings(), await getSetting<AdsSetup>(ADS_SETUP_KEY)];
  const video = pickAdVideos(await deps.library(), settings.videos ?? []).videos.find((v) => v.name === LEAD_SOURCE_AD);
  if (!video) throw new Refuse(`${LEAD_SOURCE_AD} staat niet bij de goedgekeurde advertentievideo's`);
  const account = old?.adAccountId ?? settings.adAccountId;
  if (!old?.campaignId || !account) throw new Refuse("de eerste campagne is niet bekend; zonder haar uitgaven start er niets");
  return { settings, video, account, oldId: old.campaignId, oldStatus: old.status, videos: old.videos, pixelId: settings.pixelId?.trim() || DEFAULT_PIXEL_ID, base: settings.campaign ?? "" };
}
type Plan = Awaited<ReturnType<typeof plan>>;

/** What both campaigns spent so far, and what is left for this one. The first one has spent: "no rows" is an odd answer. */
async function budgetNow(g: Graph, p: Plan, ownId?: string) {
  const old = await readSpendCents(g, p.oldId);
  if (typeof old !== "number") throw new Refuse("wat de eerste campagne uitgaf is niet leesbaar bij Meta");
  const own = ownId ? await readSpendCents(g, ownId) : 0;
  if (own === null) throw new Refuse("wat de nieuwe campagne uitgaf is niet leesbaar bij Meta");
  const b = sharedBudget(p.settings, old, own === "none" ? 0 : own);
  if (!b.ok) throw new Refuse(b.reason);
  return b;
}

async function readTree(g: Graph, s: LeadSetup): Promise<LiveTree> {
  const campaign = await g<LiveCampaign>("GET", s.campaignId!, { fields: "status,effective_status,objective,daily_budget,spend_cap" });
  const adset = await g<LiveAdset>("GET", s.adsetId!, { fields: "status,effective_status,optimization_goal,promoted_object,targeting,dsa_beneficiary,dsa_payor,start_time,end_time" });
  const ads = (await g<{ data?: LiveAd[] }>("GET", `${s.adsetId}/ads`, { fields: "name,status,effective_status,issues_info,ad_review_feedback,creative{object_story_spec,url_tags},tracking_specs", limit: "100" })).data;
  if (!Array.isArray(ads)) throw new Refuse("de advertenties zijn niet leesbaar bij Meta");
  return { campaign: { ...campaign, id: s.campaignId! }, adset: { ...adset, id: s.adsetId! }, ads };
}

function compareTree(p: Plan, s: LeadSetup, live: LiveTree, status: ExpectedLive["status"], capCents: number): Mismatch[] {
  const expected = { ...expectedLive({ settings: p.settings, videos: [{ ...p.video, name: LEAD_AD_NAME }], setup: null }), status, dailyCents: s.dailyCents ?? 0, capCents, variant: leadVariant(p.base) };
  const on = live.campaign?.status === "ACTIVE";
  // On while nobody approved it, or while it was paused: that can spend, so it goes off.
  const out = compareLive(expected, live).map((m) => (m.level === "campaign" && m.field === "status" && status === "PAUSED" ? { ...m, pause: on } : m));
  return [...out, ...windowMismatch(s, live.adset!, on)];
}
const words = (ms: Mismatch[]) => ms.slice(0, 6).map((m) => `${m.name} ${m.field}`).join(", ");

/** Build everything PAUSED (or find it by name). Safe to re-run; a running or finished test is left alone. */
export async function buildLead(ctx: Ctx, deps: ManagerDeps = realManagerDeps()): Promise<LeadSetup> {
  const prev = await leadSetupView();
  if (leadRunning(prev) || prev.endsAt) {
    await ctx.log.info("RoamGem-test op geplande reizen: bestaat al en is gestart; niets opnieuw gebouwd", undefined, ctx.taskId);
    return prev;
  }
  try {
    const p = await plan(deps);
    const name = leadCampaignName(p.base);
    if (deps.dryRun) {
      const b = sharedBudget(p.settings, 0);
      if (!b.ok) throw new Refuse(b.reason);
      const calls: { method: string; path: string; fields: Fields }[] = [
        { method: "POST", path: `${p.account}/campaigns`, fields: leadCampaignFields(name, b.dailyCents, b.capCents) },
        { method: "POST", path: `${p.account}/adsets`, fields: leadAdsetFields("<campaign_id>", p.settings, p.pixelId, deps.now) },
        { method: "POST", path: `${p.account}/adcreatives`, fields: leadCreativeFields(p.video, { videoId: p.videos[LEAD_SOURCE_AD] ?? "<video>", imageUrl: "<thumbnail>", pageId: "<page_id>", instagramId: "<instagram_user_id>" }, p.base) },
        { method: "POST", path: `${p.account}/ads`, fields: adFields(LEAD_AD_NAME, "<adset_id>", "<creative_id>", p.pixelId) },
      ];
      for (const c of calls) await ctx.log.info(`DRY_RUN RoamGem-reclame ${c.method} ${c.path} ${JSON.stringify(c.fields)}`, undefined, ctx.taskId);
      return await update(deps.now, () => ({ status: "dry_run", note: `DRY_RUN: ${calls.length} aanroepen gelogd, niets naar Meta gestuurd (limiet nog zonder wat al uitgegeven is)`, dryRun: calls }));
    }
    const g = await graphOf(deps);
    const conn = await deps.connection();
    if (!conn?.pageId) throw new Refuse("geen Facebook-pagina RoamGem gekoppeld");
    const b = await budgetNow(g, p);
    await update(deps.now, () => ({ status: "building", note: "bezig met opbouwen", dryRun: undefined }));

    const byName = async (path: string, want: string, fields: Fields = {}) => {
      const r = await g<{ data?: { id: string; name: string }[] }>("GET", path, { fields: "id,name", limit: "100", ...fields });
      if (!Array.isArray(r.data)) throw new Refuse("Meta gaf geen leesbare lijst; niets gebouwd");
      return r.data.find((x) => x.name === want)?.id;
    };
    const make = async (path: string, fields: Fields) => {
      const id = (await g<{ id?: string }>("POST", path, fields)).id;
      if (!id) throw new Refuse(`Meta gaf geen nummer terug voor ${path.split("/")[1]}`);
      return id;
    };
    const campaignId = (await byName(`${p.account}/campaigns`, name, { filtering: JSON.stringify([{ field: "name", operator: "EQUAL", value: name }]) }))
      ?? (await make(`${p.account}/campaigns`, leadCampaignFields(name, b.dailyCents, b.capCents)));
    await update(deps.now, () => ({ campaignId, dailyCents: b.dailyCents, capCents: b.capCents }));
    // Left from an earlier build: only ever lowered.
    const fix = capFix(await g<{ spend_cap?: string; daily_budget?: string }>("GET", campaignId, { fields: "spend_cap,daily_budget" }), b.dailyCents, b.capCents);
    if (fix) await g("POST", campaignId, fix);
    const adsetId = (await byName(`${campaignId}/adsets`, name)) ?? (await make(`${p.account}/adsets`, leadAdsetFields(campaignId, p.settings, p.pixelId, deps.now)));
    await update(deps.now, () => ({ adsetId }));
    let adId = await byName(`${adsetId}/ads`, LEAD_AD_NAME);
    if (!adId) {
      const cached = (await leadSetupView()).creativeId;
      const creativeId = cached ?? (await makeCreative(p.video, p.account, conn, { videos: { ...p.videos } }, g, deps, async () => undefined, leadCreativeOver(p.base)));
      await update(deps.now, () => ({ creativeId }));
      adId = await make(`${p.account}/ads`, adFields(LEAD_AD_NAME, adsetId, creativeId, p.pixelId));
    }
    const built = await update(deps.now, () => ({ adId }));
    const v = await verifyLead(ctx, deps);
    if (!v?.ok) throw new Refuse(`gebouwd, maar bij Meta wijkt af: ${words(v?.mismatches ?? [])}`);
    await ctx.log.info(`RoamGem-test op geplande reizen klaar, gepauzeerd (campagne ${name}, limiet €${b.capCents / 100}); starten vraagt Jarnes ja`, undefined, ctx.taskId);
    return await update(deps.now, () => ({ status: "ready", note: "klaar en gepauzeerd; start pas na jouw ja", adId: built.adId }));
  } catch (err) {
    const e = err as GraphError;
    await ctx.log.warn(`RoamGem-test op geplande reizen niet gebouwd: ${e.message}`, undefined, ctx.taskId);
    const s = await update(deps.now, () => ({ status: "blocked", note: e.message }));
    if (err instanceof Refuse || e.code !== undefined) return s;
    throw err; // a network hiccup: the task is retried
  }
}

/** The start button: only ASKS Jarne. His yes queues ads_lead_start (executor in agents/routify.ts). */
export async function requestLeadStart(deps: ManagerDeps = realManagerDeps()): Promise<{ ok: boolean; message: string }> {
  const s = await leadSetupView();
  if (s.status !== "ready" && s.status !== "paused") return { ok: false, message: `Nog niet klaar om te starten (${s.note ?? s.status})` };
  if (s.endsAt && deps.now.getTime() >= Date.parse(s.endsAt)) return { ok: false, message: "De testweek is voorbij" };
  if (await db.approval.findFirst({ where: { kind: LEAD_APPROVAL_KIND, status: "pending" } })) return { ok: true, message: "De vraag staat al bij Beslissingen" };
  let p: Plan;
  try { p = await plan(deps); } catch (err) { return { ok: false, message: (err as Error).message }; }
  const daily = s.dailyCents ?? LEAD_TEST.maxDailyCents;
  await requestApproval({
    agentId: "routify", kind: LEAD_APPROVAL_KIND, title: "RoamGem-reclame: de test op geplande reizen starten (7 dagen, €8 per dag)",
    details: leadDetails(p.video, daily, s.capCents ?? 0), amountCents: daily * LEAD_TEST.days, currency: "EUR",
    payload: { campaignId: s.campaignId, videoUrl: p.video.videoUrl },
  });
  return { ok: true, message: "De vraag staat bij Beslissingen; er start niets tot je ja zegt" };
}

async function checkApproval(id: string, s: LeadSetup, now: Date): Promise<void> {
  const a = await db.approval.findUnique({ where: { id } });
  if (!a || a.kind !== LEAD_APPROVAL_KIND || !["approved", "executed"].includes(a.status) || !a.decidedAt) throw new Refuse("geen goedkeuring van Jarne");
  if ((a.payload as { campaignId?: string } | null)?.campaignId !== s.campaignId) throw new Refuse("de goedkeuring hoort bij een andere campagne");
  if (now.getTime() - a.decidedAt.getTime() > LEAD_APPROVAL_MAX_AGE_MS) throw new Refuse("de goedkeuring is ouder dan een dag; vraag ze opnieuw");
  if (s.pausedAt && Date.parse(s.pausedAt) >= a.decidedAt.getTime()) throw new Refuse("na de goedkeuring gepauzeerd");
}

/** ads_lead_start (with Jarne's approval) and ads_lead_resume (after a planner outage, `approvalId` null). */
export async function switchOnLead(ctx: Ctx, approvalId: string | null, deps: ManagerDeps = realManagerDeps()): Promise<LeadSetup> {
  const prev = await leadSetupView();
  if (prev.status === "active") return prev;
  let mayBeOn = false;
  const back = (note?: string) => update(deps.now, (cur) => (cur.status === "starting" ? { status: prev.endsAt || prev.status === "paused" ? "paused" : "ready", note: note ?? prev.note } : {}));
  try {
    if (!["ready", "paused", "starting"].includes(prev.status) || !prev.campaignId || !prev.adsetId || !prev.adId) throw new Refuse(`niet klaar om te starten (${prev.status})`);
    if (approvalId) await checkApproval(approvalId, prev, deps.now);
    else if (!prev.approvalId || !prev.endsAt || prev.note !== PAUSE_REASON) throw new Refuse("geen goedkeuring van Jarne");
    if (prev.endsAt && deps.now.getTime() >= Date.parse(prev.endsAt)) throw new Refuse("de testweek is voorbij");
    if ((await getSetting<{ status?: string }>(PLANNER_INCIDENT_KEY))?.status === "down") throw new Refuse("de RoamGem-planner ligt plat");
    if (deps.dryRun) {
      await ctx.log.info(`DRY_RUN RoamGem-reclame: test op geplande reizen (${prev.campaignId}) niet aangezet`, undefined, ctx.taskId);
      return prev;
    }
    await update(deps.now, () => ({ status: "starting", note: "bezig met starten", pausePending: undefined }));

    // 1. Read everything first. Whatever cannot be read or differs stops here: nothing was changed yet.
    const p = await plan(deps);
    const g = await graphOf(deps);
    const acct = await g<{ currency?: string; account_status?: number; timezone_offset_hours_utc?: number }>("GET", p.account, { fields: "currency,account_status,timezone_offset_hours_utc" });
    if (acct.currency !== "EUR" || acct.account_status !== 1) throw new Refuse(`het advertentieaccount is niet actief of rekent niet in euro (status ${acct.account_status}, ${acct.currency})`);
    const window = testWindow(deps.now, acct.timezone_offset_hours_utc);
    if (!prev.endsAt && !window) throw new Refuse("de tijdzone van het advertentieaccount is niet leesbaar");
    await budgetNow(g, p, prev.campaignId);
    const wrong = compareTree(p, prev, await readTree(g, prev), "PAUSED", prev.capCents ?? 0);
    if (wrong.length) throw new Refuse(`bij Meta wijkt af van wat Jarne goedkeurde: ${words(wrong)}`);

    // 2. The first campaign off, confirmed by Meta, before anything else.
    const oldLive = await g<{ status?: string }>("GET", p.oldId, { fields: "status" });
    if (!["ACTIVE", "PAUSED"].includes(oldLive.status ?? "") || p.oldStatus === "building") throw new Refuse("de stand van de eerste campagne is niet leesbaar of ze wordt net gestart");
    if (oldLive.status !== "PAUSED" || p.oldStatus === "active") await pauseObject(p.oldId, "vervangen door de test op geplande reizen", ctx, deps, "campaign");
    const oldNow = await g<{ status?: string; effective_status?: string }>("GET", p.oldId, { fields: "status,effective_status" });
    if (oldNow.status !== "PAUSED" || !oldNow.effective_status || oldNow.effective_status === "ACTIVE") throw new Refuse("Meta bevestigt niet dat de eerste campagne uit staat");

    // 3. The money left after that pause, and the window; then read back what Meta made of it.
    const b = await budgetNow(g, p, prev.campaignId);
    const fix = capFix({ spend_cap: prev.capCents, daily_budget: prev.dailyCents }, b.dailyCents, b.capCents);
    if (fix) await g("POST", prev.campaignId, fix);
    let set: LeadSetup = { ...prev, dailyCents: Math.min(prev.dailyCents ?? b.dailyCents, b.dailyCents), capCents: Math.min(prev.capCents ?? b.capCents, b.capCents) };
    if (!prev.endsAt) {
      await g("POST", prev.adsetId, windowFields(window!.start));
      set = { ...set, startsAt: window!.start.toISOString(), endsAt: window!.end.toISOString() };
    }
    const tree = await readTree(g, set);
    const still = compareTree(p, set, tree, "PAUSED", set.capCents!);
    if (still.length) throw new Refuse(`na het instellen wijkt bij Meta af: ${words(still)}`);
    const startsAt = Date.parse((tree.adset as { start_time?: string }).start_time ?? "");
    if (!(Math.abs(startsAt - Date.parse(set.startsAt!)) <= 60_000)) throw new Refuse("Meta nam de startdatum niet over");

    await update(deps.now, () => ({ dailyCents: set.dailyCents, capCents: set.capCents, startsAt: set.startsAt, endsAt: set.endsAt, ...(approvalId ? { approvalId } : {}) }));

    // 4. On: the ad, the ad set, the campaign last. A pause pressed meanwhile wins.
    if ((await leadSetupView()).status !== "starting") throw new Refuse("intussen gepauzeerd");
    await g("POST", prev.adId, { status: "ACTIVE" });
    await g("POST", prev.adsetId, { status: "ACTIVE" });
    mayBeOn = true;
    await g("POST", prev.campaignId, { status: "ACTIVE" });
    const done = await update(deps.now, (cur) => ({
      ...(cur.status === "starting" ? { status: "active" as const, note: `loopt tot ${set.endsAt!.slice(0, 10)}`, pausedAt: undefined } : { pausePending: { at: deps.now.toISOString(), reason: cur.note ?? "gepauzeerd tijdens het starten" } }),
    }));
    if (done.status !== "active") { await retryLeadPause(ctx, deps); return leadSetupView(); }
    const line = `RoamGem-reclame: test op geplande reizen ${prev.endsAt ? "weer aan" : "gestart"} (${set.startsAt!.slice(0, 16)}Z tot ${set.endsAt!.slice(0, 16)}Z, €${set.dailyCents! / 100} per dag, limiet €${set.capCents! / 100}); de eerste campagne staat uit`;
    await ctx.log.info(line, undefined, ctx.taskId);
    await deps.digest(line).catch(() => undefined);
    await verifyLead(ctx, deps).catch((err) => ctx.log.warn(`RoamGem-test: nakijken na de start mislukt (${(err as Error).message.slice(0, 160)})`, undefined, ctx.taskId));
    return leadSetupView();
  } catch (err) {
    const e = err as GraphError;
    await ctx.log.warn(`RoamGem-test op geplande reizen niet gestart: ${e.message}`, undefined, ctx.taskId);
    if (mayBeOn) {
      // Meta may have switched it on although the answer got lost: off again, retried until Meta confirms.
      await update(deps.now, () => ({ status: "paused", note: approvalId ? "start niet bevestigd door Meta" : PAUSE_REASON, pausePending: { at: deps.now.toISOString(), reason: "start niet bevestigd door Meta" } }));
      await retryLeadPause(ctx, deps);
      return leadSetupView();
    }
    const refused = err instanceof Refuse || e.code !== undefined;
    const s = await back(refused ? `niet gestart: ${e.message}` : undefined);
    if (refused) return s;
    throw err; // a network hiccup: the task is retried, with the same approval
  }
}

/** Off (dashboard button, planner watch, a stop rule). Never throws: what Meta refuses is retried every 5 minutes. */
export async function pauseLead(reason: string, ctx: Ctx, deps: ManagerDeps = realManagerDeps(), ended = false): Promise<LeadSetup> {
  const cur = await leadSetupView();
  if (!cur.campaignId || !leadRunning(cur)) return cur;
  const at = deps.now.toISOString();
  await update(deps.now, (c) => ({ status: ended || c.status === "ended" ? "ended" : "paused", note: reason.slice(0, 300), pausedAt: at, pausePending: { at, reason: reason.slice(0, 300) } }));
  return retryLeadPause(ctx, deps);
}

export async function retryLeadPause(ctx: Ctx, deps: ManagerDeps = realManagerDeps()): Promise<LeadSetup> {
  const s = await leadSetupView();
  if (!s.pausePending || !s.campaignId) return s;
  if (deps.dryRun) {
    await ctx.log.info(`DRY_RUN RoamGem-reclame POST ${s.campaignId} {"status":"PAUSED"}`, undefined, ctx.taskId);
    return s;
  }
  try {
    const g = await graphOf(deps);
    await g("POST", s.campaignId, { status: "PAUSED" });
    if ((await g<{ status?: string }>("GET", s.campaignId, { fields: "status" })).status !== "PAUSED") throw new Error("Meta zegt dat de campagne nog aan staat");
    await ctx.log.info(`RoamGem-test op geplande reizen gepauzeerd (${s.pausePending.reason.slice(0, 160)})`, undefined, ctx.taskId);
    return await update(deps.now, () => ({ pausePending: undefined }));
  } catch (err) {
    await ctx.log.warn(`RoamGem-test op geplande reizen: pauze nog niet bevestigd (${(err as Error).message.slice(0, 160)}); elke 5 minuten opnieuw`, undefined, ctx.taskId);
    return s;
  }
}

/** The dashboard's pause and the planner watch: true when the test was the one that ran. */
export async function pauseLeadIfRunning(reason: string, ctx: Ctx, deps?: ManagerDeps): Promise<boolean> {
  if (!leadRunning(await leadSetupView())) return false;
  await pauseLead(reason, ctx, deps);
  return true;
}

/** Every 5 minutes, on the watcher's stored numbers: the end of the test and its stop rules (Meta also has the end date). */
export async function enforceLeadStop(ctx: Ctx, deps: ManagerDeps = realManagerDeps(), send: (t: string) => Promise<unknown> = (t) => urgent(t, { kind: "roamgem_ads" })): Promise<string | null> {
  await retryLeadPause(ctx, deps);
  const s = await leadSetupView();
  if (s.status !== "active") return null;
  const state = await getSetting<AdsState>(ADS_STATE_KEY);
  const why = leadStop(s, state?.lead, state?.spendEur ?? 0, deps.now);
  if (!why) return null;
  const after = await pauseLead(why, ctx, deps, true);
  if (after.pausePending) await send(`RoamGem-reclame: de test op geplande reizen moet stoppen, maar Meta bevestigt de pauze niet. Zet campagne ${after.campaignId} uit in Ads Manager (${why})`);
  else await deps.digest(`RoamGem-reclame: test op geplande reizen gestopt: ${why}`);
  return why;
}

/** Read the live test back (after a build and a start, and daily with ads_verify); pause what can spend wrongly. */
export async function verifyLead(ctx: Ctx, deps: ManagerDeps = realManagerDeps()): Promise<VerifyLike | null> {
  const s = await leadSetupView();
  if (!s.campaignId || !s.adsetId || deps.dryRun) return null;
  const at = deps.now.toISOString();
  const p = await plan(deps), g = await graphOf(deps);
  const live = await readTree(g, s);
  let capCents = s.capCents ?? 0;
  const extra: Mismatch[] = [];
  if (s.status === "active") {
    // Together never above €168 and never two campaigns at once, also when someone switched the first one on by hand.
    const old = await g<{ status?: string }>("GET", p.oldId, { fields: "status" });
    if (old.status !== "PAUSED") {
      extra.push({ level: "campaign", id: p.oldId, name: "eerste campagne", field: "status", expected: "PAUSED", actual: old.status ?? "", pause: false });
      if (!(await pauseObject(p.oldId, "de test op geplande reizen loopt", ctx, deps, "campaign").catch(() => false))) extra[0].pause = true;
    }
    const spent = await readSpendCents(g, p.oldId);
    if (typeof spent !== "number") throw new Refuse("wat de eerste campagne uitgaf is niet leesbaar bij Meta");
    // The reserve was taken at the start, so late bookings fit in it.
    capCents = Math.min(capCents, 16_800 - spent);
  }
  const mismatches = [...compareTree(p, s, live, s.status === "active" ? "ACTIVE" : "PAUSED", capCents), ...extra];
  const bad = mismatches.filter((m) => m.pause);
  const why = `nagekeken in Meta: ${words(bad)} wijkt af van wat Jarne goedkeurde`;
  let paused: string[] | undefined;
  if (bad.length) {
    await update(deps.now, (c) => ({ status: c.status === "ended" ? "ended" : c.status === "building" ? "building" : "paused", note: why, pausedAt: at, pausePending: { at, reason: why } }));
    if (!(await retryLeadPause(ctx, deps)).pausePending) paused = [`campagne ${leadCampaignName(p.base)}`];
  }
  const v: VerifyLike = { at, ok: !mismatches.length, mismatches, review: reviewOf(live), ...(paused ? { paused } : {}) };
  await update(deps.now, () => ({ verify: v }));
  const line = mismatches.length ? `RoamGem-test op geplande reizen: ${mismatches.length} afwijking(en) bij Meta (${words(mismatches)})${paused ? "; zelf gepauzeerd" : ""}` : "RoamGem-test op geplande reizen nagekeken in Meta: alles klopt";
  await (mismatches.length ? ctx.log.warn(line, undefined, ctx.taskId) : ctx.log.info(line, undefined, ctx.taskId));
  if (bad.length || (mismatches.length && words(mismatches) !== words(s.verify?.mismatches ?? []))) await deps.digest(line);
  return v;
}
