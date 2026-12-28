// What If-optimalisatie (Jarne, 22 Dec: "ik heb nog niet gezien dat er eentje meer als 1500 views heeft gehaald; zoek het
// uit en probeer het te optimaliseren om zo de perfecte sweet spot te vinden van uploadtijd met speeltijd, met whatever
// erop en eraan"). Pure parts, no database, no network (agents/whatifOptimiser.ts does the fetching and storing):
//   labels      per Short: upload slot, length bucket, hook type (first spoken line), topic class, subscribe ending,
//               end question; a "Test: hook=…; topic=…" line in the library note overrides the guess
//   milestones  views at 1 h / 6 h / 24 h / 48 h / 7 d after publishing, interpolated between the hourly snapshots
//   analysis    per factor the median views at 48 h per group, with n, Mann-Whitney p and a plain confidence note; a
//               winner only with n >= MIN_N in both groups, >= MIN_LIFT_PCT more and p < MAX_P (never on fewer)
//   rotation    the upload-time test: 3 uploads a day, one per band (lunch / late afternoon / evening), each band rotating
//               over its candidate slots day by day; candidates are chosen from the audience's countries (who is awake
//               in the first 3 hours), never 01:00-06:30 Prague and never within 30 minutes of another channel's slot;
//               a band settles on its winner (or on its control after 2 x MIN_N without a difference)
//   brief       what the nightly production makes next: the winners, and the arms that still lack data
export const WI_TZ = "Europe/Prague";
/** The channel's regime changed on 18 Dec (every Short ~1,000 views since); older Shorts are left out of the comparison. */
export const WI_SINCE = "2026-12-18T00:00:00Z";
/** Shorts per group before any conclusion. With 3 candidates per band and 1 upload per band a day: 18 days per round. */
export const MIN_N = 6;
/** The winner's median views at 48 h must beat the runner-up by this much… */
export const MIN_LIFT_PCT = 15;
/** …and the rank test must agree (two-sided Mann-Whitney p). */
export const MAX_P = 0.1;
/** No other channel's upload within this many minutes of a What If slot. */
export const SLOT_GAP_MIN = 30;
/** Never upload between these Prague times (the autopost's night: 01:00-06:30). */
export const NIGHT_FROM = 60, NIGHT_TO = 6 * 60 + 30;
export const MILESTONES = [1, 6, 24, 48, 168] as const;
export type Milestone = (typeof MILESTONES)[number];
const HOUR = 3600_000;
const DAY = 86_400_000;

// ---------- labels ----------

export type HookType = "vraag" | "vraag+bewering" | "zonder what if";
export type TopicClass = "schaal" | "verdwijnt" | "lichaam" | "overig";
export type EndType = "volgende" | "keuze" | "vraag" | "geen";
export type LengthBucket = "≤45 s" | "46-60 s" | "61-75 s" | ">75 s";
export interface Labels { slot: string | null; length: LengthBucket | null; hook: HookType; topic: TopicClass; subscribe: "ja" | "nee" | null; end: EndType | null }
export type Factor = keyof Labels;
export const FACTORS: { key: Factor; label: string }[] = [
  { key: "slot", label: "Uploaduur (Praag)" }, { key: "length", label: "Lengte" }, { key: "hook", label: "Openingszin" },
  { key: "topic", label: "Soort onderwerp" }, { key: "end", label: "Slotvraag" }, { key: "subscribe", label: "Abonneer-oproep" },
];

const strip = (s: string) => s.replace(/#\w+/g, "").replace(/\s+/g, " ").trim();
/** The first sentence-ish piece of a text (up to ? . !). */
const firstSentence = (s: string) => (/^[^?.!]*[?.!]?/.exec(strip(s))?.[0] ?? "").trim();

/** W1: "What if …?" alone (the format that works), with a second claim after it, or an opening without "What if". */
export function hookType(firstLine: string): HookType {
  const t = strip(firstLine);
  if (!/^what if\b/i.test(t)) return "zonder what if";
  const rest = t.slice(firstSentence(t).length).trim();
  return rest.length >= 12 && !/^(#|subscribe)/i.test(rest) ? "vraag+bewering" : "vraag";
}

const VANISH = /\b(disappear\w*|vanish\w*|gone|stopp?ed|stops?|stop (spinning|moving|turning)|melt\w*|went out|switched off|turned off|no longer)\b/i;
const BODY = /\b(blood|breath\w*|heart\w*|hair|dna|body|bones?|teeth|tooth|skin|brain|eyes?|cells?|sweat|lungs?|blink\w*|sneez\w*|nails?)\b/i;
const SCALE = /\b(coin|teaspoon|spoon|walk\w*|jump\w*|shout\w*|drive|drove|driving|stairs|count\w*|dig\w*|shovel|ball|basketball|grain|sand|marble|cube|cup|bucket|glass|drop\w*|throw\w*|threw|elevator|plane|car|bike|swim\w*|everyone|all the water|drink\w*|catch\w*|cliff|skydiv\w*)\b/i;
/** W2: (a) an everyday thing at an enormous scale, (b) something disappears or stops, (c) your own body; else other. */
export function topicClass(title: string): TopicClass {
  const t = strip(title);
  if (VANISH.test(t)) return "verdwijnt";
  if (BODY.test(t)) return "lichaam";
  if (SCALE.test(t)) return "schaal";
  return "overig";
}

/** W6: how the Short ends: "Which what if next?", a choice ("A or B?"), another question, or no question. */
export function endType(lastText: string): EndType {
  const t = strip(lastText).replace(/subscribe for tomorrow's what if\.?/i, "").trim();
  if (/which what if (next|tomorrow)|what if should (i|we) do next|next what if/i.test(t)) return "volgende";
  const qs = t.match(/[^.!?]*\?/g) ?? [];
  if (!qs.length) return "geen";
  if (qs.some((q) => /\bor\b/i.test(q))) return "keuze";
  return "vraag";
}

export function lengthBucket(seconds: number | null | undefined): LengthBucket | null {
  if (typeof seconds !== "number" || seconds <= 0) return null;
  return seconds <= 45 ? "≤45 s" : seconds <= 60 ? "46-60 s" : seconds <= 75 ? "61-75 s" : ">75 s";
}

/** Prague wall clock of a moment as HH:MM. */
export function pragueHm(iso: string | Date, tz = WI_TZ): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.hour}:${p.minute}`;
}
export const toMin = (hm: string) => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };
export const toHm = (min: number) => `${String(Math.floor(((min % 1440) + 1440) % 1440 / 60)).padStart(2, "0")}:${String(((min % 60) + 60) % 60).padStart(2, "0")}`;
const circDist = (a: number, b: number) => { const d = Math.abs(a - b) % 1440; return Math.min(d, 1440 - d); };

/** The slot a Short went up in: the nearest known slot within 20 minutes (uploads start a minute or two late), else HH:MM to the quarter. */
export function slotOf(publishedAt: string, known: string[], tz = WI_TZ): string {
  const m = toMin(pragueHm(publishedAt, tz));
  let best: string | null = null;
  for (const k of known) if (circDist(toMin(k), m) <= 20 && (!best || circDist(toMin(k), m) < circDist(toMin(best), m))) best = k;
  return best ?? toHm(Math.round(m / 15) * 15);
}

/** "Test: hook=zonder-what-if; topic=lichaam; end=keuze" (any line of the library note) overrides the guessed labels. */
export function parseTestLabels(note: string | null | undefined): Partial<Labels> {
  const out: Partial<Labels> = {};
  for (const line of String(note ?? "").split("\n")) {
    if (!/^\s*test\s*:/i.test(line)) continue;
    for (const m of line.matchAll(/\b(hook|topic|end|subscribe)\s*[=:]\s*([\w+ -]+?)(?=[;,]|$)/gi)) {
      const k = m[1].toLowerCase(), v = m[2].trim().toLowerCase().replace(/-/g, " ");
      if (k === "hook" && (["vraag", "vraag+bewering", "zonder what if"] as string[]).includes(v)) out.hook = v as HookType;
      if (k === "topic" && (["schaal", "verdwijnt", "lichaam", "overig"] as string[]).includes(v)) out.topic = v as TopicClass;
      if (k === "end" && (["volgende", "keuze", "vraag", "geen"] as string[]).includes(v)) out.end = v as EndType;
      if (k === "subscribe" && (v === "ja" || v === "nee")) out.subscribe = v;
    }
  }
  return out;
}

/** The spoken text of an .srt file, cue by cue. */
export function srtLines(srt: string): string[] {
  return srt.replace(/\r/g, "").split(/\n\s*\n/).map((b) => b.split("\n").filter((l) => l.trim() && !/^\d+$/.test(l.trim()) && !/-->/.test(l)).join(" ").trim()).filter(Boolean);
}

export interface LabelInput { title: string; seconds?: number | null; publishedAt: string; captions?: string | null; note?: string | null; knownSlots: string[] }
export function labelsOf(v: LabelInput): Labels {
  const cues = v.captions ? srtLines(v.captions) : [];
  const tail = cues.slice(-4).join(" ");
  // The title is the first spoken line (the What If format), so it tells "+ a claim"; the first caption tells whether
  // the voice really opens with "What if" (ep49's title does, its voice does not).
  const opensWithWhatIf = /^what if\b/i.test(strip(cues[0] ?? v.title));
  const guessed: Labels = {
    slot: v.publishedAt ? slotOf(v.publishedAt, v.knownSlots) : null,
    length: lengthBucket(v.seconds),
    hook: opensWithWhatIf ? hookType(v.title) : "zonder what if",
    topic: topicClass(v.title),
    subscribe: cues.length ? (/\bsubscribe\b/i.test(tail) ? "ja" : "nee") : null,
    end: cues.length ? endType(tail) : null,
  };
  return { ...guessed, ...parseTestLabels(v.note) };
}

// ---------- milestones ----------

export interface Snap { at: string; views: Record<string, number> }

/**
 * Views of one video `hours` after publishing: linear between the two snapshots around that moment (publishing itself
 * counts as 0 views), when they lie at most `maxGap` apart; null when not reached yet or not measurable.
 */
export function viewsAt(snaps: Snap[], id: string, publishedAt: string, hours: number): number | null {
  const pub = Date.parse(publishedAt);
  const target = pub + hours * HOUR;
  const pts = [{ t: pub, v: 0 }, ...snaps.map((s) => ({ t: Date.parse(s.at), v: s.views[id] })).filter((p): p is { t: number; v: number } => typeof p.v === "number" && p.t >= pub)].sort((a, b) => a.t - b.t);
  const exact = pts.find((p) => Math.abs(p.t - target) <= 5 * 60_000);
  if (exact) return exact.v;
  let before: { t: number; v: number } | null = null, after: { t: number; v: number } | null = null;
  for (const p of pts) { if (p.t <= target) before = p; else { after = p; break; } }
  if (!before || !after) return null;
  const maxGap = hours <= 6 ? 3 * HOUR : hours <= 48 ? 8 * HOUR : 26 * HOUR;
  if (after.t - before.t > maxGap) return null;
  return Math.round(before.v + ((after.v - before.v) * (target - before.t)) / (after.t - before.t));
}

export type Milestones = Partial<Record<`h${Milestone}`, number>>;
/** Adds every milestone that became measurable; one already stored is never changed (snapshots get thinned later). */
export function updateMilestones(prev: Milestones | undefined, snaps: Snap[], id: string, publishedAt: string): Milestones {
  const out: Milestones = { ...(prev ?? {}) };
  for (const h of MILESTONES) {
    const k = `h${h}` as const;
    if (out[k] != null) continue;
    const v = viewsAt(snaps, id, publishedAt, h);
    if (v != null) out[k] = v;
  }
  return out;
}

// ---------- statistics ----------

export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Standard normal CDF (Abramowitz-Stegun 7.1.26 on erf; error < 1.5e-7). */
function phi(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

/** Two-sided Mann-Whitney U test (normal approximation with tie and continuity correction). */
export function mannWhitney(a: number[], b: number[]): { u: number; p: number } {
  const n1 = a.length, n2 = b.length, n = n1 + n2;
  if (!n1 || !n2) return { u: 0, p: 1 };
  const all = [...a.map((v) => ({ v, g: 0 })), ...b.map((v) => ({ v, g: 1 }))].sort((x, y) => x.v - y.v);
  const ranks = new Array<number>(n);
  let tie = 0;
  for (let i = 0; i < n;) {
    let j = i;
    while (j + 1 < n && all[j + 1].v === all[i].v) j++;
    const r = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) ranks[k] = r;
    const t = j - i + 1;
    tie += t ** 3 - t;
    i = j + 1;
  }
  const r1 = all.reduce((s, x, i) => s + (x.g === 0 ? ranks[i] : 0), 0);
  const u = r1 - (n1 * (n1 + 1)) / 2;
  const mu = (n1 * n2) / 2;
  const sigma = Math.sqrt(((n1 * n2) / 12) * (n + 1 - tie / (n * (n - 1))));
  if (!sigma) return { u, p: 1 };
  const z = Math.max(0, Math.abs(u - mu) - 0.5) / sigma;
  return { u, p: Math.min(1, 2 * (1 - phi(z))) };
}

// ---------- the analysis ----------

export interface Engagement { views?: number; engagedViews?: number | null; likes?: number; shares?: number; comments?: number; subscribersGained?: number }
export interface ShortRow {
  id: string; title: string; publishedAt: string; seconds?: number | null; labels: Labels; milestones: Milestones;
  avgPercent?: number | null; avgSeconds?: number | null; engagement?: Engagement | null;
  /** Share of this Short's views per country (%), when Analytics gave it. */
  countries?: Record<string, number> | null;
}
export interface GroupStat {
  value: string; n: number; median48: number | null; medianPct: number | null; engagedPct: number | null; subsPer1000: number | null;
  /** Shorts in this group that are not 48 h old yet (they count later). */
  waiting: number;
}
export interface FactorResult {
  factor: Factor; label: string; scope?: string; groups: GroupStat[];
  winner: string | null; liftPct: number | null; p: number | null; confidence: "sterk" | "redelijk" | "geen verschil" | "te weinig"; note: string;
}

const r0 = (x: number | null) => (x == null ? null : Math.round(x));
const r1 = (x: number | null) => (x == null ? null : Math.round(x * 10) / 10);
const pct = (p: number) => (p < 0.001 ? "<0,001" : p.toFixed(p < 0.01 ? 3 : 2).replace(".", ","));

/** Groups and the verdict of one factor (views at 48 h). Groups listed best median first; too-small groups last. */
export function compareFactor(rows: ShortRow[], factor: Factor, o: { label?: string; scope?: string; values?: string[] } = {}): FactorResult {
  const label = o.label ?? FACTORS.find((f) => f.key === factor)?.label ?? factor;
  const by = new Map<string, ShortRow[]>();
  for (const r of rows) {
    const v = r.labels[factor];
    if (v == null || (o.values && !o.values.includes(v))) continue;
    by.set(v, [...(by.get(v) ?? []), r]);
  }
  for (const v of o.values ?? []) if (!by.has(v)) by.set(v, []);
  const groups: (GroupStat & { xs: number[] })[] = [...by.entries()].map(([value, rs]) => {
    const done = rs.filter((r) => r.milestones.h48 != null);
    const xs = done.map((r) => r.milestones.h48!);
    const eng = done.filter((r) => r.engagement?.engagedViews != null && (r.engagement?.views ?? 0) > 0).map((r) => (100 * r.engagement!.engagedViews!) / r.engagement!.views!);
    const subs = done.filter((r) => r.engagement?.subscribersGained != null && (r.engagement?.views ?? 0) > 0).map((r) => (1000 * r.engagement!.subscribersGained!) / r.engagement!.views!);
    return { value, n: xs.length, xs, median48: r0(median(xs)), medianPct: r0(median(done.map((r) => r.avgPercent).filter((x): x is number => typeof x === "number"))),
      engagedPct: r0(median(eng)), subsPer1000: r1(median(subs)), waiting: rs.length - done.length };
  });
  const ok = groups.filter((g) => g.n >= MIN_N).sort((a, b) => b.median48! - a.median48!);
  const rest = groups.filter((g) => g.n < MIN_N).sort((a, b) => b.n - a.n);
  const out = [...ok, ...rest].map(({ xs: _xs, ...g }) => g);
  if (ok.length < 2) {
    const have = groups.map((g) => `${g.value} ${g.n}`).join(", ") || "nog niets";
    return { factor, label, scope: o.scope, groups: out, winner: null, liftPct: null, p: null, confidence: "te weinig",
      note: `Nog geen conclusie: minstens 2 groepen met ${MIN_N} Shorts van 48 u nodig (nu ${have}).` };
  }
  const [best, second] = ok;
  const lift = second.median48 ? Math.round(((best.median48! - second.median48) / second.median48) * 1000) / 10 : null;
  const { p } = mannWhitney(best.xs, second.xs);
  const win = lift != null && lift >= MIN_LIFT_PCT && p < MAX_P;
  const confidence = !win ? "geen verschil" : p < 0.05 ? "sterk" : "redelijk";
  const note = win
    ? `${best.value} wint: mediaan ${best.median48} tegen ${second.median48} views na 48 u (+${lift}%, n ${best.n}/${second.n}, p ${pct(p)}: ${confidence}).`
    : `Geen winnaar: ${best.value} ${best.median48} tegen ${second.value} ${second.median48} (${lift != null ? `${lift > 0 ? "+" : ""}${lift}%` : "?"}, n ${best.n}/${second.n}, p ${pct(p)}); nodig is +${MIN_LIFT_PCT}% en p < ${String(MAX_P).replace(".", ",")}.`;
  return { factor, label, scope: o.scope, groups: out, winner: win ? best.value : null, liftPct: lift, p: Math.round(p * 1000) / 1000, confidence, note };
}

/** The arms each content test compares (CLAUDE.md W1, W2, W4, W6); a factor not listed is only described. */
export const TEST_ARMS: Partial<Record<Factor, string[]>> = {
  hook: ["vraag", "zonder what if"],
  topic: ["schaal", "verdwijnt", "lichaam"],
  length: ["≤45 s", "61-75 s"],
  end: ["volgende", "keuze"],
};
/** The current way of each content factor (what production does when nothing has won yet). */
export const CONTROL: Record<"hook" | "topic" | "length" | "end", string> = { hook: "vraag", topic: "schaal", length: "61-75 s", end: "volgende" };

export function analyse(rows: ShortRow[], o: { rotation?: Rotation | null; since?: string } = {}): FactorResult[] {
  const since = Date.parse(o.since ?? WI_SINCE);
  const recent = rows.filter((r) => Date.parse(r.publishedAt) >= since);
  const out: FactorResult[] = [];
  // The slot: per band, only Shorts of the current round (time trends are the same for all of a band's candidates).
  const rot = o.rotation;
  if (rot) {
    const start = Date.parse(`${rot.startedOn}T00:00:00Z`) - 2 * HOUR;
    const inRound = recent.filter((r) => Date.parse(r.publishedAt) >= start);
    for (const b of rot.bands) out.push(compareFactor(inRound, "slot", { label: `Uploaduur, ${b.name}`, scope: b.name, values: b.candidates }));
  } else {
    out.push(compareFactor(recent, "slot"));
  }
  for (const f of ["length", "hook", "topic", "end", "subscribe"] as Factor[]) out.push(compareFactor(recent, f, TEST_ARMS[f] ? { values: TEST_ARMS[f] } : {}));
  return out;
}

// ---------- the upload-time rotation ----------

export interface Band { name: string; control: string; candidates: string[]; fixed?: string | null; fixedWhy?: string | null }
export interface Rotation { round: number; startedOn: string; bands: Band[]; settledOn?: string | null; experimentId?: string | null; audienceNote?: string }

/**
 * Jarne, 25 Dec: "misschien is het goed om even terug naar het oude upload-ding te gaan": What If uploads at its two fixed
 * hours and tests no other hour until he says otherwise. No round starts and the running one is closed; true turns it on.
 */
export const ROTATION_ON = false;

/** Default candidates per band. Controls are today's slots (Jarne, 21 Dec: 12:45, 17:30, 20:30). */
export const DEFAULT_BANDS: Band[] = [
  { name: "middag", control: "12:45", candidates: ["11:00", "12:45", "14:00"] },
  { name: "namiddag", control: "17:30", candidates: ["15:30", "16:30", "17:30"] },
  { name: "avond", control: "20:30", candidates: ["20:30", "22:00", "23:30"] },
];
/** Days a round needs at least: every candidate MIN_N times, then 2 days for the last 48-hour numbers. */
export const roundDays = (bands: Band[]) => Math.max(...bands.map((b) => b.candidates.length)) * MIN_N + 2;

/** Why a slot cannot be a What If slot (empty = fine): the night, or too close to another channel's YouTube slot. */
export function slotIssues(hm: string, others: string[]): string[] {
  const m = toMin(hm);
  const out: string[] = [];
  if (m >= NIGHT_FROM && m < NIGHT_TO) out.push("valt in de nacht (01:00-06:30)");
  const near = others.filter((o) => circDist(toMin(o), m) < SLOT_GAP_MIN);
  if (near.length) out.push(`te dicht bij ${near.join(", ")} van een ander kanaal`);
  return out;
}

// Rough UTC offsets (winter) of the countries a science Shorts channel sees most; the US and Canada spread over their zones.
const TZ_OF: Record<string, Record<number, number>> = {
  US: { [-5]: 0.47, [-6]: 0.29, [-7]: 0.07, [-8]: 0.17 }, CA: { [-5]: 0.6, [-6]: 0.07, [-7]: 0.13, [-8]: 0.2 }, MX: { [-6]: 1 }, BR: { [-3]: 1 }, AR: { [-3]: 1 },
  CO: { [-5]: 1 }, PE: { [-5]: 1 }, CL: { [-3]: 1 }, GB: { 0: 1 }, IE: { 0: 1 }, PT: { 0: 1 }, DE: { 1: 1 }, FR: { 1: 1 }, NL: { 1: 1 }, BE: { 1: 1 }, IT: { 1: 1 },
  ES: { 1: 1 }, PL: { 1: 1 }, CZ: { 1: 1 }, AT: { 1: 1 }, CH: { 1: 1 }, SE: { 1: 1 }, NO: { 1: 1 }, DK: { 1: 1 }, HU: { 1: 1 }, SK: { 1: 1 }, RS: { 1: 1 }, HR: { 1: 1 },
  NG: { 1: 1 }, FI: { 2: 1 }, RO: { 2: 1 }, GR: { 2: 1 }, UA: { 2: 1 }, BG: { 2: 1 }, ZA: { 2: 1 }, EG: { 2: 1 }, IL: { 2: 1 }, TR: { 3: 1 }, RU: { 3: 1 }, SA: { 3: 1 },
  KE: { 3: 1 }, AE: { 4: 1 }, PK: { 5: 1 }, IN: { 5.5: 1 }, BD: { 6: 1 }, TH: { 7: 1 }, VN: { 7: 1 }, ID: { 7: 1 }, MY: { 8: 1 }, SG: { 8: 1 }, PH: { 8: 1 },
  CN: { 8: 1 }, HK: { 8: 1 }, TW: { 8: 1 }, JP: { 9: 1 }, KR: { 9: 1 }, AU: { 10: 0.7, 8: 0.1, 10.5: 0.2 }, NZ: { 13: 1 },
};
// How likely someone is on YouTube at a local hour (0-23): low at night, highest in the evening. A rough prior, not data.
const ACTIVE = [0.4, 0.15, 0.05, 0.05, 0.05, 0.05, 0.2, 0.45, 0.55, 0.6, 0.6, 0.6, 0.75, 0.75, 0.7, 0.7, 0.7, 0.85, 1, 1, 1, 1, 1, 0.7];

/**
 * How awake the audience is in the first 3 hours after an upload at `hm` Prague (0-1): each country's share times the
 * mean activity of its local hours then. Countries without a known zone are left out. Null without country data.
 */
export function awakeScore(countries: { country: string; share: number }[], hm: string, pragueUtcOffset = 1): number | null {
  const known = countries.filter((c) => TZ_OF[c.country] && c.share > 0);
  const total = known.reduce((s, c) => s + c.share, 0);
  if (!total) return null;
  const utc = toMin(hm) / 60 - pragueUtcOffset;
  let score = 0;
  for (const c of known) {
    for (const [off, w] of Object.entries(TZ_OF[c.country])) {
      let a = 0;
      for (let k = 0; k < 3; k++) a += ACTIVE[Math.floor((((utc + Number(off) + k) % 24) + 24) % 24)];
      score += (c.share / total) * w * (a / 3);
    }
  }
  return Math.round(score * 1000) / 1000;
}

/**
 * The candidates of a new round: the default pool without slots that break the rules, and without a candidate whose
 * awake score is under 60% of the band's best (the control always stays, so every band compares against today).
 */
export function chooseBands(audience: { country: string; share: number }[] | null, others: string[], pool: Band[] = DEFAULT_BANDS): { bands: Band[]; note: string } {
  const notes: string[] = [];
  const bands = pool.map((b) => {
    let cands = b.candidates.filter((c) => c === b.control || !slotIssues(c, others).length);
    const scores = Object.fromEntries(cands.map((c) => [c, audience?.length ? awakeScore(audience, c) : null]));
    const best = Math.max(...cands.map((c) => scores[c] ?? 0));
    if (best > 0) {
      const dropped = cands.filter((c) => c !== b.control && (scores[c] ?? 0) < 0.6 * best);
      if (dropped.length) notes.push(`${b.name}: ${dropped.join(", ")} weg (publiek slaapt dan)`);
      cands = cands.filter((c) => !dropped.includes(c));
    }
    return { ...b, candidates: cands, ...(cands.length < 2 ? { fixed: b.control, fixedWhy: "geen tweede kandidaat" } : {}) };
  });
  const top = (audience ?? []).slice().sort((a, b) => b.share - a.share).slice(0, 4).map((c) => `${c.country} ${Math.round(c.share)}%`).join(", ");
  return { bands, note: [top ? `publiek: ${top}` : "nog geen landen van het publiek: standaardkandidaten", ...notes].join("; ") };
}

export const dayNumber = (fromDay: string, day: string) => Math.round((Date.parse(`${day}T12:00:00Z`) - Date.parse(`${fromDay}T12:00:00Z`)) / DAY);

/** The 3 slots of one Prague day, sorted: each band its fixed slot, else its candidate of the day (day n: candidate (n + band) mod k). */
export function slotsForDay(rot: Rotation, day: string): [number, number][] {
  const n = dayNumber(rot.startedOn, day);
  // Before the round starts every band keeps its control (uploads already planned for today stay where they are).
  return rot.bands.map((b, i) => (n < 0 ? b.control : b.fixed ?? b.candidates[(n + i) % b.candidates.length]))
    .map((hm): [number, number] => [Math.floor(toMin(hm) / 60), toMin(hm) % 60])
    .sort((a, b) => a[0] * 60 + a[1] - (b[0] * 60 + b[1]));
}

/**
 * Settles the bands whose test is decided: a winner (from the band's slot result), or no difference after 2 x MIN_N
 * Shorts per candidate (the control stays), or the round ran 42 days (the control stays). Returns the new rotation
 * and which bands changed.
 */
export function settleBands(rot: Rotation, results: FactorResult[], today: string): { rotation: Rotation; settled: { band: string; slot: string; why: string; won: boolean }[] } {
  const settled: { band: string; slot: string; why: string; won: boolean }[] = [];
  const old = dayNumber(rot.startedOn, today) >= 42;
  const bands = rot.bands.map((b) => {
    if (b.fixed) return b;
    const r = results.find((x) => x.factor === "slot" && x.scope === b.name);
    if (r?.winner) { settled.push({ band: b.name, slot: r.winner, why: r.note, won: true }); return { ...b, fixed: r.winner, fixedWhy: r.note }; }
    const enough = r && r.groups.length >= b.candidates.length && r.groups.every((g) => g.n >= 2 * MIN_N);
    if (enough || old) {
      const why = enough ? `geen verschil na ${2 * MIN_N} Shorts per uur: ${b.control} blijft` : `ronde 42 dagen oud zonder winnaar: ${b.control} blijft`;
      settled.push({ band: b.name, slot: b.control, why, won: false });
      return { ...b, fixed: b.control, fixedWhy: why };
    }
    return b;
  });
  const done = bands.every((b) => b.fixed);
  return { rotation: { ...rot, bands, ...(done && !rot.settledOn ? { settledOn: today } : {}) }, settled };
}

// ---------- the brief for the nightly production ----------

export interface Brief {
  /** What has won (or the control while nothing has). */
  keep: { hook: string; topic: string; length: string; end: string; why: string[] };
  /** The next Shorts to make, so every test arm reaches MIN_N: one line of labels each. */
  next: { hook: string; topic: string; length: string; end: string }[];
  /** "Test: …" line to put in each next Short's library note (so the label is exact, not guessed). */
  noteLines: string[];
  lengthSeconds: string;
}
const SECONDS: Record<string, string> = { "≤45 s": "40-45 s", "46-60 s": "50-60 s", "61-75 s": "60-70 s", ">75 s": "75-85 s" };

export function briefOf(results: FactorResult[], count = 5): Brief {
  const why: string[] = [];
  const pick = (f: "hook" | "topic" | "length" | "end") => {
    const r = results.find((x) => x.factor === f && !x.scope);
    if (r?.winner) { why.push(`${r.label}: ${r.note}`); return r.winner; }
    return CONTROL[f];
  };
  const keep = { hook: pick("hook"), topic: pick("topic"), length: pick("length"), end: pick("end"), why };
  // Fill the arms of the undecided tests, the least-measured first, one factor varied per Short (the rest stays the control/winner).
  const need: { f: "hook" | "topic" | "length" | "end"; arm: string; n: number }[] = [];
  for (const f of ["hook", "topic", "length", "end"] as const) {
    const r = results.find((x) => x.factor === f && !x.scope);
    if (!r || r.winner) continue;
    for (const arm of TEST_ARMS[f] ?? []) {
      const g = r.groups.find((x) => x.value === arm);
      const n = (g?.n ?? 0) + (g?.waiting ?? 0);
      if (n < MIN_N) need.push({ f, arm, n });
    }
  }
  need.sort((a, b) => a.n - b.n);
  const next: Brief["next"] = [];
  for (let i = 0; i < count; i++) {
    const base = { hook: keep.hook, topic: keep.topic, length: keep.length, end: keep.end };
    const x = need.length ? need[i % need.length] : null;
    next.push(x ? { ...base, [x.f]: x.arm } : base);
  }
  const noteLines = next.map((x) => `Test: hook=${x.hook.replace(/ /g, "-")}; topic=${x.topic}; end=${x.end}`);
  return { keep, next, noteLines, lengthSeconds: SECONDS[keep.length] ?? "60-70 s" };
}

/** Views at 48 h of the Shorts that reached 48 h in the 7 days before `now` (the optimiser's KPI), median. */
export function views48Kpi(rows: ShortRow[], now: Date): number | null {
  const xs = rows.filter((r) => r.milestones.h48 != null && now.getTime() - Date.parse(r.publishedAt) <= 9 * DAY && now.getTime() - Date.parse(r.publishedAt) >= 2 * DAY).map((r) => r.milestones.h48!);
  return median(xs);
}

/** Share of the audience by region from a country split (for "US vs EU"). */
export function regionSplit(countries: Record<string, number> | { country: string; share: number }[] | null | undefined): { us: number; eu: number; other: number } | null {
  const list = Array.isArray(countries) ? countries : Object.entries(countries ?? {}).map(([country, share]) => ({ country, share }));
  const total = list.reduce((s, c) => s + c.share, 0);
  if (!total) return null;
  const EU = new Set(["GB", "IE", "PT", "DE", "FR", "NL", "BE", "IT", "ES", "PL", "CZ", "AT", "CH", "SE", "NO", "DK", "HU", "SK", "RS", "HR", "FI", "RO", "GR", "UA", "BG", "LT", "LV", "EE", "SI", "LU", "IS"]);
  const us = list.filter((c) => c.country === "US" || c.country === "CA").reduce((s, c) => s + c.share, 0);
  const eu = list.filter((c) => EU.has(c.country)).reduce((s, c) => s + c.share, 0);
  return { us: Math.round((100 * us) / total), eu: Math.round((100 * eu) / total), other: Math.round((100 * (total - us - eu)) / total) };
}

// ---------- storage keys (read by the upload planning and the dashboard) ----------
/** The running upload-time rotation (agents/youtubeUpload.ts slotsNow reads it). */
export const ROTATION_KEY = "whatif.slotRotation";
/** Everything the optimiser measured and concluded (GET /api/whatif/optimiser). */
export const OPTIMISER_KEY = "whatif.optimiser";
