// 16 Dec: four nightly agents (idea lab, RoamGem growth, two marketing strategists) failed with "Unterminated string in
// JSON": the structured answer was cut off at max_tokens and the SDK threw before the cost was recorded. askJson now
// records every paid call, and retries once with twice the room when the answer was cut off.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const recorded: Record<string, unknown>[] = [];
vi.mock("../src/lib/budget.js", () => ({
  assertApiBudget: async () => undefined,
  recordCost: async (c: Record<string, unknown>) => { recorded.push(c); },
}));
const calls: { max_tokens: number }[] = [];
let replies: { text: string; stop: string }[] = [];
const message = (text: string, stop: string) => ({
  id: "m", type: "message", role: "assistant", model: "claude-haiku-5-5", stop_reason: stop, stop_sequence: null,
  content: [{ type: "text", text }],
  usage: { input_tokens: 1000, output_tokens: 100, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, server_tool_use: { web_search_requests: 0 } },
});
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = {
      create: async (p: { max_tokens: number }) => { calls.push(p); const r = replies.shift()!; return message(r.text, r.stop); },
      parse: async () => { throw new Error("parse must not be used"); },
      stream: (p: { max_tokens: number }) => ({ finalMessage: async () => { calls.push(p); const r = replies.shift()!; return message(r.text, r.stop); } }),
    };
  },
}));

const { askJson } = await import("../src/lib/claude.js");
const base = { agentId: "scout", purpose: "idea_lab_pitch", system: "s", prompt: "p", schema: z.object({ title: z.string() }) };

describe("askJson", () => {
  beforeEach(() => { recorded.length = 0; calls.length = 0; replies = []; });

  it("parses a complete answer against the schema and records the cost", async () => {
    replies = [{ text: '{"title":"Tiny Town"}', stop: "end_turn" }];
    expect(await askJson({ ...base, maxTokens: 3000 })).toEqual({ title: "Tiny Town" });
    expect(recorded).toHaveLength(1);
  });

  it("retries once with twice the room when the answer was cut off, and records both calls", async () => {
    replies = [{ text: '{"title":"Tiny To', stop: "max_tokens" }, { text: '{"title":"Tiny Town"}', stop: "end_turn" }];
    expect(await askJson({ ...base, maxTokens: 3000 })).toEqual({ title: "Tiny Town" });
    expect(calls.map((c) => c.max_tokens)).toEqual([3000, 6000]);
    expect(recorded).toHaveLength(2);
  });

  it("gives a clear error when it is cut off twice, still recording the costs", async () => {
    replies = [{ text: '{"title":"Ti', stop: "max_tokens" }, { text: '{"title":"Tiny To', stop: "max_tokens" }];
    await expect(askJson({ ...base, maxTokens: 3000 })).rejects.toThrow(/cut off.*idea_lab_pitch/);
    expect(recorded).toHaveLength(2);
  });

  it("an answer that does not match the schema is an error, not a retry", async () => {
    replies = [{ text: '{"name":"x"}', stop: "end_turn" }];
    await expect(askJson({ ...base, maxTokens: 3000 })).rejects.toThrow(/schema.*idea_lab_pitch/);
    expect(calls).toHaveLength(1);
  });
});
