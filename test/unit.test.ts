import { describe, expect, it } from "vitest";
import { formatBriefing, type BriefingData } from "../src/agents/ceo.js";
import { retryDelayMs } from "../src/agents/debug.js";
import { normaliseListing } from "../src/agents/etsyPod.js";
import { moneyToCents } from "../src/integrations/etsy.js";
import { usageCostUsdCents } from "../src/lib/claude.js";
import { DesignLayoutError, prepareDesign, sanitizeSvg } from "../src/lib/design.js";
import sharp from "sharp";
import { startOfDay, startOfMonth } from "../src/lib/money.js";
import { splitMessage } from "../src/lib/telegram.js";
import { allGuides, diagnose } from "../src/lib/troubleshoot.js";

describe("diagnose", () => {
  it.each([
    ["Daily API budget reached: spent 500 of 500 EUR cents", "budget-reached"],
    ['401 {"type":"error","error":{"type":"authentication_error"}}', "claude-auth"],
    ["400 Your credit balance is too low to access the Anthropic API.", "claude-credits"],
    ["Etsy is not connected. Open /auth/etsy/start to authorise the shop.", "etsy-not-connected"],
    ['Etsy POST /shops/1/listings failed: 400 {"error":"shipping_profile_id"}', "etsy-bad-listing"],
    ["Etsy GET /shops/1/receipts?x=1 failed: 401 invalid token", "etsy-token"],
    ["Printful POST /orders failed: 401 ", "printful-auth"],
    ["Printful POST /orders failed: 400 Variant not available", "printful-order"],
    ["Telegram sendMessage failed: Bad Request: chat not found", "telegram"],
    ["Stuck in running state (process restart or hang)", "stuck"],
    ["Can't reach database server at db:5432", "database"],
    ["fetch failed", "network"],
    ["something nobody has seen", "unknown"],
  ])("%s → %s", (error, id) => {
    expect(diagnose(error).id).toBe(id);
  });

  it("gives every guide at least one fix step", () => {
    for (const g of allGuides()) expect(g.fix.length).toBeGreaterThan(0);
  });
});

describe("normaliseListing", () => {
  it("enforces Etsy title and tag limits", () => {
    const idea = normaliseListing({
      product: "mug",
      title: "t".repeat(200),
      description: "d",
      tags: ["Nurse Gift!", "nurse gift", "a".repeat(21), "", ...Array.from({ length: 20 }, (_, i) => `tag ${i}`)],
    });
    expect(idea.title).toHaveLength(140);
    expect(idea.tags).toHaveLength(13);
    expect(idea.tags[0]).toBe("nurse gift");
    expect(idea.tags.every((t) => t.length <= 20)).toBe(true);
  });
});

describe("sanitizeSvg", () => {
  it("extracts the svg element", () => {
    expect(sanitizeSvg('Here:\n<svg viewBox="0 0 1 1"><text>Hi</text></svg>\nDone')).toBe(
      '<svg viewBox="0 0 1 1"><text>Hi</text></svg>',
    );
  });
  it("allows internal gradient references", () => {
    expect(() => sanitizeSvg('<svg><linearGradient id="g"/><rect fill="url(#g)"/></svg>')).not.toThrow();
  });
  it("allows reusing a shape within the file (design printed twice)", () => {
    expect(() => sanitizeSvg('<svg><g id="d"><text>Hi</text></g><use href="#d" x="1350"/><use xlink:href="#d"/></svg>')).not.toThrow();
  });
  it.each([
    "<svg><script>alert(1)</script></svg>",
    '<svg><image href="http://x/y.png"/></svg>',
    '<svg><use href="https://evil.example/x.svg#a"/></svg>',
    "<svg><use xlink:href='data:image/svg+xml,abc'/></svg>",
    '<svg><rect onload="x()"/></svg>',
    '<svg><rect fill="url(http://evil)"/></svg>',
    "<svg><foreignObject/></svg>",
  ])("rejects %s", (svg) => {
    expect(() => sanitizeSvg(svg)).toThrow();
  });
  it("rejects output without svg", () => {
    expect(() => sanitizeSvg("sorry")).toThrow();
  });
});

describe("prepareDesign", () => {
  const svg = (inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1350 1050">${inner}</svg>`;

  it("lays a clean design out twice on the full print canvas", async () => {
    const png = await prepareDesign(svg('<rect x="500" y="400" width="350" height="250" fill="#123"/>'));
    const meta = await sharp(png).metadata();
    expect([meta.width, meta.height]).toEqual([2700, 1050]);
    const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const alphaAt = (x: number, y: number) => data[(y * info.width + x) * 4 + 3];
    expect(alphaAt(675, 525)).toBeGreaterThan(200); // left copy
    expect(alphaAt(2025, 525)).toBeGreaterThan(200); // right copy
    expect(alphaAt(1350, 525)).toBe(0); // gap between them
  });

  it("enlarges and centres a small design drawn high on the canvas", async () => {
    const png = await prepareDesign(svg('<rect x="575" y="100" width="200" height="200" fill="#123"/>'));
    const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let top = info.height, bottom = -1;
    for (let y = 0; y < info.height; y++) {
      for (let x = 0; x < info.width / 2; x++) {
        if (data[(y * info.width + x) * 4 + 3] > 40) {
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
      }
    }
    expect((top + bottom) / 2).toBeCloseTo(525, -1); // vertically centred
    expect(bottom - top).toBeGreaterThan(1050 * 0.75); // fills most of the mug's height
  });

  it("rejects text that runs off the canvas, naming the edge", async () => {
    const wide = svg('<text x="-200" y="525" font-family="sans-serif" font-size="300">WAY TOO LONG FOR ONE SIDE</text>');
    await expect(prepareDesign(wide)).rejects.toBeInstanceOf(DesignLayoutError);
    await expect(prepareDesign(wide)).rejects.toThrow(/left/);
  });
});

describe("retryDelayMs", () => {
  it("backs off exponentially and caps at an hour", () => {
    expect(retryDelayMs(1)).toBe(2 * 60_000);
    expect(retryDelayMs(3)).toBe(8 * 60_000);
    expect(retryDelayMs(10)).toBe(60 * 60_000);
  });
});

describe("time zones", () => {
  it("finds Prague midnight in summer and winter", () => {
    expect(startOfDay(new Date("2026-07-15T12:00:00Z"), "Europe/Prague").toISOString()).toBe("2026-07-14T22:00:00.000Z");
    expect(startOfDay(new Date("2026-01-15T12:00:00Z"), "Europe/Prague").toISOString()).toBe("2026-01-14T23:00:00.000Z");
  });
  it("handles the hour before local midnight", () => {
    // 23:30 UTC on Oct 19 is already Oct 20 in Prague (UTC+2)
    expect(startOfDay(new Date("2026-10-19T23:30:00Z"), "Europe/Prague").toISOString()).toBe("2026-10-19T22:00:00.000Z");
  });
  it("finds the first of the month", () => {
    expect(startOfMonth(new Date("2026-11-20T10:00:00Z"), "Europe/Prague").toISOString()).toBe("2026-10-31T23:00:00.000Z");
  });
});

describe("money", () => {
  it("converts Etsy money", () => {
    expect(moneyToCents({ amount: 1799, divisor: 100 })).toBe(1799);
  });
  it("prices Claude usage", () => {
    const cents = usageCostUsdCents("claude-opus-5-5", {
      input_tokens: 1_000_000,
      output_tokens: 100_000,
    } as never);
    expect(cents).toBeCloseTo(400 + 200);
  });
});

describe("splitMessage", () => {
  it("splits long text on newlines", () => {
    const text = Array.from({ length: 100 }, (_, i) => `line ${i} ${"x".repeat(80)}`).join("\n");
    const parts = splitMessage(text, 1000);
    expect(parts.every((p) => p.length <= 1000)).toBe(true);
    expect(parts.join("\n")).toBe(text);
  });
});

describe("formatBriefing", () => {
  const data: BriefingData = {
    date: "Tuesday, 20 October 2026",
    revenue: { yesterday: 3598, monthToDate: 50_000 },
    costs: { yesterday: 120, monthToDate: 10_000 },
    agents: [{ id: "etsy-pod", name: "Etsy / Print-on-Demand Agent", status: "idle", done: 4, failed: 1, highlights: ["5 drafts"] }],
    incidents: [{ task: "etsy-pod:sync_sales", error: "timeout", fixed: true }],
    opportunities: [],
    approvals: [{ id: "abc", title: "Publish 5 Etsy listing(s)", amount: "€0.92" }],
    routify: null,
  };
  it("shows progress towards the goal and pending decisions", () => {
    const text = formatBriefing(data, "• Ship more listings");
    expect(text).toContain("Netto deze maand: €400,00 — 4% van €10.000");
    expect(text).toContain("opgelost ✅");
    expect(text).toContain("/approve abc");
    expect(text).toContain("Focus voor vandaag");
  });
});

describe("CEO focus input", () => {
  it("gives Claude money as written euros, never raw cents", async () => {
    const { focusInput } = await import("../src/agents/ceo.js");
    const input = focusInput({
      date: "zaterdag", revenue: { yesterday: 0, monthToDate: 2000 }, costs: { yesterday: 489, monthToDate: 8136 },
      agents: [], incidents: [], opportunities: [], approvals: [], routify: null,
    });
    expect(input).toContain('"monthToDate":"€81,36"');
    expect(input).toContain('"yesterday":"€4,89"');
    expect(input).toContain('"monthToDate":"€20,00"');
    expect(input).not.toContain("8136");
  });
});

describe("revenue watchdog in the briefing", () => {
  it("says how many days without revenue and what that cost", () => {
    const d = {
      date: "zondag", revenue: { yesterday: 0, monthToDate: 0 }, costs: { yesterday: 303, monthToDate: 8553 },
      agents: [], incidents: [], opportunities: [], approvals: [], routify: null, daysWithoutRevenue: 29,
    };
    expect(formatBriefing(d)).toContain("⏱️ 29 dagen zonder omzet; die kostten €85,53.");
    expect(formatBriefing({ ...d, daysWithoutRevenue: 0 })).not.toContain("zonder omzet");
  });
});

describe("known failures explained (12 Dec: Jarne, 'read all problems in the Brain and fix them')", () => {
  it("eBay's overseas warehouse block points to the whappeals form", async () => {
    const { diagnose } = await import("../src/lib/troubleshoot.js");
    expect(diagnose("eBay POST /sell/inventory/v1/offer/1/publish failed: 400 ... SRM_HIS_WH_Location_Mismatch_Inventory_Block").id).toBe("ebay-overseas-warehouse");
    expect(diagnose("Meta POST /17841412603835936/media failed: 400 Unsupported post request. Object with ID '17841412603835936' does not exist").id).toBe("meta-instagram-permission");
    expect(diagnose("TROLLHEIM: GNOMES: geen ongebruikte momenten meer in het materiaal").id).toBe("clips-material-used-up");
  });
});
