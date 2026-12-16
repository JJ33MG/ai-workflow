// Archived 16 Dec with the Etsy shop's listing code (archive/README.md): the tests of test/db.test.ts that cover
// archived Etsy functions. Paths are as they were in test/, so the file works once moved back.
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("with database", async () => {
  const { db } = await import("../src/db.js");
  const { agents, syncAgents } = await import("../src/agents/index.js");
  const { enqueue, runPendingTasks } = await import("../src/lib/tasks.js");
  const { decide, registerApprovalExecutor, requestApproval } = await import("../src/lib/approvals.js");
  const { collectBriefingData } = await import("../src/agents/ceo.js");
  const { BudgetExceededError, assertApiBudget } = await import("../src/lib/budget.js");

  beforeAll(syncAgents);
  beforeEach(async () => {
    for (const t of ["task", "log", "sale", "cost", "approval", "knowledge", "chatMessage", "marketingPlay"] as const) {
      await (db[t] as { deleteMany: () => Promise<unknown> }).deleteMany();
    }
  });

  it("syncs the Etsy shop's listings: adds new, updates known, ends removed", async () => {
    const { upsertEtsyListings } = await import("../src/agents/etsyPod.js");
    const { db: _db } = await import("../src/db.js");
    await _db.listing.deleteMany({ where: { etsyListingId: { not: null } } }); // start from an empty shop
    const mug = (id: number, title: string) => ({
      listing_id: id,
      title,
      description: "d",
      tags: ["mug"],
      state: "active",
      url: "https://etsy.com/listing/" + id,
      price: { amount: 2199, divisor: 100, currency_code: "USD" },
    });
    const image = async () => "https://i.etsystatic.com/x.jpg";

    expect(await upsertEtsyListings([mug(9001, "Bee mug"), mug(9002, "Baker mug")], image)).toEqual({ added: 2, updated: 0, ended: 0 });
    expect(await upsertEtsyListings([mug(9001, "Bee mug v2")], image)).toEqual({ added: 0, updated: 1, ended: 1 });

    const bee = await _db.listing.findUniqueOrThrow({ where: { etsyListingId: "9001" } });
    expect(bee).toMatchObject({ title: "Bee mug v2", source: "etsy", status: "active", priceCents: 2199, currency: "USD" });
    expect(bee.printfulVariant).toBeNull(); // Printful's own Etsy integration fulfils these, never the agent
    expect((await _db.listing.findUniqueOrThrow({ where: { etsyListingId: "9002" } })).status).toBe("ended");
    await _db.listing.deleteMany({ where: { etsyListingId: { in: ["9001", "9002"] } } });
  });

  it("closes publish requests for drafts Jarne published or deleted on Etsy", async () => {
    const { settleReviewedDrafts } = await import("../src/agents/etsyPod.js");
    await db.listing.deleteMany({ where: { etsyListingId: { in: ["d1", "d2", "d3"] } } });
    const base = { niche: "x", description: "", tags: [], priceCents: 2199, currency: "EUR", designSvg: "", designFile: "" };
    const kept = await db.listing.create({ data: { ...base, title: "Still a draft", etsyListingId: "d1", status: "uploaded" } });
    const deleted = await db.listing.create({ data: { ...base, title: "Deleted", etsyListingId: "d2", status: "uploaded" } });
    const live = await db.listing.create({ data: { ...base, title: "Published by hand", etsyListingId: "d3", status: "active" } });
    const open = await requestApproval({ agentId: "etsy-pod", kind: "etsy_publish", title: "a", details: "", payload: { listingIds: [kept.id, deleted.id] } });
    const done = await requestApproval({ agentId: "etsy-pod", kind: "etsy_publish", title: "b", details: "", payload: { listingIds: [deleted.id, live.id] } });

    expect(await settleReviewedDrafts(new Set(["d1"]))).toEqual({ removed: 1, closedApprovals: 1 });
    expect((await db.listing.findUniqueOrThrow({ where: { id: deleted.id } })).status).toBe("removed");
    expect((await db.approval.findUniqueOrThrow({ where: { id: open.id } })).status).toBe("pending");
    expect((await db.approval.findUniqueOrThrow({ where: { id: done.id } })).status).toBe("executed");
    await db.listing.deleteMany({ where: { etsyListingId: { in: ["d1", "d2", "d3"] } } });
  });

  it("publishes up to the daily allowance by itself and asks for the rest", async () => {
    const { splitForAutoPublish } = await import("../src/agents/etsyPod.js");
    const { config } = await import("../src/config.js");
    const before = config.etsy.autoPublishPerDay;
    try {
      config.etsy.autoPublishPerDay = 3;
      await db.cost.create({ data: { agentId: "etsy-pod", category: "etsy_fee", amountCents: 20, currency: "USD" } });
      expect(await splitForAutoPublish(["a", "b", "c", "d"])).toEqual({ now: ["a", "b"], ask: ["c", "d"] });
      config.etsy.autoPublishPerDay = 0;
      expect(await splitForAutoPublish(["a"])).toEqual({ now: [], ask: ["a"] });
    } finally {
      config.etsy.autoPublishPerDay = before;
    }
  });

  it("marketing: niche focus feeds the shared brain, and an SEO play is measured and judged", async () => {
    const log = { info: async () => {}, warn: async () => {}, error: async () => {} };
    const marketing = agents.get("marketing")!;
    // The shop is stopped since 15 Dec; this checks the plays still work the day Jarne turns it back on.
    const { businessById } = await import("../src/businesses.js");
    const shop = businessById("etsy-pod")!;
    const was = shop.status;
    shop.status = "active";
    try {
      const focus = await db.marketingPlay.create({
        data: { businessId: "etsy-pod", tactic: "etsy_niche_focus", title: "Meer verpleegkunde", why: "Veel favorieten", input: { niches: ["nurses"] } },
      });
      await marketing.handlers.run_play({ playId: focus.id }, { log });
      expect((await db.marketingPlay.findUniqueOrThrow({ where: { id: focus.id } })).status).toBe("running");
      expect(await db.knowledge.count({ where: { kind: "niche", title: "nurses" } })).toBe(1);
      // Safe to re-run: nothing is added twice.
      await marketing.handlers.run_play({ playId: focus.id }, { log });
      expect(await db.knowledge.count({ where: { kind: "niche", title: "nurses" } })).toBe(1);

      await db.listing.deleteMany({ where: { etsyListingId: { in: ["m1", "m2"] } } });
      const base = { niche: "x", description: "", tags: [], priceCents: 2199, currency: "EUR", designSvg: "", designFile: "", status: "active" };
      await db.listing.create({ data: { ...base, title: "Changed", etsyListingId: "m1", favorites: 38 } });
      await db.listing.create({ data: { ...base, title: "Control", etsyListingId: "m2", favorites: 48 } });
      const seo = await db.marketingPlay.create({
        data: {
          businessId: "etsy-pod",
          tactic: "etsy_seo_refresh",
          title: "Titels vernieuwen",
          why: "Weinig bezoeken",
          status: "running",
          startedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000 - 1000),
          baseline: {
            target: [{ listingId: "m1", views: 10, ageDays: 10 }],
            control: [{ listingId: "m2", views: 20, ageDays: 10 }],
            previous: [{ listingId: "m1", oldTitle: "Old", oldTags: [] }],
          },
        },
      });
      await marketing.handlers.measure_plays({}, { log });
      const measured = await db.marketingPlay.findUniqueOrThrow({ where: { id: seo.id } });
      expect(measured.status).toBe("measured");
      expect(measured.verdict).toBe("worked");
      expect(measured.liftPct).toBeCloseTo(100, 0);
      expect(await db.knowledge.count({ where: { kind: "lesson", tags: { has: "marketing" } } })).toBe(1);
      await db.listing.deleteMany({ where: { etsyListingId: { in: ["m1", "m2"] } } });
    } finally {
      shop.status = was;
    }
  });
});
