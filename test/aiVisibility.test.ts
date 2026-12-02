// Jarne, 2 Dec: people ask ChatGPT instead of Google. Every week the Brain asks the AIs the questions real people ask
// and notes whether his businesses come up, as cheaply as possible (at most about €3 a month).
import { describe, expect, it } from "vitest";
import { BRANDS, QUESTIONS, dueProviders, mentionOf, summarize, type Run } from "../src/lib/aiVisibility.js";
import { parseOpenAi, parsePerplexity, openAiCostCents, perplexityCostCents } from "../src/integrations/aiAnswers.js";

describe("which AIs are asked this week", () => {
  it("asks Perplexity every week and ChatGPT and Claude in turns, so the month stays near €3", () => {
    const wk = (d: string) => dueProviders(new Date(d)).sort();
    expect(wk("2026-12-07")).toContain("perplexity");
    expect(wk("2026-12-14")).toContain("perplexity");
    const a = wk("2026-12-07"), b = wk("2026-12-14");
    expect(a.length).toBe(2);
    expect(b.length).toBe(2);
    expect(new Set([...a, ...b])).toEqual(new Set(["perplexity", "chatgpt", "claude"]));
  });

  it("has 16 questions over the four businesses", () => {
    expect(QUESTIONS.length).toBe(16);
    expect(new Set(QUESTIONS.map((q) => q.business))).toEqual(new Set(Object.keys(BRANDS)));
  });
});

describe("is the business in the answer", () => {
  it("finds the name in the text or a link to it among the sources", () => {
    expect(mentionOf("roamgem", "Try RoamGem, it adds tolls.", [])).toEqual({ mentioned: true, cited: false });
    expect(mentionOf("roamgem", "Try Wanderlog.", ["https://roamgem.com/plan"])).toEqual({ mentioned: true, cited: true });
    expect(mentionOf("the-sticks", "Bluey is lovely.", ["https://www.youtube.com/@TheSticksuk"])).toEqual({ mentioned: true, cited: true });
    expect(mentionOf("black-box-files", "Mentour Pilot covers it.", ["https://en.wikipedia.org/wiki/Gimli_Glider"])).toEqual({ mentioned: false, cited: false });
  });

  it("does not count 'the sticks' as a phrase in a sentence", () => {
    expect(mentionOf("the-sticks", "a cabin out in the sticks", []).mentioned).toBe(false);
  });
});

describe("the weekly picture", () => {
  it("counts per business and AI the latest run, the one before, and the sites the AIs lean on", () => {
    const r = (at: string, provider: Run["provider"], mentioned: boolean, domains: string[]): Run => ({ at, provider, business: "roamgem", question: "q", mentioned, cited: false, domains });
    const s = summarize([
      r("2026-12-01", "perplexity", false, ["reddit.com", "wanderlog.com"]),
      r("2026-12-08", "perplexity", true, ["reddit.com"]),
      r("2026-12-08", "perplexity", false, ["reddit.com", "roadtrippers.com"]),
    ]);
    const p = s.roamgem.providers.perplexity!;
    expect(p).toMatchObject({ at: "2026-12-08", mentioned: 1, asked: 2, before: { mentioned: 0, asked: 1 } });
    expect(s.roamgem.domains[0]).toEqual({ domain: "reddit.com", count: 2 });
  });
});

describe("reading the answers", () => {
  it("takes ChatGPT's text, its cited links and the number of searches", () => {
    const r = parseOpenAi({
      output: [
        { type: "web_search_call" },
        { type: "message", content: [{ type: "output_text", text: "Use RoamGem.", annotations: [{ type: "url_citation", url: "https://roamgem.com/?utm_source=openai" }] }] },
      ],
      usage: { input_tokens: 8000, output_tokens: 600 },
    });
    expect(r).toEqual({ text: "Use RoamGem.", sources: ["https://roamgem.com/?utm_source=openai"], searches: 1, usage: { input_tokens: 8000, output_tokens: 600 } });
    expect(openAiCostCents(r)).toBeCloseTo(1 + (8000 * 0.25 + 600 * 2) / 1e6 * 100, 5);
  });

  it("takes Perplexity's text and citations, and its own cost when it reports one", () => {
    const body = { choices: [{ message: { content: "Try Wanderlog." } }], citations: ["https://wanderlog.com"], usage: { prompt_tokens: 20, completion_tokens: 300, cost: { total_cost: 0.0063 } } };
    const r = parsePerplexity(body);
    expect(r.text).toBe("Try Wanderlog.");
    expect(r.sources).toEqual(["https://wanderlog.com"]);
    expect(perplexityCostCents(body.usage)).toBeCloseTo(0.63, 5);
    expect(perplexityCostCents({ prompt_tokens: 1000, completion_tokens: 1000 })).toBeCloseTo(0.5 + 0.2, 5);
  });
});
