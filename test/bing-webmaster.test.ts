// Real search data (22 Dec): the Bing Webmaster Tools reader against fixtures in the shape of the official JSON samples
// (Microsoft Learn, IWebmasterApi: GetUserSites, GetRankAndTrafficStats, GetQueryStats, GetPageStats). The key is found
// under any of its three names, is sent only as the apikey parameter and never appears in a result or an error.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  BING_BASE, BING_ENV, bingKey, bingLines, bingMetrics, fetchBingSite, mergeQueries, parseBingDate, parseQueryStats, parseTraffic, snapshotOf, summarizeBing,
} from "../src/lib/bingWebmaster.js";
import { jarneTodo, kpisFor, siteBusinesses } from "../src/lib/siteMarketing.js";

const fx = (name: string) => JSON.parse(readFileSync(path.join(__dirname, "fixtures/bing", `${name}.json`), "utf8"));
const KEY = "sekret-bing-key-123";
const NOW = new Date("2026-12-22T10:00:00Z");

function fakeFetch(o: { fail?: string } = {}) {
  const urls: string[] = [];
  const fn = (async (input: string | URL) => {
    const u = new URL(String(input));
    urls.push(u.toString());
    const method = u.pathname.split("/").pop()!;
    if (o.fail === method) return new Response(`denied for ${u.searchParams.get("apikey")}`, { status: 401 });
    return new Response(JSON.stringify(fx(method)), { status: 200, headers: { "content-type": "application/json" } });
  }) as unknown as typeof fetch;
  return { fn, urls };
}

describe("Bing Webmaster Tools reader", () => {
  it("finds the key under any of its names, first name first", () => {
    expect(BING_ENV).toEqual(["BING_WEBMASTER_API_KEY", "BING_API_KEY", "BING_WEBMASTER_KEY"]);
    expect(bingKey({})).toBeNull();
    expect(bingKey({ BING_API_KEY: " k1 " })).toEqual({ key: "k1", name: "BING_API_KEY" });
    expect(bingKey({ BING_WEBMASTER_KEY: "k2", BING_WEBMASTER_API_KEY: "k0" })?.name).toBe("BING_WEBMASTER_API_KEY");
  });

  it("parses the /Date(ms-offset)/ dates, traffic per day, queries merged with impression-weighted positions", () => {
    expect(parseBingDate("/Date(1316156400000-0700)/")?.toISOString()).toBe("2011-09-16T07:00:00.000Z");
    const traffic = parseTraffic(fx("GetRankAndTrafficStats"));
    expect(traffic.map((t) => t.day)).toEqual(["2026-11-30", "2026-12-20", "2026-12-21"]);
    const q = mergeQueries(parseQueryStats(fx("GetQueryStats")));
    expect(q[0]).toMatchObject({ query: "croatia toll calculator", clicks: 6, impressions: 150, avgImpressionPosition: 5.3, avgClickPosition: 3.3 });
    expect(q[1]).toMatchObject({ query: "road trip planner europe", avgClickPosition: null, avgImpressionPosition: 18 });
    const s = summarizeBing({ traffic, queries: q }, NOW);
    expect(s).toMatchObject({ clicks7d: 8, impressions7d: 320, clicks28d: 9, impressions28d: 360, ctr28dPct: 2.5, queries: 2, lastDay: "2026-12-21" });
    expect(s.avgPosition).toBe(10.4); // (5.33*150 + 18*100) / 250
    expect(bingMetrics(s)).toEqual({ bing_clicks_7d: 8, bing_impressions_7d: 320, bing_ctr_28d_pct: 2.5, bing_avg_position: 10.4 });
  });

  it("fetches one site as Bing has it registered (www or not), with the key only in the apikey parameter", async () => {
    const f = fakeFetch();
    const d = await fetchBingSite("roamgem.com", KEY, f.fn);
    expect(d.siteUrl).toBe("https://www.roamgem.com/");
    expect(d.verified).toBe(true);
    expect(d.pages[0].query).toBe("https://www.roamgem.com/tolls/croatia");
    expect(f.urls.map((u) => new URL(u).pathname.split("/").pop()).sort()).toEqual(["GetPageStats", "GetQueryStats", "GetRankAndTrafficStats", "GetUserSites"]);
    for (const u of f.urls) {
      expect(u.startsWith(`${BING_BASE}/`)).toBe(true);
      expect(new URL(u).searchParams.get("apikey")).toBe(KEY);
    }
    expect(new URL(f.urls.find((u) => u.includes("GetQueryStats"))!).searchParams.get("siteUrl")).toBe("https://www.roamgem.com/");
    const snap = snapshotOf("roamgem.com", "BING_API_KEY", NOW, { data: d });
    expect(JSON.stringify(snap)).not.toContain(KEY);
    expect(bingLines(snap)).toMatch(/8 clicks \/ 320 impressions in 7 days/);
  });

  it("a site missing from the account or a failing call is an error without the key", async () => {
    await expect(fetchBingSite("crashexplainer.com", KEY, fakeFetch().fn)).rejects.toThrow(/staat niet in Bing Webmaster Tools/);
    const err = await fetchBingSite("roamgem.com", KEY, fakeFetch({ fail: "GetQueryStats" }).fn).catch((e: Error) => e);
    expect((err as Error).message).toMatch(/GetQueryStats: HTTP 401/);
    expect((err as Error).message).not.toContain(KEY);
  });
});

describe("Bing on the strategists' scoreboards and in Jarne's to-do", () => {
  it("websites get the Bing KPIs; store listings do not", () => {
    const [rg] = siteBusinesses().filter((s) => s.businessId === "roadgem");
    expect(kpisFor(rg).map((k) => k.key)).toEqual(expect.arrayContaining(["bing_clicks_7d", "bing_impressions_7d", "bing_ctr_28d_pct", "bing_avg_position"]));
    const dw = siteBusinesses().find((s) => s.site.kind === "store-listing");
    if (dw) expect(kpisFor(dw).some((k) => k.key.startsWith("bing_"))).toBe(false);
  });

  it("without a key the to-do asks for it; with one it says which name was found and keeps Google Search Console", async () => {
    const none = await jarneTodo("roadgem", {});
    expect(none[0].detail).toMatch(/BING_WEBMASTER_API_KEY/);
    const found = await jarneTodo("roadgem", { BING_WEBMASTER_KEY: "x" });
    expect(found).toHaveLength(1);
    expect(found[0].title).toMatch(/Google Search Console.*Bing loopt al/);
    expect(found[0].detail).toMatch(/sleutel gevonden als BING_WEBMASTER_KEY/);
    expect(await jarneTodo("roadgem", { GOOGLE_SEARCH_CONSOLE_KEY: "g" })).toEqual([]);
  });
});
