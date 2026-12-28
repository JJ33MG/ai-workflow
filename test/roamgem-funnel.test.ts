// Jarne, 24 Dec: "kan je ook checken of er mensen al dichtbij geweest zijn om iets aan te kopen op roadgem".
// The "Bijna gekocht" block and CEO line from RoamGem's /api/stats `funnel` (real visitors only, own traffic apart).
import { describe, expect, it } from "vitest";
import { engagementModel, funnelLine, funnelModel } from "../src/dashboard/js/roamgemFunnel.js";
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
    expect(line).toBe("Bijna gekocht (echte bezoekers, 30 dagen, sinds 24 dec): 20 betaalmuur gezien, 6 aanbod geopend, 3 naar Stripe, 1 betaald; via reclame 14/4/2/0. Trippagina: nog niet gemeten (sinds 25 dec).");
    const lines = roamgemLines({ ...STATS, users: { total: 1, last7d: 1 }, trips: { total: 1, last7d: 1 }, plus: 0, affiliateClicks: { last7d: 0, byPartner: {} }, community: { pending: 0, approved: 0 } }, null, null, new Date("2026-12-30T11:00:00Z"));
    expect(lines).toContain(line);
  });
});

// 25 Dec: ~150 ad visits a day land on a trip page and nobody buys. Did they leave at once or read?
// RoamGem's funnel carries trip_view, stay_10s, stay_30s and scroll_half in every step count since then.
describe("Bijna gekocht: gedrag op de trippagina (25 dec)", () => {
  const e = (v: number, s10: number, s30: number, half: number) => ({ trip_view: v, stay_10s: s10, stay_30s: s30, scroll_half: half });
  const withEngagement = (all: ReturnType<typeof e>, paid: ReturnType<typeof e>) => {
    const organic = e(all.trip_view - paid.trip_view, all.stay_10s - paid.stay_10s, all.stay_30s - paid.stay_30s, all.scroll_half - paid.scroll_half);
    const w = STATS.funnel.last30d;
    return { ...STATS, funnel: { ...STATS.funnel, last30d: { ...w, steps: { ...w.steps, ...all }, byChannel: { paid: { ...w.byChannel.paid, ...paid }, organic: { ...w.byChannel.organic, ...organic } } } } };
  };

  it("says 'nog niet gemeten (sinds 25 dec)' while RoamGem does not send the steps, or no trip page was opened yet", () => {
    for (const stats of [null, { generatedAt: "x" }, STATS, withEngagement(e(0, 0, 0, 0), e(0, 0, 0, 0))]) {
      const m = engagementModel(stats);
      expect(m.measured).toBe(false);
      expect(m.text).toBe("Gedrag op de trippagina: nog niet gemeten (sinds 25 dec).");
      expect(m.rows).toEqual([]);
    }
  });

  it("shows views, 10 s, 30 s and half-scroll with percentages of the views, for all, paid and other sources", () => {
    const m = engagementModel(withEngagement(e(160, 48, 20, 9), e(150, 40, 15, 6)));
    expect(m.measured).toBe(true);
    expect(m.rows).toEqual([
      { key: "all", label: "Alle echte bezoekers", views: 160, text: "Trippagina geopend 160 · bleef 10 s 48 (30%) · bleef 30 s 20 (13%) · scrolde tot de helft 9 (6%)" },
      { key: "paid", label: "Via reclame", views: 150, text: "Trippagina geopend 150 · bleef 10 s 40 (27%) · bleef 30 s 15 (10%) · scrolde tot de helft 6 (4%)" },
      { key: "organic", label: "Andere bronnen", views: 10, text: "Trippagina geopend 10 · bleef 10 s 8 (80%) · bleef 30 s 5 (50%) · scrolde tot de helft 3 (30%)" },
    ]);
  });

  // 28 Dec: an ad's first screen has the button "Plan my trip to <place>"; its taps decide whether the ads come back.
  it("adds how often ad visitors tapped the plan button, once RoamGem sends that step", () => {
    const st = withEngagement(e(160, 48, 20, 9), e(150, 40, 15, 6));
    (st.funnel.last30d.byChannel.paid as Record<string, number>).ad_plan_tap = 12;
    expect(engagementModel(st).rows[3]).toEqual({ key: "ad_plan", label: "Knop op de advertentiepagina", views: 12, text: "Tikte op 'Plan mijn reis' 12 keer (gemeten sinds 28 dec)" });
    expect(funnelLine(st)).toContain("Er tikte via reclame 12 keer op 'Plan mijn reis' (sinds 28 dec)");
  });

  it("gives no percentage for a channel without a view, and never divides by zero", () => {
    const m = engagementModel(withEngagement(e(4, 1, 0, 0), e(4, 1, 0, 0)));
    expect(m.rows[2]).toEqual({ key: "organic", label: "Andere bronnen", views: 0, text: "Trippagina geopend 0" });
    expect(m.rows[1].text).toBe("Trippagina geopend 4 · bleef 10 s 1 (25%) · bleef 30 s 0 (0%) · scrolde tot de helft 0 (0%)");
  });

  it("adds the same numbers to the CEO line", () => {
    expect(funnelLine(withEngagement(e(160, 48, 20, 9), e(150, 40, 15, 6)))).toBe(
      "Bijna gekocht (echte bezoekers, 30 dagen, sinds 24 dec): 20 betaalmuur gezien, 6 aanbod geopend, 3 naar Stripe, 1 betaald; via reclame 14/4/2/0. " +
        "Trippagina (30 dagen, gemeten sinds 25 dec): 160 geopend, 48 bleef 10 s (30%), 20 bleef 30 s (13%), 9 scrolde tot de helft (6%); via reclame 150/40/15/6.",
    );
  });

  it("keeps the funnel's own steps and tables unchanged when the new steps arrive", () => {
    const m = funnelModel(withEngagement(e(160, 48, 20, 9), e(150, 40, 15, 6)));
    expect(m.steps!.map((s) => s.key)).toEqual(["paywall_seen", "offer_open", "checkout_start", "checkout_done"]);
    expect(m.channels![0].counts).toEqual([14, 4, 2, 0]);
  });
});
