import { describe, expect, it } from "vitest";
import { IDEAS, LAUNCH, launchView } from "../src/routifyLaunch.js";

const stats = (setup: Record<string, unknown>, gems = { library: 0, seedSearches: 0, seedBudget: 0 }) => ({ setup, gems }) as never;

describe("Routify launch list", () => {
  it("has soft and hard launch steps for Jarne and for Claude, and ideas", () => {
    for (const stage of ["soft", "hard"]) {
      for (const owner of ["jarne", "claude"]) expect(LAUNCH.some((i) => i.stage === stage && i.owner === owner)).toBe(true);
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
    // Steps of a business Jarne stopped (15 Dec: Etsy, eBay) no longer count.
    expect(soft.total).toBe(v.items.filter((i) => i.stage === "soft" && !i.stopped).length);
    expect(v.items.filter((i) => i.stage === "soft" && i.stopped).map((i) => i.business).every((b) => b === "etsy" || b === "ebay")).toBe(true);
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
    expect(businessOf("j-marketing-plan")).toBe("general");
    expect(businessOf("j-pinterest-app")).toBe("general");
    expect(businessOf("j-stay22")).toBe("roamgem");
    const v = launchView(null, {});
    expect(v.items.every((i) => typeof i.business === "string")).toBe(true);
  });
});
