import { describe, expect, it } from "vitest";
import { IDEAS, LAUNCH, launchView } from "../src/routifyLaunch.js";

const stats = (setup: Record<string, unknown>, gems = { library: 0, seedSearches: 0, seedBudget: 0 }) => ({ setup, gems }) as never;

describe("Routify launch list", () => {
  it("has soft and hard launch steps for Jarne and for Claude, and ideas", () => {
    for (const stage of ["soft", "hard"]) {
      // 25 Dec: Jarne's two hard-launch steps (the February plan, "feedback") were retired as stale; his decision on the ads budget is a dated step in lib/brainTodo.ts.
      for (const owner of ["jarne", "claude"]) expect(LAUNCH.some((i) => i.stage === stage && i.owner === owner)).toBe(!(stage === "hard" && owner === "jarne"));
    }
    expect(new Set(LAUNCH.map((i) => i.id)).size).toBe(LAUNCH.length);
    expect(IDEAS.length).toBeGreaterThan(5);
  });

  it("ticks off a step by itself when Routify reports it is set up", () => {
    const v = launchView(stats({ partners: ["booking"], adminEmails: true }), {});
    const status = (id: string) => v.items.find((i) => i.id === id)!.status;
    expect(status("j-admin")).toBe("done");
    expect(status("j-booking")).toBe("done");
    expect(v.items.find((i) => i.id === "j-admin")!.auto).toBe(true);
    const off = launchView(stats({ partners: [], adminEmails: false }), {});
    expect(off.items.find((i) => i.id === "j-admin")!.status).toBe("todo");
  });

  it("keeps Jarne's own ticks, and counts what is left per launch", () => {
    const v = launchView(null, { "j-domain": "done" });
    expect(v.items.find((i) => i.id === "j-domain")!.status).toBe("done");
    const soft = v.progress.soft;
    expect(soft.done).toBeGreaterThan(0);
    // Steps of a business Jarne stopped or parked (15 Dec: Etsy, eBay; 22 Dec: copy-trade) no longer count.
    expect(soft.total).toBe(v.items.filter((i) => i.stage === "soft" && !i.stopped).length);
    expect(v.items.filter((i) => i.stage === "soft" && i.stopped).map((i) => i.business).every((b) => b === "etsy" || b === "ebay" || b === "copytrade")).toBe(true);
  });
});

describe("Routify launch list: waiting for approval", () => {
  it("shows Booking.com as waiting until Routify reports the partner is set", () => {
    expect(launchView(null, {}).items.find((i) => i.id === "j-booking")!.status).toBe("waiting");
    expect(launchView({ setup: { partners: ["booking"] } } as never, {}).items.find((i) => i.id === "j-booking")!.status).toBe("done");
  });
});

describe("Jarne's to-do per business", () => {
  it("puts every item under the right business", async () => {
    const { businessOf } = await import("../src/routifyLaunch.js");
    expect(businessOf("j-printify")).toBe("etsy");
    expect(businessOf("j-etsyads")).toBe("etsy");
    expect(businessOf("j-ebay")).toBe("ebay");
    expect(businessOf("j-copytrade-fund")).toBe("copytrade");
    expect(businessOf("j-ct-helius")).toBe("copytrade");
    expect(businessOf("j-sticks-channel")).toBe("sticks");
    expect(businessOf("j-tax")).toBe("general");
    expect(businessOf("j-pinterest-app")).toBe("general");
    expect(businessOf("j-stay22")).toBe("roamgem");
    const v = launchView(null, {});
    expect(v.items.every((i) => typeof i.business === "string")).toBe(true);
  });
});

// 21 Dec (Jarne: "zet het in mijn to-do-lijst, met de correcte links"), ranked since 22 Dec ("altijd de prioriteit van
// hoogst naar laag"): the steps that block money first (Resend, legal pages, the checkout test), then this week's reach.
describe("RoamGem: Jarne's steps ranked by priority (22 Dec)", () => {
  // 22 Dec (Jarne, paid traction test): reach and the Pixel moved up to "dringend" next to the money blockers.
  const ORDER = ["j-w-gsc", "j-w-resend", "j-legal", "j-anthropic-reload", "j-meta-pixel", "j-trippass"];
  it("come first among Jarne's open RoamGem steps, dringend before deze week, each with a link", () => {
    const open = launchView(null, {}).items.filter((i) => i.owner === "jarne" && i.business === "roamgem" && i.status === "todo");
    expect(open.slice(0, ORDER.length).map((i) => i.id)).toEqual(ORDER);
    expect(open.slice(0, ORDER.length).every((i) => i.priority === "dringend")).toBe(true);
    for (const i of open.slice(0, ORDER.length)) {
      expect(i.link, i.id).toMatch(/^https:\/\//);
      expect(i.title, i.id).not.toMatch(/^Deze week \d\/5/);
    }
  });
  it("the IndexNow step names the variable and the service the RoamGem code reads it from", () => {
    const i = LAUNCH.find((x) => x.id === "j-w-indexnow")!;
    expect(i.steps!.join(" ")).toMatch(/INDEXNOW_KEY/);
    expect(i.link).toContain("180b3298-1101-43ef-82a7-75e605097d50");
  });
  it("the old 'post the videos' step is done: RoamGem videos go online on their own after the check", () => {
    expect(launchView(null, {}).items.find((i) => i.id === "j-videos")!.status).toBe("done");
  });
});
