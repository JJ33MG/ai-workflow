// Fresh numbers (Jarne, 21 Dec: "voor alle cijfers van al mijn bedrijven, dat dat minstens 2-3 keer per dag wordt
// opgehaald"): every scheduled job that fetches a number the dashboard shows runs at least 3 times a day, the reports and
// Telegram lines keep their own single moment, the new refresh jobs are free (no model, no paid API) and never clash,
// and every dashboard block with such a number says when it was fetched.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { agents } from "../src/agents/index.js";
import { SITES } from "../src/agents/siteMarketing.js";
import { apifyStoreOverview } from "../src/lib/apifyStore.js";
import { TRAFFIC_MIN_AGE_MS, trafficToAsk } from "../src/lib/youtubeStats.js";
import { SCHEDULE } from "../src/scheduler.js";
import { clashes, runsPerDay } from "./scheduleHelper.js";

const cronOf = (agentId: string, type: string) => SCHEDULE.find((s) => s.agentId === agentId && s.type === type)?.cron;
const perDay = (agentId: string, types: string[]) => types.reduce((n, t) => {
  const c = cronOf(agentId, t);
  expect(c, `${agentId}:${t} is scheduled`).toBeTruthy();
  return n + runsPerDay(c!);
}, 0);

/** Each business number and the jobs that fetch it (together at least 3 times a day). */
const NUMBER_JOBS: [string, string, string[]][] = [
  ["RoamGem: gebruikers, trips, Plus, kliks", "routify", ["sync_stats"]],
  ["YouTube: weergaven, abonnees per kanaal (What If, The Sticks, Black Box, RoamGem, clipzss)", "marketing", ["youtube_stats"]],
  ["Instagram/Facebook: bereik en weergaven", "marketing", ["social_stats"]],
  ["YouTube: wat uit de bibliotheek online staat", "marketing", ["youtube_sync"]],
  ["Datawinkel: vindbaarheid in de Store", "datawinkel", ["store_visibility"]],
  ["Beleggen: crypto en Coinbase-waarde", "invest", ["crypto_daily", "crypto_refresh"]],
  ["Verbeterlijst", "self-improve", ["improve_scan", "improve_midday", "improve_evening"]],
  ["Crash Explainer: bounces en antwoorden", "crash-explainer", ["process_inbox"]],
  ["Copytrade", "copytrade", ["mark"]],
  ["Papieren portefeuille", "learner", ["paper_mark"]],
  ...SITES.map((s): [string, string, string[]] => [`SEO en KPI's van ${s.name}`, s.agentId, ["mkt_daily", "mkt_check"]]),
];

describe("every business number at least 3 times a day (Jarne, 21 Dec)", () => {
  it.each(NUMBER_JOBS)("%s", (_label, agentId, types) => {
    expect(perDay(agentId, types)).toBeGreaterThanOrEqual(3);
  });

  it("the new refresh jobs are handled, never clash, are no chat tasks and leave the reports where they were", () => {
    const fresh: [string, string][] = [["invest", "crypto_refresh"], ["self-improve", "improve_midday"], ["datawinkel", "store_visibility"], ...SITES.map((s): [string, string] => [s.agentId, "mkt_check"])];
    for (const [agentId, type] of fresh) {
      const e = SCHEDULE.find((s) => s.agentId === agentId && s.type === type)!;
      expect(typeof agents.get(agentId)?.handlers[type], `${agentId}:${type}`).toBe("function");
      expect(agents.get(agentId)?.chatTasks ?? []).not.toContain(type);
      expect(clashes(e, SCHEDULE), `${agentId}:${type} ${e.cron}`).toEqual([]);
      // never in the night when the Telegram quiet hours start; only daytime refreshes
      if (type !== "store_visibility") for (const h of e.cron.split(" ")[1].split(",").map(Number)) expect(h >= 8 && h < 23, `${agentId}:${type} ${e.cron}`).toBe(true);
    }
    // the digest lines keep their one moment
    expect(cronOf("invest", "crypto_daily")).toBe("13 8 * * *");
    expect(cronOf("self-improve", "improve_evening")).toBe("43 20 * * *");
    expect(cronOf("ceo", "telegram_tick")).toBe("*/5 * * * *");
  });

  it("YouTube traffic sources are asked again after 8 hours, not 20", () => {
    expect(TRAFFIC_MIN_AGE_MS).toBeLessThanOrEqual(8 * 3_600_000);
    const now = new Date("2026-12-21T16:00:00Z");
    const cache = { a: { at: new Date(now.getTime() - 9 * 3_600_000).toISOString(), views: 10, sources: [] }, b: { at: new Date(now.getTime() - 2 * 3_600_000).toISOString(), views: 10, sources: [] } };
    expect(trafficToAsk([{ id: "a", views: 50 }, { id: "b", views: 50 }], cache, now)).toEqual(["a"]);
  });

  it("the Datawinkel's live Apify numbers say when they were fetched", async () => {
    const fetchFn = (async (url: string) => new Response(JSON.stringify(url.includes("top-sights-ranked") ? { data: { name: "top-sights-ranked", isPublic: true, stats: { totalUsers30Days: 2, totalRuns: 9 } } } : {}), { status: url.includes("top-sights-ranked") ? 200 : 404 })) as unknown as typeof fetch;
    const now = Date.parse("2031-01-01T10:00:00Z"); // far ahead of any cache another test left
    const v = await apifyStoreOverview(path.resolve("."), { token: undefined, publicUser: "waypoint-data", fetchFn, now });
    expect(v.liveAt).toBe(new Date(now).toISOString());
    const none = await apifyStoreOverview(path.resolve("."), { token: undefined, publicUser: null, fetchFn, now });
    expect(none.liveAt).toBeNull();
  });
});

describe("every dashboard block with such a number shows 'bijgewerkt om' (freshness.js updatedAt)", () => {
  const src = (f: string) => readFileSync(path.resolve("src/dashboard/js", f), "utf8");
  it.each([
    ["invest.js", "crypto"],
    ["apify.js", "Datawinkel"],
    ["marketing.js", "SEO-check"],
    ["improve.js", "Verbeterlijst"],
    ["businesses.js", "RoamGem-app"],
    ["routify.js", "RoamGem"],
    ["youtube.js", "YouTube"],
    ["today.js", "Vandaag"],
  ])("%s (%s)", (file) => {
    const s = src(file);
    // 23 Dec: freshLine = updatedAt + "laatste poging mislukt" when a refresh failed
    expect(s).toMatch(/import \{[^}]*(updatedAt|freshLine)[^}]*\} from "\.\/freshness\.js"/);
    expect(s).toMatch(/(updatedAt|freshLine)\(/);
  });
});
