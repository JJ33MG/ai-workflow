// The weekly check: asks only the AIs that are due and have a key, records the cost, and stops at the monthly cap.
import { beforeEach, expect, it, vi } from "vitest";

const settings = new Map<string, unknown>();
const costs: { category: string; amountCents: number; currency: string; note?: string }[] = [];
let spentEurCents = 0;
vi.mock("../src/db.js", () => ({
  getSetting: async (k: string) => settings.get(k) ?? null,
  setSetting: async (k: string, v: unknown) => { settings.set(k, v); },
}));
vi.mock("../src/lib/budget.js", () => ({
  recordCost: async (c: (typeof costs)[number]) => { costs.push(c); spentEurCents += c.amountCents; },
  assertApiBudget: async () => {},
}));

const log = { info: async () => {}, warn: async () => {}, error: async () => {} } as never;

beforeEach(() => { settings.clear(); costs.length = 0; spentEurCents = 0; });

it("asks Perplexity and the AI whose turn it is, stores every answer and records the cost", async () => {
  const { runCheck } = await import("../src/agents/aiVisibility.js");
  const asked: string[] = [];
  const asks = {
    perplexity: async (q: string) => { asked.push(`p:${q}`); return { text: q.includes("Gimli") ? "See The Black Box Files." : "Try Wanderlog.", sources: ["https://www.reddit.com/r/roadtrip"], costCents: 0.6 }; },
    chatgpt: async (q: string) => { asked.push(`c:${q}`); return { text: "RoamGem", sources: [], costCents: 1.2 }; },
    claude: async (q: string) => { asked.push(`c:${q}`); return { text: "RoamGem", sources: [] }; },
  };
  const r = await runCheck({ log }, { now: new Date("2026-12-07T06:00:00Z"), asks, keys: { perplexity: true, chatgpt: true, claude: true }, monthSpentEurCents: async () => spentEurCents });
  // 12 questions × 2 AIs: the 4 Etsy-shop questions are no longer asked since Jarne stopped the shop (15 Dec).
  expect(r.asked).toBe(24);
  expect(asked.filter((a) => a.startsWith("p:")).length).toBe(12);
  const runs = settings.get("aivis.runs") as { provider: string; business: string; mentioned: boolean; domains: string[] }[];
  expect(runs.length).toBe(24);
  expect(runs.some((x) => x.business === "etsy")).toBe(false);
  expect(runs.find((x) => x.provider === "perplexity" && x.business === "black-box-files" && x.mentioned)).toBeTruthy();
  expect(runs[0].domains).toContain("reddit.com");
  expect(costs.filter((c) => c.category === "perplexity_api").length).toBe(12);
  expect(asked.filter((a) => a.startsWith("c:")).length).toBe(12); // the second AI of the week
});

it("skips an AI without a key and stops at the monthly cap", async () => {
  const { runCheck } = await import("../src/agents/aiVisibility.js");
  spentEurCents = 299;
  const asks = {
    perplexity: async () => ({ text: "x", sources: [], costCents: 0.6 }),
    chatgpt: async () => ({ text: "x", sources: [], costCents: 1 }),
    claude: async () => ({ text: "x", sources: [], costCents: 1 }),
  };
  const r = await runCheck({ log }, { now: new Date("2026-12-07T06:00:00Z"), asks, keys: { perplexity: true, chatgpt: false, claude: false }, monthSpentEurCents: async () => spentEurCents });
  expect(r.skipped.length).toBe(1); // whichever of ChatGPT and Claude is due this week
  expect(r.asked).toBeLessThanOrEqual(2);
  expect(r.stoppedAtCap).toBe(true);
});
