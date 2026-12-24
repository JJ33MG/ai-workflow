// RoamGem retargeting (Jarne, 24 Dec, "doe alles maar ja" on marketing point 4), the network side. Task
// routify:ads_retarget (POST /api/roamgem/ads/retarget; re-queued by the watcher while the audience is too small or the
// campaign is paused) builds, idempotently and by name, INSIDE the running campaign roamgem-test-jan:
//   1. the website custom audience roamgem-visitors-14d-no-trip (pixel PageView 14 days minus Lead 14 days),
//   2. the ad set roamgem-test-jan-retarget (same placements, countries, ages, EU payer fields; that audience; a daily
//      spend limit of €2 and a best-effort minimum of €1 inside the campaign's €8, so the total and the €168 cap stay),
//   3. the ad rt-story-dolomites reusing the approved story-dolomites creative (no new creative: "Ad videos first"),
// all PAUSED, and switches the ad set on only when Meta says the audience can deliver (about 100 people), the campaign
// runs, and no stop rule or check paused it. It never touches the campaign's budget or cap, never creates a campaign,
// respects DRY_RUN (logs the calls) and never writes the token anywhere. The pure part is lib/roamgemRetarget.ts.
import { getSetting, setSetting } from "../db.js";
import { enqueueOnce } from "../lib/tasks.js";
import { ADS_SETUP_KEY, DEFAULT_PIXEL_ID, adFields, budgetGuard, pickAdVideos, type Fields, type LiveAd, type Mismatch } from "../lib/roamgemAdsPlan.js";
import {
  RETARGET_AD_NAME, RETARGET_ADSET_NAME, RETARGET_AUDIENCE_NAME, RETARGET_SOURCE_AD, audienceFields, audienceSize, compareRetarget,
  retargetAdsetFields, retargetDecision, retargetSplit, sizeWords, type AudienceSize, type LiveRetargetAdset,
} from "../lib/roamgemRetarget.js";
import { type AdsSetup, type ManagerDeps, GraphError, call, emptySetup, managerSettings, realManagerDeps } from "./roamgemAdsManager.js";
import type { TaskContext } from "./types.js";

export interface RetargetSetup {
  status: "building" | "waiting_size" | "active" | "paused" | "blocked" | "dry_run";
  /** Why it is not on: the audience size, the campaign's pause, or a stop rule/check (then it stays off). */
  waitFor?: "size" | "campaign" | "rule";
  note?: string;
  updatedAt: string;
  audienceId?: string;
  adsetId?: string;
  adId?: string;
  creativeId?: string;
  maxCents?: number;
  minCents?: number;
  size?: AudienceSize & { at: string };
  switchedOnAt?: string;
  dryRun?: { method: string; path: string; fields: Fields }[];
}

const SIZE_FIELDS = "approximate_count_lower_bound,approximate_count_upper_bound,delivery_status,operation_status";

/** Store only the retargeting part: whatever else the setup holds (Jarne's pause, the main ads) stays as it is now. */
async function saveRetarget(now: Date, patch: Partial<RetargetSetup>): Promise<RetargetSetup> {
  const cur = (await getSetting<AdsSetup>(ADS_SETUP_KEY)) ?? emptySetup(now);
  const next: RetargetSetup = { ...(cur.retarget ?? { status: "building" }), ...patch, updatedAt: now.toISOString() } as RetargetSetup;
  await setSetting(ADS_SETUP_KEY, { ...cur, retarget: next });
  return next;
}

export async function buildRetargeting(ctx: Pick<TaskContext, "log" | "taskId">, deps: ManagerDeps = realManagerDeps()): Promise<RetargetSetup> {
  const setup = await getSetting<AdsSetup>(ADS_SETUP_KEY);
  const prev = setup?.retarget;
  const block = async (note: string) => {
    await ctx.log.warn(`RoamGem-retargeting niet opgebouwd: ${note}`, undefined, ctx.taskId);
    return saveRetarget(deps.now, { status: "blocked", note });
  };
  if (!setup?.campaignId || !setup.adsetId) return block("eerst moet de reclametest zelf bestaan (Start de test)");
  const settings = await managerSettings();
  const budget = budgetGuard(settings);
  if (!budget.ok) return block(budget.reason);
  const split = retargetSplit(budget.dailyCents);
  if (!split.ok) return block(split.reason);
  const { videos } = pickAdVideos(await deps.library(), settings.videos ?? []);
  const src = videos.find((v) => v.name === RETARGET_SOURCE_AD);
  if (!src) return block(`${RETARGET_SOURCE_AD} staat niet bij de goedgekeurde advertentievideo's`);
  const account = setup.adAccountId ?? settings.adAccountId;
  if (!account) return block("geen advertentieaccount bekend");
  const pixelId = settings.pixelId?.trim() || DEFAULT_PIXEL_ID;
  const campaignId = setup.campaignId;

  if (deps.dryRun) {
    const plan = [
      { method: "POST", path: `${account}/customaudiences`, fields: audienceFields(pixelId) },
      { method: "POST", path: `${account}/adsets`, fields: retargetAdsetFields(campaignId, prev?.audienceId ?? "<audience_id>", settings, split) },
      { method: "POST", path: `${account}/ads`, fields: adFields(RETARGET_AD_NAME, prev?.adsetId ?? "<retarget_adset_id>", setup.creatives[RETARGET_SOURCE_AD] ?? `<creative_${RETARGET_SOURCE_AD}>`, pixelId) },
    ];
    for (const p of plan) await ctx.log.info(`DRY_RUN RoamGem-retargeting ${p.method} ${p.path} ${JSON.stringify(p.fields)}`, undefined, ctx.taskId);
    return saveRetarget(deps.now, { status: "dry_run", note: `DRY_RUN: ${plan.length} aanroepen gelogd, niets naar Meta gestuurd`, dryRun: plan, maxCents: split.maxCents, minCents: split.minCents });
  }

  const token = await deps.token();
  if (!token) return block("geen Meta-token: koppel RoamGem opnieuw op de pagina Video's (met reclamerechten)");
  const g = <T>(method: "GET" | "POST", path: string, fields?: Fields) => call<T>(deps, token, method, path, fields);
  try {
    await saveRetarget(deps.now, { status: prev?.status === "active" ? "active" : "building", note: prev?.status === "active" ? prev.note : "bezig met opbouwen", maxCents: split.maxCents, minCents: split.minCents, dryRun: undefined });

    // The approved creative of story-dolomites (stored at its build; else read from its ad).
    let creativeId: string | undefined = setup.creatives[RETARGET_SOURCE_AD] ?? prev?.creativeId;
    if (!creativeId && setup.ads[RETARGET_SOURCE_AD]) creativeId = (await g<{ creative?: { id?: string } }>("GET", setup.ads[RETARGET_SOURCE_AD], { fields: "creative" })).creative?.id;
    if (!creativeId) return block(`${RETARGET_SOURCE_AD} heeft nog geen advertentie in de campagne`);

    // 1. The audience (by name).
    const auds = await g<{ data?: { id: string; name: string }[] }>("GET", `${account}/customaudiences`, { fields: "id,name", limit: "200" });
    const audienceId = auds.data?.find((a) => a.name === RETARGET_AUDIENCE_NAME)?.id ?? (await g<{ id: string }>("POST", `${account}/customaudiences`, audienceFields(pixelId))).id;
    await saveRetarget(deps.now, { audienceId, creativeId });

    // 2. The ad set (by name, inside the same campaign), PAUSED.
    const sets = await g<{ data?: { id: string; name: string; status?: string }[] }>("GET", `${campaignId}/adsets`, { fields: "id,name,status" });
    const found = sets.data?.find((s) => s.name === RETARGET_ADSET_NAME);
    const adsetId = found?.id ?? (await g<{ id: string }>("POST", `${account}/adsets`, retargetAdsetFields(campaignId, audienceId, settings, split))).id;
    let adsetStatus = found?.status ?? "PAUSED";
    await saveRetarget(deps.now, { adsetId });

    // 3. The ad (by name, inside that set), the approved creative, PAUSED.
    const ads = await g<{ data?: { id: string; name: string; status?: string }[] }>("GET", `${adsetId}/ads`, { fields: "id,name,status" });
    const hit = ads.data?.find((a) => a.name === RETARGET_AD_NAME);
    const adId = hit?.id ?? (await g<{ id: string }>("POST", `${account}/ads`, adFields(RETARGET_AD_NAME, adsetId, creativeId, pixelId))).id;
    let adStatus = hit?.status ?? "PAUSED";
    const built = !found || !hit;
    await saveRetarget(deps.now, { adId });

    // 4. Big enough? Then on (only when the campaign runs and nothing paused it on purpose).
    const raw = await g<Record<string, unknown>>("GET", audienceId, { fields: SIZE_FIELDS });
    const size = { ...audienceSize(raw), at: deps.now.toISOString() };
    const latest = (await getSetting<AdsSetup>(ADS_SETUP_KEY)) ?? setup;
    const ruled = new Set((latest.paused ?? []).map((p) => p.id));
    const d = retargetDecision({ size, campaignActive: latest.status === "active", ruledOff: ruled.has(adsetId) || ruled.has(adId) });
    let switched = false;
    if (d.on) {
      if (adStatus !== "ACTIVE") { await g("POST", adId, { status: "ACTIVE" }); adStatus = "ACTIVE"; switched = true; }
      if (adsetStatus !== "ACTIVE") { await g("POST", adsetId, { status: "ACTIVE" }); adsetStatus = "ACTIVE"; switched = true; }
    }
    const waitFor = d.on ? undefined : d.status === "waiting_size" ? "size" : ruled.has(adsetId) || ruled.has(adId) ? "rule" : "campaign";
    const budgetNote = `max €${split.maxCents / 100} van de €${budget.dailyCents / 100} per dag`;
    const result = await saveRetarget(deps.now, {
      status: d.on || adsetStatus === "ACTIVE" ? "active" : d.status,
      waitFor: d.on || adsetStatus === "ACTIVE" ? undefined : waitFor,
      note: `${d.why}; ${budgetNote}`,
      size,
      ...(switched ? { switchedOnAt: deps.now.toISOString() } : {}),
    });
    const line = `RoamGem-retargeting (bezoekers zonder trip, 14 dagen): ${sizeWords(size)}; ${switched ? "aangezet" : result.status === "active" ? "loopt" : "klaar maar gepauzeerd"} (${d.why}; ${budgetNote})`;
    await ctx.log.info(line, undefined, ctx.taskId);
    if (built || switched || prev?.status !== result.status) await deps.digest(line);
    // Rule "Ad videos first": read the live campaign (incl. the retargeting set) back after every change.
    if ((built || switched) && deps.afterStart) await deps.afterStart().catch((err) => ctx.log.warn(`RoamGem-retargeting: nakijken niet ingepland (${(err as Error).message.slice(0, 160)})`, undefined, ctx.taskId));
    return result;
  } catch (err) {
    const e = err as GraphError;
    await ctx.log.warn(`RoamGem-retargeting: Meta weigerde: ${e.message}`, undefined, ctx.taskId);
    await saveRetarget(deps.now, { status: "blocked", note: `Meta weigerde: ${e.message}` });
    if (e instanceof GraphError && e.code !== undefined) return (await getSetting<AdsSetup>(ADS_SETUP_KEY))!.retarget!;
    throw err; // a network hiccup: the task is retried
  }
}

export const enqueueRetarget = async () => void (await enqueueOnce("routify", "ads_retarget", {}, { maxAttempts: 3 }));

/**
 * From the watcher (3× a day): while the audience is too small, or the set waits for a paused campaign that runs again,
 * queue the build once more (it re-reads the size and switches on when it passes). Never for a set a rule paused.
 */
export async function retargetDue(enqueue: () => Promise<void> = enqueueRetarget): Promise<boolean> {
  const s = await getSetting<AdsSetup>(ADS_SETUP_KEY);
  const r = s?.retarget;
  if (!r || s?.status !== "active") return false;
  if (!(r.status === "waiting_size" || (r.status === "paused" && r.waitFor === "campaign"))) return false;
  await enqueue();
  return true;
}

/** Read-back of the retargeting set and its ad (for verifyAdsLive). Null when there is none. */
export async function readRetargetLive(get: <T>(path: string, fields: Fields) => Promise<T>, setup: AdsSetup): Promise<{ adset: LiveRetargetAdset | null; ads: LiveAd[] } | null> {
  const r = setup.retarget;
  if (!r?.adsetId) return null;
  const adset = { ...(await get<LiveRetargetAdset>(r.adsetId, { fields: "status,effective_status,optimization_goal,targeting,dsa_beneficiary,dsa_payor,daily_spend_cap,daily_min_spend_target,daily_budget" })), id: r.adsetId };
  const ads = (await get<{ data?: LiveAd[] }>(`${r.adsetId}/ads`, { fields: "name,status,effective_status,issues_info,ad_review_feedback,creative{object_story_spec,url_tags},tracking_specs", limit: "100" })).data ?? [];
  return { adset, ads };
}

/** The retargeting part of the read-back: what differs, against the approved story-dolomites text and link. */
export function retargetMismatches(setup: AdsSetup, live: { adset: LiveRetargetAdset | null; ads: LiveAd[] }, campaignOn: boolean, expectedAd: { primaryText: string; link: string } | null, opts: { pixelId: string; dsaBeneficiary: string; dsaPayor: string }): Mismatch[] {
  const r = setup.retarget;
  if (!r?.audienceId || !expectedAd) return [];
  return compareRetarget(
    {
      status: r.status === "active" ? "ACTIVE" : "PAUSED",
      audienceId: r.audienceId,
      maxCents: r.maxCents ?? 200,
      pixelId: opts.pixelId,
      dsaBeneficiary: opts.dsaBeneficiary,
      dsaPayor: opts.dsaPayor,
      primaryText: expectedAd.primaryText,
      link: expectedAd.link,
      pausedIds: (setup.paused ?? []).filter((p) => p.level !== "campaign").map((p) => p.id),
    },
    { campaignOn, ...live },
  );
}
