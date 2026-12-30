// Visitor to euro (Jarne, 29 Dec: "ik wil dat de bestaande agents, bots, SEO en kanalen op één doel aansluiten: bezoeker
// naar euro"). One chain per active business: where people come from, where they land, the next step and where the euro
// is, with real numbers of the last 7 days, the first step that stands at 0 (the break) and what fixes it. The same
// chain is the shared scoreboard: every agent owns one step of its business's chain and answers "stap dichter bij de
// eerste euro: ja of nee, en welke". Pure; src/moneyChain.ts reads the numbers.

export interface ChainStep { key: string; label: string; /** null = not measured */ value: number | null }
export interface ChainInput {
  businessId: string; name: string;
  source: string; landing: string; next: string; euro: string;
  steps: ChainStep[];
  /** Numbers beside the chain that an agent owns (visits per channel, trips, mails); never the break itself. */
  feeds?: ChainStep[];
  /** What opens the break, per step key ("*" = any step). */
  fix: Record<string, string>;
  /** Set for a business that earns nothing by design (paper money). */
  noEuro?: string;
}
export interface Chain extends ChainInput { breakAt: string | null; breakLine: string; fixLine: string; leakLine: string | null }
export interface Closer { closer: boolean; what: string }
export interface AgentLine { agentId: string; name: string; businessId: string | null; step: string; closer: boolean; what: string }
/** Day (YYYY-MM-DD) -> "business:step" -> value. */
export type ChainHistory = Record<string, Record<string, number>>;

export const HISTORY_KEY = "moneychain.history";
const n = (v: number) => v.toLocaleString("nl-BE");

export function buildChain(i: ChainInput): Chain {
  if (i.noEuro) return { ...i, breakAt: null, breakLine: i.noEuro, fixLine: "", leakLine: null };
  const at = i.steps.findIndex((s) => s.value === 0 || s.value === null);
  const hit = at >= 0 ? i.steps[at] : null;
  const before = at > 0 ? i.steps[at - 1] : null;
  const breakLine = !hit ? "Geen breuk: er komt geld binnen."
    : hit.value === null ? `Niet gemeten bij "${hit.label}"${before ? ` (daarvoor: ${n(before.value ?? 0)} ${before.label})` : ""}`
    : `Breekt bij "${hit.label}": 0${before ? `, na ${n(before.value ?? 0)} ${before.label}` : ""}`;
  // The biggest loss before the break: the pair of steps where the smallest share goes on.
  let leak: { from: ChainStep; to: ChainStep; pct: number } | null = null;
  for (let k = 1; k < (at < 0 ? i.steps.length : at); k++) {
    const a = i.steps[k - 1], b = i.steps[k];
    if (!a.value || b.value == null || b.value > a.value) continue;
    const pct = (b.value / a.value) * 100;
    if (!leak || pct < leak.pct) leak = { from: a, to: b, pct };
  }
  return { ...i, breakAt: hit?.key ?? null, breakLine, fixLine: hit ? i.fix[hit.key] ?? i.fix["*"] ?? "" : "",
    leakLine: leak && leak.pct < 50 ? `Grootste verlies ervoor: van ${n(leak.from.value!)} ${leak.from.label} naar ${n(leak.to.value!)} ${leak.to.label} (${Math.round(leak.pct * 10) / 10}%)` : null };
}

export const valuesOf = (chains: Pick<ChainInput, "businessId" | "steps" | "feeds">[]): Record<string, number> =>
  Object.fromEntries(chains.flatMap((c) => [...c.steps, ...(c.feeds ?? [])].filter((s) => s.value !== null).map((s) => [`${c.businessId}:${s.key}`, s.value as number])));

/** Today's values added, at most 40 days kept. */
export function remember(h: ChainHistory | null | undefined, day: string, values: Record<string, number>): ChainHistory {
  const all: ChainHistory = { ...(h ?? {}), [day]: values };
  return Object.fromEntries(Object.entries(all).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-40));
}

/** The day to compare with: the newest one at least 7 days old, else the oldest before today (the first week). */
export function compareDay(h: ChainHistory | null | undefined, today: string): string | null {
  const days = Object.keys(h ?? {}).filter((d) => d < today).sort();
  const week = new Date(Date.parse(`${today}T00:00:00Z`) - 7 * 86_400_000).toISOString().slice(0, 10);
  return days.filter((d) => d <= week).at(-1) ?? days[0] ?? null;
}

const MIN_LIFT = 0.2;
/** A step counts as closer when it opened (0 -> something) or grew by at least 20%. */
function moved(c: Chain, s: ChainStep, prev: Record<string, number>): string | null {
  const was = prev[`${c.businessId}:${s.key}`];
  if (s.value === null || was === undefined || s.value <= was) return null;
  if (was === 0) return `${s.label}: van 0 naar ${n(s.value)}`;
  return s.value >= was * (1 + MIN_LIFT) ? `${s.label}: van ${n(was)} naar ${n(s.value)}` : null;
}

/** Is this step of the chain (or, without a key, any step; the one nearest the euro counts) closer to the first euro? */
export function closerOf(c: Chain, h: ChainHistory | null | undefined, today: string, stepKey?: string): Closer {
  if (c.noEuro) return { closer: false, what: c.noEuro };
  const day = compareDay(h, today);
  const steps = stepKey ? [...c.steps, ...(c.feeds ?? [])].filter((s) => s.key === stepKey) : c.steps;
  const now = steps.map((s) => `${s.label}: ${s.value === null ? "niet gemeten" : n(s.value)}`).at(-1) ?? "";
  if (!day) return { closer: false, what: `eerste meting vandaag${stepKey ? ` (${now})` : ""}; ${c.breakLine.charAt(0).toLowerCase()}${c.breakLine.slice(1)}` };
  for (const s of [...steps].reverse()) {
    const m = moved(c, s, h![day]);
    if (m) return { closer: true, what: `${m} (sinds ${day})` };
  }
  return { closer: false, what: stepKey ? `${now}, niet hoger dan op ${day}` : `${c.breakLine} (niets hoger dan op ${day})` };
}

/** The step an agent owns in its business's chain; without an entry it answers for the whole chain. */
export const AGENT_STEP: Record<string, string> = {
  "yt-roamgem": "youtube", "mkt-roadgem": "search", "roamgem-growth": "trips", routify: "offer",
  "crash-explainer": "replies", "mkt-crash-explainer": "orders", "mkt-plotflight": "visits", plotflight: "orders",
  "mkt-apify-store": "users", datawinkel: "users", "yt-whatif": "views", "yt-sticks": "views", clipping: "views",
};

export function agentLines(chains: Chain[], agents: { id: string; name: string; businessId: string | null }[], h: ChainHistory | null | undefined, today: string): AgentLine[] {
  return agents.flatMap((a): AgentLine[] => {
    const c = chains.find((x) => x.businessId === a.businessId);
    if (!c) return [];
    const own = [...c.steps, ...(c.feeds ?? [])].find((s) => s.key === AGENT_STEP[a.id]);
    const key = own?.key;
    return [{ agentId: a.id, name: a.name, businessId: a.businessId, step: own?.label ?? "hele keten", ...closerOf(c, h, today, key) }];
  }).sort((a, b) => Number(b.closer) - Number(a.closer));
}

/** The first line of the briefing and the CEO's context. */
export function headline(chains: Chain[], h: ChainHistory | null | undefined, today: string): string {
  const real = chains.filter((c) => !c.noEuro);
  const earning = real.filter((c) => c.breakAt === null).length;
  const yes = real.filter((c) => closerOf(c, h, today).closer);
  return `${earning} van ${real.length} bedrijven verdient; ${yes.length ? `dichter bij de eerste euro: ${yes.map((c) => c.name).join(", ")}` : compareDay(h, today) ? "geen enkel bedrijf kwam dichter bij de eerste euro" : "vanaf vandaag gemeten, vergelijken kan vanaf morgen"}.`;
}

export const chainLine = (c: Chain, h: ChainHistory | null | undefined, today: string): string => {
  const x = closerOf(c, h, today);
  return `${c.name}: dichter bij de eerste euro: ${x.closer ? "ja" : "nee"}, ${x.what}${c.fixLine ? `. Nu: ${c.fixLine}` : ""}`;
};

/** One business gets the whole team every 6 hours, in turn (Jarne, 29 Dec: "één groot spinnenweb ... bedrijf per bedrijf beter"). */
export const CALL_HOURS = 6;
export interface ChainCall { key: string; businessId: string; from: string; to: string[]; topic: string; text: string }

/**
 * The call a business's chain sends through the web: the agent that owns the broken step asks colleagues of its own and
 * of other businesses what they can do for exactly that step. Money and ops agents are left alone. Pure, no model.
 */
export function chainCall(chains: Chain[], members: { id: string; businessId: string | null; roles: string[] }[], now: Date): ChainCall | null {
  const open = chains.filter((c) => !c.noEuro && c.breakAt).sort((a, b) => a.businessId.localeCompare(b.businessId));
  if (!open.length) return null;
  const slot = Math.floor(now.getTime() / (CALL_HOURS * 3600_000));
  const c = open[slot % open.length];
  const makers = members.filter((m) => m.id !== "ceo" && !m.roles.some((r) => r === "markets" || r === "ops")).sort((a, b) => a.id.localeCompare(b.id));
  const own = makers.filter((m) => m.businessId === c.businessId);
  const from = own.find((m) => AGENT_STEP[m.id] === c.breakAt)?.id ?? own[0]?.id ?? "ceo";
  const mine = own.filter((m) => m.id !== from).slice(0, 2);
  // Colleagues with the same craft first (30 Dec: PlotFlight's "no orders" went to the YouTube coaches, who kept silent).
  const craft = new Set(own.find((m) => m.id === from)?.roles ?? []);
  const foreign = makers.filter((m) => m.businessId !== c.businessId), same = foreign.filter((m) => m.roles.some((r) => craft.has(r)));
  const others = same.length ? same : foreign;
  const at = others.length ? (Math.floor(slot / open.length) * 2 + slot) % others.length : 0;
  const to = [...mine, ...others.slice(at), ...others.slice(0, at)].slice(0, 4).map((m) => m.id);
  if (!to.length) return null;
  return {
    key: `chain:${c.businessId}:${slot}`, businessId: c.businessId, from, to, topic: `${c.name}: hoe openen we "${c.steps.find((s) => s.key === c.breakAt)!.label}"?`,
    text: `${c.name}. ${c.breakLine}.${c.leakLine ? ` ${c.leakLine}.` : ""}${c.fixLine ? ` Nu bezig: ${c.fixLine}.` : ""} Wat kun jij vanuit jouw werk, cijfers of lessen deze week concreet bijdragen om precies deze stap te openen? Kanalen van andere bedrijven linken nooit naar RoamGem.`,
  };
}
