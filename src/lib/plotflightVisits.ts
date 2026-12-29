// PlotFlight visit counter (29 Dec): the Google ads cost EUR 8 a day and the site showed nothing between the click and an
// order. Five steps are counted per day and per ad label. Counts only: no cookie, no visitor id, no IP or browser kept.
import { type OrderSource, orderSource } from "./plotflight.js";

export const VISITS_KEY = "plotflight.visits";
export const VISIT_STEPS = ["visit", "stay_10s", "play", "order_open", "form_start"] as const;
export type VisitStep = (typeof VISIT_STEPS)[number];
export type Steps = Record<VisitStep, number>;
export interface Visit { step: VisitStep; source?: OrderSource }
interface Row { source?: OrderSource; steps: Partial<Steps> }
export interface VisitLog { since: string; days: Record<string, Record<string, Row>> }

const KEEP_DAYS = 90, MAX_SOURCES = 100;
const NOT_A_PERSON = /bot\b|bots\b|crawl|spider|slurp|preview|externalhit|headless|playwright|puppeteer|lighthouse|curl|wget|python|node|axios|okhttp|go-http|java\/|monitor/i;

/** The beacon as sent; null for an unknown step or a sender that is no person's browser. */
export function readVisit(raw: unknown, userAgent: string | undefined): Visit | null {
  if (!raw || typeof raw !== "object" || !userAgent || !/^Mozilla\//.test(userAgent) || NOT_A_PERSON.test(userAgent)) return null;
  const step = (raw as { step?: unknown }).step;
  if (!VISIT_STEPS.includes(step as VisitStep)) return null;
  const source = orderSource((raw as { source?: unknown }).source);
  return { step: step as VisitStep, ...(source ? { source } : {}) };
}

const isAd = (s?: OrderSource) => /^(cpc|ppc|paid)/i.test(s?.utm_medium ?? "");
const zero = (): Steps => ({ visit: 0, stay_10s: 0, play: 0, order_open: 0, form_start: 0 });

export function addVisit(log: VisitLog | null, v: Visit, now: Date): VisitLog {
  const day = now.toISOString().slice(0, 10), oldest = new Date(now.getTime() - KEEP_DAYS * 86_400_000).toISOString().slice(0, 10);
  const days = Object.fromEntries(Object.entries(log?.days ?? {}).filter(([d]) => d >= oldest));
  const rows = { ...(days[day] ?? {}) };
  let key = JSON.stringify(v.source ?? {}), source = v.source;
  if (!rows[key] && Object.keys(rows).length >= MAX_SOURCES) {
    source = isAd(v.source) ? { utm_medium: "cpc", utm_term: "overig" } : undefined;
    key = source ? "overig-ads" : "overig";
  }
  const row = rows[key] ?? { ...(source ? { source } : {}), steps: {} };
  rows[key] = { ...row, steps: { ...row.steps, [v.step]: (row.steps[v.step] ?? 0) + 1 } };
  return { since: log?.since ?? now.toISOString(), days: { ...days, [day]: rows } };
}

export function visitSummary(log: VisitLog | null) {
  const ads = zero(), other = zero(), words = new Map<string, Steps>(), links = new Map<string, Steps>();
  for (const rows of Object.values(log?.days ?? {})) for (const r of Object.values(rows)) {
    const into = [isAd(r.source) ? ads : other];
    if (isAd(r.source)) {
      const k = r.source?.utm_term ?? "zonder zoekwoord";
      if (!words.has(k)) words.set(k, zero());
      into.push(words.get(k)!);
    } else if (r.source) {
      // our own mails and profiles (29 Dec): per kind of link, never per person
      const k = [r.source.utm_source, r.source.utm_campaign].filter(Boolean).join(" · ");
      if (k && !links.has(k)) links.set(k, zero());
      if (k) into.push(links.get(k)!);
    }
    for (const t of into) for (const s of VISIT_STEPS) t[s] += r.steps[s] ?? 0;
  }
  const byKeyword = [...words].map(([keyword, steps]) => ({ keyword, steps })).sort((a, b) => b.steps.visit - a.steps.visit);
  const byLink = [...links].map(([link, steps]) => ({ link, steps })).sort((a, b) => b.steps.visit - a.steps.visit);
  return { since: log?.since ?? null, ads, other, byKeyword, byLink };
}
