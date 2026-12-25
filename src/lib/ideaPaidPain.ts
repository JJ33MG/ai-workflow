// Evidence-first generation for the keep-going mode (scout:idea_until), 23 Dec. About 14 rounds (~190 candidates) gave
// 0 passes, mostly "te basic", "geen bewijs uit de bank" and "onbewezen vraag", and the targeted proof search found
// little afterwards ("2 gezocht, 0 gevonden"). The cause: generation started from a market slot plus random demand gaps,
// so it produced thin services in random niches (piano tuning cards, chess parent reports, town budget animations) and
// proof was looked for only after the idea existed. This module turns the order around, without touching any gate:
//   1. "paid pain" first: per round at most PAID_PAIN_MAX_LOOKUPS cheap web lookups for concrete proof that professional
//      buyers already pay a lot ($300+ per job or $100+ a month) for a result that is slow, expensive or bad today
//      (marketplace gigs with sales or reviews, agency price pages, G2 categories with complaints, API marketplaces, job
//      posts for repetitive deliverables); kept only with a URL the search really returned, a price above the bar and
//      what is bad about the current offer; stored as IdeaEvidence kind "payment";
//   2. the generator gets those items as its PRIMARY input and builds each candidate as "same buyer, same paid result,
//      much faster, cheaper or better through our own production", citing the item's URL, with the three passing
//      calibration anchors as the level to reach and the last rounds' critic reasons as what to avoid.
// The critic, its rubric, the calibration, the proof search, the debate and the pitch stay exactly as they are.
// Pure: no database, no network.
import { CALIBRATION_SET } from "./ideaCalibration.js";
import { LEGAL_MARKET, MARKETS, MAX_LEGAL_PER_ROUND, MAX_PER_MARKET, planText } from "./ideaDiversity.js";
import {
  CHANNEL_KINDS, type EvidenceLine, MAILBOX_ONLY_MAX_TIME_TO_SALE, MAILBOX_PER_DAY, MAX_MONTHLY_START_EUR, MAX_ONE_OFF_START_EUR, evidenceText, normalizeUrl, parseAmountUsd,
} from "./ideaLab.js";

/** At most this many paid-pain lookups (cheap-model web research calls, 2 searches each) per round. */
export const PAID_PAIN_MAX_LOOKUPS = 3;
/** Web searches per lookup. */
export const PAID_PAIN_SEARCHES = 2;
/** The generator starts from payment proof only when at least this many items are on offer; else the gap-first prompt. */
export const MIN_PAYMENTS_FOR_EVIDENCE_FIRST = 2;
/** At most this many payment items in the generator's prompt (this round's first). */
export const MAX_PAYMENTS_SHOWN = 12;
/** A theme researched within this time is not looked up again (a retried round costs nothing twice). */
export const PAID_PAIN_REPEAT_MS = 20 * 3600_000;
/** The price bar: per job / one-off, and per month. */
export const MIN_JOB_USD = 300;
export const MIN_MONTHLY_USD = 100;

/** Where professional buyers' payments show; rotated per round and slot. */
export const PAID_PAIN_ANGLES = [
  "freelance marketplaces: Fiverr Pro and Upwork gigs or projects priced $300+ per job, with many orders or reviews",
  "agency and studio price pages charging $300+ per job or $100+ a month, and buyer complaints about turnaround, price or quality",
  "B2B software or data categories on G2 or Capterra where reviewers complain about price, speed or quality (with the plan price)",
  "API and data marketplaces (Apify Store, RapidAPI) with usage or user counts and prices of $100+ a month",
  "job posts and contract listings that pay again and again for the same deliverable (per-piece or monthly rates)",
  "Etsy, Creative Market or Gumroad listings sold to businesses at $100+ with many sales or reviews",
] as const;

export interface PaidPainTheme { market: string; angle: string }
export const themeKey = (t: PaidPainTheme) => `${t.market}|${t.angle}`;

/**
 * This round's research themes: the plan's markets (never legal), those with the least payment proof in the bank first
 * (then plan order), each with an angle that rotates per round; a theme researched recently is skipped for the next angle.
 * Never more than PAID_PAIN_MAX_LOOKUPS.
 */
export function paidPainThemes(plan: string[], round: number, inBank: Map<string, number>, recent: Set<string>, max = PAID_PAIN_MAX_LOOKUPS): PaidPainTheme[] {
  const limit = Math.max(0, Math.min(PAID_PAIN_MAX_LOOKUPS, max));
  const markets = [...new Set(plan)].filter((m) => m !== LEGAL_MARKET && MARKETS.some((x) => x.key === m));
  const order = markets.map((m, i) => ({ m, i })).sort((a, b) => (inBank.get(a.m) ?? 0) - (inBank.get(b.m) ?? 0) || a.i - b.i).map((x) => x.m);
  const n = PAID_PAIN_ANGLES.length;
  const out: PaidPainTheme[] = [];
  for (const market of order) {
    if (out.length >= limit) break;
    for (let k = 0; k < n; k++) {
      const angle = PAID_PAIN_ANGLES[(((round + out.length + k) % n) + n) % n];
      const t = { market, angle };
      if (recent.has(themeKey(t))) continue;
      out.push(t);
      break;
    }
  }
  return out;
}

/** The research question for one theme. */
export function paidPainQuestion(t: PaidPainTheme): string {
  const m = MARKETS.find((x) => x.key === t.market);
  return `Market: ${m?.en ?? t.market}.\nWhere to look: ${t.angle}.\n` +
    `Find 3-6 concrete, recent examples where PROFESSIONAL BUYERS in this market ALREADY PAY A LOT ($${MIN_JOB_USD}+ per job or $${MIN_MONTHLY_USD}+ per month) ` +
    "for a result (a deliverable: video, animation, report, data, document, design, analysis) that is slow, expensive or bad today. " +
    "English-speaking markets. For each: the exact source URL, what exactly is sold, who pays, the price as stated, the volume as stated " +
    "(orders, reviews, users, postings), and what is bad about the current offer (turnaround, price, quality, complaints in reviews). " +
    "Facts only, with the URL of each fact; say so when you find nothing. Skip anything legal or medical advice.";
}

const PER_MONTH = /(\/\s?(mo|mth|month)\b|per month|a month|monthly|\bmrr\b|\/mo\b|retainer)/i;

/** The price bar: $300+ per job (or one-off), or $100+ a month. */
export function paidEnough(amount: string): boolean {
  const usd = parseAmountUsd(amount);
  if (usd == null) return false;
  return PER_MONTH.test(amount) ? usd >= MIN_MONTHLY_USD : usd >= MIN_JOB_USD;
}

export interface PaidPainItem { theme: number; url: string; what: string; payer: string; amount: string; volume: string; badNow: string }
export interface AcceptedPaidPain { url: string; market: string; what: string; payer: string; amount: string; volume: string; badNow: string }

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/**
 * The items kept: the URL must be one THAT theme's search returned (never an invented one), the price must clear the bar,
 * what is sold, who pays and what is bad today (3+ words) must be stated; each URL once, at most `maxPer` per theme.
 */
export function acceptPaidPain(items: PaidPainItem[], sources: Map<number, Set<string>>, themes: PaidPainTheme[], maxPer = 4): AcceptedPaidPain[] {
  const out: AcceptedPaidPain[] = [];
  const per = new Map<number, number>();
  for (const it of items) {
    const idx = Number(it.theme);
    const theme = themes[idx];
    const url = normalizeUrl(String(it.url ?? ""));
    if (!theme || !url || !sources.get(idx)?.has(url) || out.some((x) => x.url === url)) continue;
    const amount = String(it.amount ?? "").trim();
    if (!paidEnough(amount) || !String(it.what ?? "").trim() || !String(it.payer ?? "").trim() || words(String(it.badNow ?? "")) < 3) continue;
    if ((per.get(idx) ?? 0) >= maxPer) continue;
    per.set(idx, (per.get(idx) ?? 0) + 1);
    out.push({ url, market: theme.market, what: String(it.what).slice(0, 400), payer: String(it.payer).slice(0, 200), amount: amount.slice(0, 120),
      volume: String(it.volume ?? "").slice(0, 160), badNow: String(it.badNow).slice(0, 300) });
  }
  return out;
}

/** One payment item as a prompt line (also what the critic sees through evidenceText). */
export function paymentLine(e: EvidenceLine & { sector?: string | null }): string {
  return evidenceText({ ...e, kind: "payment" });
}

/** The three passing calibration items shown to the generator as the level to reach. */
export const ANCHOR_KEYS = ["crash-explainer", "apify-store", "gem-guessr"] as const;
const ANCHOR_WHY: Record<(typeof ANCHOR_KEYS)[number], string> = {
  "crash-explainer": "law firms already pay agencies $3,000-15,000 per animation; our own video pipeline delivers the same result 10x cheaper in 72 hours",
  "apify-store": "a marketplace that already pays creators brings the buyers by itself; our agents build and keep the data robots running at almost no cost",
  "gem-guessr": "players demonstrably pay for geo games (GeoGuessr Pro); our 8,685 checked gems with photos are a data asset nobody else has, and the community channel is free",
};

/** The anchors as prompt lines: what it is, who pays what, the proof, and why it passes. */
export function levelAnchors(): string {
  return ANCHOR_KEYS.map((k) => {
    const i = CALIBRATION_SET.find((x) => x.key === k);
    if (!i) return null;
    const ev = i.evidence[0];
    return `- ${i.concept.title}: ${i.concept.oneLiner}; buyer: ${i.concept.buyer}; price: ${i.concept.price}; proof: ${ev ? `${ev.what} (${ev.amount})` : "-"}; why it passes: ${ANCHOR_WHY[k]}`;
  }).filter((x): x is string => !!x).join("\n");
}

/**
 * Why candidates were called "te basic" (25 Dec, read from the critic's reasons on the ~56 candidates of rounds 2-7 of
 * that day's run, 30 of them basic; the 4 that passed were data products with a hard-to-rebuild step on a marketplace
 * that already has the buyers, and our own animation pipeline for a new buyer). The generator gets these as shapes to
 * drop before writing; the critic, its rubric and every gate stay as they are.
 */
export const BASIC_SHAPES = [
  "A DIFFERENT DELIVERABLE THAN THE PROOF: the cited item is the price of software, a licence or an agency retainer (a CRM, dispatch or school system, a contact database, a marketing retainer) " +
    "and the candidate sells something next to it (a feed, an audit, a migration check, a video). That price proves nothing about your product. Sell the SAME deliverable that buyer pays for today; " +
    "if you cannot, take another item.",
  "A FEATURE, NOT A PRODUCT: something the buyer's current tool or a free site already does (a clip cutter, format resizing, a frame-rate check, a code lookup table, a weather index, " +
    "a low-res preview). Ask: what would the buyer use if we did not exist? If the answer is a button in software they have, or a free tool, drop it.",
  "A SMALL SOCIAL-CONTENT SUBSCRIPTION for local shops, clinics, churches or clubs at $19-249 a month (promo reels, quote cards, announcement loops, mascot channels, alert posts): " +
    "a hundred small customers and app stores full of them. Jarne wants 2 sales of $1,500, not 100 of $50.",
  "PUBLIC DATA RELISTED: a feed of records anyone can pull (new companies, contract winners, job postings, a free concordance table) without a join, a resolution or a signal that is hard to rebuild. " +
    "A data product passes only with that hard step, named in mechanism.",
  "A CONVERTER, a one-off file or a paid-listing directory (CSV migration, an ads campaign file, claim pages, a site generated from a feed).",
  "AN INVENTED PRICE: your price must stand next to a cited price for the same deliverable; a vendor's blog estimate of someone else's retainer is not that.",
] as const;

/** The shapes as prompt lines, plus the words that fail automatically whatever the idea is (the hard rules' patterns). */
export function basicShapesBlock(): string {
  return "WHY THE LAST RUNS' CANDIDATES WERE CALLED BASIC (drop a candidate that has one of these shapes and think of another):\n" +
    BASIC_SHAPES.map((x, i) => `${i + 1}. ${x}`).join("\n") + "\n" +
    "AUTOMATIC FAIL on any mention, even as a side feature, in title, oneLiner, sells or buyer: quiz, template, printable, spreadsheet, poster, t-shirt, mug, Notion, Canva, Etsy, eBay, dropshipping, Fiverr, Upwork, " +
    "sheet music, 3D print, PDF-to-Excel (a training animation \"with a short quiz\" fell on this twice: leave the word and the feature out).";
}

export interface EvidenceFirstInput {
  payments: (EvidenceLine & { sector?: string | null })[];
  demandGroups: { market: string; gaps: EvidenceLine[] }[];
  trends: string; advantages: string; plan: string[]; count: number; avoid?: string; past: string[]; topic?: string;
}

/** The generator's prompt in evidence-first mode: paid pain first, then the level, the rules, the secondary inputs. */
export function evidenceFirstPrompt(o: EvidenceFirstInput): string {
  const marketName = (k: string | null | undefined) => MARKETS.find((m) => m.key === k)?.en ?? k ?? "?";
  const pay = o.payments.map((e) => `- [${e.sector ?? "?"}] ${paymentLine(e)}`).join("\n");
  const gaps = o.demandGroups.filter((g) => g.gaps.length).map((g) => `${marketName(g.market)} [${g.market}]:\n${g.gaps.map((e) => `- ${evidenceText(e)}`).join("\n")}`).join("\n");
  const keys = [...new Set([...o.payments.map((p) => p.sector ?? ""), ...o.plan])].filter((k) => MARKETS.some((m) => m.key === k && k !== LEGAL_MARKET));
  return `PAID PAIN (the PRIMARY input: professional buyers who ALREADY PAY a lot for a result that is slow, expensive or bad today; [market key] first):\n${pay}\n\n` +
    `THE LEVEL TO REACH (ideas Jarne approved or the calibration passes; reach this level, do not copy them):\n${levelAnchors()}\n\n` +
    `Our unfair advantages:\n${o.advantages}\n\n` +
    (o.topic ? `Jarne's question: "${o.topic}"\n\n` : "") +
    `Write ${o.count} business candidates, EVIDENCE FIRST. Each one starts from ONE paid-pain item above: SAME BUYER, SAME PAID RESULT, delivered much faster, cheaper or better ` +
    "by our own production (video, animation, data, AI pipelines). Cite that item's URL in evidenceUrls, exactly as listed (that URL is the proof; never an unlisted URL). " +
    "Price it clearly below what that buyer pays today, as a number. Say in whyNotObvious what is bad today (from the item) and why our production fixes it. " +
    "Use each paid-pain item for at most 2 candidates; spread over as many items as you can. Set market to the item's market key " +
    `(one of ${keys.join(", ")}); at most ${MAX_PER_MARKET} per market. ` +
    `At most ONE candidate in the whole round may be about lawyers, law firms, courts or legal documents (max ${MAX_LEGAL_PER_ROUND}; more are thrown away unread). ` +
    "demandUrls: cite a demand gap from the list below ONLY when it fits: asked by the same buyer about the same problem; otherwise leave demandUrls empty. gapFit = \"\" unless a cited gap is from another market. " +
    "NOT BASIC: never a freelance service that Fiverr already sells the same way, a template, a thin AI wrapper or chatbot, a directory, or the generic \"X videos/reels/reports for Y\" shape; " +
    "the edge must be a concrete production mechanism, data asset or channel. mechanism = exactly that, concretely (which data, which automation, which distribution trick; 8-25 words); " +
    "if you cannot name one, take another item. " +
    "The paid result you sell must be the same KIND of deliverable the cited item's buyer pays for (say which in sells); never cite one item for unrelated products.\n\n" +
    `${basicShapesBlock()}\n\n` +
    `Keep the start cheap: startCost = what it costs before the first sale (oneOffEur, monthlyEur, note); above €${MAX_MONTHLY_START_EUR}/month or €${MAX_ONE_OFF_START_EUR} one-off it fails. ` +
    `firstChannel = how the first customers are reached: kind one of ${CHANNEL_KINDS.join(", ")}; usesMailbox = whether it needs cold e-mail from our one mailbox ` +
    `(about ${MAILBOX_PER_DAY} a day, shared with Crash Explainer and Failure Exhibits; an idea that only works through it gets timeToSale at most ${MAILBOX_ONLY_MAX_TIME_TO_SALE}); ` +
    "note = where exactly. Prefer the channel where these buyers already shop (the marketplace or search where the paid item was found). firstBuyers = how the first 10 buyers find it without Jarne selling. " +
    "Everything English-first and international. Keep fields short (max 25 words each).\n\n" +
    `Markets of this round (for spread; the paid-pain item decides the market):\n${planText(o.plan)}\n\n` +
    (gaps ? `DEMAND GAPS (secondary: cite only when it fits the same buyer and problem):\n${gaps}\n\n` : "") +
    (o.trends ? `TRENDS (inspiration only, never proof that anyone pays):\n${o.trends}\n\n` : "") +
    (o.avoid ? `${o.avoid}\n\n` : "") +
    `Already proposed (never repeat or rephrase):\n${o.past.slice(0, 160).map((t) => `- ${t}`).join("\n") || "- none"}`;
}
