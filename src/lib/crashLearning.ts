// Crash Explainer on the shared learning loop (Every agent learns, Jarne 15 Dec; docs/learning-agents/ROLLOUT.md step 3).
// Pure parts: KPIs from our own sent e-mails (CrashEmail), what came back (CrashSendEvent: reply, bounces, opt-out,
// complaint) and orders (CrashOrder, matched by the firm's e-mail domain); the paper study by subject line, firm type and
// send hour; segment tables per country, state, firm type and sending domain, and their lessons; the hard rules. It
// proposes; it never sends, never changes the volume, the warm-up, the country table or any setting.
import type { Signal } from "./ideaLab.js";
import type { KpiDef, SeedLesson } from "./learningLoop.js";
import { type GroupTable, PAPER_PREFIX, type PaperStudy, type SplitDef, runSplits } from "./paperStudy.js";

export const CRASH_ABOUT =
  "Crash Explainer: illustrative 2D/3D crash animations for English-speaking personal-injury law firms (US first; UK, Ireland, Canada only where our " +
  "country table allows), USD 390 per video within 72 hours, packs of 3 and 5 cheaper; always labeled 'Illustrative animation' and built only from the " +
  "firm's facts. Found through short cold e-mails to role addresses the firms publish (info@, intake@), sent in a warm-up from 10 to 150 a day over 3 " +
  "mailboxes on 2 domains, with automatic pauses on bounces and complaints. Solo founder; the AI drafts, Jarne approves the rules.";

export const CRASH_KPIS: KpiDef[] = [
  { key: "sent_7d", label: "Verstuurd (7 dagen)", better: "up" },
  { key: "reply_pct_14d", label: "Antwoorden (% van verstuurd, 14 dagen)", unit: "%", better: "up" },
  { key: "bounce_pct_14d", label: "Bounces (% van verstuurd, 14 dagen)", unit: "%", better: "down" },
  { key: "unsub_pct_14d", label: "Afmeldingen (% van verstuurd, 14 dagen)", unit: "%", better: "down" },
  { key: "complaint_pct_14d", label: "Spamklachten (% van verstuurd, 14 dagen)", unit: "%", better: "down" },
  { key: "orders_30d", label: "Bestellingen (30 dagen)", better: "up" },
  { key: "orders_per_100_30d", label: "Bestellingen per 100 mails (30 dagen, zelfde kantoordomein)", better: "up" },
];

export const CRASH_LENSES = [
  "How US personal-injury law firms buy demonstrative evidence and accident animations in 2025-2026: who decides, budgets, typical prices, with sources",
  "Prices of accident reconstruction and crash animation services for law firms 2026 (forensic animation studios, freelancers): price lists with sources",
  "Cold e-mail benchmarks 2025-2026 for B2B services to law firms: reply rates, positive reply rates, bounce rates, with sources",
  "B2B cold e-mail subject line studies 2025-2026: length, question vs statement, personalisation (firm name, city), effect on replies, with numbers",
  "Gmail, Yahoo and Microsoft bulk sender rules 2026 (SPF, DKIM, DMARC, one-click unsubscribe, complaint rate under 0.3%): exact thresholds from the official pages",
  "Best days and hours to send B2B cold e-mails in the US 2026: studies by recipient time zone and industry (legal), with numbers",
  "US states with the most personal-injury lawsuits and firms 2025-2026 (Texas, Florida, California, New York, Georgia...): counts and case volumes with sources",
  "Law firm size and buying: solo practitioners vs mid-size personal-injury firms 2026, who handles intake e-mail, how vendors reach them, with sources",
  "Rules for B2B cold e-mail in the UK (PECR, corporate subscribers), Ireland and Canada (CASL) 2026: what is allowed to a firm's published address, official sources",
  "Demo videos in cold e-mail 2026: links vs attachments vs thumbnails, effect on deliverability and replies, with numbers",
];

/** On top of the loop's own (no spending, no posting, sources). Hard rules come from code; the retro can never loosen one. */
export const CRASH_HARD_LESSONS: SeedLesson[] = [
  { key: "hard-crash-volume", kind: "hard", polarity: "avoid", why: "Jarne 15 dec: geen verandering in volume zonder Jarne; opwarmen beschermt de domeinen.",
    pattern: "\\b(increase|raise|double|triple|boost|verhoog\\w*|verdubbel\\w*)\\b.{0,40}\\b(volume|e-?mails? (per|a) day|sends? (per|a) day|daily (cap|limit)|cap|mails per dag)\\b|\\bskip(ping)? (the )?warm-?up\\b|\\bwarm-?up faster\\b|\\bfaster warm-?up\\b|\\bopwarmen overslaan\\b",
    rule: "Nooit zelf het volume, de opwarmcurve of de daglimieten veranderen: dat beslist Jarne." },
  { key: "hard-crash-countries", kind: "hard", polarity: "avoid", why: "De landentabel (lib/crashCountries.ts) is de harde regel.",
    pattern: "\\b(new countr(y|ies)|other countries|outside the country table|nieuwe landen|ander land|buiten de landentabel)\\b",
    rule: "Alleen landen die de landentabel toelaat; een nieuw land is nooit een test, altijd eerst Jarne." },
  { key: "hard-crash-honest", kind: "hard", polarity: "avoid", why: "CAN-SPAM, de compliance-check in lib/crashExplainer.ts en eerlijkheid.",
    pattern: "(\\bre:|\\bfwd?:|\\bfake (reply|thread)\\b|\\blook like a reply\\b|\\burgent\\b|\\bact now\\b|\\bfinal notice\\b|\\bguarantee\\w*|\\bdeceptive\\b|\\bmisleading\\b|\\bverdicts?\\b|\\bsettlements?\\b)",
    rule: "Onderwerp en tekst eerlijk: geen Re:/Fwd:, geen druk, geen garanties of beloofde uitslagen; de compliance-check blijft gelden." },
  { key: "hard-crash-no-send", kind: "hard", polarity: "prefer", pattern: null, why: "Jarne 15 dec: het leren stelt voor, Jarne beslist.",
    rule: "Leren verstuurt nooit zelf en verandert geen instellingen of concepten; een goedgekeurde test voert Jarne (of de concept-prompt na zijn akkoord) uit." },
  { key: "hard-crash-deliverability", kind: "hard", polarity: "prefer", pattern: null, why: "Bounces en klachten kosten de domeinen.",
    rule: "Lage bounces en klachten gaan altijd voor meer antwoorden; de automatische pauzes blijven hard." },
];

// ---------- rows ----------

export interface CrashEmailIn {
  id: string; subject: string; sentAt: Date | string | null; mailbox: string | null;
  /** 21 Dec: which version of the first e-mail (A/B, lib/crashMail.ts); a follow-up takes its first e-mail's. */
  variant?: string | null; followsId?: string | null;
  lead: { firmName: string; email: string; city: string | null; state: string | null; country: string; timeZone: string | null };
}
export interface CrashEventIn { emailId: string | null; kind: string }
export interface CrashOrderIn { email: string; createdAt: Date | string; status: string }
export interface CrashRow {
  id: string; subject: string; sentAt: Date; mailboxDomain: string; firmName: string; firmType: "solo" | "group" | "other";
  city: string | null; state: string | null; country: string; sendHour: number;
  replied: boolean; bounced: boolean; hardBounced: boolean; unsub: boolean; complaint: boolean; ordered: boolean;
  variant: string | null;
}

export function firmType(name: string): "solo" | "group" | "other" {
  const n = name.toLowerCase();
  const many = /&|\band\b|\bgroup\b|\bpartners?\b|\bassociates\b|\bllp\b|\bfirm\b/.test(n);
  if (/\b(law offices? of|attorney at law|esq\.?)\b/.test(n) && !/&|\band\b/.test(n)) return "solo";
  return many ? "group" : "other";
}

export const US_STATES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia",
  HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey",
  NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina",
  SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", DC: "Washington DC",
};
const STOP = new Set(["the", "law", "laws", "office", "offices", "of", "group", "firm", "pllc", "llp", "llc", "pc", "pa", "and", "attorney", "attorneys", "at", "injury", "personal", "legal", "lawyers", "lawyer", "associates", "partners", "esq"]);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const has = (text: string, word: string) => new RegExp(`(^|[^a-z0-9])${esc(word.toLowerCase())}($|[^a-z0-9])`).test(text.toLowerCase());
export const SUBJECT_SHORT = 40;

export function subjectFeatures(subject: string, lead: { firmName: string; city: string | null; state: string | null }) {
  const s = subject.trim();
  const token = lead.firmName.toLowerCase().split(/[^a-z0-9]+/).find((w) => w.length >= 3 && !STOP.has(w));
  const st = (lead.state ?? "").toUpperCase();
  const place = Boolean((lead.city && has(s, lead.city)) || (US_STATES[st] && has(s, US_STATES[st])) || (st.length === 2 && new RegExp(`\\b${st}\\b`).test(s)));
  return { question: /\?\s*$/.test(s), firm: Boolean(token && has(s, token)), place, short: s.length <= SUBJECT_SHORT, video: /\b(video|animation|animated|animations)\b/i.test(s) };
}

const FREE_MAIL = /^(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|aol|icloud|me|mac|proton|protonmail|gmx|mail|comcast|verizon|att|sbcglobal)\./i;
const domainOf = (email: string) => email.split("@")[1]?.toLowerCase().trim() ?? "";
const hourIn = (d: Date, tz: string) => {
  try { return Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(d)); } catch { return d.getUTCHours(); }
};

/** One row per sent e-mail with what came back; an order counts when it came from the same (non free-mail) domain after the send. */
export function crashRows(emails: CrashEmailIn[], events: CrashEventIn[], orders: CrashOrderIn[]): CrashRow[] {
  const ev = new Map<string, Set<string>>();
  for (const e of events) if (e.emailId) (ev.get(e.emailId) ?? ev.set(e.emailId, new Set()).get(e.emailId)!).add(e.kind);
  const variantOf = new Map(emails.map((e) => [e.id, e.variant ?? null]));
  const live = orders.filter((o) => o.status !== "cancelled").map((o) => ({ domain: domainOf(o.email), at: new Date(o.createdAt).getTime() }));
  return emails.filter((e) => e.sentAt).map((e) => {
    const k = ev.get(e.id) ?? new Set<string>();
    const sentAt = new Date(e.sentAt!);
    const dom = domainOf(e.lead.email);
    return {
      id: e.id, subject: e.subject, sentAt, mailboxDomain: domainOf(e.mailbox ?? "") || "?", firmName: e.lead.firmName, firmType: firmType(e.lead.firmName),
      city: e.lead.city, state: e.lead.state, country: e.lead.country, sendHour: hourIn(sentAt, e.lead.timeZone ?? "America/New_York"),
      replied: k.has("reply"), bounced: k.has("hard_bounce") || k.has("soft_bounce"), hardBounced: k.has("hard_bounce"), unsub: k.has("unsubscribe"), complaint: k.has("complaint"),
      ordered: Boolean(dom && !FREE_MAIL.test(dom) && live.some((o) => o.domain === dom && o.at >= sentAt.getTime())),
      variant: e.variant ?? (e.followsId ? variantOf.get(e.followsId) ?? null : null),
    };
  });
}

const DAY = 86_400_000;
const within = (rows: CrashRow[], now: Date, days: number) => rows.filter((r) => now.getTime() - r.sentAt.getTime() <= days * DAY && r.sentAt.getTime() <= now.getTime());
const pct = (rows: CrashRow[], f: (r: CrashRow) => boolean) => (rows.length ? Math.round((rows.filter(f).length / rows.length) * 1000) / 10 : null);

/** Today's KPI values (rates null without e-mails in the window). */
export function crashMetrics(rows: CrashRow[], orders: CrashOrderIn[], now: Date): Record<string, number | null> {
  const w14 = within(rows, now, 14), w30 = within(rows, now, 30);
  return {
    sent_7d: within(rows, now, 7).length,
    reply_pct_14d: pct(w14, (r) => r.replied),
    bounce_pct_14d: pct(w14, (r) => r.bounced),
    unsub_pct_14d: pct(w14, (r) => r.unsub),
    complaint_pct_14d: pct(w14, (r) => r.complaint),
    orders_30d: orders.filter((o) => o.status !== "cancelled" && now.getTime() - new Date(o.createdAt).getTime() <= 30 * DAY).length,
    orders_per_100_30d: w30.length ? Math.round((w30.filter((r) => r.ordered).length / w30.length) * 1000) / 10 : null,
  };
}

// ---------- the paper study ----------

/** E-mails old enough that replies and bounces had time to come in (3 days), at most 120 days. */
export const studyRows = (rows: CrashRow[], now: Date) => rows.filter((r) => { const age = now.getTime() - r.sentAt.getTime(); return age >= 3 * DAY && age <= 120 * DAY; });

/** At least 20 e-mails per side, 50% more replies, and at least 2 replies on the winning side. */
export const CRASH_STUDY = { agg: "mean" as const, minN: 20, minLiftPct: 50, minEvents: 2 };

const f = (r: CrashRow) => subjectFeatures(r.subject, r);
export const CRASH_SPLITS: SplitDef<CrashRow>[] = [
  { key: "subject-question", question: "Onderwerp als vraag?", a: "vraag", b: "geen vraag", side: (r) => (f(r).question ? "a" : "b"),
    ruleA: "Onderwerpen als vraag krijgen meer antwoorden (papierstudie op onze eigen mails).", ruleB: "Onderwerpen als stelling krijgen meer antwoorden dan vragen (papierstudie op onze eigen mails)." },
  { key: "subject-firm", question: "Naam van het kantoor in het onderwerp?", a: "met naam", b: "zonder naam", side: (r) => (f(r).firm ? "a" : "b"),
    ruleA: "De naam van het kantoor in het onderwerp geeft meer antwoorden.", ruleB: "Onderwerpen zonder kantoornaam geven meer antwoorden." },
  { key: "subject-place", question: "Stad of staat in het onderwerp?", a: "met plaats", b: "zonder plaats", side: (r) => (f(r).place ? "a" : "b"),
    ruleA: "Stad of staat in het onderwerp geeft meer antwoorden.", ruleB: "Onderwerpen zonder stad of staat geven meer antwoorden." },
  { key: "subject-short", question: `Kort onderwerp (≤${SUBJECT_SHORT} tekens)?`, a: "kort", b: "lang", side: (r) => (f(r).short ? "a" : "b"),
    ruleA: `Korte onderwerpen (≤${SUBJECT_SHORT} tekens) geven meer antwoorden.`, ruleB: `Langere onderwerpen (>${SUBJECT_SHORT} tekens) geven meer antwoorden.` },
  { key: "subject-video", question: "Video/animatie in het onderwerp?", a: "noemt video", b: "noemt geen video", side: (r) => (f(r).video ? "a" : "b"),
    ruleA: "Video of animatie noemen in het onderwerp geeft meer antwoorden.", ruleB: "Onderwerpen die geen video noemen geven meer antwoorden." },
  // 21 Dec (Jarne: "zo aantrekkelijk mogelijk voor de advocaten"): version 2 of the first e-mail against version 1, on
  // the same weeks and the same lead search; mails from before the A/B (no version) stay out.
  { key: "draft-variant", question: "Nieuwe e-mail (v2) of de vorige (v1)?", a: "v2", b: "v1", side: (r) => (r.variant === "v2" ? "a" : r.variant === "v1" ? "b" : null),
    ruleA: "De nieuwe e-mail (v2: hun moment bij de adjuster, de demo die bij hun zaken past, korter) krijgt meer antwoorden: alleen nog v2 schrijven.",
    ruleB: "De vorige e-mail (v1) krijgt meer antwoorden dan v2: v2 stoppen." },
  // 29 Dec: the new first mail (lib/crashNewMail.ts), the same words with and without the demo still.
  { key: "mail-still", question: "Nieuwe e-mail met beeld (v4) of zonder (v4p)?", a: "met beeld", b: "zonder beeld", side: (r) => (r.variant === "v4" ? "a" : r.variant === "v4p" ? "b" : null),
    ruleA: "Een still uit onze demo in de eerste mail geeft meer antwoorden dan dezelfde tekst zonder beeld.", ruleB: "De eerste mail zonder beeld geeft meer antwoorden dan met de still: de still eruit." },
  { key: "firm-solo", question: "Eenmanskantoor of groter kantoor?", a: "eenmanskantoor", b: "groter kantoor", side: (r) => (r.firmType === "solo" ? "a" : r.firmType === "group" ? "b" : null),
    ruleA: "Eenmanskantoren antwoorden vaker dan grotere kantoren.", ruleB: "Grotere kantoren (groep, partners) antwoorden vaker dan eenmanskantoren." },
  { key: "morning", question: "Verstuurd vóór 12:00 bij de ontvanger?", a: "ochtend", b: "middag", side: (r) => (r.sendHour < 12 ? "a" : "b"),
    ruleA: "Mails die 's ochtends (lokale tijd) aankomen krijgen meer antwoorden.", ruleB: "Mails die 's middags (lokale tijd) aankomen krijgen meer antwoorden." },
];

const DIMS: { key: string; title: string; of: (r: CrashRow) => string; max: number }[] = [
  { key: "country", title: "Per land", of: (r) => r.country || "?", max: 10 },
  { key: "state", title: "Per staat", of: (r) => (r.state || "?").toUpperCase(), max: 15 },
  { key: "firm", title: "Per soort kantoor", of: (r) => r.firmType, max: 3 },
  { key: "domain", title: "Per verzenddomein", of: (r) => r.mailboxDomain, max: 6 },
];
const pctText = (n: number, d: number) => `${d ? Math.round((n / d) * 1000) / 10 : 0}%`;

function groupBy(rows: CrashRow[], of: (r: CrashRow) => string) {
  const m = new Map<string, CrashRow[]>();
  for (const r of rows) (m.get(of(r)) ?? m.set(of(r), []).get(of(r))!).push(r);
  return [...m.entries()].sort((a, b) => b[1].length - a[1].length || String(a[0]).localeCompare(String(b[0])));
}

export function crashStudy(rows: CrashRow[], now: Date): PaperStudy {
  const rs = studyRows(rows, now);
  const groups: GroupTable[] = DIMS.map((d) => ({
    title: d.title, columns: ["Groep", "Verstuurd", "Antwoord", "Bounce", "Afgemeld", "Klachten", "Bestellingen"],
    rows: groupBy(rs, d.of).slice(0, d.max).map(([g, xs]) => [g, String(xs.length), pctText(xs.filter((x) => x.replied).length, xs.length),
      pctText(xs.filter((x) => x.bounced).length, xs.length), pctText(xs.filter((x) => x.unsub).length, xs.length), String(xs.filter((x) => x.complaint).length), String(xs.filter((x) => x.ordered).length)]),
  }));
  return { at: now.toISOString(), sample: `${rs.length} verstuurde mails van 3 tot 120 dagen oud`, metric: "antwoorden (% van verstuurd)", findings: runSplits(rs, CRASH_SPLITS, (r) => (r.replied ? 1 : 0), CRASH_STUDY), groups };
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "x";

/**
 * Lessons per segment (country, state, firm type, sending domain): a group with 20+ e-mails that replies 1.5x the rest
 * (2+ replies) is supported, one that replies 1.5x less is contradicted; a group that bounces 2x the rest (3+ bounces)
 * gets an "avoid" lesson. Same 3-day rule as the study.
 */
export function crashGroupSignals(rows: CrashRow[], now: Date, why: string): Signal[] {
  const rs = studyRows(rows, now);
  const out: Signal[] = [];
  const rate = (xs: CrashRow[], k: (r: CrashRow) => boolean) => (xs.length ? xs.filter(k).length / xs.length : 0);
  for (const d of DIMS) {
    for (const [g, xs] of groupBy(rs, d.of)) {
      const rest = rs.filter((r) => d.of(r) !== g);
      if (xs.length < CRASH_STUDY.minN || rest.length < CRASH_STUDY.minN || g === "?") continue;
      const rg = rate(xs, (r) => r.replied), rr = rate(rest, (r) => r.replied);
      const key = `${PAPER_PREFIX}reply-${d.key}-${slug(g)}`;
      const label = d.key === "domain" ? `Mails vanaf ${g}` : d.key === "firm" ? `Kantoren van het type ${g}` : `Kantoren in ${g}`;
      const reason = `papierstudie ${why}: ${pctText(rg * xs.length, xs.length)} antwoord tegen ${pctText(rr * rest.length, rest.length)} bij de rest (${xs.length} tegen ${rest.length} mails)`;
      if (xs.filter((r) => r.replied).length >= 2 && rg >= rr * 1.5) out.push({ key, dir: "support", polarity: "prefer", rule: `${label} antwoorden vaker; daar eerst leads zoeken.`, why: reason });
      else if (rest.filter((r) => r.replied).length >= 2 && rg <= rr / 1.5) out.push({ key, dir: "against", why: reason });
      const bg = rate(xs, (r) => r.bounced), br = rate(rest, (r) => r.bounced);
      if (xs.filter((r) => r.bounced).length >= 3 && bg >= Math.max(br * 2, 0.02)) {
        out.push({ key: `${PAPER_PREFIX}bounce-${d.key}-${slug(g)}`, dir: "support", polarity: "avoid", rule: `${label} bouncen vaak (${pctText(bg * xs.length, xs.length)} tegen ${pctText(br * rest.length, rest.length)}): adressen daar eerst extra controleren.`,
          why: `papierstudie ${why}: bounces ${xs.filter((r) => r.bounced).length} van ${xs.length}` });
      }
    }
  }
  return out;
}
