// 13 Dec: the afternoon post-mortem failed with "Unterminated string in JSON at position 1696": its answer (a reason per
// trade plus lessons, about 12 trades) did not fit in 2000 tokens and was cut off mid-string. It gets room now.
import { describe, expect, it, vi } from "vitest";

const calls: { maxTokens?: number }[] = [];
vi.mock("../src/lib/claude.js", () => ({
  askJson: async (o: { maxTokens?: number }) => { calls.push(o); return { trades: [], lessons: [] }; },
}));

describe("post-mortem answer size", () => {
  it("leaves enough room for a reason per trade and the lessons", async () => {
    const { defaultPostmortemAsk } = await import("../src/agents/learnerPostmortem.js");
    await defaultPostmortemAsk("prompt");
    expect(calls[0].maxTokens).toBeGreaterThanOrEqual(8000);
  });
});
