// Asking ChatGPT (OpenAI Responses API with web search) and Perplexity (Sonar) a question the way a user would, for
// the AI-visibility check. Cheapest settings: small models, low reasoning, short answers.
import { config } from "../config.js";

export interface Answer { text: string; sources: string[]; searches: number; usage?: Record<string, number> }

interface OpenAiBody {
  output?: { type: string; content?: { type: string; text?: string; annotations?: { type?: string; url?: string }[] }[] }[];
  usage?: { input_tokens?: number; output_tokens?: number };
}

export function parseOpenAi(b: OpenAiBody): Answer {
  const parts = (b.output ?? []).filter((o) => o.type === "message").flatMap((o) => o.content ?? []).filter((c) => c.type === "output_text");
  const sources = [...new Set(parts.flatMap((p) => (p.annotations ?? []).map((a) => a.url).filter((u): u is string => Boolean(u))))];
  return {
    text: parts.map((p) => p.text ?? "").join("\n").trim(),
    sources,
    searches: (b.output ?? []).filter((o) => o.type === "web_search_call").length,
    usage: { input_tokens: b.usage?.input_tokens ?? 0, output_tokens: b.usage?.output_tokens ?? 0 },
  };
}

/** US cents: tokens at the configured prices (USD per million) plus 1 cent per web search ($10 per 1,000). */
export function openAiCostCents(a: Answer): number {
  const u = a.usage ?? {};
  return a.searches * 1 + (((u.input_tokens ?? 0) * config.openai.priceIn + (u.output_tokens ?? 0) * config.openai.priceOut) / 1e6) * 100;
}

export async function askChatGpt(question: string, fetchImpl: typeof fetch = fetch): Promise<Answer> {
  const res = await fetchImpl("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { authorization: `Bearer ${config.openai.apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ model: config.openai.model, input: question, tools: [{ type: "web_search" }], reasoning: { effort: "low" }, max_output_tokens: 2500 }),
  });
  if (!res.ok) throw new Error(`ChatGPT ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return parseOpenAi((await res.json()) as OpenAiBody);
}

interface PerplexityUsage { prompt_tokens?: number; completion_tokens?: number; cost?: { total_cost?: number } }
interface PerplexityBody { choices?: { message?: { content?: string } }[]; citations?: string[]; search_results?: { url?: string }[]; usage?: PerplexityUsage }

export function parsePerplexity(b: PerplexityBody): Answer {
  const sources = [...new Set([...(b.citations ?? []), ...(b.search_results ?? []).map((s) => s.url ?? "")].filter(Boolean))];
  return { text: (b.choices?.[0]?.message?.content ?? "").trim(), sources, searches: 1 };
}

/** US cents: Perplexity's own figure when it gives one, else $5 per 1,000 requests plus $1 per million tokens. */
export function perplexityCostCents(u: PerplexityUsage | undefined): number {
  if (u?.cost?.total_cost != null) return u.cost.total_cost * 100;
  return 0.5 + (((u?.prompt_tokens ?? 0) + (u?.completion_tokens ?? 0)) / 1e6) * 100;
}

export async function askPerplexity(question: string, fetchImpl: typeof fetch = fetch): Promise<Answer & { costCents: number }> {
  const res = await fetchImpl("https://api.perplexity.ai/chat/completions", {
    method: "POST",
    headers: { authorization: `Bearer ${config.perplexity.apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ model: config.perplexity.model, messages: [{ role: "user", content: question }], max_tokens: 800 }),
  });
  if (!res.ok) throw new Error(`Perplexity ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const body = (await res.json()) as PerplexityBody;
  return { ...parsePerplexity(body), costCents: perplexityCostCents(body.usage) };
}
