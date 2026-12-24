// Jarne, 24 Dec: "kan je ook checken of er mensen al dichtbij geweest zijn om iets aan te kopen op roadgem".
// The "Bijna gekocht" block and CEO line from RoamGem's /api/stats `funnel` (real visitors only, own traffic apart).
import { describe, expect, it } from "vitest";
import { funnelLine, funnelModel } from "../src/dashboard/js/roamgemFunnel.js";
import { roamgemLines } from "../src/lib/ceoTalk.js";

const z = () => ({ paywall_seen: 0, offer_open: 0, checkout_start: 0, checkout_done: 0 });
const c = (a: number, b: number, s: number, d: number) => ({ paywall_seen: a, offer_open: b, checkout_start: s, checkout_done: d });
const win = (steps: ReturnType<typeof c>, paid = z(), pass = z()) => ({
  steps, byProduct: { plus: z(), trip_pass: pass, kids_book: z(), gift: z() }, byChannel: { paid, organic: c(steps.paywall_seen - paid.paywall_seen, steps.offer_open - paid.offer_open, steps.checkout_start - paid.checkout_start, steps.checkout_done - paid.checkout_done) }, bySource: {},
});
const STATS = {
  generatedAt: "2026-12-30T10:00:00Z",
  funnel: {
    model: "events", since: "2026-12-24T13:00:00Z",
    last7d: win(c(12, 4, 2, 0), c(9, 3, 2, 0), c(12, 3, 2, 0)),
    last30d: win(c(20, 6, 3, 1), c(14, 4, 2, 0), c(20, 5, 3, 1)),
    ownTraffic: { last7d: c(0, 0, 5, 0), last30d: c(1, 1, 5, 0) },
  },
};

describe("Bijna gekocht", () => {
  it("says plainly that nothing was measured before RoamGem sends the funnel", () => {
    const m = funnelModel({ generatedAt: "x" });
    expect(m.measured).toBe(false);
    expect(m.headline).toMatch(/Nog niet gemeten/);
    expect(funnelLine(null)).toMatch(/nog niet gemeten/);
  });

  it("counts real steps for 7 and 30 days, the products that were touched and paid vs other sources", () => {
    const m = funnelModel(STATS);
    expect(m.measured).toBe(true);
    expect(m.headline).toBe("30 dagen: 3× naar betalen, 1× betaald (2× afgehaakt bij Stripe). Gemeten sinds 24 dec.");
    expect(m.steps!.map((s) => [s.key, s.d7, s.d30])).toEqual([["paywall_seen", 12, 20], ["offer_open", 4, 6], ["checkout_start", 2, 3], ["checkout_done", 0, 1]]);
    expect(m.products!.map((p) => p.key)).toEqual(["trip_pass"]);
    expect(m.channels![0]).toEqual({ key: "paid", label: "Via reclame", counts: [14, 4, 2, 0] });
    expect(m.ownNote).toBe("Onze eigen scripts en tests, apart gehouden: 7 stappen in 30 dagen.");
  });

  it("is one line in the CEO context, next to the real visitors", () => {
    const line = funnelLine(STATS);
    expect(line).toBe("Bijna gekocht (echte bezoekers, 30 dagen, sinds 24 dec): 20 betaalmuur gezien, 6 aanbod geopend, 3 naar Stripe, 1 betaald; via reclame 14/4/2/0.");
    const lines = roamgemLines({ ...STATS, users: { total: 1, last7d: 1 }, trips: { total: 1, last7d: 1 }, plus: 0, affiliateClicks: { last7d: 0, byPartner: {} }, community: { pending: 0, approved: 0 } }, null, null, new Date("2026-12-30T11:00:00Z"));
    expect(lines).toContain(line);
  });
});
