// The RoamGem ads watcher (Jarne, 22 Dec: "€8 per dag", 21 days, €168; plan docs/roamgem-reset-en-ads-dec-2026.md).
// Three times a day (08:17, 14:17, 20:17 Prague) it reads the test campaign's numbers from Meta (Marketing API insights,
// read-only with ads_read), joins them with RoamGem's own numbers per ad (/api/stats channels.campaigns30d, already
// fetched hourly into `routify.stats`) and applies the stop rules (lib/roamgemAds.ts). Since 22 Dec, when the Brain
// built and started the test itself (agents/roamgemAdsManager.ts, "Start de test"), it carries the rules out: it PAUSES
// a losing ad, ad set or the whole campaign (never raises a budget or cap) and tells Jarne in the digest; only a pause
// that fails, or a campaign it did not build, becomes ONE urgent() line with the exact ad to switch off (once per
// ad/rule). One digest line a day. Without the pixel or an ad account it only shows "wacht op Jarne" and calls nothing.
import { db, getSetting, setSetting, updateSetting } from "../db.js";
import { syncAdSpendCosts } from "../lib/adSpendCosts.js";
import { metaConnectionFor } from "../integrations/meta.js";
import { toDigest, urgent, pragueClock } from "../lib/notify.js";
import { todoLive } from "../lib/todoLive.js";
import {
  ADS_SETTINGS_KEY, ADS_STATE_KEY, type AdsSettings, type AdsSplit, type AdsState, SPLITS, type MetaAdRow, type MetaDayRow, type RoamGemCampaignRow,
  adsSettings, digestLine, accountFinding, accountDetailOf, accountOf, evaluateRules, joinAds, resultsByContent, splitRows, summarize, testDay, totalBudgetEur,
} from "../lib/roamgemAds.js";
import { ADS_SETUP_KEY, DEFAULT_PIXEL_ID, pauseActions, type PauseAction } from "../lib/roamgemAdsPlan.js";
import { type LeadNumbers, leadCampaignName, parsePixelStats, type PixelEvents } from "../lib/roamgemLead.js";
import { agentLogger } from "../lib/logger.js";
import { type AdsSetup, pauseObject, realManagerDeps, verifyDueToday } from "./roamgemAdsManager.js";
import { retargetDue } from "./roamgemRetarget.js";
import type { TaskContext } from "./types.js";

/** Marketing API version for insights (Graph v25.0 is available until July 2028); META_ADS_GRAPH_VERSION overrides. */
const ADS_GRAPH = () => `https://graph.facebook.com/${process.env.META_ADS_GRAPH_VERSION?.trim() || "v25.0"}`;

export interface AdsDeps {
  fetchFn: typeof fetch;
  now: Date;
  /** A token that can read the ad account: META_ADS_TOKEN (a system-user token), else the RoamGem connection's user token. */
  token: () => Promise<string | null>;
  pixelLive: () => Promise<boolean | null>;
  campaignRows: () => Promise<RoamGemCampaignRow[] | null>;
  send: (text: string) => Promise<void>;
  digest: (line: string) => Promise<void>;
  /** The Brain's own campaign id when it built and started the test (agents/roamgemAdsManager.ts); then it pauses itself. */
  managed?: () => Promise<string | null>;
  /** Pause one object (only ever PAUSED); true when done. */
  pause?: (a: PauseAction) => Promise<boolean>;
  /** Once a day: queue the read-back of the live campaign from Meta (roamgemAdsManager.verifyAdsLive). */
  verifyDue?: (now: Date) => Promise<unknown>;
  /** 24 Dec: re-queue the retargeting build while its audience is too small (it switches on when it passes ~100). */
  retargetDue?: () => Promise<unknown>;
}

export const realAdsDeps = (): AdsDeps => ({
  fetchFn: fetch,
  now: new Date(),
  token: async () => {
    const env = process.env.META_ADS_TOKEN?.trim();
    if (env) return env;
    const c = await metaConnectionFor("routify");
    return c?.userToken ?? null;
  },
  pixelLive: async () => (await todoLive())?.metaPixel ?? null,
  campaignRows: async () => (await getSetting<{ channels?: { campaigns30d?: RoamGemCampaignRow[] } }>("routify.stats"))?.channels?.campaigns30d ?? null,
  send: (text) => urgent(text, { kind: "roamgem_ads" }),
  digest: (line) => toDigest("roamgem", line, { kind: "roamgem_ads", key: "roamgem-ads" }),
  managed: async () => {
    const s = await getSetting<AdsSetup>(ADS_SETUP_KEY);
    return s?.campaignId && (s.status === "active" || s.status === "paused") ? s.campaignId : null;
  },
  pause: (a) => pauseObject(a.id, a.reason, { log: agentLogger("routify") }, realManagerDeps(), a.level),
  verifyDue: (now) => verifyDueToday(now),
  retargetDue: () => retargetDue(),
});

/** A Graph error never carries the token into a log or the dashboard. */
const scrub = (msg: string, token: string) => (token ? msg.split(token).join("***") : msg).slice(0, 300);

async function graph<T>(deps: AdsDeps, token: string, path: string, params: Record<string, string>): Promise<T> {
  const qs = new URLSearchParams({ ...params, access_token: token });
  const res = await deps.fetchFn(`${ADS_GRAPH()}/${path}?${qs}`, { signal: AbortSignal.timeout(20_000) });
  const body = (await res.json().catch(() => ({}))) as T & { error?: { message?: string; code?: number } };
  if (!res.ok || body.error) {
    const e = new Error(scrub(body.error?.message ?? `HTTP ${res.status}`, token)) as Error & { code?: number };
    e.code = body.error?.code;
    throw e;
  }
  return body;
}

/** All pages of an edge (at most 10). */
async function all<T>(deps: AdsDeps, token: string, path: string, params: Record<string, string>): Promise<T[]> {
  const out: T[] = [];
  let after: string | undefined;
  for (let i = 0; i < 10; i++) {
    const page = await graph<{ data?: T[]; paging?: { cursors?: { after?: string }; next?: string } }>(deps, token, path, { ...params, limit: "200", ...(after ? { after } : {}) });
    out.push(...(page.data ?? []));
    after = page.paging?.next ? page.paging.cursors?.after : undefined;
    if (!after) break;
  }
  return out;
}

const daysAgo = (today: string, n: number) => new Date(Date.parse(`${today}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);

function emptyState(settings: AdsSettings, now: Date, prev: AdsState | null, extra: Partial<AdsState>): AdsState {
  return {
    checkedAt: now.toISOString(), status: "waiting", settings, totalBudgetEur: totalBudgetEur(settings), day: null,
    spendEur: 0, todayEur: 0, impressions: 0, linkClicks: 0, ctrPct: null, cpcEur: null, results: { visits: 0, trips: 0, signups: 0, purchases: 0, revenueCents: 0 },
    costPerTripEur: null, ads: [], adsets: [], days: [], findings: [], alerted: prev?.alerted ?? [], digestDay: prev?.digestDay ?? null, ...extra,
  };
}

/**
 * mode "watch" (ads_watch, 3× a day): numbers + stop rules (pause, urgent line, digest line, daily read-back).
 * mode "read" (ads_read, every 30 minutes and when Jarne looks, Jarne 23 Dec: "zo goed als elke refresh nieuwe gegevens"):
 * the same numbers and the rules' findings for the dashboard, but it pauses nothing, sends nothing, writes no digest
 * line and queues no read-back; it keeps the watcher's own bookkeeping (alerted, digestDay) as it is. A failed read keeps
 * the last good numbers (the task fails, so the block says "laatste poging mislukt").
 */
export async function runAdsWatch(ctx: Pick<TaskContext, "log" | "taskId">, deps: AdsDeps = realAdsDeps(), mode: "watch" | "read" = "watch"): Promise<AdsState> {
  const read = mode === "read";
  const raw = await getSetting<Partial<AdsSettings>>(ADS_SETTINGS_KEY);
  const settings = adsSettings(raw);
  if (!raw && !read) await setSetting(ADS_SETTINGS_KEY, settings); // Jarne's numbers, visible and changeable as a setting
  const prev = await getSetting<AdsState>(ADS_STATE_KEY);
  const today = pragueClock(deps.now).day;
  const save = async (s: AdsState) => {
    if (read) {
      // The watcher's bookkeeping stays the watcher's: take its latest alerted/digestDay at the moment of writing.
      return updateSetting<AdsState>(ADS_STATE_KEY, (cur) => ({ ...s, alerted: cur?.alerted ?? s.alerted, digestDay: cur?.digestDay ?? s.digestDay }));
    }
    // One digest line a day (the first run of the day that has something to say).
    if (s.digestDay !== today) {
      await deps.digest(digestLine(s));
      s.digestDay = today;
    }
    await setSetting(ADS_STATE_KEY, s);
    return s;
  };

  // Rule "Ad videos first" (22 Dec): once a day the live campaign is read back from Meta and checked (task ads_verify).
  if (deps.verifyDue && !read) await deps.verifyDue(deps.now).catch((err) => ctx.log.warn(`RoamGem-reclame: nakijken niet ingepland (${(err as Error).message.slice(0, 160)})`, undefined, ctx.taskId));
  if (deps.retargetDue && !read) await deps.retargetDue().catch((err) => ctx.log.warn(`RoamGem-retargeting: niet opnieuw ingepland (${(err as Error).message.slice(0, 160)})`, undefined, ctx.taskId));
  const [token, pixel] = await Promise.all([deps.token(), deps.pixelLive()]);
  if (!token || (!settings.adAccountId && pixel !== true)) {
    // No way to read an ad account yet (no token), or nothing set up at all: no Graph call.
    const waitingFor = [...(pixel !== true ? ["Meta Pixel"] : []), "advertentieaccount"];
    return save(emptyState(settings, deps.now, prev, { status: "waiting", waitingFor, note: `wacht op Jarne: ${waitingFor.join(" en ")}` }));
  }

  let account = settings.adAccountId;
  try {
    if (!account) {
      const accounts = await all<{ id: string; name?: string; currency?: string }>(deps, token, "me/adaccounts", { fields: "id,name,currency,timezone_name" });
      account = accounts.find((a) => /roam\s*gem/i.test(a.name ?? ""))?.id ?? (accounts.length === 1 ? accounts[0].id : null);
      if (!account) {
        return save(emptyState(settings, deps.now, prev, { status: "waiting", waitingFor: ["advertentieaccount"], note: accounts.length ? `wacht op Jarne: welk advertentieaccount (${accounts.length} gevonden, geen met RoamGem in de naam)` : "wacht op Jarne: advertentieaccount" }));
      }
      if (!read) await setSetting(ADS_SETTINGS_KEY, { ...settings, adAccountId: account });
    }
    const filtering = JSON.stringify([{ field: "campaign.name", operator: "CONTAIN", value: settings.campaign }]);
    const since = settings.start ?? daysAgo(today, 36);
    const time_range = JSON.stringify({ since, until: today });
    // Where the clicks come from (26 Dec); a failed split never stops the watcher, the last good one stays.
    const splitOf = async (k: keyof AdsSplit) => splitRows(await all<Record<string, string>>(deps, token, `${account}/insights`, { level: "campaign", fields: "spend,impressions,inline_link_clicks", breakdowns: SPLITS[k].join(","), filtering, time_range }), SPLITS[k]);
    const splitting = Promise.all([splitOf("placement"), splitOf("country"), splitOf("age")]).then(([placement, country, age]) => ({ placement, country, age })).catch(() => prev?.split);
    // 27 Dec: a failed payment stops the account while every ad still reads "active"; a failed read keeps the last answer.
    const accountRead = graph<Parameters<typeof accountOf>[0]>(deps, token, account, { fields: "account_status,amount_spent,spend_cap" }).then(accountOf).catch(() => prev?.account);
    // While it is stopped: each field on its own, since one refused field fails a whole request.
    const detailRead = accountRead.then(async (a) => {
      if (!a || !accountFinding(a)) return null;
      const parts = await Promise.all(["name", "balance", "disable_reason", "is_prepay_account", "business", "funding_source_details"].map((fields) => graph<Parameters<typeof accountDetailOf>[0]>(deps, token, account!, { fields }).catch(() => ({}))));
      return accountDetailOf(Object.assign({ id: account }, ...parts, { id: account }));
    });
    // 31 Dec: what Meta really received on the pixel in 7 days, per side; a failed read keeps the last good one.
    const pixelId = (raw as { pixelId?: string } | null)?.pixelId?.trim() || DEFAULT_PIXEL_ID;
    const pixelSide = async (event_source: string) => {
      const end = Math.floor(deps.now.getTime() / 1000);
      const body = await graph<{ paging?: { next?: string } }>(deps, token, `${pixelId}/stats`, { aggregation: "event", event_source, start_time: String(end - 7 * 86_400), end_time: String(end), limit: "1000" });
      const n = body.paging?.next ? null : parsePixelStats(body); // half an answer is no answer
      if (!n) throw new Error("pixelcijfers niet leesbaar");
      return n;
    };
    let pixelError: string | undefined; // why, visible in GET /api/roamgem/ads
    const pixelRead: Promise<PixelEvents | undefined> = Promise.all([pixelSide("WEB_ONLY"), pixelSide("SERVER_ONLY")]).then(([web, server]) => ({ at: deps.now.toISOString(), web, server })).catch((err) => { pixelError = (err as Error).message.slice(0, 200); return prev?.pixel; });
    const [allRows, dayRowsPer, adList] = await Promise.all([
      all<MetaAdRow>(deps, token, `${account}/insights`, { level: "ad", fields: "ad_id,ad_name,adset_id,adset_name,campaign_id,campaign_name,spend,impressions,inline_link_clicks", filtering, time_range }),
      all<MetaDayRow>(deps, token, `${account}/insights`, { level: "campaign", fields: "campaign_name,spend,inline_link_clicks", time_increment: "1", filtering, time_range }),
      all<{ id: string; effective_status?: string; campaign?: { name?: string } }>(deps, token, `${account}/ads`, { fields: "id,name,effective_status,campaign{name}", filtering }).catch(() => []),
    ]);
    // The name filter reads both campaigns (31 Dec): one total per day, the rules of the first campaign on its own ads.
    const leadName = leadCampaignName(settings.campaign ?? "");
    const adRows = allRows.filter((r) => r.campaign_name !== leadName), leadRows = allRows.filter((r) => r.campaign_name === leadName);
    const perDay = new Map<string, { date_start?: string; spend: number; clicks: number }>();
    for (const d of dayRowsPer) {
      const t = perDay.get(d.date_start ?? "?") ?? { date_start: d.date_start, spend: 0, clicks: 0 };
      perDay.set(d.date_start ?? "?", { ...t, spend: t.spend + (parseFloat(d.spend ?? "0") || 0), clicks: t.clicks + (parseInt(d.inline_link_clicks ?? "0", 10) || 0) });
    }
    const dayRows: MetaDayRow[] = [...perDay.values()].map((d) => ({ date_start: d.date_start, spend: String(d.spend), inline_link_clicks: String(d.clicks) }));
    if (!allRows.length && !dayRows.length) {
      return save(emptyState(settings, deps.now, prev, { status: "no_campaign", note: `nog geen uitgaven in campagne ${settings.campaign}` }));
    }
    const statuses = Object.fromEntries(adList.filter((a) => a.effective_status).map((a) => [a.id, a.effective_status!]));
    const rows = await deps.campaignRows();
    const joined = joinAds(adRows, resultsByContent(rows, settings.campaign), statuses);
    const leadResults = resultsByContent(rows, leadName);
    const leadJoined = joinAds(leadRows, leadResults, statuses);
    const leadSum = summarize(leadJoined.ads);
    const leadTrips = [...leadResults.values()].reduce((n, r) => n + r.trips, 0);
    const lead: LeadNumbers | undefined = leadRows[0]?.campaign_id
      ? { campaignId: leadRows[0].campaign_id, spendEur: leadSum.spendEur, impressions: leadSum.impressions, linkClicks: leadSum.linkClicks, ctrPct: leadSum.ctrPct, trips: leadTrips, costPerTripEur: leadTrips ? Math.round((leadSum.spendEur / leadTrips) * 100) / 100 : null }
      : undefined;
    // linkClicks per day (22 Dec): only for the dashboard's day chart; the stop rules do not read it.
    const days = dayRows.map((d) => ({ date: d.date_start ?? "?", spendEur: Math.round(parseFloat(d.spend ?? "0") * 100) / 100, linkClicks: parseInt(d.inline_link_clicks ?? "0", 10) || 0 })).sort((a, b) => a.date.localeCompare(b.date));
    const start = settings.start ?? days.find((d) => d.spendEur > 0)?.date ?? null;
    const day = testDay(start, today);
    const firstAds = adList.filter((a) => a.campaign?.name !== leadName);
    const allOff = firstAds.length > 0 && firstAds.every((a) => a.effective_status && a.effective_status !== "ACTIVE");
    const findings = evaluateRules({ otherSpendEur: lead?.spendEur, ads: joined.ads, adsets: joined.adsets, days: dayRows, settings, day, campaignOff: allOff });
    const detail = await detailRead, read1 = await accountRead;
    const acct = read1 && { status: read1.status, spentEur: read1.spentEur, capEur: read1.capEur, ...(detail ? { detail } : {}) };
    const stopped = accountFinding(acct);
    if (stopped) findings.unshift(stopped);
    // Solved: a next stop of the account is a new message.
    const alerted = new Set((prev?.alerted ?? []).filter((k) => !k.startsWith("account:") || k === stopped?.key));
    // The Brain built the test itself: it carries out the stop rules (pause only) and tells Jarne in the digest.
    const campaignId = deps.managed && !read ? await deps.managed() : null;
    const actions = campaignId && deps.pause ? pauseActions(findings, joined.ads, joined.adsets, campaignId) : [];
    for (const f of read ? [] : findings) {
      if (alerted.has(f.key)) continue;
      const act = actions.find((a) => a.key === f.key);
      if (act) {
        const done = await deps.pause!(act).catch(async (err) => {
          await ctx.log.warn(`RoamGem-reclame: pauzeren mislukt (${(err as Error).message.slice(0, 200)})`, undefined, ctx.taskId);
          return false;
        });
        if (done) {
          await deps.digest(`RoamGem-reclame: zelf uitgezet (${act.level}): ${f.action}`);
          alerted.add(f.key);
          continue;
        }
      }
      if (!f.urgent) continue;
      await deps.send(`RoamGem-reclame: ${f.action} (Ads Manager: https://adsmanager.facebook.com/adsmanager/manage/ads?act=${account.replace(/^act_/, "")})`);
      alerted.add(f.key);
    }
    const state: AdsState = {
      ...emptyState(settings, deps.now, prev, {}),
      status: "ok",
      settings: { ...settings, adAccountId: account },
      day,
      ...summarize([...joined.ads, ...leadJoined.ads]),
      todayEur: days.find((d) => d.date === today)?.spendEur ?? 0,
      ads: [...joined.ads, ...leadJoined.ads],
      adsets: [...joined.adsets, ...leadJoined.adsets],
      days,
      ...(lead ? { lead } : {}),
      pixel: await pixelRead, ...(pixelError ? { pixelError } : {}),
      split: await splitting,
      ...(acct ? { account: acct } : {}),
      findings,
      alerted: [...alerted],
    };
    // 24 Dec: Meta spend is a RoamGem cost on every dashboard and in every chat (it was left out).
    await syncAdSpendCosts(db, days).catch((err) => ctx.log.warn(`RoamGem-reclame: kosten niet bijgewerkt: ${(err as Error).message}`, undefined, ctx.taskId));
    if (findings.length && !read) await ctx.log.info(`RoamGem-reclame: ${findings.length} stopregel(s): ${findings.map((f) => f.rule).join(", ")}`, undefined, ctx.taskId);
    return save(state);
  } catch (err) {
    const e = err as Error & { code?: number };
    // 190 = token expired/invalid, 10/200/2xx = permission: Jarne re-links Meta for RoamGem (Video's page).
    const access = e.code === 190 || e.code === 10 || e.code === 100 || (e.code !== undefined && e.code >= 200 && e.code < 300);
    await ctx.log.warn(`RoamGem-reclame lezen mislukt: ${e.message}`, undefined, ctx.taskId);
    // A read-only refresh keeps the last good numbers on show; the watcher (3× a day) decides about "no access".
    if (read) throw err;
    if (access) return save(emptyState(settings, deps.now, prev, { status: "no_access", note: `Meta geeft geen toegang tot de advertentiecijfers (${e.message.slice(0, 120)}): koppel RoamGem opnieuw op de pagina Video's` }));
    throw err; // a network hiccup: the task is retried
  }
}

/** For the dashboard: the stored state, or the waiting state when the watcher never ran. */
export async function adsView(now = new Date()) {
  const s = await getSetting<AdsState>(ADS_STATE_KEY);
  if (s) return s;
  const settings = adsSettings(await getSetting<Partial<AdsSettings>>(ADS_SETTINGS_KEY));
  return emptyState(settings, now, null, { checkedAt: "", status: "waiting", waitingFor: ["Meta Pixel", "advertentieaccount"], note: "wacht op Jarne: Meta Pixel en advertentieaccount" });
}
