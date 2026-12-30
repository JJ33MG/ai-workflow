// Experiment without asking (Jarne, 22 Dec: "eigenlijk wil ik dat die agents constant zelf aan het experimenteren zijn;
// ze moeten mij daarvoor geen toestemming vragen"). Pure parts, no database, no network:
//   LEVERS          what an agent may change in a test (titles, hooks, upload hours, mail subject lines and copy, page
//                   texts, prompts, sources, schedules, paper trades) and whether the Brain can carry it out by itself
//                   ("auto": the code reads the running test) or a work block has to ("manual": "handmatige hefboom nodig"
//                   on the Verbeterlijst, never pretended to have run)
//   needsJarne()    the one boundary (CLAUDE.md "Autonomy widened", Jarne 22 Dec): only spending above
//                   SPEND_APPROVAL_LIMIT_EUR, paid ads (until his budget), stopping a business or channel and real-money
//                   trading wait for Jarne; what a platform's terms forbid is blocked ("forbidden"); the rest starts on its own
//   conclusion*     an Overleg conclusion ends in an experiment or an action with a date, never in "first measure" alone:
//                   without data the action is the experiment that makes the data
//   arms / slots    the A/B split of a mail test and the upload-slot shift of an upload-hour test, both bounded

export type LeverKey =
  | "title" | "hook" | "thumbnail" | "upload_hour" | "mail_subject" | "mail_copy" | "page_text" | "prompt" | "sources"
  | "schedule" | "paper_trade" | "post" | "caption";
export type Execution = "auto" | "manual";

export interface LeverDef { key: LeverKey; label: string; execution: Execution; how: string }

export const LEVERS: Record<LeverKey, LeverDef> = {
  title: { key: "title", label: "titel", execution: "manual", how: "De videowerkblokken schrijven de titels van de volgende video's volgens de variant (de titel staat in de uploadkit)." },
  hook: { key: "hook", label: "hook (eerste 1-3 s)", execution: "manual", how: "De videowerkblokken openen de volgende video's met de variant-hook en loggen welke hook elke video kreeg." },
  thumbnail: { key: "thumbnail", label: "thumbnail", execution: "manual", how: "De videowerkblokken maken de thumbnails van de volgende lange video's volgens de variant." },
  upload_hour: { key: "upload_hour", label: "uploaduur", execution: "auto", how: "De uploadplanning (planUpload) gebruikt het variant-uur zolang de test loopt." },
  mail_subject: { key: "mail_subject", label: "onderwerpregel", execution: "auto", how: "De helft van de nieuwe leads krijgt de variant (A/B per lead); alle bestaande controles blijven." },
  mail_copy: { key: "mail_copy", label: "mailtekst", execution: "auto", how: "De helft van de nieuwe leads krijgt de variant (A/B per lead); alle bestaande controles blijven." },
  page_text: { key: "page_text", label: "paginatekst", execution: "manual", how: "Een werkblok zet de tekst op de site (alleen kleine RoamGem-teksten zonder Jarne, na controle)." },
  prompt: { key: "prompt", label: "prompt", execution: "auto", how: "De variant gaat als coachnotitie mee in de eigen voorstellen en criticus van de agent." },
  sources: { key: "sources", label: "bronnen", execution: "auto", how: "Het dagelijkse onderzoek gebruikt om de dag de variant als onderzoeksvraag." },
  schedule: { key: "schedule", label: "planning", execution: "manual", how: "Een werkblok verzet de cron-tijd in de code (scheduler) zolang de test loopt." },
  paper_trade: { key: "paper_trade", label: "papiertest", execution: "auto", how: "Alleen de papierscore rekent met de variant; er gaat geen geld om." },
  caption: { key: "caption", label: "eerste regel van de reel-caption", execution: "manual", how: "De videowerkblokken zetten de variant als eerste regel (hook) van de captions van de volgende reels; posten blijft via de videocontrole en Claudes dubbele controle." },
  post: { key: "post", label: "post", execution: "manual", how: "Posten loopt via de videocontrole en Claudes dubbele controle (YouTube en Instagram voor elk kanaal zonder Jarne, 22 dec)." },
};

export const isLever = (k: unknown): k is LeverKey => typeof k === "string" && k in LEVERS;

/**
 * The levers each learning agent may use (by id prefix or id). An agent that has to bring visitors or buyers only tests
 * what those people see (30 Dec: 25 tests ran and not one had taught a lesson; most were its own research question or a
 * note in its own prompt, measured on visitors or orders that cannot move from that). It still researches every day,
 * but that is no test and takes no test slot. Agents without an audience keep prompt and sources.
 */
export function leversFor(agentId: string): LeverKey[] {
  const base: LeverKey[] = ["prompt", "sources"];
  if (agentId.startsWith("yt-")) return ["upload_hour", "title", "hook", "thumbnail"];
  if (agentId === "crash-explainer") return ["mail_subject", "mail_copy"];
  if (agentId === "clipping") return ["hook", "title"];
  if (agentId === "roamgem-growth") return ["hook", "title", "page_text"];
  // RoamGem's marketer also tests the first line of the reel captions (22 Dec): social visits per utm show the effect.
  if (agentId === "mkt-roadgem") return ["page_text", "caption"];
  if (agentId.startsWith("mkt-")) return ["page_text"];
  if (agentId === "invest") return ["paper_trade", ...base];
  return ["schedule", ...base];
}

// ---------- the boundary ----------

export interface ExperimentScope {
  agentId: string;
  businessId: string | null;
  lever?: string | null;
  title: string;
  hypothesis?: string;
  action?: string;
  variants?: string[];
  paid?: boolean;
  dailyBudgetCents?: number | null;
  durationDays?: number;
}
export interface BoundaryCtx {
  /** config.budget.approvalLimitCents (SPEND_APPROVAL_LIMIT_EUR, €20). */
  approvalLimitCents: number;
  /** An ads budget Jarne set himself (after RoamGem is live); until then every paid ad waits for him. */
  adsBudgetCents?: number | null;
}
export interface JarneVerdict {
  /** Never allowed (a platform's own terms forbid it): blocked, not sent to Jarne. */
  forbidden: string[];
  needs: boolean;
  /** Why it waits for Jarne (empty when it may start on its own). */
  reasons: string[];
  /** What must hold when it goes ahead without him (Autonomy widened, 22 Dec). */
  conditions: string[];
}

const ADS = /\b(paid ads?|ads? (campaign|budget|spend)|advertis\w*|adverten\w*|sponsored|boost(ed|ing)? (the )?posts?|google ads|meta ads|facebook ads|tiktok ads|ppc|cost per click)\b/i;
/** Never, whoever asks (Jarne, 22 Dec): what a platform's own terms forbid. Blocked, not sent to Jarne. */
const FORBIDDEN = /\b(buy(ing)? (followers|likes|views|subscribers|links|backlinks|reviews|e-?mail lists?|leads lists?)|(volgers|likes|views|links|reviews|e-?maillijst\w*) kopen|gekochte (lijst|links|volgers)|purchased (list|links|followers|e-?mail list)|fake (reviews?|accounts?|engagement|comments?|testimonials?)|nep-?(reviews?|accounts?|reacties)|sock ?puppets?|mass (dm|follow|comment)\w*|follow[/ -]unfollow|engagement pods?|link (schemes?|exchanges?|farms?)|pbns?|keyword[- ]stuff\w*|cloak\w*|spam\w*|(zoho|amazon ses|ses|brevo|sendinblue|resend|mailchimp) (for|voor) cold|cold (e-?mail|mail) (via|through|with|met) (zoho|amazon ses|ses|brevo|sendinblue|resend|mailchimp)|(repost|re-?upload|post) (the )?same (video|clip|post)\w* (again|repeatedly|every|daily)|(zelfde|dezelfde) (video|clip|post) (opnieuw|herhaald\w*|elke))\b/i;
const STOP = /\b(stop(pen|t|s)?|pauzeer\w*|pause|park(eer|eren)?|close|sluit\w*|shut ?down|opheffen|delete|verwijder\w*|beëindig\w*)(?:\s+[\w'-]+){0,2}?\s+(business|bedrijf|channel|kanaal|shop|winkel|site|website|account)\b/i;
const REAL_TRADE = /\b(real money|echt geld|live (trad\w*|orders?)|echte? (trades?|orders?|aankoop)|place (an |a )?(real )?order|buy (coins?|crypto|tokens?|shares|stocks)|(coins?|crypto|tokens?|aandelen) kopen|hyperliquid order|invest(eer|eren|ing)? (real|echt)\w*)\b/i;

const textOf = (e: ExperimentScope) => [e.title, e.hypothesis ?? "", e.action ?? "", ...(e.variants ?? [])].join(" \n ");

/**
 * The one boundary between "start it yourself" and "Jarne first" (CLAUDE.md "Autonomy widened", Jarne 22 Dec, and
 * "Experiment without asking"). Only these wait for Jarne: spending above SPEND_APPROVAL_LIMIT_EUR, paid ads (until he
 * sets an ads budget after RoamGem is live), stopping a business or channel, and real-money trading or investing.
 * Ban risk the agent judges itself, under one hard rule: what a platform's own terms forbid is `forbidden` (blocked,
 * never sent to Jarne). Everything else starts on its own, with the conditions that then must hold (a new account or
 * platform, visible site changes, YouTube/Instagram posts, a new mail target group, a new idea, business or channel).
 */
export function needsJarne(e: ExperimentScope, ctx: BoundaryCtx): JarneVerdict {
  const r: string[] = [];
  const c: string[] = [];
  const text = textOf(e);
  const days = e.durationDays ?? 14;
  const budget = Math.max(0, e.dailyBudgetCents ?? 0) * days;
  const ads = ADS.test(text);
  if (budget > ctx.approvalLimitCents) r.push(`geld: €${(budget / 100).toFixed(2)} boven de uitgavelimiet van €${(ctx.approvalLimitCents / 100).toFixed(2)}`);
  if (ads && !(ctx.adsBudgetCents && budget > 0 && budget <= ctx.adsBudgetCents)) r.push("betaalde advertenties: pas met een budget van Jarne, na de echte lancering van RoamGem");
  if (STOP.test(text)) r.push("een bedrijf of kanaal stoppen");
  if (REAL_TRADE.test(text) && !/\b(paper|papier)\b/i.test(text)) r.push("echt geld beleggen of handelen (nog niet)");
  const forbidden = FORBIDDEN.test(text) ? ["verboden door de regels van het platform (gekochte volgers/reviews/lijsten, spam, cold mail via een provider die het verbiedt, herhaald dezelfde post)"] : [];
  if ((e.paid || budget > 0) && !r.length) c.push(`uitgave binnen de limiet (€${(budget / 100).toFixed(2)}), uitgevoerd en geboekt door een werkblok`);
  if (e.lever === "page_text") c.push("tot in de puntjes: alle tests groen, screenshots voor/na door Claude gecontroleerd, live check na de deploy, meteen terugdraaien bij een fout");
  if (e.lever === "post" || e.lever === "title" || e.lever === "hook" || e.lever === "thumbnail" || e.lever === "caption") c.push("elke video door Claude dubbel gecheckt (naast de automatische controle) voor hij online gaat");
  if (/\b(new|nieuwe?) (account|platform|channel|kanaal)\b/i.test(text)) c.push("nieuw account of platform: stappen die Jarnes telefoon, ID of betaalkaart vragen gaan als één gecontroleerde lijst naar hem");
  return { forbidden, needs: !forbidden.length && r.length > 0, reasons: [...new Set(r)], conditions: [...new Set(c)] };
}

/** A running test on the agent's own prompt or sources while its job is to move people outside: research, not a test. */
export const isResearchOnly = (agentId: string, lever: string | null | undefined) =>
  (lever === "prompt" || lever === "sources") && !leversFor(agentId).includes(lever);

/** Gates on the lever itself (not Jarne's call): a known lever this agent may use. */
export function leverIssues(agentId: string, lever: unknown): string[] {
  if (!isLever(lever)) return [`onbekende hefboom "${String(lever)}"`];
  if (lever !== "post" && !leversFor(agentId).includes(lever)) return [`hefboom "${LEVERS[lever].label}" hoort niet bij deze agent`];
  return [];
}

/**
 * A KPI that cannot move the way a test wants (22 Dec, mkt-roadgem: every SEO number sat at 100% or 0 broken links, so
 * a test on it measures nothing): already at its ceiling (`max`) while better is up, or at 0 while better is down.
 */
export function kpiStuck(k: { better: "up" | "down"; max?: number }, latest: number | null | undefined): boolean {
  if (latest == null) return false;
  return k.better === "down" ? latest <= 0 : k.max != null && latest >= k.max;
}

// ---------- variants per lever ----------

/** A variant must be concrete: short text, an upload hour as HH:MM. Returns what is wrong (empty = fine). */
export function variantIssues(lever: LeverKey, variants: string[]): string[] {
  const v = variants.map((x) => String(x ?? "").trim()).filter(Boolean);
  if (!v.length) return ["geen variant"];
  if (v.some((x) => x.length > 600)) return ["variant te lang"];
  if (lever === "upload_hour") {
    if (v.length !== 1 || !/^([01]\d|2[0-3]):[0-5]\d$/.test(v[0])) return ["uploaduur moet één tijd HH:MM zijn"];
    const m = toMin(v[0]);
    if (m < 7 * 60 || m > 23 * 60) return ["uploaduur moet tussen 07:00 en 23:00 (Praag) liggen"];
  }
  return [];
}

const toMin = (hm: string) => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };
export type Slot = [number, number];

/**
 * An upload-hour test moves the channel's slot nearest to the variant hour to that hour; the number of uploads a day
 * stays (Jarne's rhythm: What If 3, The Sticks and Black Box 1). Never more than 3 hours from the slot it replaces and
 * never onto another slot. Null when the variant cannot be applied.
 */
export function shiftedSlots(slots: Slot[], hm: string): Slot[] | null {
  if (!slots.length || variantIssues("upload_hour", [hm]).length) return null;
  const target = toMin(hm);
  const mins = slots.map(([h, m]) => h * 60 + m);
  let best = 0;
  for (let i = 1; i < mins.length; i++) if (Math.abs(mins[i] - target) < Math.abs(mins[best] - target)) best = i;
  if (Math.abs(mins[best] - target) > 180) return null;
  if (mins.some((x, i) => i !== best && Math.abs(x - target) < 60)) return null;
  const out = slots.map((s, i): Slot => (i === best ? [Math.floor(target / 60), target % 60] : s));
  return out.sort((a, b) => a[0] * 60 + a[1] - (b[0] * 60 + b[1]));
}

/** Stable A/B arm of a lead in one experiment (FNV-1a of experiment + lead, mixed): about half get the variant. */
export function armOf(experimentId: string, leadId: string): "test" | "control" {
  const s = `${experimentId}:${leadId}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  // FNV-1a's lowest bit is only the parity of the odd character codes (an odd multiplier keeps it), so "% 2" alone
  // does not split: mix the high bits down first (murmur3 finaliser).
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) % 2 ? "test" : "control";
}

/** The line the drafting prompt gets for a lead in the test arm (the compliance checks after it stay as they are). */
export function mailVariantLine(lever: "mail_subject" | "mail_copy", variant: string): string {
  return lever === "mail_subject"
    ? `Subject line for this e-mail (an experiment; every rule above still applies): ${variant.trim()}`
    : `Copy change for this e-mail (an experiment; every rule above still applies, same length and facts): ${variant.trim()}`;
}

// ---------- the Overleg: a conclusion ends in an experiment or an action with a date ----------

const MONTHS = "jan|feb|mrt|maa|apr|mei|may|jun|jul|aug|sep|okt|oct|nov|dec";
const DATE_RE = new RegExp(`\\b20\\d\\d-\\d\\d-\\d\\d\\b|\\b\\d{1,2}\\s+(${MONTHS})\\w*\\b|\\b(${MONTHS})\\w*\\s+\\d{1,2}\\b|\\b(binnen|within|over|in)\\s+\\d+\\s+(dagen|days|weken|weeks)\\b`, "i");
const ACTION_RE = /\b(test\w*|experiment\w*|start\w*|probeer\w*|zet\w*|maak\w*|schrijf\w*|verander\w*|wijzig\w*|stuur\w*|bouw\w*|plaats\w*|upload\w*|try|run|launch|ship|write|send|move|verzet\w*)\b/i;
const MEASURE_ONLY = /\b(eerst|first)\s+(meten|measure|data|cijfers|numbers)\b|\bgeen (eigen )?(data|cijfers|meetdata)\b|\bno (own )?data\b|\bnot enough (data|evidence)\b|\bonvoldoende (data|bewijs|cijfers)\b|\bwacht(en)? op (meer )?(data|cijfers)\b|\bmore data (first|needed)\b|\bte vroeg\b|\btoo early\b/i;

export const hasDate = (s: string) => DATE_RE.test(s);
export const hasAction = (s: string) => ACTION_RE.test(s);
export const measureOnly = (s: string) => MEASURE_ONLY.test(s) && !/\b(test|experiment)\w*/i.test(s);

/** True when the text ends the conversation in an experiment or action with a date. */
export function conclusionOk(text: string): boolean {
  const t = text.trim();
  return Boolean(t) && hasDate(t) && hasAction(t) && !measureOnly(t);
}

/** YYYY-MM-DD in the Brain's time zone. */
export const localDay = (d: Date, timeZone = "Europe/Prague") =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

const ISO_DAY = /\b20\d\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])\b/g;
/** Every full date in the text lies before today (a plan nobody can carry out any more); false without a full date. */
export function datesPassed(text: string, now: Date, timeZone?: string): boolean {
  const all = text.match(ISO_DAY) ?? [], today = localDay(now, timeZone);
  return all.length > 0 && all.every((d) => d < today);
}
/** A new plan never carries a date that has passed: the last date becomes 14 days from now, an earlier one tomorrow. */
export function futureDates(text: string, now: Date, timeZone?: string): string {
  const today = localDay(now, timeZone), all = [...new Set(text.match(ISO_DAY) ?? [])].sort(), last = all.at(-1);
  const day = (n: number) => localDay(new Date(now.getTime() + n * 86_400_000), timeZone);
  return text.replace(ISO_DAY, (d) => (d >= today ? d : d === last ? day(14) : day(1)));
}

// ---------- the Overleg's outcome (Jarne, 29 Dec: "elke Overleg-vraag eindigt verplicht in een experiment met metric en
// einddatum, of in 'niet doen' met een reden. 'Geen data, we wachten' mag niet meer als eindpunt") ----------

export interface Outcome {
  type: "experiment" | "niet-doen";
  /** experiment: whose scoreboard, which KPI, until when; filled in by the check on the end date. */
  agentId?: string; metric?: string; metricLabel?: string; until?: string;
  baseline?: number | null; result?: number | null; verdict?: "gelukt" | "niet gelukt" | "geen meting" | "niet uitgevoerd";
  /** When a work block really carried it out (30 Dec): only then is it measured. */
  appliedAt?: string; appliedNote?: string;
  reason?: string;
}
export interface OutcomeIn {
  summary: string; guidance: string;
  metric?: string | null; until?: string | null;
  /** The model's own "do not do this", with its reason. */
  stop?: boolean; stopReason?: string | null;
}
const WAITING = /\bwacht(en|t)?\b|blijft open|geen conclusie|nog niet (worden )?vastgelegd|\bnog geen (eigen )?(data|cijfers|meting|gegevens)\b/i;
export const isWaiting = (s: string) => WAITING.test(s) || MEASURE_ONLY.test(s);
const MAX_TEST_DAYS = 60;

/**
 * The one way an Overleg thread may end: an experiment on a KPI of one agent with an end date, or "niet doen" with a
 * reason. The model proposes; this decides, so "we wait for data" can never be stored as an end.
 */
export function outcomeOf(d: OutcomeIn, o: { agents: { id: string; kpis: { key: string; label: string }[] }[]; now: Date; topic: string; timeZone?: string }): { outcome: Outcome; summary: string; guidance: string } {
  const no = (reason: string) => ({ outcome: { type: "niet-doen" as const, reason }, summary: `Niet doen: ${reason}`, guidance: "" });
  if (d.stop) return no((d.stopReason ?? "").trim() && !isWaiting(d.stopReason!) ? d.stopReason!.trim().slice(0, 240) : "het levert geen stap naar omzet op die we kunnen meten.");
  const measured = o.agents.filter((a) => a.kpis.length);
  if (!measured.length) return no("geen van de betrokken agents heeft een getal waarop dit te meten is.");
  const owner = measured.find((a) => a.kpis.some((k) => k.key === d.metric)) ?? measured[0];
  const kpi = owner.kpis.find((k) => k.key === d.metric) ?? owner.kpis[0];
  const day = (n: number) => localDay(new Date(o.now.getTime() + n * 86_400_000), o.timeZone);
  const today = day(0), max = day(MAX_TEST_DAYS);
  const guidance = futureDates(d.guidance.trim(), o.now, o.timeZone);
  const until = [d.until ?? "", ...(guidance.match(ISO_DAY) ?? []).sort().reverse()].find((x) => /^20\d\d-\d\d-\d\d$/.test(x) && x > today && x <= max) ?? day(14);
  const action = guidance && hasAction(guidance) && !isWaiting(guidance) ? guidance.replace(/[.\s]+$/, "") : `Experiment: test één verandering over "${o.topic.slice(0, 80)}", al het andere gelijk`;
  const text = `${action.slice(0, 400)}. Meet: ${kpi.label}${action.includes(until) ? "" : `, tot ${until}`}.`;
  return { outcome: { type: "experiment", agentId: owner.id, metric: kpi.key, metricLabel: kpi.label, until }, guidance: text,
    summary: d.summary.trim() && !isWaiting(d.summary) ? futureDates(d.summary.trim(), o.now, o.timeZone) : `Test tot ${until} op ${kpi.label}: ${action.replace(/^Experiment: /, "").slice(0, 160)}.` };
}
