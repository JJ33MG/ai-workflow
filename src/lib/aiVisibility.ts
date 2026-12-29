// AI visibility (Jarne, 2 Dec): more and more people ask ChatGPT, Perplexity or Claude instead of Google. Every week
// the Brain asks them the questions real people ask and notes whether his businesses come up, and which sites the AIs
// lean on, so marketing can aim there. Kept cheap: Perplexity every week, ChatGPT and Claude every other week.
import { isActiveBusiness } from "../businesses.js";

export type Provider = "perplexity" | "chatgpt" | "claude";
export type Business = "roamgem" | "black-box-files" | "the-sticks" | "etsy";

export interface Run {
  at: string;
  provider: Provider;
  business: Business;
  question: string;
  mentioned: boolean;
  cited: boolean;
  domains: string[];
  error?: string;
}

/** How each business shows up in an answer: its name in the text, or a link to it among the sources. */
export const BRANDS: Record<Business, { label: string; names: RegExp[]; links: RegExp[] }> = {
  roamgem: { label: "RoamGem", names: [/roamgem/i], links: [/roamgem\.com/i] },
  "black-box-files": { label: "History's Bad Endings", names: [/black box files/i, /history['’]s bad endings/i], links: [/youtube\.com\/@?historysbadendings/i, /youtube\.com\/@?theblackboxfiles/i, /UC5DYxiXGSOJ3KqFKuWqyUrg/] },
  // Case-sensitive: "out in the sticks" is an everyday phrase.
  "the-sticks": { label: "The Sticks", names: [/\bThe Sticks\b/, /thesticksuk/i], links: [/youtube\.com\/@?thesticksuk/i, /UCJInDOOC0A7ca9JiuvqsNgQ/] },
  etsy: { label: "All You Can Wish (Etsy)", names: [/allyouwishdesigns/i, /all you can wish/i], links: [/etsy\.com\/shop\/allyouwishdesigns/i] },
};

/** The questions real people ask, in their words (English: where the buyers and viewers are). */
export const QUESTIONS: { business: Business; question: string }[] = [
  { business: "roamgem", question: "What's the best app to plan a road trip in Europe that shows all the costs, like fuel, tolls and vignettes?" },
  { business: "roamgem", question: "Which AI trip planner is good for a campervan trip through Europe?" },
  { business: "roamgem", question: "How can I plan a road trip with hidden gems along the route instead of tourist traps?" },
  { business: "roamgem", question: "Is there a tool that calculates tolls and vignettes for a road trip through Austria, Switzerland and Italy?" },
  { business: "roamgem", question: "Best road trip planner app for Europe in 2026?" },
  { business: "roamgem", question: "How do I plan a Christmas market road trip through Germany?" },
  { business: "black-box-files", question: "Are there YouTube channels that explain plane incidents where everyone survived?" },
  { business: "black-box-files", question: "What happened to Air Transat flight 236? Is there a good video about it?" },
  { business: "black-box-files", question: "Good YouTube video about the Gimli Glider?" },
  { business: "black-box-files", question: "Aviation documentary YouTube channels that use the official investigation reports as sources?" },
  { business: "the-sticks", question: "Funny animated family cartoon on YouTube told by a kid?" },
  { business: "the-sticks", question: "Wholesome short cartoons about everyday family life on YouTube for parents?" },
  { business: "etsy", question: "Where can I find a funny dog mom Christmas sweatshirt as a gift?" },
  { business: "etsy", question: "Gift for a cat lover who has everything: a hoodie or a tote bag?" },
  { business: "etsy", question: "Retro mountain sunset t-shirt for a hiker, where to buy?" },
  { business: "etsy", question: "Gift ideas for a hiker under 40 dollars on Etsy?" },
];

/** aiVisibility's business → the business in src/businesses.ts. */
const BUSINESS_ID: Record<Business, string> = { roamgem: "roadgem", "black-box-files": "black-box-files", "the-sticks": "cartoon-content", etsy: "etsy-pod" };

/** The questions still worth asking: none for a business Jarne stopped or parked (15 Dec: the Etsy shop). */
export const activeQuestions = () => QUESTIONS.filter((q) => isActiveBusiness(BUSINESS_ID[q.business]));

/** Perplexity (about half a cent a question) every week; ChatGPT and Claude take turns, one each week. */
export function dueProviders(now = new Date()): Provider[] {
  const week = Math.floor((now.getTime() / 86_400_000 + 3) / 7); // weeks since Monday 29 Dec 1969
  return ["perplexity", week % 2 === 0 ? "chatgpt" : "claude"];
}

export const domainOf = (url: string) => {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; }
};

export function mentionOf(business: Business, text: string, sources: string[]): { mentioned: boolean; cited: boolean } {
  const b = BRANDS[business];
  const cited = sources.some((u) => b.links.some((re) => re.test(u)) || b.names.some((re) => re.test(u)));
  return { mentioned: cited || b.names.some((re) => re.test(text)), cited };
}

interface Score { at: string; mentioned: number; asked: number; before?: { mentioned: number; asked: number } }
export type Summary = Record<Business, { label: string; providers: Partial<Record<Provider, Score>>; domains: { domain: string; count: number }[]; missed: { question: string; provider: Provider; domains: string[] }[] }>;

/** Per business: per AI the latest run and the one before, the sites the AIs cite most, and the questions it missed. */
export function summarize(runs: Run[]): Summary {
  const out = {} as Summary;
  for (const business of Object.keys(BRANDS) as Business[]) {
    const mine = runs.filter((r) => r.business === business && !r.error);
    const providers: Partial<Record<Provider, Score>> = {};
    const latest: Run[] = [];
    for (const p of ["perplexity", "chatgpt", "claude"] as Provider[]) {
      const days = [...new Set(mine.filter((r) => r.provider === p).map((r) => r.at.slice(0, 10)))].sort().reverse();
      if (!days.length) continue;
      const on = (d: string) => mine.filter((r) => r.provider === p && r.at.slice(0, 10) === d);
      const count = (rs: Run[]) => ({ mentioned: rs.filter((r) => r.mentioned).length, asked: rs.length });
      providers[p] = { at: days[0], ...count(on(days[0])), ...(days[1] ? { before: count(on(days[1])) } : {}) };
      latest.push(...on(days[0]));
    }
    const tally = new Map<string, number>();
    for (const r of latest) for (const d of new Set(r.domains)) tally.set(d, (tally.get(d) ?? 0) + 1);
    out[business] = {
      label: BRANDS[business].label,
      providers,
      domains: [...tally].map(([domain, count]) => ({ domain, count })).sort((a, b) => b.count - a.count).slice(0, 8),
      missed: latest.filter((r) => !r.mentioned).map((r) => ({ question: r.question, provider: r.provider, domains: r.domains.slice(0, 5) })),
    };
  }
  return out;
}
