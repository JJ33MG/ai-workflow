// askText / askJson / askResearch / chatWithTools pass an optional businessId through to the recorded cost (13 Dec),
// so a company-wide agent's work for one business is counted for that business. The SDK is faked: no real API calls.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const recorded: Record<string, unknown>[] = [];
vi.mock("../src/lib/budget.js", () => ({
  assertApiBudget: async () => undefined,
  recordCost: async (c: Record<string, unknown>) => { recorded.push(c); },
}));
const message = (content: unknown[], extra: Record<string, unknown> = {}) => ({
  id: "m", type: "message", role: "assistant", model: "claude-haiku-5-5", stop_reason: "end_turn", stop_sequence: null, content,
  usage: { input_tokens: 1000, output_tokens: 100, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, server_tool_use: { web_search_requests: 0 } },
  ...extra,
});
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = {
      create: async () => message([{ type: "text", text: "ok" }]),
      parse: async () => ({ ...message([{ type: "text", text: "{\"a\":1}" }]), parsed_output: { a: 1 } }),
      stream: () => ({ finalMessage: async () => message([{ type: "text", text: "ok" }]) }),
    };
  },
}));

const { askJson, askResearch, askText, chatWithTools } = await import("../src/lib/claude.js");
const base = { agentId: "marketing", purpose: "test", system: "s", prompt: "p" };

describe("Claude calls carry the business to the cost row", () => {
  beforeEach(() => { recorded.length = 0; });

  it("askText and askJson record the given businessId", async () => {
    await askText({ ...base, businessId: "black-box-files" });
    await askJson({ ...base, businessId: "etsy-pod", schema: z.object({ a: z.number() }) });
    expect(recorded.map((r) => [r.agentId, r.category, r.businessId])).toEqual([
      ["marketing", "claude_api", "black-box-files"],
      ["marketing", "claude_api", "etsy-pod"],
    ]);
  });

  it("askResearch and chatWithTools record it too", async () => {
    await askResearch({ ...base, businessId: "roadgem" });
    await chatWithTools({ agentId: "marketing", purpose: "chat", system: "s", messages: [{ role: "user", content: "hi" }], tools: [], businessId: "whatif" });
    expect(recorded.map((r) => r.businessId)).toEqual(["roadgem", "whatif"]);
  });

  it("without a businessId nothing changes: the row has none and the agent's business counts", async () => {
    await askText(base);
    expect(recorded[0].businessId).toBeUndefined();
  });
});
