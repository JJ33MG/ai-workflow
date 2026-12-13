// Costs vs. revenue per business per ISO week (Europe/Prague) and the verdict over the last 4 complete weeks
// (backlog: "elke week kosten vs. opbrengst per bedrijf, stoppen wat niets oplevert"). Pure functions only.
import { describe, expect, it } from "vitest";
import { buildEconomics, costGroup, isoWeek, stopLine, weekWindows } from "../src/lib/economics.js";

const TZ = "Europe/Prague";
// Monday 14 Dec 2026, 08:40 Prague (UTC+1): the weekly task's moment. Week 51 just started; W47-W50 are complete.
const NOW = new Date("2026-12-14T07:40:00Z");

const at = (iso: string) => new Date(iso);
const biz = (id: string, extra: Record<string, unknown> = {}) => ({ id, name: id.toUpperCase(), ...extra });

describe("ISO weeks in Prague time", () => {
  it("puts Sunday 23:30 Prague in the old week and Monday 00:30 Prague in the new one", () => {
    expect(isoWeek(at("2026-12-13T22:30:00Z"), TZ)).toBe("2026-W50"); // Sun 23:30 Prague
    expect(isoWeek(at("2026-12-13T23:30:00Z"), TZ)).toBe("2026-W51"); // Mon 00:30 Prague
  });

  it("handles the year boundary the ISO way", () => {
    expect(isoWeek(at("2027-01-01T12:00:00Z"), TZ)).toBe("2026-W53"); // Fri 1 Jan 2027 belongs to 2026's last week
    expect(isoWeek(at("2027-01-04T12:00:00Z"), TZ)).toBe("2027-W01");
  });

  it("lists N weeks ending with the current one, each from Monday 00:00 Prague", () => {
    const w = weekWindows(NOW, 3, TZ);
    expect(w.map((x) => x.key)).toEqual(["2026-W49", "2026-W50", "2026-W51"]);
    expect(w[2].start.toISOString()).toBe("2026-12-13T23:00:00.000Z");
    expect(w[1].end.toISOString()).toBe("2026-12-13T23:00:00.000Z");
    expect(w.map((x) => x.complete)).toEqual([true, true, false]);
  });

  it("keeps weeks 7 days long across the end of summer time", () => {
    const w = weekWindows(at("2026-10-27T12:00:00Z"), 2, TZ); // W43 holds Sun 25 Oct, when summer time ends
    expect(w.map((x) => x.key)).toEqual(["2026-W43", "2026-W44"]);
    expect(w[0].start.toISOString()).toBe("2026-10-18T22:00:00.000Z"); // Mon 19 Oct 00:00 CEST
    expect(w[0].end.toISOString()).toBe("2026-10-25T23:00:00.000Z"); // Mon 26 Oct 00:00 CET
    expect(w[1].start.toISOString()).toBe("2026-10-25T23:00:00.000Z");
  });
});

describe("cost categories", () => {
  it("groups the recorded categories into Claude, xAI/Grok, imagine and other", () => {
    expect(costGroup("claude_api")).toBe("claude");
    expect(costGroup("grok_api")).toBe("grok");
    expect(costGroup("grok_x")).toBe("grok");
    expect(costGroup("grok_imagine")).toBe("imagine");
    expect(costGroup("etsy_fee")).toBe("other");
    expect(costGroup("printful")).toBe("other");
  });
});

describe("buildEconomics", () => {
  const agentBusiness = { "etsy-pod": "etsy-pod", clipping: "clipping", routify: "roadgem", ceo: null, marketing: null };
  const old = { "etsy-pod": at("2026-10-01T00:00:00Z"), clipping: at("2026-10-01T00:00:00Z"), roadgem: at("2026-10-01T00:00:00Z") };
  const cost = (agentId: string, category: string, amountCents: number, iso: string, currency = "EUR") => ({ agentId, category, amountCents, currency, occurredAt: at(iso) });
  // One cost in each of the 4 complete weeks W47..W50 (Wednesdays).
  const everyWeek = (agentId: string, category: string, cents: number) =>
    ["2026-11-18", "2026-11-25", "2026-12-02", "2026-12-09"].map((d) => cost(agentId, category, cents, `${d}T12:00:00Z`));

  it("sums costs per category, sales and net per business per week, from recorded rows only", () => {
    const e = buildEconomics({
      now: NOW, weeks: 2, timezone: TZ,
      businesses: [biz("etsy-pod")], agentBusiness, firstSeen: old,
      costs: [cost("etsy-pod", "claude_api", 12.5, "2026-12-09T10:00:00Z"), cost("etsy-pod", "grok_x", 3.25, "2026-12-09T11:00:00Z"),
        cost("etsy-pod", "grok_imagine", 10, "2026-12-10T11:00:00Z", "USD"), cost("etsy-pod", "etsy_fee", 20, "2026-12-14T07:00:00Z")],
      sales: [{ agentId: "etsy-pod", amountCents: 1500, currency: "EUR", occurredAt: at("2026-12-11T09:00:00Z") }],
    });
    const etsy = e.businesses.find((b) => b.id === "etsy-pod")!;
    expect(e.weeks.map((w) => w.key)).toEqual(["2026-W50", "2026-W51"]);
    const w50 = etsy.weeks[0];
    expect(w50.costs.claude).toBe(12.5);
    expect(w50.costs.grok).toBe(3.25);
    expect(w50.costs.imagine).toBeGreaterThan(0); // USD converted with the configured rate
    expect(w50.costs.other).toBe(0);
    expect(w50.revenue).toBe(1500);
    expect(w50.net).toBeCloseTo(1500 - w50.costs.total, 6);
    expect(etsy.weeks[1].costs.other).toBe(20);
    expect(etsy.verdict).toBe("verdient");
  });

  it("puts costs of company-wide agents (and unknown agents) in the 'algemeen' row, which never gets a stop verdict", () => {
    const e = buildEconomics({
      now: NOW, weeks: 5, timezone: TZ, businesses: [biz("etsy-pod")], agentBusiness, firstSeen: old,
      costs: [...everyWeek("marketing", "claude_api", 40), cost("ghost", "other", 5, "2026-12-09T10:00:00Z")], sales: [],
    });
    const general = e.businesses.find((b) => b.id === "algemeen")!;
    expect(general.last4.costs).toBe(165);
    expect(general.verdict).toBe("algemeen");
    expect(e.businesses.find((b) => b.id === "etsy-pod")!.verdict).toBe("stil");
  });

  it("a cost that names its business goes to that business, else to the agent's business, else to 'algemeen'", () => {
    const e = buildEconomics({
      now: NOW, weeks: 2, timezone: TZ, businesses: [biz("etsy-pod"), biz("black-box-files"), biz("roadgem")], agentBusiness, firstSeen: old,
      costs: [
        { ...cost("marketing", "grok_imagine", 30, "2026-12-09T10:00:00Z"), businessId: "black-box-files" },
        { ...cost("marketing", "claude_api", 7, "2026-12-09T10:00:00Z"), businessId: "roadgem" },
        // An explicit business wins over the agent's own business.
        { ...cost("etsy-pod", "claude_api", 5, "2026-12-09T10:00:00Z"), businessId: "black-box-files" },
        // Unknown business: falls back to the agent's (etsy-pod), and for a company-wide agent to 'algemeen'.
        { ...cost("etsy-pod", "claude_api", 3, "2026-12-09T10:00:00Z"), businessId: "nope" },
        { ...cost("marketing", "claude_api", 2, "2026-12-09T10:00:00Z"), businessId: null },
        cost("marketing", "claude_api", 1, "2026-12-09T10:00:00Z"),
      ],
      sales: [],
    });
    const total = (id: string) => e.businesses.find((b) => b.id === id)!.totals.costs;
    expect(total("black-box-files")).toBe(35);
    expect(e.businesses.find((b) => b.id === "black-box-files")!.weeks[0].costs.imagine).toBe(30); // W50
    expect(total("roadgem")).toBe(7);
    expect(total("etsy-pod")).toBe(3);
    expect(total("algemeen")).toBe(3);
  });

  it("stopkandidaat: costs in each of the last 4 complete weeks, no revenue, not launching, older than 30 days", () => {
    const e = buildEconomics({
      now: NOW, weeks: 8, timezone: TZ, businesses: [biz("clipping")], agentBusiness, firstSeen: old,
      costs: everyWeek("clipping", "claude_api", 80), sales: [],
    });
    const c = e.businesses.find((b) => b.id === "clipping")!;
    expect(c.verdict).toBe("stopkandidaat");
    expect(c.last4).toMatchObject({ costs: 320, revenue: 0, net: -320, weeksWithCosts: 4 });
    expect(e.verdictWeeks).toEqual(["2026-W47", "2026-W48", "2026-W49", "2026-W50"]);
    expect(stopLine(c)).toBe("Stopkandidaat: CLIPPING kostte €3,20 in 4 weken, €0 opbrengst");
  });

  it("the current (partial) week does not count for the verdict", () => {
    const e = buildEconomics({
      now: NOW, weeks: 8, timezone: TZ, businesses: [biz("clipping")], agentBusiness, firstSeen: old,
      costs: [...everyWeek("clipping", "claude_api", 80)], sales: [{ agentId: "clipping", amountCents: 9999, currency: "EUR", occurredAt: at("2026-12-14T07:00:00Z") }],
    });
    expect(e.businesses.find((b) => b.id === "clipping")!.verdict).toBe("stopkandidaat");
  });

  it("investering: launching, or started less than 30 days ago (liveSince or first recorded money)", () => {
    const e = buildEconomics({
      now: NOW, weeks: 8, timezone: TZ,
      businesses: [biz("roadgem", { launching: "Soft launch half december" }), biz("clipping"), biz("etsy-pod", { liveSince: "2026-11-25" })],
      agentBusiness, firstSeen: { ...old, clipping: at("2026-11-20T00:00:00Z") },
      costs: [...everyWeek("routify", "claude_api", 10), ...everyWeek("clipping", "claude_api", 10), ...everyWeek("etsy-pod", "claude_api", 10)], sales: [],
    });
    const v = Object.fromEntries(e.businesses.map((b) => [b.id, b]));
    expect(v.roadgem.verdict).toBe("investering");
    expect(v.roadgem.reason).toContain("Soft launch half december");
    expect(v.clipping.verdict).toBe("investering");
    expect(v["etsy-pod"].verdict).toBe("investering");
  });

  it("verlies: costs but not every week, or some revenue that does not cover the costs; stil: nothing recorded", () => {
    const e = buildEconomics({
      now: NOW, weeks: 8, timezone: TZ, businesses: [biz("clipping"), biz("etsy-pod"), biz("roadgem")], agentBusiness, firstSeen: old,
      costs: [cost("clipping", "claude_api", 50, "2026-12-09T10:00:00Z"), ...everyWeek("etsy-pod", "etsy_fee", 100)],
      sales: [{ agentId: "etsy-pod", amountCents: 200, currency: "EUR", occurredAt: at("2026-12-01T10:00:00Z") }],
    });
    const v = Object.fromEntries(e.businesses.map((b) => [b.id, b.verdict]));
    expect(v).toMatchObject({ clipping: "verlies", "etsy-pod": "verlies", roadgem: "stil" });
  });

  it("lists every business in the given order, then 'algemeen'", () => {
    const e = buildEconomics({ now: NOW, weeks: 1, timezone: TZ, businesses: [biz("b"), biz("a")], agentBusiness: {}, firstSeen: {}, costs: [], sales: [] });
    expect(e.businesses.map((b) => b.id)).toEqual(["b", "a", "algemeen"]);
    expect(e.businesses[0].weeks).toHaveLength(1);
  });
});
