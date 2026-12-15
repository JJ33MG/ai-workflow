// The weekly AI-visibility check (Jarne, 2 Dec): asks ChatGPT, Perplexity and Claude the questions people ask, notes
// whether RoamGem, the two YouTube channels and the Etsy shop come up, and which sites the AIs lean on. Kept under
// about €3 a month: Perplexity weekly, ChatGPT and Claude every other week, and a hard monthly cap.
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { askChatGpt, askPerplexity, openAiCostCents } from "../integrations/aiAnswers.js";
import { activeQuestions, type Provider, type Run, domainOf, dueProviders, mentionOf, summarize } from "../lib/aiVisibility.js";
import { recordCost } from "../lib/budget.js";
import { askResearch } from "../lib/claude.js";
import { toEurCents } from "../lib/money.js";
import type { TaskContext } from "./types.js";

const RUNS_KEY = "aivis.runs";
const NOTE = "AI-zichtbaarheid";

type Ask = (q: string) => Promise<{ text: string; sources: string[]; costCents?: number }>;
interface Deps {
  now?: Date;
  asks?: Record<Provider, Ask>;
  keys?: Record<Provider, boolean>;
  monthSpentEurCents?: () => Promise<number>;
}

const defaultAsks: Record<Provider, Ask> = {
  perplexity: (q) => askPerplexity(q),
  chatgpt: async (q) => { const a = await askChatGpt(q); return { ...a, costCents: openAiCostCents(a) }; },
  // Claude records its own cost (claude.ts); the cheapest model, at most 2 searches.
  claude: async (q) => {
    const r = await askResearch({ agentId: "marketing", purpose: `${NOTE}: ${q.slice(0, 60)}`, system: "You are a helpful assistant.", prompt: q, model: "claude-haiku-5-5", effort: "low", maxTokens: 2000, maxSearches: 2 });
    return { text: r.text, sources: r.sources.map((s) => s.url) };
  },
};

async function monthSpent(): Promise<number> {
  const now = new Date();
  const rows = await db.cost.findMany({
    where: { occurredAt: { gte: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)) }, note: { startsWith: NOTE } },
    select: { amountCents: true, currency: true },
  });
  return rows.reduce((s, r) => s + toEurCents(r.amountCents, r.currency), 0);
}

export const loadAiVisibility = async () => {
  const runs = (await getSetting<Run[]>(RUNS_KEY)) ?? [];
  return { runs: runs.length, lastAt: runs.at(-1)?.at ?? null, summary: summarize(runs), capEur: config.aiVisibility.monthlyCapEur, spentEurCents: await monthSpent().catch(() => null) };
};

export async function runCheck({ log, taskId }: TaskContext, deps: Deps = {}) {
  const now = deps.now ?? new Date();
  const asks = deps.asks ?? defaultAsks;
  const keys = deps.keys ?? { perplexity: Boolean(config.perplexity.apiKey), chatgpt: Boolean(config.openai.apiKey), claude: Boolean(process.env.ANTHROPIC_API_KEY) };
  const spent = deps.monthSpentEurCents ?? monthSpent;
  const capCents = config.aiVisibility.monthlyCapEur * 100;
  const due = dueProviders(now);
  const providers = due.filter((p) => keys[p]);
  const skipped = due.filter((p) => !keys[p]);
  const runs: Run[] = [];
  let stoppedAtCap = false;
  outer: for (const { business, question } of activeQuestions()) {
    for (const provider of providers) {
      if ((await spent()) >= capCents) { stoppedAtCap = true; break outer; }
      const at = now.toISOString();
      try {
        const a = await asks[provider](question);
        if (a.costCents != null && provider !== "claude") {
          await recordCost({ agentId: "marketing", category: provider === "chatgpt" ? "openai_api" : "perplexity_api", amountCents: a.costCents, currency: "USD", note: `${NOTE}: ${question.slice(0, 60)}` });
        }
        runs.push({ at, provider, business, question, ...mentionOf(business, a.text, a.sources), domains: [...new Set(a.sources.map(domainOf).filter(Boolean))] });
      } catch (err) {
        runs.push({ at, provider, business, question, mentioned: false, cited: false, domains: [], error: (err as Error).message.slice(0, 200) });
      }
    }
  }
  const all = [...((await getSetting<Run[]>(RUNS_KEY)) ?? []), ...runs].slice(-600);
  await setSetting(RUNS_KEY, all);
  const hits = runs.filter((r) => r.mentioned).length;
  await log.info(
    `AI-zichtbaarheid: ${runs.length} vragen aan ${providers.join(" en ") || "geen enkele AI"}; ${hits} keer genoemd.` +
      (skipped.length ? ` Overgeslagen (geen sleutel): ${skipped.join(", ")}.` : "") +
      (stoppedAtCap ? ` Gestopt: maandlimiet van €${config.aiVisibility.monthlyCapEur} bereikt.` : ""),
    undefined,
    taskId,
  );
  return { asked: runs.length, mentioned: hits, skipped, stoppedAtCap };
}
