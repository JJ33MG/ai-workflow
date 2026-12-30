// Visitor to euro (Jarne, 29 Dec): where a business's chain breaks, whether it came closer to the first euro, and the
// one topic list YouTube and SEO share. Pure functions on plain data.
import { describe, expect, it } from "vitest";
import { type ChainInput, agentLines, buildChain, chainCall, chainLine, closerOf, compareDay, headline, remember, valuesOf } from "../src/lib/moneyChain.js";
import { topicLines, topicOf, topicSignals } from "../src/lib/topicSignals.js";
import { topicFindings } from "../src/lib/selfImprove.js";
import { isShortTitle } from "../src/lib/roamgemUtm.js";
// @ts-expect-error dashboard modules are plain JS
import { orderChains } from "../src/dashboard/js/euroOrder.js";

const input = (values: (number | null)[], yt = 18): ChainInput => ({
  businessId: "roadgem", name: "RoamGem", source: "s", landing: "l", next: "n", euro: "e",
  steps: ["visits", "trip_view", "paywall", "offer", "checkout", "paid"].map((key, i) => ({ key, label: key, value: values[i] })),
  feeds: [{ key: "youtube", label: "YouTube", value: yt }], fix: { checkout: "eerst plannen" },
});
const c = buildChain(input([1428, 433, 50, 14, 0, 0]));

describe("the chain from visitor to euro", () => {
  it("breaks at the first step that stands at 0, with the number before it and the biggest loss on the way", () => {
    expect(c.breakAt).toBe("checkout");
    expect(c.breakLine).toBe('Breekt bij "checkout": 0, na 14 offer');
    expect(c.fixLine).toBe("eerst plannen");
    expect(c.leakLine).toMatch(/van 433 trip_view naar 50 paywall/);
  });
  it("an unmeasured step is said to be unmeasured, never 0; a chain with sales has no break", () => {
    expect(buildChain(input([1428, null, 5, 1, 1, 1])).breakLine).toMatch(/Niet gemeten bij "trip_view"/);
    expect(buildChain(input([10, 9, 8, 7, 6, 5])).breakAt).toBeNull();
  });
  it("compares with a week ago (the oldest day in the first week) and says yes only on a real rise", () => {
    const h = remember(remember(null, "2026-12-29", valuesOf([c])), "2027-01-02", valuesOf([c]));
    expect(compareDay(h, "2026-12-29")).toBeNull();
    expect(compareDay(h, "2027-01-02")).toBe("2026-12-29");
    expect(compareDay(h, "2027-01-09")).toBe("2027-01-02");
    expect(closerOf(c, h, "2027-01-02")).toMatchObject({ closer: false });
    const better = buildChain(input([1428, 433, 50, 14, 2, 0], 19));
    expect(closerOf(better, h, "2027-01-02")).toEqual({ closer: true, what: "checkout: van 0 naar 2 (sinds 2026-12-29)" });
    expect(closerOf(better, h, "2027-01-02", "youtube").closer).toBe(false); // 18 -> 19 is no step
    expect(headline([better], h, "2027-01-02")).toBe("0 van 1 bedrijven verdient; dichter bij de eerste euro: RoamGem.");
    expect(chainLine(better, h, "2027-01-02")).toMatch(/^RoamGem: dichter bij de eerste euro: ja, checkout/);
  });
  it("every agent answers for its own step; an agent of a business without a chain is left out", () => {
    const rows = agentLines([c], [{ id: "yt-roamgem", name: "Coach", businessId: "roadgem" }, { id: "nieuw", name: "Nieuw", businessId: "roadgem" }, { id: "x", name: "X", businessId: null }], null, "2026-12-29");
    expect(rows.map((r) => [r.agentId, r.step, r.closer])).toEqual([["yt-roamgem", "YouTube", false], ["nieuw", "hele keten", false]]);
  });
  it("paper money is named as such and stands last on the dashboard", () => {
    const paper = buildChain({ ...input([]), businessId: "beleggen", name: "Beleggen", steps: [], noEuro: "op papier" });
    expect(closerOf(paper, null, "2026-12-29")).toEqual({ closer: false, what: "op papier" });
    expect(orderChains([{ ...paper, closer: false }, { ...c, closer: false }]).map((x: { name: string }) => x.name)).toEqual(["RoamGem", "Beleggen"]);
  });
});

describe("one topic list for YouTube and SEO", () => {
  const v = (title: string, views: number, privacy = "public") => ({ title, views, privacy, url: "u" });
  it("reads the route or the place from a title", () => {
    expect(topicOf("Zagreb to Split: the toll-free road is 35 km shorter.")).toEqual({ from: "Zagreb", to: "Split" });
    expect(topicOf("Everyone goes to Hallstatt. 11 km away is this.")).toEqual({ to: "Hallstatt" });
    expect(topicOf("Everyone goes to Lago di Braies. 11 km away is this.")).toEqual({ to: "Lago di Braies" });
    expect(topicOf("I let an app plan my trip to Lake Garda. Look what it found.")).toEqual({ to: "Lake Garda" });
    expect(topicOf("Do you need a vignette in Austria?")).toBeNull();
  });
  it("a scoring route without a cost page asks for one, and stops asking once it exists", () => {
    const videos = [v("Zagreb to Split: the toll-free road is 35 km shorter.", 1066), v("Everyone goes to Hallstatt. 11 km away is this.", 630), v("I let an app plan my trip to Lake Garda. Look.", 900), v("Everyone goes to Paris. This.", 20), v("Everyone goes to Rome. This.", 900, "private")];
    const costSlugs = ["munich-to-split", "munich-to-lake-garda"];
    expect(topicSignals({ videos, costSlugs, queries: [] }).map((s) => s.key)).toEqual(["cost-page:zagreb-to-split", "cost-page:hallstatt"]);
    expect(topicSignals({ videos, costSlugs: [...costSlugs, "zagreb-to-split", "salzburg-to-hallstatt"], queries: [] })).toEqual([]);
  });
  it("a cost page people search for without a video asks for a Short", () => {
    const i = { videos: [v("Zagreb to Split: x", 5)], costSlugs: ["munich-to-venice", "zagreb-to-split"], queries: [{ query: "munich to venice by car cost", impressions: 12 }, { query: "zagreb to split drive", impressions: 40 }, { query: "munich to venice", impressions: 1 }] };
    const s = topicSignals(i);
    expect(s.map((x) => [x.key, x.want])).toEqual([["short:munich-to-venice", "short"]]);
    expect(topicLines(s)).toMatch(/needs a Short/);
    expect(topicFindings(s)[0]).toMatchObject({ key: "topic:short:munich-to-venice", autonomy: "zelf", businessId: "roadgem" });
    expect(topicLines([])).toBe("");
  });
  it("a library title with its length up to 3 minutes is a Short", () => {
    expect([isShortTitle("RoamGem 61: Paris (0:34)"), isShortTitle("Weekly (4:10)"), isShortTitle("Pay the toll (Short 3)"), isShortTitle("X")]).toEqual([true, false, true, false]);
  });
});

describe("one business calls the whole team (29 Dec, the web)", () => {
  const stay = buildChain(input([1428, 433, 50, 14, 0, 0]));
  const other = buildChain({ ...input([5, 0, 0, 0, 0, 0]), businessId: "whatif", name: "What If" });
  const paper = buildChain({ ...input([]), businessId: "beleggen", name: "B", steps: [], noEuro: "op papier" });
  const m = (id: string, businessId: string | null, roles: string[]) => ({ id, businessId, roles });
  const team = [m("ceo", null, []), m("mkt-roadgem", "roadgem", ["seo"]), m("yt-roamgem", "roadgem", ["youtube"]), m("yt-whatif", "whatif", ["youtube"]), m("mkt-plotflight", "plotflight", ["seo"]), m("crash-explainer", "crash-explainer", ["sales"]), m("robo", "beleggen", ["markets"]), m("debug", null, ["ops"])];
  const at = (h: number) => new Date(Date.parse("2026-12-29T00:00:00Z") + h * 3600_000);
  it("every business gets its turn, always with colleagues of other businesses, never money or ops agents", () => {
    const calls = [0, 6, 12, 18].map((h) => chainCall([stay, other, paper], team, at(h))!);
    expect(new Set(calls.map((c) => c.businessId))).toEqual(new Set(["roadgem", "whatif"]));
    for (const c of calls) {
      expect(c.to).not.toContain(c.from);
      expect(c.to.some((id) => team.find((t) => t.id === id)!.businessId !== c.businessId)).toBe(true);
      expect([c.from, ...c.to].some((id) => ["robo", "debug"].includes(id))).toBe(false);
    }
    expect(calls.find((c) => c.businessId === "roadgem")!.text).toMatch(/Breekt bij/);
  });
  it("asks colleagues with the same craft first: no YouTube coach for a site that gets no orders (30 Dec)", () => {
    const plot = buildChain({ ...input([20, 0, 0, 0, 0, 0]), businessId: "plotflight", name: "PlotFlight" });
    for (const h of [0, 6, 12, 18]) {
      const c = chainCall([plot], team, at(h))!;
      expect(c.from).toBe("mkt-plotflight");
      expect(c.to).toEqual(["mkt-roadgem"]);
    }
  });
  it("one key per 6 hours; nothing when no chain is broken", () => {
    expect(chainCall([stay], team, at(1))!.key).toBe(chainCall([stay], team, at(5))!.key);
    expect(chainCall([stay], team, at(7))!.key).not.toBe(chainCall([stay], team, at(5))!.key);
    expect(chainCall([paper, buildChain(input([6, 5, 4, 3, 2, 1]))], team, at(1))).toBeNull();
  });
});
