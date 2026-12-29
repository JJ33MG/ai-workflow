// Jarne, 15 Dec (pitch "Opruimen"): Etsy, dropshipping and eBay stopped, Kleurboeken parked. One status per business
// in src/businesses.ts; the scheduler, the worker and chat skip what may not run, the dashboard shows them apart and
// the economics no longer nag about them. Pure parts only (the database parts are in business-status-db.test.ts).
import { describe, expect, it } from "vitest";
import { agents } from "../src/agents/index.js";
import { BUSINESSES, isActiveBusiness, statusLine, statusOf } from "../src/businesses.js";
import { blockedReason, inactiveAgentIds } from "../src/lib/businessGate.js";
import { activeSchedule } from "../src/scheduler.js";
import { buildEconomics } from "../src/lib/economics.js";
import { marketedBusinesses } from "../src/lib/marketing.js";
import { activeQuestions } from "../src/lib/aiVisibility.js";
// @ts-expect-error plain JS module without types
import { splitBusinesses } from "../src/dashboard/js/core.js";

const gate = (agentId: string, type: string) => blockedReason(agents.get(agentId), agentId, type);

describe("business status (Jarne 15 dec)", () => {
  it("stops Etsy, dropshipping, eBay and clipping, parks Kleurboeken, and keeps the rest active", () => {
    expect(statusOf("etsy-pod")).toBe("stopped");
    expect(statusOf("dropshipping")).toBe("stopped");
    expect(statusOf("ebay")).toBe("stopped");
    expect(statusOf("clipping")).toBe("stopped"); // Jarne 29 dec
    expect(statusOf("kdp-coloring")).toBe("parked");
    expect(statusOf("copy-trade")).toBe("parked"); // Jarne 22 dec: parked as money manager, the robo-investor replaces it
    for (const id of ["roadgem", "beleggen", "cartoon-content", "black-box-files", "whatif", "games"]) {
      expect(isActiveBusiness(id), id).toBe(true);
    }
    expect(isActiveBusiness(null)).toBe(true); // company-wide work
    for (const b of BUSINESSES.filter((x) => x.status && x.status !== "active")) {
      expect(b.statusSince, b.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(b.statusReason, b.id).toMatch(/^Jarne (1[25]|2[29]) dec: /);
    }
  });

  it("says in one Dutch line since when and why", () => {
    expect(statusLine({ status: "parked", statusSince: "2026-12-15", statusReason: "Jarne 15 dec: later." })).toBe("Geparkeerd sinds 15 dec: Jarne 15 dec: later.");
    expect(statusLine({ status: "stopped", statusSince: "2026-12-12" })).toBe("Gestopt sinds 12 dec");
    expect(statusLine({})).toBe("");
  });
});

describe("what may still run", () => {
  it("pauses the agents of the shop, the coloring books and the parked copytrader, never the investor, the videos or RoamGem", () => {
    expect(inactiveAgentIds(agents.values()).sort()).toEqual(["clipping", "copytrade", "etsy-digital", "etsy-pod", "kdp-coloring", "learner", "swing"]);
  });

  it("parks the memecoin/Hyperliquid copytrader but keeps the emergency stop, the advice review and the investor (Jarne 22 dec)", () => {
    for (const [a, t] of [["copytrade", "wallet_poll"], ["copytrade", "hl_poll"], ["copytrade", "sources_refresh"], ["copytrade", "live_request"], ["learner", "levers"], ["learner", "paper_mark"], ["swing", "swing_daily"]]) {
      expect(gate(a, t), `${a}:${t}`).toMatch(/^Copy-trade .*Geparkeerd sinds 22 dec/);
    }
    for (const [a, t] of [["copytrade", "live_stop"], ["learner", "advice_review"], ["invest", "crypto_daily"], ["invest", "crypto_refresh"], ["invest", "radar_scan"]]) {
      expect(gate(a, t), `${a}:${t}`).toBeNull();
    }
  });

  it("skips the shop's and the books' tasks, but still handles an order that comes in through the live listings", () => {
    expect(gate("etsy-pod", "create_listings")).toMatch(/^Etsy-winkel: Gestopt sinds 15 dec/);
    expect(gate("etsy-pod", "maintenance")).not.toBeNull();
    expect(gate("etsy-pod", "sync_listings")).not.toBeNull();
    expect(gate("etsy-digital", "create_digital")).not.toBeNull();
    expect(gate("kdp-coloring", "create_book")).toMatch(/^Kleurboeken: Geparkeerd/);
    expect(gate("etsy-pod", "sync_sales")).toBeNull();
    expect(gate("etsy-pod", "fulfil_receipt")).toBeNull();
    expect(gate("etsy-pod", "sync_shipments")).toBeNull();
  });

  it("skips the marketing tasks that only serve the shop and keeps the rest of marketing working", () => {
    for (const t of ["seo_rewrite_all", "meta_posts", "pinterest_pins"]) expect(gate("marketing", t), t).not.toBeNull();
    for (const t of ["marketing_review", "measure_plays", "run_play", "youtube_sync", "video_autopost", "ai_visibility", "social_stats", "video_publish"]) {
      expect(gate("marketing", t), t).toBeNull();
    }
    for (const [a, t] of [["invest", "radar_scan"], ["routify", "sync_stats"], ["ceo", "briefing"]]) {
      expect(gate(a, t), `${a}:${t}`).toBeNull();
    }
    expect(gate("clipping", "clip_make")).toMatch(/Gestopt sinds 29 dec/);
  });

  it("leaves the stopped jobs out of the schedule", () => {
    const jobs = activeSchedule().map((s) => `${s.agentId}:${s.type}`);
    for (const j of ["etsy-pod:maintenance", "etsy-pod:sync_listings", "marketing:seo_rewrite_all", "marketing:meta_posts", "clipping:clip_make", "clipping:clip_scout", "clipping:learn_daily"]) expect(jobs).not.toContain(j);
    for (const j of ["copytrade:wallet_poll", "copytrade:hl_poll", "copytrade:sources_refresh", "learner:levers"]) expect(jobs).not.toContain(j);
    for (const j of ["etsy-pod:sync_sales", "etsy-pod:sync_shipments", "learner:advice_review", "invest:crypto_daily", "marketing:video_autopost", "marketing:marketing_review"]) {
      expect(jobs).toContain(j);
    }
  });

  it("no longer plans marketing for the shop or asks the AIs about it", () => {
    const ids = marketedBusinesses(["etsy-pod", "kdp-coloring", "roadgem", "clipping"]).map((b) => b.id);
    expect(ids).toEqual(["roadgem"]);
    const q = activeQuestions();
    expect(q.some((x) => x.business === "etsy")).toBe(false);
    expect(q.some((x) => x.business === "roamgem")).toBe(true);
  });
});

describe("economics no longer nag about a stopped business", () => {
  const NOW = new Date("2026-12-14T07:40:00Z");
  const weekly = ["2026-11-18", "2026-11-25", "2026-12-02", "2026-12-09"].map((d) => new Date(`${d}T12:00:00Z`));
  it("gives it 'gestopt' or 'geparkeerd' instead of stopkandidaat, and keeps its numbers", () => {
    const e = buildEconomics({
      now: NOW,
      weeks: 4,
      timezone: "Europe/Prague",
      businesses: [
        { id: "shop", name: "Shop", status: "stopped", statusSince: "2026-12-15", statusReason: "Jarne 15 dec: weg." },
        { id: "books", name: "Books", status: "parked", statusSince: "2026-12-15", statusReason: "Jarne 15 dec: later." },
        { id: "clips", name: "Clips" },
      ],
      agentBusiness: { s: "shop", b: "books", c: "clips" },
      firstSeen: { shop: new Date("2026-10-01"), books: new Date("2026-10-01"), clips: new Date("2026-10-01") },
      costs: weekly.flatMap((d) => ["s", "b", "c"].map((agentId) => ({ agentId, category: "claude_api", amountCents: 50, currency: "EUR", occurredAt: d }))),
      sales: [],
    });
    const by = Object.fromEntries(e.businesses.map((b) => [b.id, b]));
    expect(by.clips.verdict).toBe("stopkandidaat");
    expect(by.shop.verdict).toBe("gestopt");
    expect(by.shop.reason).toBe("Gestopt sinds 15 dec: Jarne 15 dec: weg.");
    expect(by.shop.last4.costs).toBe(200);
    expect(by.books.verdict).toBe("geparkeerd");
    expect(by.books.reason).toMatch(/^Geparkeerd sinds 15 dec/);
  });
});

describe("dashboard business list", () => {
  it("puts active businesses first and the stopped or parked ones apart, in their own order", () => {
    const { active, inactive } = splitBusinesses([
      { id: "a", stage: "stopped" },
      { id: "b", stage: "live" },
      { id: "c", stage: "parked" },
      { id: "d", stage: "planned" },
    ]);
    expect(active.map((b: { id: string }) => b.id)).toEqual(["b", "d"]);
    expect(inactive.map((b: { id: string }) => b.id)).toEqual(["a", "c"]);
  });
});
