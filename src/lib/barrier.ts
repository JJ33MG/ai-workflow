// De Drempelzoeker, the pure rules (Jarne, 31 Dec: "constant aan het onderzoeken … wat de grootste drempel is, waarom er
// geen…" sale is). It reads our own three selling sites as a stranger who might buy, one question at a time, and names the
// one thing that most likely stops the payment. It is a suspicion until the numbers move, and is always called that.
import { personalAccountWhy } from "./personalAccounts.js";
import type { Finding } from "./selfImprove.js";

export const LOOKS = {
  clear: "Do I understand within five seconds what this is, whether it is for me, and what I get?",
  trust: "Do I believe this is real, safe to pay, and will do what it says? What makes me doubt?",
  price: "Do I know the price, does it feel worth it now, and is there a reason to pay instead of leaving with the free part?",
  path: "What must I do between wanting it and paying? Which step, field, word or missing answer makes me stop?",
  proof: "Have I seen enough of the real result, for a case like mine, to pay for it?",
} as const;
export type Look = keyof typeof LOOKS;

/** Our own pages as a buyer meets them, in order. PlotFlight and Crash Explainer sell in the US first. */
export const SHOPS: { businessId: string; buyer: string; pages: string[]; /** What a script draws, so no page text holds it (looked at 1 Jan). */ also?: string }[] = [
  { businessId: "roadgem", buyer: "someone in Europe planning a car trip on a phone, who can also use free planners", pages: ["https://roamgem.com/", "https://roamgem.com/plan", "https://roamgem.com/pricing"],
    also: "The trip page, right after planning and where one pays: the whole route per day with its costs and one gem a day; then a dark block '11 more gems are waiting on this route' with a locked card per gem (kind, day, rating), one big yellow button 'Trip pass for this trip, €4.99' and under it a quiet button 'See Plus'. Payment by Stripe, no account needed." },
  { businessId: "plotflight", buyer: "a US land agent or owner who wants to sell a parcel and has never heard of this company", pages: ["https://plotflight.com/", "https://plotflight.com/order"] },
  { businessId: "crash-explainer", buyer: "a lawyer at a small US injury firm with a car crash case", pages: ["https://crashexplainer.com/"] },
];

export interface Barrier {
  id: string; businessId: string; look: Look; at: string; lastAt: string; /** How many rounds came back to it. */ seen: number;
  title: string; why: string; quote: string; page: string; how: string; metric: string; impact: "high" | "medium" | "low"; effort: number;
  outcome?: { status: "done" | "dropped"; note: string; at: string };
}
export interface PageState { url: string; ok: boolean; status: number; ms: number; at: string; fails: number }

/** Films and pictures stand in the text as [film] and [picture: what it shows]: on 31 Dec it asked PlotFlight for an
 *  example film while one plays at the top of the page. */
const MAX_TEXT = 20_000;
/** What the buyer reads of a page; a cut by us is named, or it is taken for a broken page. */
export const shownText = (t: string) => (t.length > MAX_TEXT ? `${t.slice(0, MAX_TEXT)}\n[we left the rest of this page out here to save room; the page itself goes on]` : t);

export function pageText(html: string): string {
  return html.replace(/<video\b[^>]*>/gi, "\n[film]\n").replace(/<img\b[^>]*?\balt="([^"]{3,120})"[^>]*>/gi, "\n[picture: $1]\n").replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<(?:br|\/p|\/h\d|\/li|\/div|\/section|\/tr)\b[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#(?:39|x27);|&rsquo;|&apos;/gi, "'").replace(/&quot;/g, '"').replace(/&euro;/g, "€").replace(/[ \t\r]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
}

const plain = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[^\p{L}\p{N}€$%]+/gu, " ").trim();
/** The words it points at must really stand on that page. */
export const onPage = (quote: string, text: string) => plain(quote).length >= 4 && plain(text).includes(plain(quote));

/** The shop that waited longest, and for that shop the question that waited longest. */
export function nextLook(past: { businessId: string; look: string; at: string }[], active: string[]): { businessId: string; look: Look } | null {
  const last = (f: (p: { businessId: string; look: string }) => boolean) => past.filter(f).reduce((m, p) => (p.at > m ? p.at : m), "");
  const shop = SHOPS.filter((s) => active.includes(s.businessId)).sort((a, b) => last((p) => p.businessId === a.businessId).localeCompare(last((p) => p.businessId === b.businessId)))[0];
  if (!shop) return null;
  const look = (Object.keys(LOOKS) as Look[]).sort((a, b) => last((p) => p.businessId === shop.businessId && p.look === a).localeCompare(last((p) => p.businessId === shop.businessId && p.look === b)))[0];
  return { businessId: shop.businessId, look };
}

export const barrierProblem = (b: { title: string; how: string; costEur: number }): string | null =>
  !b.title.trim() || !b.how.trim() ? "niet concreet" : b.costEur > 20 ? "kost meer dan €20: dat beslist Jarne" : personalAccountWhy(`${b.title}. ${b.how}`);

/** What the check found already standing on a page; only words that are really there count (1 Jan: of six barriers
 *  that day four asked for something the page had, because the step that names the remedy never saw the pages). */
export const alreadyThere = (c: { there: boolean; quote: string; page: string }, texts: Map<string, string>): string | null =>
  c.there && texts.has(c.page) && onPage(c.quote, texts.get(c.page)!) ? `Staat er al op ${c.page}: "${c.quote.trim().slice(0, 200)}"` : null;

const WEIGHT = { high: 3, medium: 2, low: 1 };
/** Per shop at most two open at a time: the ones it keeps coming back to first. */
export function topBarriers(items: Barrier[], per = 2): Barrier[] {
  return SHOPS.flatMap((s) => items.filter((b) => b.businessId === s.businessId && !b.outcome).sort((a, b) => WEIGHT[b.impact] - WEIGHT[a.impact] || b.seen - a.seen || a.at.localeCompare(b.at)).slice(0, per));
}

export function barrierFindings(items: Barrier[], pages: PageState[]): Finding[] {
  const base = { source: "barrier" as const, autonomy: "zelf" as const, rule: "Drempelzoeker (Jarne, 31 Dec): constant zoeken waarom er nog niemand betaalt; wegnemen mag zonder vraag, binnen de bestaande regels" };
  return [
    ...topBarriers(items).map((b): Finding => ({ ...base, key: `barrier:${b.id}`, businessId: b.businessId, title: `Drempel (vermoeden): ${b.title}`,
      problem: `${b.why} Op ${b.page} staat: "${b.quote}".${b.seen > 1 ? ` ${b.seen} rondes kwamen hier op uit.` : ""}`,
      fix: `${b.how} Meet: ${b.metric}. Kijk het eerst zelf na op de site; klopt het niet, zet het dan op dropped met de reden.`,
      impact: b.impact, impactWhy: `meet ${b.metric}`, effort: Math.min(3, Math.max(1, Math.round(b.effort))) as 1 | 2 | 3, link: b.page, data: { barrierId: b.id } })),
    ...pages.filter((p) => p.fails >= 2).map((p): Finding => ({ ...base, key: `barrierdown:${p.url}`, businessId: SHOPS.find((s) => s.pages.includes(p.url))?.businessId ?? null, title: `Verkooppagina werkt niet: ${p.url}`,
      problem: `${p.fails} keer na elkaar niet goed geladen (antwoord ${p.status || "geen"}, ${p.ms} ms).`, fix: "Kijk meteen na waarom de pagina niet laadt en herstel ze.", impact: "high", impactWhy: "zo kan niemand kopen", effort: 1, link: p.url, data: {} })),
  ];
}
