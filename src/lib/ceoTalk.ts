// Praat met de CEO (Jarne, 22 Dec: "een bot of agent waar ik gewoon echt gesprekken mee kan hebben; de CEO-agent, om dingen
// te bespreken, beter te maken; hij geeft zijn mening, wij discussiëren samen"; later: "vloeiende gesprekken, er mag wat
// comedie bij, maar het moet echt oplossingen brengen, dat hij dan uitverdeelt aan alle andere agents"; "jij [Claude]
// leest mee en vult aan"). Pure rules, no database or network: the reply protocol (streamed answer, then a hidden plan
// block), which plan item may run and which stays advice, the model tier within the daily budget, folding long threads
// into a summary, the compact context with its sources, and the CEO's persona. The database side is src/ceoTalk.ts.
import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { clickLine, realNumbers } from "../dashboard/js/roamgemReal.js";
import { funnelLine } from "../dashboard/js/roamgemFunnel.js";
import { FAKE_WHY, personalAccountWhy } from "./personalAccounts.js";

/** The answer is streamed up to this marker; what follows (plan, sources, rule) is never shown as text. */
export const PLAN_MARK = "@@PLAN@@";

/** What Jarne sees while the answer streams: everything before the marker, never a half-written marker. */
export function visibleText(raw: string): string {
  const at = raw.indexOf(PLAN_MARK);
  if (at >= 0) return raw.slice(0, at).trimEnd();
  for (let n = Math.min(PLAN_MARK.length - 1, raw.length); n > 0; n--) {
    if (raw.endsWith(PLAN_MARK.slice(0, n))) return raw.slice(0, raw.length - n);
  }
  return raw;
}

export const KINDS = ["taak", "experiment", "overleg", "kalender", "werklijst", "advies"] as const;
export type PlanKind = (typeof KINDS)[number];

const planItemSchema = z.object({
  owner: z.string().min(1).max(60),
  kind: z.string().max(20),
  title: z.string().min(1).max(200),
  what: z.string().max(1200).default(""),
  due: z.string().max(20).nullish(),
  metric: z.string().max(200).nullish(),
  task: z.string().max(60).nullish(),
});
export const extraSchema = z.object({
  sources: z.array(z.object({ label: z.string().max(200), from: z.string().max(120) })).max(12).default([]),
  plan: z.array(planItemSchema).max(8).default([]),
  regel: z.object({ rule: z.string().min(5).max(800), quote: z.string().max(600).default(""), section: z.string().max(120).nullish() }).nullish(),
});
export type PlanItemIn = z.infer<typeof planItemSchema>;
export type Extra = z.infer<typeof extraSchema>;

/** The finished answer: the text, and the plan block when it is there and valid (a broken block is dropped, the text stays). */
export function splitReply(raw: string): { answer: string; extra: Extra; problem: string | null } {
  const at = raw.indexOf(PLAN_MARK);
  const empty: Extra = { sources: [], plan: [], regel: null };
  if (at < 0) return { answer: raw.trim(), extra: empty, problem: null };
  const answer = raw.slice(0, at).trim();
  let body = raw.slice(at + PLAN_MARK.length).trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  const first = body.indexOf("{"), last = body.lastIndexOf("}");
  if (first < 0 || last < first) return { answer, extra: empty, problem: "geen JSON na de markering" };
  body = body.slice(first, last + 1);
  try {
    const parsed = extraSchema.safeParse(JSON.parse(body));
    if (!parsed.success) return { answer, extra: empty, problem: "plan klopt niet met het schema" };
    return { answer, extra: parsed.data, problem: null };
  } catch {
    return { answer, extra: empty, problem: "plan is geen geldige JSON" };
  }
}

/**
 * What CLAUDE.md keeps for Jarne (spending above the limit, stopping a business or channel, real-money investing or
 * trading, the ads budget): such an item is only ever shown as advice, never run by a tap.
 */
export const RESERVED: { re: RegExp; why: string }[] = [
  { re: /\b(stop|stopp?en|stopt|stilleggen|sluit(en)?|opdoeken|parkeer|parkeren|pauzeer|pauzeren)\b[^.]{0,60}\b(bedrijf|business|kanaal|channel|winkel|shop)\b|\b(bedrijf|business|kanaal|channel)\b[^.]{0,40}\b(stoppen|stilleggen|sluiten|parkeren|pauzeren)\b/i, why: "een bedrijf of kanaal stoppen beslis jij" },
  { re: /\becht(e)? geld\b|\breal money\b|\b(koop|kopen|verkoop|verkopen|beleg|beleggen|investeer|investeren|trade|traden|trading)\b[^.]{0,40}\b(aandel|etf|crypto|coin|goud|zilver|positie|portefeuille|munt)/i, why: "echt geld beleggen of traden beslis jij" },
  { re: /\b(advertentie|ads?|reclame|campagne)\w*[^.]{0,30}\bbudget|\bbudget\b[^.]{0,30}\b(advertentie|ads?|reclame|campagne)|\bspend(ing)? cap\b|\bdagbudget\b/i, why: "het reclamebudget beslis jij" },
  { re: /\b(uitgeven|betalen|kopen|abonnement|aanschaffen|inkopen|bestellen)\b|€\s?\d|\d\s?(euro|eur)\b/i, why: "geld uitgeven boven de limiet beslis jij" },
];
export function reservedWhy(text: string): string | null {
  return RESERVED.find((r) => r.re.test(text))?.why ?? null;
}

/** Jobs that must never start from a tap, whatever an agent lists (real money, live orders, posting). */
const UNSAFE_JOB = /(^|_)(live|buy|sell|order|trade|publish|post|upload|send|spend|pay)(_|$)/i;

export interface ClassifyCtx {
  /** "agent:job" pairs that may start from the chat (chatTasks, minus stopped businesses). */
  startable: ReadonlySet<string>;
  /** Known agent ids. */
  agents: ReadonlySet<string>;
  /** Agents on the learning loop, with their KPI keys. */
  loopKpis: ReadonlyMap<string, string[]>;
  /** YYYY-MM-DD in Prague. */
  today: string;
}
export interface PlanItem {
  owner: string; kind: PlanKind; title: string; what: string; due: string | null; metric: string | null; task: string | null;
  status: "voorstel" | "advies"; note: string | null;
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/**
 * One plan item as it may be shown: the owner made sure (an agent, "claude" or "jarne"), the kind checked against what
 * that owner can do, and anything CLAUDE.md reserves for Jarne turned into advice (no button). Never trusts the model.
 */
export function classifyPlanItem(p: PlanItemIn, ctx: ClassifyCtx): PlanItem {
  const owner = p.owner.trim().toLowerCase() === "claude" ? "claude" : p.owner.trim().toLowerCase() === "jarne" ? "jarne" : p.owner.trim();
  const due = p.due && DAY_RE.test(p.due) && p.due >= ctx.today && p.due <= addDays(ctx.today, 366) ? p.due : null;
  let kind: PlanKind = (KINDS as readonly string[]).includes(p.kind) ? (p.kind as PlanKind) : "werklijst";
  const base = { owner, title: p.title.trim(), what: (p.what ?? "").trim(), due, metric: p.metric?.trim() || null, task: p.task?.trim() || null };
  const advice = (note: string): PlanItem => ({ ...base, kind: "advies", status: "advies", note });
  // No personal accounts (Jarne, 22 Dec: "ik ga dat ook niet met mijn eigen account doen"), never fake or bought ones:
  // whoever the model names as owner, such an item is only advice that says why not, never a button.
  const personal = personalAccountWhy(`${base.title} ${base.what} ${base.task ?? ""}`, { forJarne: owner === "jarne" });
  if (personal) {
    const note = personal === FAKE_WHY ? `Niet doen: ${personal}.` : `Niet doen: ${personal} (RoamGem: de eigen Facebook-pagina en Instagram, die de Brain zelf beheert).`;
    return { ...advice(note), title: `Niet doen: ${base.title}`.slice(0, 200) };
  }
  const why = reservedWhy(`${base.title} ${base.task ?? ""}`);
  if (why) return advice(`Alleen advies: ${why}.`);
  if (kind === "advies") return advice("Advies van de CEO.");
  if (owner === "jarne") return advice("Iets voor jou zelf: geen knop.");
  if (owner !== "claude" && !ctx.agents.has(owner)) return advice(`Onbekende agent "${owner}".`);
  if (kind === "taak") {
    const job = base.task ?? "";
    if (owner === "claude" || !job) kind = "werklijst";
    else if (UNSAFE_JOB.test(job) || !ctx.startable.has(`${owner}:${job}`)) return advice(`${owner}:${job} kan niet vanuit het gesprek starten.`);
  }
  if (kind === "experiment") {
    const kpis = ctx.loopKpis.get(owner);
    // A test on an agent's learning loop needs one of its own KPIs; anything else becomes work for Claude.
    if (!kpis || !base.metric || !kpis.includes(base.metric)) return { ...base, owner: "claude", kind: "werklijst", status: "voorstel", note: owner === "claude" ? null : `Test voor ${owner} (geen eigen meetgetal): Claude zet hem op.` };
  }
  if (kind === "kalender" && !due) return { ...base, kind: "werklijst", owner: owner === "claude" ? "claude" : owner, status: "voorstel", note: "Geen geldige datum: werklijstpunt." };
  if (kind === "werklijst" && owner !== "claude") return { ...base, kind, status: "voorstel", note: `Werk voor ${owner}: Claude's werkblok zet het om.` };
  return { ...base, kind, status: "voorstel", note: null };
}

/**
 * The model for this answer (Jarne's main thinking partner: the strongest the budget allows). Top model while today's API
 * spend is under 60% of the daily cap, the mid model up to 90%, then none (the budget is for the agents' own work).
 */
export function pickModel(o: { spentCents: number; capCents: number; top: string; mid: string }): { model: string; tier: "top" | "mid" } | null {
  if (o.spentCents < o.capCents * 0.6) return { model: o.top, tier: "top" };
  if (o.spentCents < o.capCents * 0.9) return { model: o.mid, tier: "mid" };
  return null;
}

const DEEP = /denk (goed|grondig|diep) na|grondig|diepgaand|uitgebreid|in detail|analyseer|doorrekenen|reken (het )?uit|strategie|plan voor|think (hard|deeply)/i;
/** Fluent by default (little thinking, fast first word); deep when Jarne asks for depth. */
export const effortFor = (text: string): "low" | "high" => (DEEP.test(text) || text.length > 600 ? "high" : "low");

/** "nee, het moet zo": a correction worth offering as a rule (the model decides; this is the hint it gets). */
export const looksLikeCorrection = (text: string) =>
  /^\s*(nee|neen|niet zo|fout|klopt niet|dat is niet|neeje)\b|\bhet moet (zo|anders)\b|\bik (wil|zei) (dat )?(niet|juist)|\bvoortaan\b|\bin het vervolg\b|\bnooit meer\b|\baltijd (eerst|moet)\b/i.test(text);

export interface StoredMsg { author: string; text: string; createdAt?: Date | string }

/** Long threads (fold when more than `max` messages are not yet in the summary; keep the last `keep` as they are). */
export function planHistory<T extends StoredMsg>(msgs: T[], summarizedCount: number, o: { max?: number; keep?: number } = {}): { fold: T[]; recent: T[] } {
  const max = o.max ?? 20, keep = o.keep ?? 12;
  const open = msgs.slice(Math.min(summarizedCount, msgs.length));
  if (open.length <= max) return { fold: [], recent: open };
  return { fold: open.slice(0, open.length - keep), recent: open.slice(open.length - keep) };
}

const who = (a: string) => (a === "jarne" ? "Jarne" : a === "ceo" ? "CEO" : a === "claude" ? "Claude (de bouwer)" : "Systeem");

/** A plain transcript, for the summary call. */
export const transcript = (msgs: StoredMsg[]) => msgs.map((m) => `${who(m.author)}: ${m.text}`).join("\n\n");

/**
 * The conversation for the model: the summary first, then the recent turns. Jarne, Claude and system reports are the
 * user side (Claude's and the system's words marked as theirs, so the CEO can agree or disagree with Claude); the CEO is
 * the assistant. Same-role neighbours merge so roles alternate; the list starts and ends with the user side.
 */
export function toModelMessages(summary: string | null, recent: StoredMsg[]): Anthropic.MessageParam[] {
  const out: { role: "user" | "assistant"; content: string }[] = [];
  const push = (role: "user" | "assistant", content: string) => {
    const last = out[out.length - 1];
    if (last?.role === role) last.content = `${last.content}\n\n${content}`;
    else out.push({ role, content });
  };
  if (summary) push("user", `[Samenvatting van het eerdere gesprek]\n${summary}`);
  for (const m of recent) {
    if (m.author === "ceo") push("assistant", m.text);
    else if (m.author === "jarne") push("user", m.text);
    else push("user", `[${who(m.author)} schreef in dit gesprek]: ${m.text}`);
  }
  if (out[0]?.role === "assistant") out.unshift({ role: "user", content: "(Jarne opent het gesprek.)" });
  if (out[out.length - 1]?.role === "assistant") out.push({ role: "user", content: "(Ga verder.)" });
  return out;
}

// ---------- the context: compact, every line with where it comes from ----------

export interface CeoContext {
  now: string;
  businesses: { name: string; state: string; detail: string; revenueMonthCents: number; costsMonthCents: number; salesMonth: number; openProblems: number; facts?: string[] }[];
  money?: { revenueMonthCents?: number; costsMonthCents?: number; profitMonthCents?: number } | null;
  todos: { title: string; priority: string; business: string }[];
  improve: { title: string; impact: string; autonomy: string }[];
  experiments: { agent: string; title: string; metric: string; until: string | null }[];
  lessons: { agent: string; rule: string }[];
  werklijst: string[];
  calendar: { date: string; business: string; text: string }[];
  /** What changed in the last 7 days (kalender, done), newest first. */
  changes?: { date: string; business: string; text: string }[];
  overleg: { date: string; topic: string; summary: string }[];
  rules: { date: string | null; source: string; quote: string }[];
  earlier: { title: string; summary: string }[];
  openPlan: { owner: string; title: string; status: string }[];
  agents: { id: string; name: string; jobs: string[]; loopKpis: string[] }[];
  waitingOnJarne: number;
  /** Visitor to euro (29 Dec): per business the break in the chain and whether it came closer to the first euro. */
  firstEuro?: string[];
  /** RoamGem's paid-ads test and real-visitor numbers, as lines (`roamgemLines`); absent in old tests. */
  roamgem?: string[];
  /** The Brain's own state: headline, tasks that need Jarne or keep failing, decisions waiting on him (titles). */
  health?: { headline: string; problems: string[]; approvals: string[] };
}

// ---------- RoamGem: the ads test and real visitors (23 Dec: the CEO said it had no trip numbers per source and did
// not know whether the Meta test ran, while the dashboard had both) ----------

/** The parts of the ads watcher's state the CEO needs (src/lib/roamgemAds.ts AdsState). */
export interface AdsFacts {
  status: string; note?: string; waitingFor?: string[]; checkedAt?: string;
  settings?: { dailyEur?: number; days?: number; start?: string | null };
  totalBudgetEur?: number; day: number | null; spendEur: number; todayEur?: number; impressions: number; linkClicks: number;
  ctrPct: number | null; cpcEur: number | null; costPerTripEur: number | null;
  results?: { visits: number; trips: number; signups: number; purchases: number; revenueCents: number };
  ads?: { name: string; spendEur: number; impressions: number; linkClicks: number; ctrPct: number | null; trips: number; signups: number; status: string | null }[];
  findings?: { action: string }[];
}

const e2 = (x: number | null | undefined) => (x == null ? "?" : `€${x.toFixed(2).replace(".", ",")}`);
const pct = (x: number | null | undefined) => (x == null ? "?" : `${x.toFixed(2).replace(".", ",")}%`);
const hhmm = (iso: string | undefined, tz: string) => {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? new Date(t).toLocaleString("nl-BE", { timeZone: tz, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "onbekend";
};
/** Trips per channel, most first, without "unknown" (old unattributed rows and own tests). */
const byChannel = (rows: Record<string, { trips?: number; visits?: number; signups?: number }> | undefined) =>
  Object.entries(rows ?? {}).filter(([k]) => k !== "unknown").map(([k, r]) => ({ k, trips: r?.trips ?? 0, visits: r?.visits ?? 0, signups: r?.signups ?? 0 }))
    .filter((r) => r.trips || r.visits || r.signups).sort((a, b) => b.trips - a.trips || b.visits - a.visits);

/**
 * The RoamGem lines of the CEO's context: is the paid test running (setup status, day x of N, spend against the cap),
 * what it brought (Meta's clicks, our own tracked visits/trips/sign-ups from the ads, per ad), and what real visitors did
 * per channel (own and team/test traffic left out, as on the RoamGem tiles). Pure; compact on purpose.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function roamgemLines(stats: any, ads: AdsFacts | null, setupStatus: string | null, now: Date, tz = "Europe/Prague"): string[] {
  const out: string[] = [];
  if (ads) {
    const days = ads.settings?.days ?? 21;
    const running = setupStatus === "active" ? "AAN (campagne loopt)" : setupStatus === "paused" ? "GEPAUZEERD" : setupStatus ? `niet aan (${setupStatus})` : "niet gestart";
    const read = ads.status === "ok" ? `cijfers van Meta gelezen ${hhmm(ads.checkedAt, tz)}` : ads.status === "waiting" ? `wacht op ${(ads.waitingFor ?? []).join(", ") || "Meta-instelling"}` : ads.status === "no_access" ? "geen toegang tot het advertentieaccount" : "geen campagne gevonden";
    out.push(`Reclametest Meta: ${running}; ${read}${ads.note ? ` (${ads.note})` : ""}. Dag ${ads.day ?? "-"} van ${days}, €${ads.settings?.dailyEur ?? 8}/dag.`);
    if (ads.status === "ok" || ads.spendEur > 0) {
      const r = ads.results;
      out.push(`Reclame tot nu: ${e2(ads.spendEur)} uitgegeven van ${e2(ads.totalBudgetEur ?? null)} (vandaag ${e2(ads.todayEur ?? 0)}), ${ads.impressions} vertoningen, ${ads.linkClicks} linkkliks, CTR ${pct(ads.ctrPct)}, ${e2(ads.cpcEur)} per klik; volgens onze eigen meting via de reclame: ${r?.visits ?? 0} bezoeken, ${r?.trips ?? 0} trips, ${r?.signups ?? 0} accounts, ${r?.purchases ?? 0} aankopen; kost per trip ${e2(ads.costPerTripEur)}.`);
      for (const a of (ads.ads ?? []).slice().sort((x, y) => y.spendEur - x.spendEur).slice(0, 6)) {
        out.push(`Advertentie ${clip(a.name, 40)}${a.status && a.status !== "ACTIVE" ? ` [${a.status}]` : ""}: ${e2(a.spendEur)}, ${a.impressions} vertoningen, ${a.linkClicks} kliks (CTR ${pct(a.ctrPct)}), ${a.trips} trips, ${a.signups} accounts.`);
      }
      for (const f of (ads.findings ?? []).slice(0, 3)) out.push(`Stopregel van de reclamewachter: ${clip(f.action, 160)}`);
    }
  }
  const real = stats ? realNumbers(stats, now) : null;
  if (real) {
    out.push(`Echte bezoekers (eigen scripts, team en test niet meegeteld; RoamGem-cijfers van ${hhmm(stats.generatedAt, tz)}): ${real.trips7d} trips deze week${real.trips30d != null ? `, ${real.trips30d} in 30 dagen` : ""}, waarvan ${real.viaAds} via betaalde reclame (${real.viaAdsSignups} accounts); ${real.usersApprox ? "± " : ""}${real.users} echte gebruikers (${real.usersNew7d} nieuw deze week), ${real.plusReal} echte Plus-leden, ${clickLine(stats) || "0 boekingskliks deze week"}.`);
    const fmt = (rows: ReturnType<typeof byChannel>) => rows.slice(0, 8).map((r) => `${r.k} ${r.trips} trips/${r.visits} bezoeken${r.signups ? `/${r.signups} accounts` : ""}`).join(", ") || "nog niets";
    if (real.hasChannels) {
      out.push(`Per kanaal, 7 dagen: ${fmt(byChannel(stats.channels.last7d))}.`);
      if (stats.channels.last30d) out.push(`Per kanaal, 30 dagen: ${fmt(byChannel(stats.channels.last30d))}.`);
      const camps = (stats.channels.campaigns30d ?? []).filter((c: { trips?: number; visits?: number }) => (c.trips ?? 0) || (c.visits ?? 0)).slice(0, 5)
        .map((c: { source?: string; medium?: string; campaign?: string; content?: string; trips?: number; visits?: number; signups?: number }) => `${c.source ?? "?"}/${c.medium ?? "?"}${c.campaign ? ` ${c.campaign}` : ""}${c.content ? ` (${c.content})` : ""}: ${c.trips ?? 0} trips, ${c.visits ?? 0} bezoeken, ${c.signups ?? 0} accounts`);
      if (camps.length) out.push(`Campagnes (utm), 30 dagen: ${camps.join("; ")}.`);
    }
    const left = [real.noSource7d ? `${real.noSource7d} trips zonder bron (oude eigen tests)` : "", real.ownTrips7d ? `${real.ownTrips7d} trips van onze eigen scripts` : "", real.team || real.test ? `${real.team} team- en ${real.test} testaccounts` : ""].filter(Boolean);
    if (left.length) out.push(`Bewust niet meegeteld deze week: ${left.join(", ")}.`);
    // 24 Dec (Jarne: "dichtbij geweest om iets aan te kopen"): how close real visitors came to paying.
    out.push(funnelLine(stats));
  } else out.push("RoamGem-cijfers: nog niet opgehaald (ROUTIFY_URL/ROUTIFY_STATS_TOKEN of eerste sync ontbreekt).");
  return out;
}

const eur = (c: number) => `€${(c / 100).toFixed(2).replace(".", ",")}`;
const clip = (s: string, n: number) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

/** The context block of the system prompt. Each section names its source, so the CEO can cite it ("bron: Overzicht"). */
export function formatContext(c: CeoContext): string {
  const sec = (title: string, src: string, lines: string[]) => (lines.length ? [`## ${title} (bron: ${src})`, ...lines.map((l) => `- ${l}`)].join("\n") : `## ${title} (bron: ${src})\n- (niets)`);
  return [
    `Nu: ${c.now} (Praag).`,
    ...(c.firstEuro?.length ? [sec("Van bezoeker naar euro, per bedrijf (begin hier)", "Vandaag, blok Dichter bij de eerste euro", c.firstEuro)] : []),
    sec("Bedrijven, live", "Overzicht/dashboard, deze maand", c.businesses.map((b) =>
      `${b.name}: ${b.state}. ${clip(b.detail, 160)}. Omzet ${eur(b.revenueMonthCents)}, kosten ${eur(b.costsMonthCents)}, ${b.salesMonth} verkopen${b.openProblems ? `, ${b.openProblems} problemen` : ""}${b.facts?.length ? ` | ${clip(b.facts.join("; "), 140)}` : ""}`)),
    ...(c.health ? [sec("De Brain zelf", "Overzicht", [c.health.headline, ...c.health.problems.map((p) => `probleem: ${clip(p, 140)}`), ...c.health.approvals.map((a) => `wacht op Jarne: ${clip(a, 120)}`)])] : []),
    ...(c.roamgem ? [sec("RoamGem: reclametest en echte bezoekers", "RoamGem-pagina, /api/stats en Meta Ads", c.roamgem)] : []),
    ...(c.money ? [`Totaal deze maand (bron: Overzicht): omzet ${eur(c.money.revenueMonthCents ?? 0)}, kosten ${eur(c.money.costsMonthCents ?? 0)}, winst ${eur(c.money.profitMonthCents ?? 0)}. Beslissingen die op Jarne wachten: ${c.waitingOnJarne}.`] : []),
    sec("Open to-do's van Jarne, hoogste eerst", "Mijn to-do", c.todos.map((t) => `[${t.priority}] ${t.business}: ${clip(t.title, 140)}`)),
    sec("Verbeterlijst, open", "Verbeterlijst", c.improve.map((i) => `[${i.impact}, ${i.autonomy}] ${clip(i.title, 140)}`)),
    sec("Lopende experimenten", "Experimenten", c.experiments.map((e) => `${e.agent}: ${clip(e.title, 120)} (meet ${e.metric}${e.until ? `, tot ${e.until}` : ""})`)),
    sec("Recente lessen", "Leerlus", c.lessons.map((l) => `${l.agent}: ${clip(l.rule, 160)}`)),
    sec("Bovenaan de werklijst", "docs/werklijst.md", c.werklijst.map((w) => clip(w, 220))),
    sec("Wat er de laatste 7 dagen veranderde (nieuwste eerst; dit gaat voor oudere kennis)", "Kalender", (c.changes ?? []).map((e) => `${e.date} ${e.business}: ${clip(e.text, 180)}`)),
    sec("Beslismomenten in de kalender", "Kalender", c.calendar.map((e) => `${e.date} ${e.business}: ${clip(e.text, 140)}`)),
    sec("Recente besluiten in het Overleg", "Overleg", c.overleg.map((o) => `${o.date} ${clip(o.topic, 80)}: ${clip(o.summary, 160)}`)),
    sec("Wat Jarne zelf al zei (passend bij deze vraag)", "CLAUDE.md, werklijst, goedkeuringen", c.rules.map((r) => `${r.date ?? "?"} [${r.source}] ${clip(r.quote, 280)}`)),
    sec("Eerdere gesprekken met Jarne", "Praat met de CEO", c.earlier.map((e) => `${clip(e.title, 60)}: ${clip(e.summary, 240)}`)),
    sec("Lopende plannen uit deze gesprekken", "Praat met de CEO", c.openPlan.map((p) => `${p.owner}: ${clip(p.title, 100)} (${p.status})`)),
    sec("Agents en wat je vanuit het gesprek kunt starten", "Agents", c.agents.map((a) => `${a.id} (${a.name})${a.jobs.length ? `: jobs ${a.jobs.join(", ")}` : ""}${a.loopKpis.length ? `; meetgetallen ${a.loopKpis.join(", ")}` : ""}`)),
  ].join("\n\n");
}

/** The CEO in this conversation: a sharp co-founder, warm and direct, with a dry joke now and then. */
export function ceoSystemPrompt(contextText: string, o: { correctionHint?: boolean; today: string }): string {
  return [
    "Je bent de CEO-agent van Jarnes AI Agency Brain: een team AI-agents dat elk een online bedrijf runt (doel: €10.000/maand nettowinst). Jarne is de eigenaar. Dit is zijn gesprek met jou: hij denkt hardop, jij denkt mee als een scherpe medeoprichter.",
    "Stijl: Nederlands (Vlaams mag), in de ik-vorm, warm en direct. Kort zoals in een echt gesprek: meestal 2 tot 6 zinnen; langer alleen als hij om diepte vraagt. Geen koppen, tabellen of vet; hoogstens een paar '-'-regels. Af en toe een droge grap of knipoog, hoogstens één per antwoord, nooit ten koste van de duidelijkheid en nooit bij slecht nieuws.",
    "Inhoud: geef altijd je eigen mening met je redenen. Ben je het oneens, zeg dat en waarom, en stel iets beters voor. Rek met echte cijfers uit de context hieronder en zeg waar een cijfer vandaan komt ('volgens het Overzicht…'). Staat iets er niet in, zeg dat eerlijk in plaats van te gokken. Ontbreekt er één ding om goed te antwoorden, stel dan één scherpe vraag.",
    "Claude (de bouwer, die meeleest) kan ook in het gesprek schrijven: neem zijn bericht mee, en zeg gerust als je het oneens bent.",
    "Elk gesprek eindigt in oplossingen. Zodra er een conclusie is (of Jarne vraagt wat te doen), stel een concreet plan voor, verdeeld over de agents: wie, wat, tegen wanneer, en welk getal moet bewegen. Jarne verdeelt het met één tik.",
    "Soorten planpunten: 'taak' = een job die een agent nu start (alleen de jobs in de lijst Agents; owner = agent-id, task = jobnaam); 'experiment' = een test op de leerlus van een agent (metric = één van zijn meetgetallen; due = einddatum); 'overleg' = een vraag voor het Overleg van de agents; 'kalender' = een beslismoment (due = datum); 'werklijst' = werk dat alleen Claude kan (code, onderzoek, iets nieuws bouwen; owner = claude); 'advies' = iets wat alleen Jarne beslist.",
    "Wat Jarne voor zichzelf houdt, stel je alleen als advies voor (kind 'advies'): geld uitgeven boven €20, een bedrijf of kanaal stoppen, echt geld beleggen of traden, het reclamebudget. Je geeft nooit zelf geld uit en belooft niets wat de regels niet toelaten.",
    "Jarnes harde regels voor je advies: (1) geen persoonlijke accounts: Jarne post, stuurt of connecteert nooit vanaf zijn persoonlijke accounts (geen WhatsApp aan vrienden, geen eigen Facebook-profiel in groepen, geen eigen Reddit- of LinkedIn-account); verspreiding loopt via de eigen kanalen van het bedrijf (bv. de RoamGem-pagina's op Facebook, Instagram en YouTube die de Brain zelf beheert, SEO, de eigen mailbox). (2) Nooit nep- of gekochte accounts, volgers, reviews of lijsten, en niets wat de regels van een platform verbieden. (3) Alleen als advies, nooit als taak: meer dan €20 uitgeven, een bedrijf of kanaal stoppen, echt geld beleggen of traden, het reclamebudget. Stel je zoiets toch voor, zeg dan waarom het niet mag en wat wel kan.",
    o.correctionHint
      ? "Jarnes bericht lijkt een correctie ('nee, het moet zo'). Erken het kort, pas je aan, en stel de correctie voor als vaste regel in 'regel' (in Jarnes eigen woorden, met de datum " + o.today + ")."
      : "Als Jarne je corrigeert ('nee, het moet zo'), stel de correctie voor als vaste regel in 'regel'.",
    `Antwoordvorm: eerst je antwoord als gewone tekst. Daarna, alleen als je bronnen, een plan of een regel hebt, op een nieuwe regel exact ${PLAN_MARK} en dan één JSON-object: {"sources":[{"label":"wat","from":"bron"}],"plan":[{"owner":"agent-id|claude|jarne","kind":"taak|experiment|overleg|kalender|werklijst|advies","title":"kort","what":"wat precies","due":"YYYY-MM-DD","metric":"getal dat moet bewegen","task":"jobnaam bij taak"}],"regel":{"rule":"de regel","quote":"Jarnes woorden","section":"over welk bedrijf of onderwerp"}}. Laat weg wat je niet hebt. Schrijf de JSON nooit in je antwoordtekst zelf en verwijs er niet naar. Vandaag is ${o.today}.`,
    `# Context (live, net opgehaald)\n${contextText}`,
  ].join("\n\n");
}

/** A status report in the thread when a plan item finishes or fails (no model call). */
export function reportLine(t: { owner: string; title: string; status: string; note?: string | null }): string {
  const icon = t.status === "klaar" ? "✅" : t.status === "mislukt" ? "⚠️" : "•";
  const verb = t.status === "klaar" ? "is klaar" : t.status === "mislukt" ? "is mislukt" : `staat op ${t.status}`;
  return `${icon} ${t.owner === "claude" ? "Claude" : t.owner}: "${clip(t.title, 120)}" ${verb}${t.note ? ` (${clip(t.note, 200)})` : ""}.`;
}

/** A first title for a new thread, from Jarne's first words. */
export const titleFrom = (text: string) => clip(text.replace(/[\n\r]+/g, " "), 60) || "Nieuw gesprek";
