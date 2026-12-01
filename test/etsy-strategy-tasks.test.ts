// Every strategy step that changes live listings asks Jarne first (with photos or a before/after card) and changes
// nothing until his Approve; auto-renew off outside the collections needs no approval.
import { describe, expect, it, vi } from "vitest";

const calls: string[] = [];
const asked: { kind: string; title: string; details: string; payload: Record<string, unknown> }[] = [];
const executors = new Map<string, (p: Record<string, unknown>) => Promise<string>>();
const queued: { type: string; payload: unknown }[] = [];
const settings = new Map<string, unknown>();

vi.mock("../src/config.js", async (orig) => {
  const real = (await orig()) as { config: Record<string, unknown> };
  return { config: { ...real.config, dryRun: false, budget: { ...(real.config.budget as object), usdToEur: 0.92 } } };
});
vi.mock("../src/lib/approvals.js", () => ({
  requestApproval: async (a: (typeof asked)[number]) => { asked.push(a); return { id: "a1" }; },
  registerApprovalExecutor: (kind: string, fn: (p: Record<string, unknown>) => Promise<string>) => executors.set(kind, fn),
}));
vi.mock("../src/lib/tasks.js", () => ({ enqueue: async (_a: string, type: string, payload: unknown) => { queued.push({ type, payload }); return {}; } }));
vi.mock("../src/lib/claude.js", () => ({
  askJson: async (o: { purpose: string }) =>
    o.purpose === "collection_seo_phrases"
      ? { listings: [{ etsyListingId: "91", phrases: ["retro mountain sunset hoodie", "hiking hoodie for women gift", "mountain hoodie"] }] }
      : { listings: [{ etsyListingId: "91", title: "Retro Mountain Sunset Hoodie, Hiking Gift for Women", tags: ["mountain hoodie", "hiking gift", "retro sunset", "gift for hiker", "outdoorsy hoodie", "mountain lover"] }] },
}));
vi.mock("../src/integrations/etsy.js", () => ({
  isEtsyConfigured: () => true,
  isEtsyConnected: async () => true,
  searchCount: async (q: string) => ({ "retro mountain sunset hoodie": 900, "hiking hoodie for women gift": 120, "mountain hoodie": 40000 })[q] ?? 0,
  updateListingSeo: async () => { calls.push("etsy:seo"); },
  setAutoRenew: async (id: string, on: boolean) => { calls.push(`renew:${id}:${on}`); },
  getActiveListings: async () => [
    { listing_id: 90, title: "Electrician Gift T-Shirt", tags: [], should_auto_renew: true },
    { listing_id: 91, title: "Retro Mountain Sunset Hoodie", tags: [], should_auto_renew: true },
    { listing_id: 92, title: "Audiologist Mug", tags: [], should_auto_renew: false },
  ],
}));
vi.mock("../src/integrations/printify.js", () => ({
  isPrintifyConfigured: () => true,
  getProduct: async () => ({ variants: [{ id: 1, cost: 2050, is_enabled: true }, { id: 2, cost: 2850, is_enabled: true }], images: [], external: { id: "91" } }),
  updateProduct: async () => { calls.push("printify:update"); },
  publishProduct: async (_s: number, _p: string, only?: string[]) => { calls.push(`printify:publish:${only?.join(",")}`); },
}));
vi.mock("../src/agents/printifyFlow.js", () => ({
  LAUNCH_KEY: "pricing.launch",
  shopId: async () => 1,
  printifyCatalog: () => [
    { typeId: "hoodie", label: "Hoodie (Printify)", costCents: 2050, shippingCents: 549 },
    { typeId: "tshirt", label: "T-shirt (Printify)", costCents: 1150, shippingCents: 389 },
  ],
  loadPrintifyCatalog: async () => [],
  createPrintifyListing: async () => "new",
  putLifestyleFirst: async () => "ok",
}));
const hoodie = { id: "L1", title: "Retro Mountain Sunset Hoodie", niche: "mountain lovers", tags: ["hoodie"], description: "A hoodie", productType: "hoodie", priceCents: 4399, etsyListingId: "91", printifyProductId: "p1" };
vi.mock("../src/db.js", () => ({
  db: {
    listing: {
      findMany: async () => [hoodie, { ...hoodie, id: "L2", title: "Electrician Gift Hoodie", niche: "electricians", etsyListingId: "90" }],
      findFirst: async () => hoodie,
      update: async () => { calls.push("db:update"); },
    },
    approval: { count: async () => 0, updateMany: async () => ({ count: 0 }), findMany: async () => [] },
    task: { update: async () => ({}) },
  },
  getSetting: async (k: string) => settings.get(k) ?? null,
  setSetting: async (k: string, v: unknown) => { settings.set(k, v); },
}));

const log = { info: vi.fn(async () => {}), warn: async () => {}, error: async () => {} };

describe("launch prices", () => {
  it("asks Jarne with the profit per product on a card and changes nothing live", async () => {
    const { strategyHandlers } = await import("../src/agents/etsyStrategy.js");
    await strategyHandlers.price_proposal({}, { log });
    const a = asked.at(-1)!;
    expect(a.kind).toBe("launch_prices");
    expect(a.payload.listingIds).toBeUndefined(); // no product photo: a picture card is drawn
    expect(a.details).toMatch(/Hoodie: €32,99/);
    expect(a.details).toMatch(/winst €/);
    expect(a.details).toMatch(/20%-sale stoppen/);
    expect(calls.filter((c) => c.startsWith("printify"))).toEqual([]);
  });

  it("after Approve: stores the plan and queues the task that sets the prices", async () => {
    const out = await executors.get("launch_prices")!(asked.at(-1)!.payload);
    expect(settings.get("pricing.launch")).toBeTruthy();
    expect(queued.at(-1)?.type).toBe("apply_launch_prices");
    expect(out).toMatch(/Sales en kortingen/);
    const { strategyHandlers } = await import("../src/agents/etsyStrategy.js");
    await strategyHandlers.apply_launch_prices({}, { log });
    expect(calls).toContain("printify:update");
    expect(calls).toContain("printify:publish:variants"); // only the prices go to Etsy, not title or photos
  });
});

describe("collection SEO", () => {
  it("picks the phrase with the least competition and asks with a before/after card and the photos", async () => {
    calls.length = 0;
    const { strategyHandlers } = await import("../src/agents/etsyStrategy.js");
    await strategyHandlers.collection_seo({}, { log });
    const a = asked.at(-1)!;
    expect(a.kind).toBe("collection_seo");
    expect(a.payload).toMatchObject({ card: true, listingIds: ["L1"] }); // only the collection listing
    expect(a.details).toMatch(/Voor: Retro Mountain Sunset Hoodie\n\s+Na: Retro Mountain Sunset Hoodie, Hiking Gift for Women/);
    expect(a.details).toMatch(/"hiking hoodie for women gift" \(120 concurrenten/);
    expect(calls).not.toContain("etsy:seo");
  });

  it("after Approve the new title and tags go to Etsy", async () => {
    await executors.get("collection_seo")!(asked.at(-1)!.payload);
    const { strategyHandlers } = await import("../src/agents/etsyStrategy.js");
    await strategyHandlers.apply_collection_seo(queued.at(-1)!.payload as Record<string, unknown>, { log });
    expect(calls).toContain("etsy:seo");
    expect(settings.get("seo.collections.before")).toMatchObject({ L1: { title: "Retro Mountain Sunset Hoodie" } });
  });
});

describe("auto-renew", () => {
  it("turns it off outside the collections only, and deletes nothing", async () => {
    calls.length = 0;
    const { strategyHandlers } = await import("../src/agents/etsyStrategy.js");
    const res = await strategyHandlers.autorenew_off({}, { log });
    expect(calls).toEqual(["renew:90:false"]);
    expect(res).toEqual({ off: 1, kept: 1 });
  });
});

describe("leastCompetition", () => {
  it("falls back to the first phrase when Etsy could not be asked", async () => {
    const { leastCompetition } = await import("../src/agents/etsyStrategy.js");
    expect(leastCompetition([{ phrase: "a", count: null }, { phrase: "b", count: null }]).phrase).toBe("a");
    expect(leastCompetition([{ phrase: "a", count: 50 }, { phrase: "b", count: 0 }, { phrase: "c", count: 10 }]).phrase).toBe("c");
  });
});
