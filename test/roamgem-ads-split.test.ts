// 26 Dec: 640 clicks on one ad and nobody stays: the ads block shows where the clicks come from (placement, country, age).
import { describe, expect, it } from "vitest";
import { splitRows } from "../src/lib/roamgemAds.js";
import { splitModel } from "../src/dashboard/js/roamgemAds.js";

const rows = [
  { publisher_platform: "facebook", platform_position: "facebook_reels", spend: "3", impressions: "100", inline_link_clicks: "20" },
  { publisher_platform: "instagram", platform_position: "instagram_stories", spend: "9", impressions: "1000", inline_link_clicks: "10" },
  { publisher_platform: "facebook", platform_position: "facebook_stories", spend: "0", impressions: "0" },
];

describe("where the ad clicks come from", () => {
  it("sums per part, biggest spend first, and leaves out parts without any delivery", () => {
    expect(splitRows(rows, ["publisher_platform", "platform_position"])).toEqual([
      { key: "instagram instagram_stories", spendEur: 9, impressions: 1000, linkClicks: 10, ctrPct: 1, cpcEur: 0.9 },
      { key: "facebook facebook_reels", spendEur: 3, impressions: 100, linkClicks: 20, ctrPct: 20, cpcEur: 0.15 },
    ]);
  });
  it("shows them in Dutch with each part's share of the spend, and nothing before the first reading", () => {
    const m = splitModel({ split: { placement: splitRows(rows, ["publisher_platform", "platform_position"]), country: splitRows([{ country: "RO", spend: "1", impressions: "10", inline_link_clicks: "1" }], ["country"]), age: [] } })!;
    expect(m.map((g) => g.title)).toEqual(["Waar getoond", "Land"]);
    expect(m[0].rows[0]).toEqual(["Instagram Stories", "€9,00 (75%)", "10", "1%", "€0,90"]);
    expect(m[1].rows[0][0]).toBe("Roemenië");
    expect(splitModel({})).toBeNull();
    expect(splitModel(null)).toBeNull();
  });
});
