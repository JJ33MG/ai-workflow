// The second brain (Jarne, 29 Dec: "vooral het second brain dingen heel interessant"): what belongs to one business, for
// the agent that works on it and for the page "Tweede brein". Pure: no database, no model.
//   ruleItems   the rules of CLAUDE.md and docs/brein as short dated statements, one per decision (a long rule with a later
//               "(Jarne, 25 Dec: …)" in it gives a second one with that day)
//   breinFor    the part an agent reads within a fixed number of characters: first what stays the same all day (his rules,
//               newest first), then what fits the moment (the question, his recent thoughts, lessons and outcomes)
//   ask         "Vraag het": the best matching rules and decisions, one answer per rule
import { BUSINESSES } from "../businesses.js";
import { config } from "../config.js";
import { type BreinNote, CORE, ruleDocs, ruleHash, ruleLines } from "./breinNotes.js";
import { type Hit, searchDocs } from "./breinSearch.js";
import { type JarneDoc, parseDay, ruleSentences } from "./selfImprove.js";

export type BreinKind = "regel" | "besluit" | "les" | "test" | "gedachte" | "taak" | "kalender";
/** Anything the brein can find again. `said`: Jarne's own word (a rule, a decision, a thought); else an agent's work. */
export interface BreinDoc extends JarneDoc { id: string; kind: BreinKind; business: string[]; said: boolean; agentId?: string | null; status?: string | null; link: string }

export interface RuleItem { id: string; note: string; name: string; date: string; business: string[]; text: string; quote: string | null; replaced: boolean; hard: boolean }

// ---------- which business ----------

const WORDS: Record<string, RegExp> = {
  roadgem: /\b(roam|road)[ -]?gems?\b|\broutify\b/i,
  plotflight: /\bplot[ -]?flight\b|\bparcel videos?\b|\b(perceel|percelen)\b/i,
  "crash-explainer": /\bcrash[ -]?explainer\b|\bcold-mail streams\b/i,
  whatif: /\bwhat[ -]ifs?\b/i,
  "cartoon-content": /\bsticks\b/i,
  "black-box-files": /\bblack[ -]?box\b|\bbad endings\b|\bwild logic\b/i,
  beleggen: /\bbelegg(er|en|ings?agent)\b|\bvastgoed(agent)?\b/i,
  "copy-trade": /\bcopy[ -]?trad\w*|\btraders?\b/i,
  "apify-store": /\bdatawinkel\b|\bapify\b/i,
  clipping: /\bclipping\b|\bclipzss\b/i,
  dropshipping: /\bdropshipping\b/i,
  "kdp-coloring": /\bkleurboek\w*|\bkdp\b/i,
  "etsy-pod": /\betsy\b/i,
  ebay: /\bebay\b/i,
  games: /\bgames?\b/i,
};
/** The businesses a text names, first mentioned first. Free keyword matching, no guess: nothing named = none. */
export const businessesIn = (text: string): string[] => BUSINESSES.map((b) => ({ id: b.id, at: WORDS[b.id] ? text.search(WORDS[b.id]) : -1 })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at).map((x) => x.id);

/** Words too common to file a thought on by themselves, but good enough next to a business's own notes. */
export const businessName = (id: string | null | undefined) => (id === "black-box-files" ? "Bad Endings (Black Box)" : id === "beleggen" ? "Beleggen" : BUSINESSES.find((b) => b.id === id)?.name ?? "Alles samen");

/** A note about several businesses: a rule that names some of them belongs to those; else to all of the note's. */
function businessOf(note: Pick<BreinNote, "business">, name: string): string[] {
  const named = businessesIn(name);
  if (note.business.length === 1) return [...new Set([...note.business, ...named])];
  if (!named.length) return note.business;
  const inside = note.business.length ? named.filter((b) => note.business.includes(b)) : named;
  return inside.length ? inside : note.business;
}

// ---------- rules as short statements ----------

/** Without the brackets that hold a quote with its date, code or files: what is left is the rule in plain words. */
export function plainRule(text: string): string {
  let out = "", depth = 0, from = 0;
  const drop = (s: string) => /Jarne|`|\/|\bsrc\b|\d{4}-\d\d/.test(s);
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "(") { if (!depth) from = i; depth++; continue; }
    if (text[i] === ")" && depth) { depth--; if (!depth) { const s = text.slice(from, i + 1); if (!drop(s)) out += s; } continue; }
    if (!depth) out += text[i];
  }
  // A bracket cut open by the sentence split: everything after it belongs to the quote.
  if (depth && !drop(text.slice(from))) out += text.slice(from);
  return out.replace(/`/g, "").replace(/\s+([,;:.)])/g, "$1").replace(/\s+/g, " ").trim();
}

/** Cut at the end of a sentence or clause, never in the middle of a word. */
export function clause(text: string, max: number): string {
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  const stop = Math.max(head.lastIndexOf(". "), head.lastIndexOf("; "));
  if (stop > max * 0.5) return head.slice(0, stop + 1).replace(/;$/, ".");
  return `${head.slice(0, Math.max(head.lastIndexOf(" "), 1)).replace(/[,;:]$/, "")}…`;
}

const DATED = /\(?(?:Jarne|changed),?\s+(\d{1,2}\s+[A-Za-z]{3})/;
/** Technical explanation for Claude, not a decision an agent needs. */
const HOW = /^(How it works|Now in place|What it does|Code\b|GET |POST |Set up once|Dashboard:)/;

/** One statement per dated decision, newest first. */
export function ruleItems(notes: BreinNote[], now: Date, max = 280): RuleItem[] {
  const out: RuleItem[] = [];
  for (const n of notes) {
    // The rules under "Hard rules for every task" are the ones no agent may miss.
    const hard = new Set(n.slug === CORE ? ruleLines(/## Hard rules[^\n]*\n([\s\S]*?)(?=\n## )/.exec(n.text)?.[1] ?? "") : []);
    for (const line of ruleLines(n.text)) {
      const day = DATED.exec(line)?.[1];
      if (!day) continue;
      const name = (/^(.{2,100}?)\s*\((?=[^)]*?Jarne)/.exec(line)?.[1] ?? clause(line, 60)).trim();
      const business = businessOf(n, name);
      const replaced = [...n.replaced.keys()].some((r) => line.startsWith(r));
      const parts: { date: string; text: string[]; raw: string[]; closed: boolean }[] = [];
      for (const s of splitSentences(line.slice(name.length))) {
        const d = DATED.exec(s) ? parseDay(DATED.exec(s)![1], now) : null;
        if (d || !parts.length) parts.push({ date: d ?? parseDay(day, now) ?? "", text: [], raw: [], closed: false });
        const cur = parts[parts.length - 1];
        cur.raw.push(s);
        if (HOW.test(s)) cur.closed = true;
        // A sentence about our own files or addresses in the code says nothing to an agent.
        if (!cur.closed && !/\bsrc\/|\/api\//.test(s.replace(/\([^()]*\)/g, ""))) cur.text.push(s);
      }
      // Added to the same rule on the same day: the last addition is the newest.
      parts.map((p, i) => ({ p, i })).reverse().forEach(({ p, i }) => {
        const text = clause(plainRule(p.text.join(" ")).replace(/^[\s:;,.]+/, ""), max);
        if (text.length < 25) return;
        // His own words behind this decision, when the rule quotes them.
        const quote = /Jarne,?\s+\d{1,2}\s+[A-Za-z]{3}[^"()]*"([^"]{8,})"/.exec(p.raw.join(" "))?.[1] ?? null;
        out.push({ id: `${ruleHash(line)}-${i}`, note: n.slug, name, date: p.date, business, text, quote, replaced, hard: hard.has(line) });
      });
    }
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

/** Sentences, but a full stop inside brackets (his quote) does not end one. */
function splitSentences(text: string): string[] {
  const out: string[] = [];
  for (const s of ruleSentences(text)) {
    const last = out[out.length - 1];
    const open = last ? (last.match(/\(/g)?.length ?? 0) - (last.match(/\)/g)?.length ?? 0) : 0;
    if (last && open > 0) out[out.length - 1] = `${last} ${s}`;
    else out.push(s);
  }
  return out;
}

/** The rules as documents to search, one per passage, with their business and a link to the page. */
export function ruleSearchDocs(notes: BreinNote[], now: Date): BreinDoc[] {
  const by = new Map(notes.map((n) => [n.slug, n]));
  return ruleDocs(now, notes).map((d, i) => {
    const n = by.get(d.note ?? CORE)!;
    return { ...d, id: `regel:${i}`, kind: "regel" as const, said: true, business: businessOf(n, d.ref ?? ""), link: `#brein?note=${encodeURIComponent(d.note ?? CORE)}` };
  });
}

// ---------- what an agent reads ----------

export interface BreinIn {
  agentId: string | null; businessId: string | null; question?: string; now: Date;
  items: RuleItem[]; docs: BreinDoc[];
  /** Characters for everything together (about 3.6 per token). */
  maxChars?: number;
  /** false: leave out this agent's own lessons and tests, its prompt has them already. */
  own?: boolean;
}
export interface Brein { stable: string; moment: string; text: string }

export const DEFAULT_CHARS = 5200;
const line = (d: string | null, t: string) => `- ${d ?? "?"} ${t}`;

/** Fills a list until the budget is used; what does not fit is counted, never cut in half. */
function take(lines: string[], budget: number): { text: string; used: number; left: number } {
  let used = 0, n = 0;
  const kept: string[] = [];
  for (const l of lines) { if (used + l.length + 1 > budget) continue; kept.push(l); used += l.length + 1; n++; }
  return { text: kept.join("\n"), used, left: lines.length - n };
}

export function breinFor(i: BreinIn): Brein {
  const total = i.maxChars ?? DEFAULT_CHARS;
  const mine = (b: string[]) => (i.businessId ? b.includes(i.businessId) : b.length === 0);
  const rules = i.items.filter((r) => !r.replaced && !r.hard && mine(r.business));
  const hard = i.items.filter((r) => r.hard && !r.replaced);

  // Part 1, the same all day: his rules of this business, then the ones that count everywhere.
  // A rule with several decisions names itself once.
  const own = take(rules.map((r, n) => line(r.date, `${rules[n - 1]?.name === r.name ? "(same)" : `${r.name}:`} ${r.text}`)), Math.round(total * 0.58));
  const core = take(hard.map((r) => line(r.date, `${r.name}: ${clause(r.text, 120)}`)), Math.round(total * 0.17));
  const stable = [
    "WHAT JARNE DECIDED (the owner; newest first. A newer line goes before an older one on the same point. Follow these; never propose what they rule out.)",
    own.text && `${i.businessId ? `For ${businessName(i.businessId)}` : "For the whole company"}:\n${own.text}${own.left ? `\n(${own.left} older or longer rules are not shown here.)` : ""}`,
    core.text && `For everything:\n${core.text}`,
  ].filter(Boolean).join("\n");

  // Part 2, the moment: the question's best matches, his thoughts, what colleagues learned.
  let rest = total - stable.length;
  const blocks: string[] = [];
  const add = (title: string, lines: string[], share: number) => {
    const t = take(lines, Math.min(rest - title.length - 2, Math.round(total * share)));
    if (!t.text) return;
    blocks.push(`${title}\n${t.text}`);
    rest -= t.used + title.length + 2;
  };
  // The day here, as the dates of the items are: on the UTC day everything new was hidden between midnight and 1 or 2 at night.
  const day = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: config.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  const today = day(i.now);
  const since = (days: number) => day(new Date(i.now.getTime() - days * 86_400_000));
  if (i.question) {
    const found = ask(i.question, i.docs, { k: 6, businessId: i.businessId, now: i.now }).filter((a) => !stable.includes(plainRule(a.quotes[0]).slice(0, 60)));
    add("Fits this question:", found.map((a) => line(a.date, `[${a.said ? "Jarne" : a.kind}] ${a.kind === "regel" ? `${a.title}: ` : ""}${clause(plainRule(a.quotes[0]), 300)}`)), 0.24);
  }
  const docs = i.docs.filter((d) => mine(d.business) && (i.own !== false || !i.agentId || d.agentId !== i.agentId));
  const newest = (k: BreinKind[], ok: (d: BreinDoc) => boolean = () => true) => docs.filter((d) => k.includes(d.kind) && (d.date ?? "") <= today && ok(d)).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  add("Jarne's own recent thoughts (not an order; keep them in mind):", newest(["gedachte"], (d) => (d.date ?? "") >= since(21)).slice(0, 5).map((d) => line(d.date, clause(d.quote, 220))), 0.12);
  add("Learned and decided by the agents of this business (their work, not Jarne's words):", newest(["les", "test", "besluit"], (d) => !d.said).slice(0, 10).map((d) => line(d.date, `[${d.kind}${d.status ? `, ${d.status}` : ""}] ${clause(d.quote, 170)}`)), 0.18);
  const moment = blocks.join("\n");
  return { stable, moment, text: [stable, moment].filter(Boolean).join("\n") };
}

// ---------- "Vraag het" ----------

export interface Answer { id: string; title: string; kind: BreinKind; source: string; said: boolean; date: string | null; quotes: string[]; business: string[]; link: string; note: string | null; replaced: boolean; score: number }

/** The best answers to a plain question, one per rule or decision, each with its best passages. */
export function ask(question: string, docs: BreinDoc[], o: { k?: number; businessId?: string | null; now: Date }): Answer[] {
  const named = o.businessId ? [o.businessId] : businessesIn(question);
  const year = 365 * 86_400_000;
  const boost = (d: BreinDoc) => {
    const age = d.date ? Math.min(1, Math.max(0, (o.now.getTime() - Date.parse(d.date)) / year)) : 1;
    return (1.1 - 0.2 * age)
      * (named.length ? (d.business.some((b) => named.includes(b)) ? 1.4 : 1) : d.note === CORE ? 1.25 : 1)
      // His own rules and thoughts before the work list and the agents' notes; a replaced rule last.
      * (d.kind === "regel" || d.kind === "gedachte" ? 1.15 : d.said ? 1 : 0.8) * (d.replaced ? 0.3 : 1);
  };
  const groups = new Map<string, Hit<BreinDoc>[]>();
  for (const h of searchDocs(question, docs, { k: 60, boost })) {
    const key = h.doc.kind === "regel" ? `${h.doc.note}|${h.doc.ref ?? h.doc.quote.slice(0, 40)}` : h.doc.id;
    groups.set(key, [...(groups.get(key) ?? []), h]);
  }
  return [...groups.values()].map((hits) => {
    const [best] = hits;
    // A rule that speaks about it more than once is more likely the answer than one that names it in passing.
    const score = best.score + hits.slice(1, 5).reduce((s, h) => s + h.score * 0.2, 0);
    const prefix = new RegExp(`^${escape(best.doc.ref ?? "\u0000")}[^:]*?\\(Jarne, [^)"]*\\):\\s*`);
    // Of the two passages shown the newest goes first: that is what counts now.
    const shown = hits.slice(0, 2).sort((a, b) => (b.doc.date ?? "").localeCompare(a.doc.date ?? ""));
    return {
      id: best.doc.id, kind: best.doc.kind, source: best.doc.source, said: best.doc.said, date: shown[0].doc.date, business: best.doc.business, link: best.doc.link, note: best.doc.note ?? null, replaced: Boolean(best.doc.replaced), score,
      title: best.doc.kind === "regel" ? best.doc.ref ?? "Regel" : TITLES[best.doc.source] ?? "Notitie",
      quotes: shown.map((h) => h.doc.quote.replace(prefix, "")),
    };
  }).sort((a, b) => b.score - a.score).slice(0, o.k ?? 5);
}
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const TITLES: Record<string, string> = { werklijst: "Werklijst", approval: "Jouw beslissing", idea: "Een idee", lesson: "Geleerd door een agent", overleg: "Overleg van de agents", calendar: "Kalender", test: "Test van een agent", gedachte: "Jouw gedachte" };
