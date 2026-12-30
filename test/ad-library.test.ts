import { describe, expect, it } from "vitest";
import { searchAdLibrary, toLibraryAd } from "../src/lib/adLibrary.js";

const NOW = new Date("2026-12-30T12:00:00Z");
const reply = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe("ad library", () => {
  it("counts the days an ad ran and stops counting when it stopped", () => {
    expect(toLibraryAd({ id: "1", ad_delivery_start_time: "2026-12-10" }, NOW).days).toBe(20);
    expect(toLibraryAd({ id: "1", ad_delivery_start_time: "2026-12-10", ad_delivery_stop_time: "2026-12-15" }, NOW).days).toBe(5);
    expect(toLibraryAd({ id: "1" }, NOW).days).toBe(0);
  });
  it("puts the longest running first and links to Meta's public page, without a token", async () => {
    const ads = await searchAdLibrary({ q: "road trip" }, "SECRET", reply(200, { data: [
      { id: "7", page_name: "New", ad_delivery_start_time: "2026-12-29" }, { id: "8", page_name: "Old", ad_delivery_start_time: "2026-06-01" }] }), NOW);
    expect(ads.map((a) => a.page)).toEqual(["Old", "New"]);
    expect(ads[0].url).toBe("https://www.facebook.com/ads/library/?id=8");
    expect(JSON.stringify(ads)).not.toContain("SECRET");
  });
  it("says what Meta refused, never the token", async () => {
    const p = searchAdLibrary({ q: "x" }, "SECRET", reply(400, { error: { message: "no permission for SECRET", code: 10, error_subcode: 2332002 } }), NOW);
    await expect(p).rejects.toThrow("Meta 400 (10/2332002): no permission for ***");
  });
});
