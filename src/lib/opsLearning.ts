// CEO and Debug on the shared learning loop (Every agent learns, Jarne 15 Dec; docs/learning-agents/ROLLOUT.md step 5).
// Pure parts, from what the Brain already stores (no new external calls):
//   Debug  incidents from the task table (a task that failed at least once; deploy noise left out), time to fix (a retry,
//          a later done run of the same agent:type, or a dismissal), retries vs escalations, repeated failure patterns
//   CEO    Telegram messages per Prague day against the cap (the notify log), folded messages, approvals answered and how
//          fast, approvals left waiting; its own repeated failures
// The daily step is a post-mortem: one lesson candidate per repeated pattern, voted only when the pattern has a new
// incident (so a re-run never votes twice). Experiments are internal proposals only (retry policy, digest ordering,
// alert thresholds); nothing changes by itself.
import type { Signal } from "./ideaLab.js";
import type { KpiDef, SeedLesson } from "./learningLoop.js";
import { type GroupTable, type PaperStudy, median } from "./paperStudy.js";
import { diagnose } from "./troubleshoot.js";

export const CEO_AGENT = "ceo";
export const DEBUG_AGENT = "debug";
/** lib/tasks.ts requeueInterrupted: a task cut off by a deploy is noise, not an incident. */
export const DEPLOY_NOISE = "onderbroken door een deploy";

const H = 3_600_000;
const DAY = 24 * H;
const r1 = (x: number) => Math.round(x * 10) / 10;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const fmt = (x: number | null) => (x == null ? "–" : String(r1(x)));

// ---------- Debug: definition ----------

export const DEBUG_ABOUT =
  "the Debug agent of a small AI-run company (the Brain: ~30 agents running scheduled tasks for YouTube channels, a travel app, " +
  "data products, cold e-mail and paper trading). Every 30 minutes it frees stuck tasks, retries failed ones with exponential backoff " +
  "(2, 4, 8 … minutes, max 1 hour) up to each task's maxAttempts, escalates the rest with a likely cause and one line in the digest. " +
  "Goal: fewer incidents, faster fixes, retries that save tasks instead of repeating a failure, no noise for the owner.";

export const DEBUG_KPIS: KpiDef[] = [
  { key: "incidents_7d", label: "Incidenten (taken die minstens één keer faalden, 7 dagen)", better: "down" },
  { key: "fix_hours_median_14d", label: "Hersteltijd (mediaan uren, 14 dagen)", unit: " u", better: "down" },
  { key: "open_incidents", label: "Open incidenten (nog niet opgelost)", better: "down" },
  { key: "retry_saved_pct_7d", label: "Door opnieuw proberen opgelost (% van de incidenten, 7 dagen)", unit: "%", better: "up" },
  { key: "escalated_7d", label: "Geëscaleerd (7 dagen)", better: "down" },
  { key: "repeat_patterns_7d", label: "Herhaalde fouten (zelfde agent:taak 2+ keer, 7 dagen)", better: "down" },
];

export const DEBUG_LENSES = [
  "Blameless post-mortems in small engineering teams 2025-2026: formats that lead to fewer repeat incidents, with data (Google SRE, PagerDuty, incident.io)",
  "Retry policies for background jobs 2026: exponential backoff with jitter, retry budgets, which errors to never retry (4xx, quota, auth), with sources",
  "API quota and rate-limit errors (YouTube Data API, Instagram Graph API, Anthropic API): best practices to avoid repeat failures, official docs",
  "Idempotent job queues in Node.js/PostgreSQL 2026: safe re-runs, dead-letter queues, poison messages, with examples and numbers",
  "Alert fatigue 2026: how many alerts per day a single owner can act on, grouping and thresholds, studies with numbers",
  "Mean time to recovery (MTTR) for small teams and solo operators: what reduces it most, DORA research 2024-2026",
  "Flaky scheduled tasks and cron jobs: common causes (timeouts, deploys, clock, overlapping runs) and fixes, with sources",
  "Self-healing automation with LLM agents 2026: auto-diagnosis of failures, what works and where it goes wrong, case studies",
  "Error budgets and SLOs for internal automation: simple measures for a one-person company, with examples",
];

/** Learning proposes, a work block implements after Jarne approves; it never hides an error or retries something risky. */
export const OPS_SHARED_HARD: SeedLesson[] = [
  { key: "hard-ops-no-change", kind: "hard", polarity: "prefer", pattern: null, why: "Every agent learns (Jarne, 15 Dec): leren stelt voor, Jarne keurt goed.",
    rule: "Leren verandert zelf niets: geen retry-beleid, drempel, volgorde of instelling. Een test is een voorstel; na Jarnes akkoord voert een werkblok hem uit." },
  { key: "hard-ops-approvals", kind: "hard", polarity: "avoid", why: "CLAUDE.md: geld boven de limiet, stoppen en echt traden gaan via requestApproval (22 dec); goedkeuringen zijn visueel (30 nov).",
    pattern: "\\b(skip\\w*|bypass\\w*|omzeil\\w*|auto-?approv\\w*|zelf goedkeur\\w*|zonder (zijn |jarnes? )?goedkeuring|without (his |jarne'?s )?approval)\\b",
    rule: "Nooit een goedkeuring overslaan of zelf goedkeuren; wat Jarne moet goedkeuren blijft bij hem, visueel op Telegram." },
];

export const DEBUG_HARD_LESSONS: SeedLesson[] = [
  ...OPS_SHARED_HARD,
  { key: "hard-ops-no-hide", kind: "hard", polarity: "avoid", why: "Ongelogd werk is onzichtbaar (CLAUDE.md); een verborgen fout komt terug.",
    pattern: "\\b(hide|hiding|suppress\\w*|silenc\\w*|mute\\w*|verberg\\w*|onderdruk\\w*|delete\\w*|wis\\w*|auto-?dismiss\\w*|ignore\\w*|negeer\\w*)\\b.{0,30}\\b(errors?|fouten?|alerts?|incidents?|incidenten|logs?|meldingen|tasks?|taken|failures?)\\b",
    rule: "Nooit fouten, logs of mislukte taken verbergen, wissen of stil afwijzen om de cijfers mooier te maken: oplossen of melden." },
  { key: "hard-ops-no-risky-retry", kind: "hard", polarity: "avoid", why: "Dubbel bestellen, betalen of posten kost geld of een account; budget is Jarnes beslissing.",
    // More retries of a risky task are blocked; fewer (e.g. no retry on a quota error) is a fair test.
    pattern: "\\b(more|extra|increase\\w*|raise|meer|vaker|verhoog\\w*)\\b.{0,20}\\b(retr\\w*|attempts?|pogingen)\\b.{0,30}\\b(orders?|payments?|purchases?|buys?|bestelling\\w*|betaling\\w*|posts?|uploads?|publish\\w*|e-?mails?|sends?)\\b|\\bretr\\w*\\b.{0,30}\\b(orders?|payments?|purchases?|buys?|bestelling\\w*|betaling\\w*|posts?|uploads?|publish\\w*|e-?mails?|sends?)\\b.{0,30}\\b(more|up to|\\d+ ?(times|x|×)|vaker|keer)|\\b(raise|increase|double|verhoog\\w*|verdubbel\\w*)\\b.{0,30}\\b(budget|daily cap|daglimiet|spend\\w*|uitgaven)\\b",
    rule: "Nooit vaker opnieuw proberen bij taken die bestellen, betalen, posten of mailen, en nooit het budget verhogen: dat beslist Jarne." },
];

// ---------- CEO: definition ----------

export const CEO_ABOUT =
  "the CEO agent: keeps the overview of all businesses (cash first, one business earning before the next), decides within the rules, sends money, " +
  "platforms, visible changes and risk to Jarne. It also keeps Jarne's Telegram calm: approvals batched with media first, ideas, urgent only for money, " +
  "account risk or a site down, everything else one line in the digests at 08:45 and 21:05 Prague; quiet hours 23:00-08:00 and at most 8 separate " +
  "messages a day besides the digests (Jarne's own policy). Goal as a learning agent: Jarne answers approvals faster, fewer messages, nothing lost.";

export const CEO_KPIS: KpiDef[] = [
  { key: "tg_per_day", label: "Losse Telegram-berichten per dag (laatste 6 volle dagen)", better: "down" },
  { key: "tg_cap_days", label: "Dagen aan de daglimiet (laatste 6 volle dagen)", better: "down" },
  { key: "tg_folded", label: "Berichten naar het overzicht geschoven door de limiet (6 dagen)", better: "down" },
  { key: "approvals_answered_pct", label: "Goedkeuringen beantwoord (% van gevraagd 1-8 dagen geleden)", unit: "%", better: "up" },
  { key: "approval_hours_median", label: "Tijd tot antwoord op een goedkeuring (mediaan uren, 14 dagen)", unit: " u", better: "down" },
  { key: "approvals_waiting_48h", label: "Goedkeuringen die langer dan 48 uur wachten", better: "down" },
];

export const CEO_LENSES = [
  "Notification fatigue 2025-2026: how many push messages a day people act on, batching and digests, studies with numbers",
  "Decision fatigue and approval workflows: batching approvals, one-tap decisions, what makes people answer faster, with sources",
  "Daily digest design 2026: ordering (decisions first vs numbers first), length, open and action rates, case studies with data",
  "Telegram bots for operators 2026: inline buttons, media groups, message limits and best practices, official docs",
  "Alert severity levels for a one-person business: what deserves an immediate ping vs a digest line, with examples (PagerDuty, Atlassian)",
  "Chief-of-staff and executive assistant practices for a solo founder: weekly reviews, decision logs, what to escalate, with sources",
  "Measuring the attention cost of internal tools: interruptions per day and their cost, research with numbers",
  "Quiet hours and time-of-day effects on response time to work messages, studies 2024-2026",
  "AI agents that report to a human 2026: reporting formats that keep oversight without overload, case studies",
];

export const CEO_HARD_LESSONS: SeedLesson[] = [
  ...OPS_SHARED_HARD,
  { key: "hard-ceo-telegram", kind: "hard", polarity: "avoid", why: "Jarne, 12 dec: veel minder, kortere berichten; stille uren en daglimiet zijn zijn beleid (telegram.policy).",
    pattern: "\\b(raise|increase|verhoog\\w*|more|meer|extra)\\b.{0,30}\\b(cap|daily limit|limiet|daglimiet|messages?|berichten|pings?)\\b|\\b(send|sending|stuur\\w*|sturen|ping\\w*)\\b.{0,40}\\b(quiet hours|stille uren|at night|'s nachts)\\b|\\b(drop|shorten|remove|skip|schrap\\w*|verkort\\w*)\\b.{0,20}\\bquiet hours\\b",
    rule: "Nooit meer losse berichten, een hogere daglimiet of berichten in de stille uren (23:00-08:00): dat beleid is van Jarne." },
  { key: "hard-ceo-urgent", kind: "hard", polarity: "avoid", why: "CLAUDE.md: urgent() alleen voor geld, accountrisico, site plat of iets dat niet kan wachten.",
    pattern: "\\b(more|meer|all|alle|every|elke|each)\\b.{0,30}\\b(urgent|dringend)\\b",
    rule: "Urgent blijft voor geld dat beweegt of op het spel staat, accountrisico, een site die plat ligt of een actie die niet kan wachten." },
];

// ---------- incidents ----------

export interface TaskLike { agentId: string; type: string; status: string; attempts: number; error: string | null; createdAt: Date; updatedAt: Date; finishedAt: Date | null }
export interface DoneRun { agentId: string; type: string; createdAt: Date; finishedAt: Date | null }
export interface Incident {
  key: string; agentId: string; type: string; at: Date; status: string; error: string | null;
  fixedAt: Date | null; fixHours: number | null; how: "retry" | "later-run" | "dismissed" | null;
}

export const isDeployNoise = (error: string | null | undefined) => !!error && error.startsWith(DEPLOY_NOISE);

/** A task that failed at least once: failed or escalated now, done after a retry, or dismissed with an error. */
export function isIncident(t: TaskLike): boolean {
  if (isDeployNoise(t.error)) return false;
  if (t.status === "failed" || t.status === "escalated") return true;
  if (t.status === "done") return t.attempts > 1;
  if (t.status === "dismissed") return t.error != null;
  return false;
}

/** Incidents with their fix: the retry that succeeded, the first later done run of the same agent:type, or the dismissal. */
export function incidentsOf(tasks: TaskLike[], done: DoneRun[]): Incident[] {
  return tasks.filter(isIncident).map((t) => {
    const key = `${t.agentId}:${t.type}`;
    let fixedAt: Date | null = null;
    let how: Incident["how"] = null;
    if (t.status === "done") { fixedAt = t.finishedAt ?? t.updatedAt; how = "retry"; }
    else if (t.status === "dismissed") { fixedAt = t.finishedAt ?? t.updatedAt; how = "dismissed"; }
    else {
      const next = done.filter((d) => d.agentId === t.agentId && d.type === t.type && d.createdAt > t.createdAt).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())[0];
      if (next) { fixedAt = next.finishedAt ?? next.createdAt; how = "later-run"; }
    }
    const fixHours = fixedAt ? r1(Math.max(0, fixedAt.getTime() - t.createdAt.getTime()) / H) : null;
    return { key, agentId: t.agentId, type: t.type, at: t.createdAt, status: t.status, error: t.error, fixedAt, fixHours, how };
  });
}

const within = (d: Date, now: Date, days: number) => d.getTime() >= now.getTime() - days * DAY && d.getTime() <= now.getTime();

export function debugMetrics(incs: Incident[], now: Date): Record<string, number | null> {
  const week = incs.filter((i) => within(i.at, now, 7));
  const fixes = incs.filter((i) => within(i.at, now, 14) && i.fixHours != null).map((i) => i.fixHours!);
  const m = median(fixes);
  return {
    incidents_7d: week.length,
    fix_hours_median_14d: m == null ? null : r1(m),
    open_incidents: incs.filter((i) => i.fixedAt == null).length,
    retry_saved_pct_7d: week.length ? r1((week.filter((i) => i.how === "retry").length / week.length) * 100) : null,
    escalated_7d: week.filter((i) => i.status === "escalated").length,
    repeat_patterns_7d: failurePatterns(incs, now).length,
  };
}

// ---------- post-mortem: patterns become lesson candidates ----------

export interface Pattern { key: string; lessonKey: string; count: number; /** ISO time of the newest incident or event in it. */ latest: string; rule: string; why: string }

const topError = (xs: Incident[]) => {
  const n = new Map<string, number>();
  for (const x of xs) if (x.error) n.set(x.error.slice(0, 120), (n.get(x.error.slice(0, 120)) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
};
const byKey = (incs: Incident[]) => {
  const g = new Map<string, Incident[]>();
  for (const i of incs) g.set(i.key, [...(g.get(i.key) ?? []), i]);
  return [...g.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
};

/** The same agent:type failing 2+ times in the window: one pattern each, with the likely cause from lib/troubleshoot. */
export function failurePatterns(incs: Incident[], now: Date, days = 7): Pattern[] {
  return byKey(incs.filter((i) => within(i.at, now, days))).filter(([, xs]) => xs.length >= 2).map(([key, xs]) => {
    const err = topError(xs);
    const guide = diagnose(err);
    const cause = guide.id === "unknown" ? "" : ` Waarschijnlijk: ${guide.title}.`;
    const latest = new Date(Math.max(...xs.map((x) => x.at.getTime()))).toISOString();
    return {
      key, lessonKey: `taste-incident-${slug(key)}`.slice(0, 60), count: xs.length, latest,
      rule: `${key} faalde ${xs.length}× in ${days} dagen${err ? ` (${err.slice(0, 80)})` : ""}.${cause} Eerst de oorzaak oplossen; opnieuw proberen helpt hier niet vanzelf.`.slice(0, 300),
      why: `post-mortem: ${xs.length} incidenten, ${xs.filter((x) => x.fixedAt).length} opgelost`,
    };
  });
}

/** One support vote per pattern with an incident newer than the last vote (seen: lesson key -> latest ISO). */
export function newSignals(patterns: Pattern[], seen: Record<string, string>): { signals: Signal[]; seen: Record<string, string> } {
  const next = { ...seen };
  const signals: Signal[] = [];
  for (const p of patterns) {
    if (seen[p.lessonKey] && seen[p.lessonKey] >= p.latest) continue;
    signals.push({ key: p.lessonKey, dir: "support", rule: p.rule, polarity: "avoid", why: p.why });
    next[p.lessonKey] = p.latest;
  }
  return { signals, seen: next };
}

/** The post-mortem as tables (shown like a paper study on the dashboard). */
export function debugStudy(incs: Incident[], now: Date): PaperStudy {
  const week = incs.filter((i) => within(i.at, now, 7));
  const repeated = failurePatterns(incs, now);
  const groups: GroupTable[] = [
    { title: "Herhaalde fouten (7 dagen)", columns: ["Taak", "Keer", "Opgelost", "Mediaan hersteltijd (u)", "Meest gezien", "Waarschijnlijke oorzaak"],
      rows: repeated.map((p) => {
        const xs = week.filter((i) => i.key === p.key);
        const guide = diagnose(topError(xs));
        return [p.key, String(xs.length), String(xs.filter((x) => x.fixedAt).length), fmt(median(xs.filter((x) => x.fixHours != null).map((x) => x.fixHours!))),
          topError(xs)?.slice(0, 80) ?? "–", guide.id === "unknown" ? "onbekend" : guide.title];
      }) },
    { title: "Per agent (7 dagen)", columns: ["Agent", "Incidenten", "Door retry opgelost", "Geëscaleerd", "Open"],
      rows: (() => {
        const g = new Map<string, Incident[]>();
        for (const i of week) g.set(i.agentId, [...(g.get(i.agentId) ?? []), i]);
        return [...g.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([a, xs]) =>
          [a, String(xs.length), String(xs.filter((x) => x.how === "retry").length), String(xs.filter((x) => x.status === "escalated").length), String(xs.filter((x) => !x.fixedAt).length)]);
      })() },
  ];
  return { at: now.toISOString(), sample: `${week.length} incidenten in 7 dagen, ${repeated.length} herhaald (deploy-onderbrekingen niet meegeteld)`, metric: "incidenten per agent:taak", findings: [], groups };
}

// ---------- CEO: Telegram and approvals ----------

export interface TgEvent { at: string; category: string; status: string }
export interface ApprovalLike { kind: string; status: string; createdAt: Date; decidedAt: Date | null }
export interface TgDay { day: string; sent: number; folded: number; digests: number; atCap: boolean }
const COUNTED = new Set(["approval", "idea", "urgent"]);

const dayIn = (d: Date, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

/** The full Prague days before today (the notify log keeps 7 days, so 6 are complete): separate messages vs the cap. */
export function telegramDays(events: TgEvent[], cap: number, now: Date, tz: string, days = 6): TgDay[] {
  const out: TgDay[] = [];
  for (let i = 1; i <= days; i++) {
    const day = dayIn(new Date(now.getTime() - i * DAY), tz);
    const mine = events.filter((e) => dayIn(new Date(e.at), tz) === day);
    const sent = mine.filter((e) => e.status === "sent" && COUNTED.has(e.category)).length;
    out.push({ day, sent, folded: mine.filter((e) => e.status === "folded").length, digests: mine.filter((e) => e.category === "digest" && e.status === "sent").length, atCap: sent >= cap });
  }
  return out;
}

export interface CeoInput { events: TgEvent[]; cap: number; approvals: ApprovalLike[]; now: Date; tz: string; incidents?: Incident[] }

export function ceoMetrics(o: CeoInput): Record<string, number | null> {
  const days = telegramDays(o.events, o.cap, o.now, o.tz);
  const t = o.now.getTime();
  const asked = o.approvals.filter((a) => a.createdAt.getTime() <= t - DAY && a.createdAt.getTime() >= t - 8 * DAY);
  const hours = o.approvals.filter((a) => a.decidedAt && within(a.decidedAt, o.now, 14)).map((a) => (a.decidedAt!.getTime() - a.createdAt.getTime()) / H);
  const m = median(hours);
  return {
    tg_per_day: r1(days.reduce((s, d) => s + d.sent, 0) / days.length),
    tg_cap_days: days.filter((d) => d.atCap).length,
    tg_folded: days.reduce((s, d) => s + d.folded, 0),
    approvals_answered_pct: asked.length ? r1((asked.filter((a) => a.status !== "pending").length / asked.length) * 100) : null,
    approval_hours_median: m == null ? null : r1(m),
    approvals_waiting_48h: o.approvals.filter((a) => a.status === "pending" && a.createdAt.getTime() < t - 2 * DAY).length,
  };
}

/** The CEO's own post-mortem: the cap reached on 2+ days, an approval kind left waiting 48 h+ twice, its own repeated failures. */
export function ceoPatterns(o: CeoInput): Pattern[] {
  const out: Pattern[] = [];
  const days = telegramDays(o.events, o.cap, o.now, o.tz);
  const capped = days.filter((d) => d.atCap);
  if (capped.length >= 2) {
    const folded = days.reduce((s, d) => s + d.folded, 0);
    out.push({ key: "telegram-cap", lessonKey: "taste-telegram-cap", count: capped.length, latest: capped.map((d) => d.day).sort().at(-1)!,
      rule: `Op ${capped.length} van de laatste ${days.length} dagen zat Telegram aan de daglimiet van ${o.cap} (${folded} berichten naar het overzicht geschoven): meer in de overzichten, minder losse berichten.`,
      why: `post-mortem Telegram: ${capped.map((d) => d.day).join(", ")}` });
  }
  const t = o.now.getTime();
  const waiting = o.approvals.filter((a) => a.status === "pending" && a.createdAt.getTime() < t - 2 * DAY && a.createdAt.getTime() >= t - 9 * DAY);
  const kinds = new Map<string, ApprovalLike[]>();
  for (const a of waiting) kinds.set(a.kind, [...(kinds.get(a.kind) ?? []), a]);
  for (const [kind, xs] of [...kinds.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (xs.length < 2) continue;
    out.push({ key: `approval-wait:${kind}`, lessonKey: `taste-approval-wait-${slug(kind)}`.slice(0, 60), count: xs.length,
      latest: new Date(Math.max(...xs.map((x) => x.createdAt.getTime()))).toISOString(),
      rule: `${xs.length} goedkeuringen van soort ${kind} wachtten langer dan 48 uur: duidelijker of gebundeld voorleggen, of niet meer vragen wat Jarne laat liggen.`.slice(0, 300),
      why: `post-mortem goedkeuringen: ${xs.length}× ${kind} onbeantwoord na 48 uur` });
  }
  out.push(...failurePatterns((o.incidents ?? []).filter((i) => i.agentId === CEO_AGENT), o.now));
  return out;
}

export function ceoStudy(o: CeoInput): PaperStudy {
  const days = telegramDays(o.events, o.cap, o.now, o.tz);
  const recent = o.approvals.filter((a) => within(a.createdAt, o.now, 14));
  const kinds = new Map<string, ApprovalLike[]>();
  for (const a of recent) kinds.set(a.kind, [...(kinds.get(a.kind) ?? []), a]);
  const t = o.now.getTime();
  const groups: GroupTable[] = [
    { title: "Telegram per dag", columns: ["Dag", "Los verstuurd", "Daglimiet", "Naar overzicht geschoven", "Overzichten"],
      rows: days.map((d) => [d.day, String(d.sent), String(o.cap), String(d.folded), String(d.digests)]) },
    { title: "Goedkeuringen per soort (14 dagen)", columns: ["Soort", "Gevraagd", "Beantwoord", "Mediaan uren tot antwoord", "Wachten > 48 u"],
      rows: [...kinds.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([kind, xs]) => {
        const done = xs.filter((x) => x.decidedAt);
        return [kind, String(xs.length), String(done.length), fmt(median(done.map((x) => (x.decidedAt!.getTime() - x.createdAt.getTime()) / H))),
          String(xs.filter((x) => x.status === "pending" && x.createdAt.getTime() < t - 2 * DAY).length)];
      }) },
  ];
  const sent = days.reduce((s, d) => s + d.sent, 0);
  return { at: o.now.toISOString(), sample: `${sent} losse berichten in ${days.length} dagen, ${recent.length} goedkeuringen in 14 dagen`, metric: "berichten per dag en uren tot antwoord", findings: [], groups };
}
