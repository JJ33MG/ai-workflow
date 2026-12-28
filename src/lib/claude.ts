import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import { config } from "../config.js";
import { assertApiBudget, recordCost } from "./budget.js";

let client: Anthropic | null = null;
function getClient(): Anthropic {
  // Reads ANTHROPIC_API_KEY from the environment.
  client ??= new Anthropic();
  return client;
}

// USD per million tokens (input, output). Unknown models are billed at Opus rates
// so cost tracking errs on the high side.
const PRICES: Record<string, { input: number; output: number }> = {
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
};

export function usageCostUsdCents(model: string, usage: Anthropic.Usage): number {
  const price = PRICES[model] ?? PRICES["claude-opus-5-5"];
  const input =
    usage.input_tokens + (usage.cache_creation_input_tokens ?? 0) * 1.25 + (usage.cache_read_input_tokens ?? 0) * 0.1;
  return ((input * price.input + usage.output_tokens * price.output) / 1_000_000) * 100;
}

type Effort = "low" | "medium" | "high";

interface AskOptions {
  agentId: string;
  purpose: string; // stored on the cost row
  /** The business this call works for, when known for sure; stored on the cost row (else the agent's business counts). */
  businessId?: string;
  /** For a paying customer's order: still recorded, but never blocked by the daily budget. */
  essential?: boolean;
  system: string;
  /** Defaults to CLAUDE_MODEL. Bulk work (e.g. drawing book pages) can use a cheaper model. */
  model?: string;
  prompt: string;
  effort?: Effort;
  maxTokens?: number;
  /** PNG images shown to Claude before the prompt (e.g. a rendered page to review). */
  images?: Buffer[];
  /** Other content shown before the prompt: files Jarne uploaded (screenshots, PDFs, CSV as text). */
  blocks?: Anthropic.ContentBlockParam[];
}

/**
 * The model does not know what day it is: without this line agents gave tests an end date in July 2025 (found 28 Dec 2026).
 * Only the day, so a cached system prompt stays the same all day.
 */
export const datedSystem = (system: string, now = new Date()) =>
  `${system}\n\nToday is ${new Intl.DateTimeFormat("en-CA", { timeZone: config.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now)} (YYYY-MM-DD). A date you plan lies after today.`;

function userContent(opts: AskOptions): Anthropic.MessageParam["content"] {
  if (!opts.images?.length && !opts.blocks?.length) return opts.prompt;
  return [
    ...(opts.blocks ?? []),
    ...(opts.images ?? []).map(
      (png): Anthropic.ImageBlockParam => ({
        type: "image",
        source: { type: "base64", media_type: "image/png", data: png.toString("base64") },
      }),
    ),
    { type: "text", text: opts.prompt },
  ];
}

async function track(agentId: string, purpose: string, response: Anthropic.Message, businessId?: string, o: { allowCutOff?: boolean } = {}) {
  await recordCost({
    agentId,
    category: "claude_api",
    amountCents: usageCostUsdCents(response.model, response.usage),
    currency: "USD",
    note: purpose,
    data: { model: response.model, usage: response.usage },
    ...(businessId ? { businessId } : {}),
  });
  if (response.stop_reason === "refusal") {
    throw new Error(`Claude declined the request (${purpose})`);
  }
  if (response.stop_reason === "max_tokens" && !o.allowCutOff) {
    throw new Error(`Claude response was cut off at max_tokens (${purpose})`);
  }
}

/** The most room one answer ever gets; a retry after a cut-off never asks for more. */
const MAX_ROOM = 32000;
const textOf = (response: Anthropic.Message) => response.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
const cutOffError = (purpose: string, twice: boolean) => new Error(`Claude response was cut off at max_tokens${twice ? " twice" : ""} (${purpose})`);

/**
 * One paid call, its cost recorded whatever the answer (also when it was cut off). Long answers (big SVG pages) are
 * streamed: the SDK refuses large non-streaming requests.
 */
async function callOnce(opts: AskOptions, maxTokens: number, format?: Anthropic.JSONOutputFormat): Promise<Anthropic.Message> {
  if (!opts.essential) await assertApiBudget();
  const params: Anthropic.MessageCreateParamsNonStreaming = {
    model: opts.model ?? config.claude.model,
    max_tokens: maxTokens,
    system: datedSystem(opts.system),
    output_config: { effort: opts.effort ?? "medium", ...(format ? { format } : {}) },
    messages: [{ role: "user", content: userContent(opts) }],
  };
  const response = maxTokens > 20000 ? await getClient().messages.stream(params).finalMessage() : await getClient().messages.create(params);
  await track(opts.agentId, opts.purpose, response, opts.businessId, { allowCutOff: true });
  return response;
}

/**
 * Plain text answer. Enforces the daily budget and records the cost of every call. An answer cut off at max_tokens
 * (the model's thinking counts too) is asked once more with twice the room, never a third time.
 */
export async function askText(opts: AskOptions): Promise<string> {
  const first = opts.maxTokens ?? 16000;
  const response = await callOnce(opts, first);
  if (response.stop_reason !== "max_tokens") return textOf(response);
  if (first >= MAX_ROOM) throw cutOffError(opts.purpose, false);
  const second = await callOnce(opts, Math.min(first * 2, MAX_ROOM));
  if (second.stop_reason === "max_tokens") throw cutOffError(opts.purpose, true);
  return textOf(second);
}

/**
 * Structured answer validated against a zod schema. Every paid call is recorded, also one whose answer was cut off.
 * At most two calls: a cut-off answer is asked once more with twice the room (16 Dec: four nightly agents failed on
 * "Unterminated string"), a complete answer that is not valid JSON once more with the same room. The SDK only gets the
 * bare schema: with zodOutputFormat's own `parse` its stream helper parses the answer itself and throws on a cut-off
 * one before the cost is recorded (21 Dec: the idea lab's streamed retry failed that way).
 */
export async function askJson<S extends z.ZodType>(opts: AskOptions & { schema: S }): Promise<z.infer<S>> {
  const { type, schema } = zodOutputFormat(opts.schema);
  const format: Anthropic.JSONOutputFormat = { type, schema };
  let maxTokens = opts.maxTokens ?? 16000;
  let problem: Error | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await callOnce(opts, maxTokens, format);
    if (response.stop_reason === "max_tokens") {
      problem = cutOffError(opts.purpose, attempt > 0 && /cut off/.test(problem?.message ?? ""));
      if (maxTokens >= MAX_ROOM) break;
      maxTokens = Math.min(maxTokens * 2, MAX_ROOM);
      continue;
    }
    let data: unknown;
    try {
      data = JSON.parse(textOf(response));
    } catch {
      problem = new Error(`Claude returned output that did not match the schema (${opts.purpose}): not valid JSON`);
      continue;
    }
    const parsed = opts.schema.safeParse(data);
    if (!parsed.success) throw new Error(`Claude returned output that did not match the schema (${opts.purpose})`);
    return parsed.data as z.infer<S>;
  }
  throw problem ?? new Error(`Claude gave no usable answer (${opts.purpose})`);
}

export interface ChatTool {
  definition: Anthropic.Tool;
  run: (input: Record<string, unknown>) => Promise<string>;
}

export interface ToolCall {
  name: string;
  input: Record<string, unknown>;
  result: string;
  isError: boolean;
}

/**
 * A conversation turn where Claude may use tools (agent chat). Loops until Claude
 * answers in text, at most `maxSteps` model calls. Every call is budgeted and costed.
 */
export async function chatWithTools(opts: {
  agentId: string;
  purpose: string;
  /** The business this conversation works for, when known for sure (stored on each cost row). */
  businessId?: string;
  system: string;
  messages: Anthropic.MessageParam[];
  tools: ChatTool[];
  effort?: Effort;
  maxSteps?: number;
  /** Defaults to the main model. */
  model?: string;
}): Promise<{ text: string; toolCalls: ToolCall[] }> {
  const messages = [...opts.messages];
  const byName = new Map(opts.tools.map((t) => [t.definition.name, t]));
  const toolCalls: ToolCall[] = [];

  for (let step = 0; step < (opts.maxSteps ?? 6); step++) {
    await assertApiBudget();
    const response = await getClient().messages.create({
      model: opts.model ?? config.claude.model,
      max_tokens: 16000,
      // Every tool step resends the same conversation: cached, it costs a tenth.
      cache_control: { type: "ephemeral" },
      system: datedSystem(opts.system),
      output_config: { effort: opts.effort ?? "medium" },
      tools: opts.tools.map((t) => t.definition),
      messages,
    });
    await track(opts.agentId, opts.purpose, response, opts.businessId);

    if (response.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: response.content });
      continue;
    }
    const uses = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    if (response.stop_reason !== "tool_use" || uses.length === 0) {
      const text = response.content
        .map((b) => (b.type === "text" ? b.text : ""))
        .join("")
        .trim();
      return { text, toolCalls };
    }

    messages.push({ role: "assistant", content: response.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const use of uses) {
      const input = (use.input ?? {}) as Record<string, unknown>;
      const tool = byName.get(use.name);
      let result: string;
      let isError = false;
      try {
        if (!tool) throw new Error(`Unknown tool ${use.name}`);
        result = await tool.run(input);
      } catch (err) {
        result = err instanceof Error ? err.message : String(err);
        isError = true;
      }
      toolCalls.push({ name: use.name, input, result, isError });
      results.push({ type: "tool_result", tool_use_id: use.id, content: result, is_error: isError });
    }
    messages.push({ role: "user", content: results });
  }
  throw new Error("The agent used too many steps without answering; try a more specific question");
}

export const isClaudeConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY);

export interface ResearchResult {
  text: string;
  sources: { url: string; title: string }[];
}

/** Web search costs USD 10 per 1,000 searches on top of tokens. */
const SEARCH_USD_CENTS = 1;

/**
 * Lets Claude search the web (server-side tool) and write research notes, keeping the sources it found.
 * Enforces the daily budget and records the cost (tokens plus searches).
 */
export async function askResearch(opts: AskOptions & { maxSearches?: number }): Promise<ResearchResult> {
  await assertApiBudget();
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: userContent(opts) }];
  const sources = new Map<string, string>();
  let text = "";
  // A long search turn can pause; continue it a few times at most.
  for (let round = 0; round < 3; round++) {
    const response = await getClient().messages.create({
      model: opts.model ?? config.claude.model,
      max_tokens: opts.maxTokens ?? 16000,
      system: datedSystem(opts.system),
      output_config: { effort: opts.effort ?? "medium" },
      tools: [{ type: "web_search_20260209", name: "web_search", max_uses: opts.maxSearches ?? 6 }],
      messages,
    });
    const searches = response.usage.server_tool_use?.web_search_requests ?? 0;
    await recordCost({
      agentId: opts.agentId,
      category: "claude_api",
      amountCents: usageCostUsdCents(response.model, response.usage) + searches * SEARCH_USD_CENTS,
      currency: "USD",
      note: opts.purpose,
      data: { model: response.model, usage: response.usage, searches },
      ...(opts.businessId ? { businessId: opts.businessId } : {}),
    });
    for (const block of response.content) {
      if (block.type === "text") text += block.text;
      if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
        for (const r of block.content) if (r.type === "web_search_result") sources.set(r.url, r.title);
      }
    }
    if (response.stop_reason === "refusal") throw new Error(`Claude declined the request (${opts.purpose})`);
    if (response.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: response.content });
  }
  return { text: text.trim(), sources: [...sources].map(([url, title]) => ({ url, title })) };
}

/**
 * A conversation answer streamed token by token (Praat met de CEO, Jarne 22 Dec: "vloeiende gesprekken"). Same rules as
 * every other call: the daily budget is checked first and the cost is recorded, also when the stream breaks off.
 * The conversation is cached (automatic prompt caching): the next turn of the same thread reads it at a tenth.
 */
export async function streamText(opts: {
  agentId: string;
  purpose: string;
  businessId?: string;
  system: string;
  messages: Anthropic.MessageParam[];
  model?: string;
  effort?: Effort;
  maxTokens?: number;
  onText: (delta: string) => void;
}): Promise<{ text: string; model: string; costUsdCents: number }> {
  await assertApiBudget();
  const stream = getClient().messages.stream({
    model: opts.model ?? config.claude.model,
    max_tokens: opts.maxTokens ?? 8000,
    cache_control: { type: "ephemeral" },
    system: datedSystem(opts.system),
    output_config: { effort: opts.effort ?? "low" },
    messages: opts.messages,
  });
  stream.on("text", (delta) => opts.onText(delta));
  const response = await stream.finalMessage();
  await track(opts.agentId, opts.purpose, response, opts.businessId, { allowCutOff: true });
  return { text: textOf(response), model: response.model, costUsdCents: usageCostUsdCents(response.model, response.usage) };
}
