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
// 21 Dec: the idea lab failed again the same way. Its generate step (12,000 tokens; the answer plus the model's thinking
// averaged 13,257) was cut off almost every run, and the retry (24,000) goes through the SDK's stream helper, which parses
// the structured answer itself and threw on a second cut-off, before the cost was recorded. askJson now sends the bare
// schema (the SDK never parses), and also tries once more when a complete answer is not valid JSON; askText gets the
// same single retry with more room (copy-trade "patronen uitleggen" was cut off at 2,000).
type Params = { max_tokens: number; output_config?: { format?: { parse?: (t: string) => unknown } } };
const calls: Params[] = [];
let replies: { text: string; stop: string }[] = [];
const message = (text: string, stop: string) => ({
  id: "m", type: "message", role: "assistant", model: "claude-haiku-5-5", stop_reason: stop, stop_sequence: null,
  content: [{ type: "text", text }],
  usage: { input_tokens: 1000, output_tokens: 100, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, server_tool_use: { web_search_requests: 0 } },
});
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = {
      create: async (p: Params) => { calls.push(p); const r = replies.shift()!; return message(r.text, r.stop); },
      parse: async () => { throw new Error("parse must not be used"); },
      // Like the real helper: a format that carries `parse` is parsed by the SDK, which throws on half an answer.
      stream: (p: Params) => ({ finalMessage: async () => {
        calls.push(p); const r = replies.shift()!;
        if (p.output_config?.format?.parse) { try { JSON.parse(r.text); } catch (e) { throw new Error(`Failed to parse structured output as JSON: ${(e as Error).message}`); } }
        return message(r.text, r.stop);
      } }),
    };
  },
}));

const { askJson, askText } = await import("../src/lib/claude.js");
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

  it("a cut-off answer on the streamed retry (above 20,000 tokens) is our own clear error, with both costs recorded", async () => {
    replies = [{ text: '{"title":"Ti', stop: "max_tokens" }, { text: '{"title":"Tiny To', stop: "max_tokens" }];
    await expect(askJson({ ...base, purpose: "idea_lab_generate_daily", maxTokens: 12000 })).rejects.toThrow(/cut off at max_tokens twice \(idea_lab_generate_daily\)/);
    expect(calls.map((c) => c.max_tokens)).toEqual([12000, 24000]);
    expect(recorded).toHaveLength(2);
  });

  it("never hands the SDK a format it parses itself", async () => {
    replies = [{ text: '{"title":"Tiny Town"}', stop: "end_turn" }];
    await askJson({ ...base, maxTokens: 24000 });
    expect(calls[0].output_config?.format).toMatchObject({ type: "json_schema" });
    expect(calls[0].output_config?.format?.parse).toBeUndefined();
  });

  it("tries once more with the same room when a complete answer is not valid JSON, and records both calls", async () => {
    replies = [{ text: '{"title":"Tiny "Town"}', stop: "end_turn" }, { text: '{"title":"Tiny Town"}', stop: "end_turn" }];
    expect(await askJson({ ...base, maxTokens: 3000 })).toEqual({ title: "Tiny Town" });
    expect(calls.map((c) => c.max_tokens)).toEqual([3000, 3000]);
    expect(recorded).toHaveLength(2);
  });

  it("never asks a third time: invalid JSON twice, or cut off and then invalid, is an error naming the purpose", async () => {
    replies = [{ text: "{oops", stop: "end_turn" }, { text: "{oops", stop: "end_turn" }, { text: '{"title":"x"}', stop: "end_turn" }];
    await expect(askJson({ ...base, maxTokens: 3000 })).rejects.toThrow(/not valid JSON.*idea_lab_pitch|idea_lab_pitch.*not valid JSON/);
    expect(calls).toHaveLength(2);
    calls.length = 0; recorded.length = 0;
    replies = [{ text: '{"title":"Ti', stop: "max_tokens" }, { text: "{oops", stop: "end_turn" }, { text: '{"title":"x"}', stop: "end_turn" }];
    await expect(askJson({ ...base, maxTokens: 3000 })).rejects.toThrow(/idea_lab_pitch/);
    expect(calls.map((c) => c.max_tokens)).toEqual([3000, 6000]);
    expect(recorded).toHaveLength(2);
  });

  it("does not ask again when there is no more room to give", async () => {
    replies = [{ text: '{"title":"Ti', stop: "max_tokens" }, { text: '{"title":"x"}', stop: "end_turn" }];
    await expect(askJson({ ...base, maxTokens: 32000 })).rejects.toThrow(/cut off at max_tokens \(idea_lab_pitch\)/);
    expect(calls).toHaveLength(1);
  });
});

describe("askText", () => {
  const text = { agentId: "copytrade", purpose: "copy-trade patronen uitleggen", system: "s", prompt: "p" };
  beforeEach(() => { recorded.length = 0; calls.length = 0; replies = []; });

  it("retries once with twice the room when the answer was cut off, and records both calls", async () => {
    replies = [{ text: "Er zijn", stop: "max_tokens" }, { text: "Er zijn 12 trades.", stop: "end_turn" }];
    expect(await askText({ ...text, maxTokens: 4000 })).toBe("Er zijn 12 trades.");
    expect(calls.map((c) => c.max_tokens)).toEqual([4000, 8000]);
    expect(recorded).toHaveLength(2);
  });

  it("gives a clear error when it is cut off twice, and never asks a third time", async () => {
    replies = [{ text: "a", stop: "max_tokens" }, { text: "ab", stop: "max_tokens" }, { text: "abc", stop: "end_turn" }];
    await expect(askText({ ...text, maxTokens: 4000 })).rejects.toThrow(/cut off at max_tokens twice \(copy-trade patronen uitleggen\)/);
    expect(calls).toHaveLength(2);
    expect(recorded).toHaveLength(2);
  });

  it("does not ask again when there is no more room to give", async () => {
    replies = [{ text: "a", stop: "max_tokens" }, { text: "abc", stop: "end_turn" }];
    await expect(askText({ ...text, maxTokens: 32000 })).rejects.toThrow(/cut off at max_tokens \(copy-trade patronen uitleggen\)/);
    expect(calls).toHaveLength(1);
  });
});

// The answer plus the model's thinking must fit: these two were cut off on 21 Dec.
describe("room for the answer", () => {
  it("copy-trade patterns and the idea lab's generate and critic steps ask for enough", async () => {
    const { readFileSync } = await import("node:fs");
    const room = (file: string, purpose: string) => Number(new RegExp(`purpose: ${purpose}[^]*?maxTokens: (\\d+)`).exec(readFileSync(file, "utf8"))?.[1]);
    expect(room("src/agents/copytradePatterns.ts", '"copy-trade patronen uitleggen"')).toBeGreaterThanOrEqual(4000);
    expect(room("src/agents/ideaLab.ts", "`idea_lab_generate_")).toBeGreaterThanOrEqual(20000);
    expect(room("src/agents/ideaLab.ts", '"idea_lab_critic"')).toBeGreaterThanOrEqual(12000);
  });
});

it("every model call knows today's date (28 Dec: agents planned tests that ended in July 2025)", async () => {
  const { datedSystem } = await import("../src/lib/claude.js");
  expect(datedSystem("You are X.", new Date("2026-12-28T23:30:00Z"))).toBe("You are X.\n\nToday is 2026-12-29 (YYYY-MM-DD). A date you plan lies after today.");
  expect(datedSystem("a", new Date("2026-12-28T08:00:00Z"))).toBe(datedSystem("a", new Date("2026-12-28T20:00:00Z")).replace("x", "x"));
});
