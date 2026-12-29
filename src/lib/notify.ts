// Jarne's Telegram, calm and clear (Jarne, 12 Dec: "far fewer messages, short, more overview, easier to approve").
// Every sender goes through here with a category:
//   approval  needs his tap: the media itself with at most three short lines and the buttons; several at once become
//             one album with one message and buttons per item. Queued, sent by the tick (every 5 minutes).
//   idea      a business or money idea: a fixed short format with Ja / Nee / Later. Queued like approvals.
//   urgent    sent at once, even at night: real money moving or at risk, an account at risk, the site down, or a
//             time-critical action (a clipzss reel is live: submit within 30 minutes). One or two lines.
//   digest    everything else: one short line into the next overview (morning ~08:45, evening ~21:05 Prague),
//             grouped per business, numbers first, at most ~12 lines.
//   reply     an answer to something Jarne typed or tapped: sent at once by the command polling (lib/telegram.ts), never capped.
// Quiet hours (23:00-08:00): only urgent alerts; approvals and ideas wait for the first tick after the quiet hours.
// Daily cap (8 separate messages besides the digests): what does not fit is folded into the next digest.
// What needs approval and what may go on its own does not change here: only how and when Jarne sees it.
// The policy is the setting "telegram.policy" (dashboard: Telegram; GET/POST /api/telegram).
import { randomBytes } from "node:crypto";
import { config } from "../config.js";
import { db, getSetting, setSetting, updateSetting } from "../db.js";
import { approvalCaption, approvalLines, approvalMedia, type ApprovalRow } from "./approvalView.js";
import { formatIdea, formatPitch, ideaButtons } from "./ideas.js";
import { feedbackLink as ideaFeedbackLink } from "./ideaFeedback.js";
import { formatEur, startOfDay, startOfMonth, toEurCents } from "./money.js";
import { approvalButtons, sendAlbum, sendMedia, sendText, type Button, type Media, type UrlButton } from "./telegram.js";

export type Category = "approval" | "idea" | "urgent" | "digest" | "reply";
type Buttons = (Button | UrlButton)[][];

// ---------- policy ----------

export interface Policy {
  /** Quiet hours, Prague time (HH:MM). Only urgent alerts go out in between. */
  quietStart: string;
  quietEnd: string;
  /** Separate messages a day besides the two digests (urgent ones always go, but count). */
  dailyCap: number;
  morningDigest: string;
  eveningDigest: string;
}
export const POLICY_KEY = "telegram.policy";
export const DEFAULT_POLICY: Policy = { quietStart: "23:00", quietEnd: "08:00", dailyCap: 8, morningDigest: "08:45", eveningDigest: "21:05" };
/** At most this many lines in a digest. */
export const DIGEST_MAX_LINES = 12;
const LINE_MAX = 110;

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
export async function loadPolicy(): Promise<Policy> {
  return { ...DEFAULT_POLICY, ...((await getSetting<Partial<Policy>>(POLICY_KEY)) ?? {}) };
}
/** Validates and stores a change from the dashboard. Throws a Dutch message on a wrong value. */
export async function savePolicy(patch: Partial<Record<keyof Policy, unknown>>): Promise<Policy> {
  const next = { ...(await loadPolicy()) };
  for (const k of ["quietStart", "quietEnd", "morningDigest", "eveningDigest"] as const) {
    if (patch[k] == null) continue;
    const v = String(patch[k]).trim();
    if (!HHMM.test(v)) throw new Error(`${k}: gebruik UU:MM, bijvoorbeeld 08:45`);
    next[k] = v;
  }
  if (patch.dailyCap != null) {
    const n = Number(patch.dailyCap);
    if (!Number.isInteger(n) || n < 0 || n > 50) throw new Error("dailyCap: een geheel getal van 0 tot 50");
    next.dailyCap = n;
  }
  await setSetting(POLICY_KEY, next);
  return next;
}

// ---------- Prague clock ----------

const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
export function pragueClock(d: Date): { day: string; minutes: number } {
  const day = d.toLocaleDateString("en-CA", { timeZone: config.timezone });
  const [h, m] = d.toLocaleTimeString("en-GB", { timeZone: config.timezone, hour: "2-digit", minute: "2-digit", hour12: false }).split(":").map(Number);
  return { day, minutes: (h % 24) * 60 + m };
}
/** Inside the quiet hours (which may run past midnight). */
export function isQuiet(d: Date, p: Policy): boolean {
  const m = pragueClock(d).minutes;
  const s = toMin(p.quietStart), e = toMin(p.quietEnd);
  return s === e ? false : s < e ? m >= s && m < e : m >= s || m < e;
}

// ---------- storage: one Setting row per item, so parallel tasks never overwrite each other ----------

const OUT = "tg.out.";   // approvals and ideas waiting to be sent: tg.out.approval.<id>, tg.out.idea.<id>
const DIG = "tg.dig.";   // digest lines: tg.dig.<time>.<rand>, or tg.dig.k.<key> (a newer one replaces it)
const LOG = "tg.log.";   // what happened: tg.log.<time>.<rand>
const DIGEST_STATE = "tg.digestSent";

const stamp = (d: Date) => `${d.getTime().toString().padStart(14, "0")}.${randomBytes(3).toString("hex")}`;
async function put(key: string, value: unknown) {
  await db.setting.upsert({ where: { key }, create: { key, value: value as object }, update: { value: value as object } });
}
async function rows<T>(prefix: string): Promise<{ key: string; value: T }[]> {
  const r = await db.setting.findMany({ where: { key: { startsWith: prefix } }, orderBy: { key: "asc" } });
  return r.map((x) => ({ key: x.key, value: x.value as T }));
}

export type LogStatus = "sent" | "folded" | "digest" | "held";
export interface LogEvent { at: string; category: Category; kind: string; text: string; status: LogStatus; chars?: number }

async function record(e: Omit<LogEvent, "at">, now = new Date()) {
  await put(`${LOG}${stamp(now)}`, { ...e, at: now.toISOString(), text: e.text.slice(0, 300) } satisfies LogEvent);
}
/** Logs a reply sent outside the command polling (e.g. the lab's verdict on a video Jarne sent): category reply, never capped. */
export async function noteReply(kind: string, text: string, now = new Date()): Promise<void> {
  await record({ category: "reply", kind, text, status: "sent", chars: text.length }, now);
}
/** What happened on a Prague day (default today), oldest first. */
export async function telegramLog(day = pragueClock(new Date()).day): Promise<LogEvent[]> {
  return (await rows<LogEvent>(LOG)).map((r) => r.value).filter((e) => pragueClock(new Date(e.at)).day === day);
}

/** Every logged event still kept (the log keeps 7 days), oldest first: for the CEO agent's learning loop. */
export async function telegramEvents(): Promise<LogEvent[]> {
  return (await rows<LogEvent>(LOG)).map((r) => r.value);
}

const COUNTED: Category[] = ["approval", "idea", "urgent"];
/** Separate messages sent today that count towards the cap. */
export async function sentToday(now = new Date()): Promise<number> {
  return (await telegramLog(pragueClock(now).day)).filter((e) => e.status === "sent" && COUNTED.includes(e.category)).length;
}

// ---------- digest lines ----------

export type Group = "focus" | "etsy" | "roamgem" | "video" | "clipzss" | "beleggen" | "trader" | "ideeen" | "systeem";
export const GROUPS: Record<Group, { emoji: string; label: string }> = {
  focus: { emoji: "🎯", label: "Focus" },
  etsy: { emoji: "🛍️", label: "Etsy" },
  roamgem: { emoji: "🚗", label: "RoamGem" },
  video: { emoji: "🎬", label: "Video's" },
  clipzss: { emoji: "✂️", label: "clipzss" },
  beleggen: { emoji: "📈", label: "Beleggen" },
  trader: { emoji: "🤖", label: "Trader" },
  ideeen: { emoji: "💡", label: "Ideeën" },
  systeem: { emoji: "🛠️", label: "Systeem" },
};
const GROUP_ORDER = Object.keys(GROUPS) as Group[];

export interface DigestItem { at: string; group: Group; line: string; kind: string; summary?: boolean }

/**
 * Everything that is not urgent, not an approval and not an idea: one short line for the next digest. A `key` keeps only
 * the newest line of its kind (e.g. one crypto line per digest).
 */
export async function toDigest(group: Group, line: string, o: { kind?: string; key?: string; now?: Date } = {}): Promise<void> {
  const now = o.now ?? new Date();
  const clean = line.replace(/\s+/g, " ").trim();
  if (!clean) return;
  const item: DigestItem = { at: now.toISOString(), group, line: clean.slice(0, 200), kind: o.kind ?? group, ...(o.key ? { summary: true } : {}) };
  await put(o.key ? `${DIG}k.${o.key}` : `${DIG}${stamp(now)}`, item);
  await record({ category: "digest", kind: item.kind, text: item.line, status: "digest" }, now);
}

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/**
 * A group's items packed into at most `maxLines` short lines (the first with the group's emoji and name, the next ones
 * indented), with "(+N)" for what did not fit.
 */
export function packGroup(group: Group, items: string[], maxLines = 1): string[] {
  const g = GROUPS[group];
  const lines: string[] = [];
  let line = `${g.emoji} ${g.label}: `;
  let fresh = true;
  let used = 0;
  for (const it of items) {
    const rest = items.length - used - 1;
    const tail = rest > 0 ? ` (+${rest})` : "";
    if (!fresh && (line + " · " + it + tail).length > LINE_MAX) {
      if (lines.length + 1 >= maxLines) break;
      lines.push(line);
      line = "   ";
      fresh = true;
    }
    line += fresh ? cut(it, LINE_MAX - line.length - (rest > 0 ? 6 : 0)) : ` · ${it}`;
    fresh = false;
    used++;
  }
  lines.push(used < items.length ? `${line} (+${items.length - used})` : line);
  return lines;
}
export const groupLine = (group: Group, items: string[]) => packGroup(group, items, 1)[0];

export interface DigestInput {
  slot: "morning" | "evening";
  now: Date;
  money?: string | null;
  items: DigestItem[];
  /** Approvals waiting for Jarne. */
  pending: number;
  /** Messages folded into this digest because of the cap (or quiet hours). */
  folded: number;
  dashboardUrl: string;
}

/** The digest text and its buttons: at most DIGEST_MAX_LINES lines, numbers first, one line per business. */
export function buildDigest(d: DigestInput): { text: string; buttons: Buttons } {
  const date = d.now.toLocaleDateString("nl-BE", { timeZone: config.timezone, weekday: "short", day: "numeric", month: "short" });
  const lines = [`${d.slot === "morning" ? "☀️ Ochtend" : "🌙 Avond"} · ${date}${d.folded ? ` (+${d.folded} in het overzicht)` : ""}`];
  if (d.money) lines.push(d.money);
  // Per group: the summaries (lines with a key, e.g. the day's counts) first, then the rest in time order.
  const byGroup = new Map<Group, string[]>();
  const sorted = [...d.items].sort((a, b) => Number(Boolean(b.summary)) - Number(Boolean(a.summary)) || a.at.localeCompare(b.at));
  for (const it of sorted) byGroup.set(it.group, [...(byGroup.get(it.group) ?? []), it.line]);
  const groups = GROUP_ORDER.filter((g) => byGroup.has(g));
  const tail = [...(d.pending ? [`🟡 ${d.pending} ${d.pending === 1 ? "wacht" : "wachten"} op jouw akkoord`] : []), `Meer: ${d.dashboardUrl}`];
  const room = DIGEST_MAX_LINES - lines.length - tail.length;
  if (!groups.length) lines.push("Niets bijzonders.");
  else if (groups.length > room) {
    lines.push(...groups.slice(0, room - 1).map((g) => groupLine(g, byGroup.get(g)!)), `… en ${groups.length - room + 1} groep(en) meer op het dashboard`);
  } else {
    // One line per group; the room left goes to a second line for the groups with the most to say, in order.
    let spare = room - groups.length;
    for (const g of groups) {
      const two = packGroup(g, byGroup.get(g)!, 2);
      if (two.length > 1 && spare > 0) { lines.push(...two); spare--; }
      else lines.push(groupLine(g, byGroup.get(g)!));
    }
  }
  lines.push(...tail);
  const buttons: Buttons = [];
  if (d.pending) buttons.push([{ text: `📥 Toon wat wacht (${d.pending})`, callback_data: "pending:all" }]);
  if (/^https:\/\//.test(d.dashboardUrl)) buttons.push([{ text: "📊 Dashboard", url: d.dashboardUrl }]);
  return { text: lines.join("\n"), buttons };
}

const dashboard = (section?: string) => `${config.publicUrl.replace(/\/$/, "")}/dashboard/${section ? `#${section}` : ""}`;

const sumEur = (r: { amountCents: number; currency: string }[]) => r.reduce((s, x) => s + toEurCents(x.amountCents, x.currency), 0);
/** Numbers first: revenue and costs (yesterday in the morning, today in the evening) and the month's net. */
export async function moneyLine(slot: "morning" | "evening", now: Date): Promise<string> {
  const tz = config.timezone;
  const today = startOfDay(now, tz);
  const from = slot === "morning" ? startOfDay(new Date(today.getTime() - 12 * 3600_000), tz) : today;
  const to = slot === "morning" ? today : now;
  const month = startOfMonth(now, tz);
  const [sales, costs, salesM, costsM] = await Promise.all([
    db.sale.findMany({ where: { occurredAt: { gte: from, lt: to } }, select: { amountCents: true, currency: true } }),
    db.cost.findMany({ where: { occurredAt: { gte: from, lt: to } }, select: { amountCents: true, currency: true } }),
    db.sale.findMany({ where: { occurredAt: { gte: month, lte: now } }, select: { amountCents: true, currency: true } }),
    db.cost.findMany({ where: { occurredAt: { gte: month, lte: now } }, select: { amountCents: true, currency: true } }),
  ]);
  const when = slot === "morning" ? "gisteren" : "vandaag";
  return `💰 ${when}: omzet ${formatEur(sumEur(sales))}, kosten ${formatEur(sumEur(costs))} · maand netto ${formatEur(sumEur(salesM) - sumEur(costsM))}`;
}

/** Approvals Jarne should see (quiet requests the autopost check still decides are not his yet). */
export async function pendingForJarne(): Promise<ApprovalRow[]> {
  const open = await db.approval.findMany({ where: { status: "pending" }, orderBy: { createdAt: "asc" } });
  return open.filter((a) => {
    const p = (a.payload ?? {}) as Record<string, unknown>;
    return !(p.quiet && !p.shown && !p.checkSig);
  });
}

// ---------- transport (replaced in tests) ----------

export interface Transport {
  text: (text: string, buttons?: Buttons) => Promise<void>;
  media: (m: Media, caption: string, buttons?: Buttons) => Promise<void>;
  album: (items: Media[]) => Promise<void>;
}
const realTransport: Transport = { text: sendText, media: sendMedia, album: sendAlbum };

// ---------- approvals ----------

const SENT_SIGS = "tg.sent.approvals";
/** One approval's identity for de-duplication: its kind and the ids it decides on (drafts, video), else its own id. */
export function approvalSig(a: { id: string; kind: string; payload?: unknown }): string {
  const p = (a.payload ?? {}) as Record<string, unknown>;
  const ids = Array.isArray(p.emailIds) ? p.emailIds.map(String) : Array.isArray(p.ids) ? p.ids.map(String) : typeof p.videoUrl === "string" ? [p.videoUrl] : [a.id];
  return `${a.kind}|${[...ids].sort().join(",")}`;
}

/** Queues an approval for Jarne; the tick sends it (batched with others, never in the quiet hours). */
export async function queueApproval(id: string, now = new Date()): Promise<void> {
  await put(`${OUT}approval.${id}`, { at: now.toISOString(), category: "approval", refId: id });
}

const meerRow = (section: string): Buttons => (/^https:\/\//.test(config.publicUrl) ? [[{ text: "ℹ️ Meer", url: dashboard(section) }]] : []);

/** The batch buttons: one row per item ("✅ 1" "❌ 1"), approve-all only for Etsy publications (never money). */
export function batchButtons(list: ApprovalRow[]): Buttons {
  const rows: Buttons = list.map((a, i) => [{ text: `✅ ${i + 1}`, callback_data: `approve:${a.id}` }, { text: `❌ ${i + 1}`, callback_data: `reject:${a.id}` }]);
  if (list.filter((a) => a.kind === "etsy_publish").length > 1) rows.push(approvalButtons("x", "etsy_publish")[1]);
  return rows;
}

/**
 * Shows approvals on Telegram, visual first. One approval: its media with the short caption and the buttons in one
 * message (an album first when it has several photos). Several: one album with the first picture of each, then one
 * short message with a numbered line and buttons per item. An approval with several pictures (products, a before/after)
 * always goes alone, so everything Jarne decides on is on Telegram. Returns how many messages that counts as.
 */
export async function sendApprovals(list: ApprovalRow[], t: Transport = realTransport): Promise<number> {
  if (!list.length) return 0;
  const withMedia = await Promise.all(list.map(async (a) => ({ a, media: await approvalMedia(a) })));
  const alone = withMedia.filter((x) => x.media.length > 1 || list.length === 1);
  const batch = withMedia.filter((x) => !alone.includes(x));
  let count = 0;
  for (const { a, media } of alone) {
    const buttons = [...approvalButtons(a.id, a.kind), ...meerRow("decisions")];
    if (media.length === 1) await t.media(media[0], approvalCaption(a), buttons);
    else {
      if (media.length) await t.album(media);
      await t.text(approvalCaption(a), buttons);
    }
    count++;
  }
  for (let i = 0; i < batch.length; i += 10) {
    const chunk = batch.slice(i, i + 10);
    if (chunk.length === 1) {
      const { a, media } = chunk[0];
      if (media.length) await t.media(media[0], approvalCaption(a), [...approvalButtons(a.id, a.kind), ...meerRow("decisions")]);
      else await t.text(approvalCaption(a), [...approvalButtons(a.id, a.kind), ...meerRow("decisions")]);
      count++;
      continue;
    }
    await t.album(chunk.filter((x) => x.media.length).map(({ a, media }) => ({ ...media[0], caption: `${chunk.findIndex((y) => y.a.id === a.id) + 1}. ${approvalLines(a).what}` })));
    const lines = chunk.map(({ a }) => approvalLines(a));
    const same = lines.every((l) => l.where === lines[0].where) ? lines[0].where : null;
    const text = [`🟡 ${chunk.length} om te keuren${same ? ` · ${same}` : ""}`, ...lines.map((l, n) => {
      const when = l.when.replace(/^na jouw akkoord( · )?/, "");
      return `${n + 1}. ${cut(l.what, 42)}${same ? "" : ` · ${l.where}`}${when ? ` · ${when}` : ""}`;
    })].join("\n");
    await t.text(text, [...batchButtons(chunk.map((x) => x.a)), ...meerRow("decisions")]);
    count++;
  }
  return count;
}

/** Jarne asked ("Toon wat wacht", /approvals, resend): every waiting approval now, visual, outside the cap. */
export async function showPending(ids?: string[], t: Transport = realTransport): Promise<string> {
  const list = (await pendingForJarne()).filter((a) => !ids?.length || ids.includes(a.id));
  if (!list.length) return "Er wacht niets op jouw akkoord.";
  await sendApprovals(list, t);
  for (const a of list) await db.setting.deleteMany({ where: { key: `${OUT}approval.${a.id}` } });
  await record({ category: "reply", kind: "approvals", text: `${list.length} wachtende getoond`, status: "sent" });
  return "";
}

// ---------- ideas ----------

export async function queueIdea(id: string, now = new Date()): Promise<void> {
  await put(`${OUT}idea.${id}`, { at: now.toISOString(), category: "idea", refId: id });
}

// ---------- urgent ----------

const batches = new Map<string, { texts: string[]; timer: NodeJS.Timeout; summary: (texts: string[]) => string; buttons?: Buttons }>();

/**
 * Sent at once, also at night and above the cap (it still counts). Only for: real money moving or at risk, an account
 * at risk, the site down, or something Jarne must do within minutes. With `batch`, alerts of the same key within a
 * minute become one message (e.g. sixteen reels going live together).
 */
export async function urgent(text: string, o: { kind?: string; buttons?: Buttons; batch?: { key: string; summary: (texts: string[]) => string; waitMs?: number }; transport?: Transport } = {}): Promise<void> {
  const t = o.transport ?? realTransport;
  if (o.batch) {
    const b = batches.get(o.batch.key);
    if (b) { b.texts.push(text); return; }
    const entry = { texts: [text], summary: o.batch.summary, buttons: o.buttons, timer: setTimeout(() => void flushUrgent(o.batch!.key, t, o.kind), o.batch.waitMs ?? 60_000) };
    entry.timer.unref?.();
    batches.set(o.batch.key, entry);
    return;
  }
  await t.text(text, o.buttons);
  await record({ category: "urgent", kind: o.kind ?? "urgent", text, status: "sent", chars: text.length });
}
/** Sends a waiting batch of urgent alerts now (also used by tests). */
export async function flushUrgent(key?: string, t: Transport = realTransport, kind?: string) {
  for (const [k, b] of [...batches.entries()].filter(([k]) => !key || k === key)) {
    clearTimeout(b.timer);
    batches.delete(k);
    const text = b.texts.length === 1 ? b.texts[0] : b.summary(b.texts);
    await t.text(text, b.buttons).catch((e: Error) => console.warn(`[notify] urgent not sent: ${e.message}`));
    await record({ category: "urgent", kind: kind ?? k, text, status: "sent", chars: text.length });
  }
}

// ---------- the tick: every 5 minutes ----------

export interface TickResult { quiet: boolean; approvals: number; ideas: number; folded: number; digest: "morning" | "evening" | null }

/** Sends waiting approvals and ideas (outside the quiet hours, within the cap; the rest is folded) and a digest when due. */
export async function telegramTick(now = new Date(), t: Transport = realTransport): Promise<TickResult> {
  const p = await loadPolicy();
  const quiet = isQuiet(now, p);
  const res: TickResult = { quiet, approvals: 0, ideas: 0, folded: 0, digest: null };
  await prune(now);
  if (!quiet) await flushOutbox(now, p, t, res);
  res.digest = await maybeDigest(now, p, t);
  return res;
}

async function flushOutbox(now: Date, p: Policy, t: Transport, res: TickResult) {
  const out = await rows<{ at: string; category: "approval" | "idea"; refId: string }>(OUT);
  if (!out.length) return;
  let left = p.dailyCap - (await sentToday(now));
  // Approvals: still pending (one the autopost approved meanwhile is dropped), oldest first, as one batch.
  // 22 Dec (audit: "6 om te keuren" twice at 07:00:13): each queued row is claimed by deleting it, so two ticks at once
  // never both send it; and the same kind + ids (two requests for the same drafts) goes out once per 12 hours.
  const approvalIds: string[] = [];
  for (const o of out.filter((x) => x.value.category === "approval")) {
    if ((await db.setting.deleteMany({ where: { key: o.key } })).count === 1) approvalIds.push(o.value.refId);
  }
  if (approvalIds.length) {
    // 29 Dec: chosen and remembered under the setting's lock. Two ticks that each claimed one of two equal requests both
    // read the old list before either wrote it, and sent the same batch twice.
    const rowsNow = (await db.approval.findMany({ where: { id: { in: approvalIds }, status: "pending" }, orderBy: { createdAt: "asc" } })) as ApprovalRow[];
    let list: ApprovalRow[] = [];
    await updateSetting<Record<string, string>>(SENT_SIGS, (cur) => {
      const fresh = Object.fromEntries(Object.entries(cur ?? {}).filter(([, at]) => now.getTime() - Date.parse(at) < 12 * 3600_000));
      const seen = new Set<string>();
      list = rowsNow.filter((r) => { const sig = approvalSig(r); if (seen.has(sig) || fresh[sig]) return false; seen.add(sig); return true; });
      if (left > 0) for (const sig of seen) fresh[sig] = now.toISOString();
      return fresh;
    });
    if (list.length && left > 0) {
      let n: number;
      try { n = await sendApprovals(list, t); } catch (err) {
        // Not sent: back in the outbox for the next tick, and not remembered as sent.
        for (const a of list) await queueApproval(a.id, now);
        await updateSetting<Record<string, string>>(SENT_SIGS, (cur) => { const c = { ...(cur ?? {}) }; for (const a of list) delete c[approvalSig(a)]; return c; });
        throw err;
      }
      for (let i = 0; i < n; i++) await record({ category: "approval", kind: list[0].kind, text: n === 1 && list.length === 1 ? approvalLines(list[0]).what : `${list.length} om te keuren`, status: "sent" }, now);
      res.approvals = list.length;
      left -= n;
    } else if (list.length) {
      for (const a of list) await record({ category: "approval", kind: a.kind, text: approvalLines(a).what, status: "folded" }, now);
      res.folded += list.length;
    }
  }
  // Ideas (22 Dec, Jarne: "er is geen logica dat je het mij op Telegram stuurt als ik op het agency brain moet reageren"):
  // a pitch is never a Telegram message; it waits on the dashboard's Ideeën page, with one digest line and its link.
  const ideaIds = out.filter((o) => o.value.category === "idea").map((o) => o.value.refId);
  if (ideaIds.length) {
    const ideas = await db.idea.findMany({ where: { id: { in: ideaIds }, status: "new" }, orderBy: { createdAt: "asc" } });
    for (const i of ideas) {
      await record({ category: "idea", kind: "idea", text: i.title, status: "folded" }, now);
      res.folded++;
    }
    if (ideas.length) {
      // One line (replaced, not repeated) with the link; the pitches themselves are on the Ideeën page.
      const waiting = await db.idea.count({ where: { status: "new", origin: "pitch" } });
      const n = Math.max(waiting, ideas.length);
      await toDigest("ideeen", `${n} pitch${n === 1 ? "" : "es"} op het dashboard: ${ideaFeedbackLink(config.publicUrl)}`, { kind: "idea", key: "ideas-waiting", now });
    }
    await db.setting.deleteMany({ where: { key: { in: ideaIds.map((id) => `${OUT}idea.${id}`) } } });
  }
}

/** The digest is due once per slot per day, from its time until three hours later (a restart never sends a stale one). */
export function dueSlot(now: Date, p: Policy, sent: Record<string, string>): "morning" | "evening" | null {
  const { day, minutes } = pragueClock(now);
  const due = (["morning", "evening"] as const).filter((s) => {
    const at = toMin(s === "morning" ? p.morningDigest : p.eveningDigest);
    return minutes >= at && minutes < at + 180 && sent[s] !== day;
  });
  return due.at(-1) ?? null;
}

async function maybeDigest(now: Date, p: Policy, t: Transport): Promise<"morning" | "evening" | null> {
  // 16 Dec: the slot is claimed with the row locked, so two runs at once never send the same digest twice.
  const claim: { state: Record<string, string>; slot: "morning" | "evening" | null } = { state: {}, slot: null };
  await updateSetting<Record<string, string>>(DIGEST_STATE, (cur) => {
    claim.state = cur ?? {};
    claim.slot = dueSlot(now, p, claim.state);
    return claim.slot ? { ...claim.state, [claim.slot]: pragueClock(now).day, [`${claim.slot}At`]: now.toISOString() } : claim.state;
  });
  const { state, slot } = claim;
  if (!slot) return null;
  await sendDigest(slot, now, t, state.lastAt);
  return slot;
}

/** Builds and sends one digest now, then empties the digest queue. */
export async function sendDigest(slot: "morning" | "evening", now = new Date(), t: Transport = realTransport, since?: string): Promise<string> {
  const queued = await rows<DigestItem>(DIG);
  const lastAt = since ?? (await getSetting<Record<string, string>>(DIGEST_STATE))?.lastAt ?? new Date(now.getTime() - 24 * 3600_000).toISOString();
  const folded = (await rows<LogEvent>(LOG)).filter((r) => r.value.status === "folded" && r.value.at > lastAt).length;
  const { text, buttons } = buildDigest({
    slot, now, money: await moneyLine(slot, now).catch(() => null), items: queued.map((r) => r.value),
    pending: (await pendingForJarne()).length, folded, dashboardUrl: dashboard(),
  });
  await t.text(text, buttons);
  await db.setting.deleteMany({ where: { key: { in: queued.map((r) => r.key) } } });
  await record({ category: "digest", kind: `digest_${slot}`, text, status: "sent", chars: text.length }, now);
  await updateSetting<Record<string, string>>(DIGEST_STATE, (state) => ({ ...(state ?? {}), lastAt: now.toISOString() }));
  return text;
}

/** The next digest as it would look now, without sending or emptying anything (/brief, /status, the dashboard). */
export async function digestPreview(now = new Date()): Promise<string> {
  const p = await loadPolicy();
  const slot = pragueClock(now).minutes < toMin(p.eveningDigest) - 120 ? "morning" : "evening";
  const lastAt = (await getSetting<Record<string, string>>(DIGEST_STATE))?.lastAt ?? new Date(now.getTime() - 24 * 3600_000).toISOString();
  return buildDigest({
    slot, now, money: await moneyLine(slot, now).catch(() => null), items: (await rows<DigestItem>(DIG)).map((r) => r.value),
    pending: (await pendingForJarne()).length,
    folded: (await rows<LogEvent>(LOG)).filter((r) => r.value.status === "folded" && r.value.at > lastAt).length,
    dashboardUrl: dashboard(),
  }).text;
}

async function prune(now: Date) {
  const old = new Date(now.getTime() - 7 * 86_400_000).getTime().toString().padStart(14, "0");
  const stale = new Date(now.getTime() - 3 * 86_400_000).toISOString();
  await db.setting.deleteMany({ where: { key: { startsWith: LOG, lt: `${LOG}${old}` } } });
  const dig = await rows<DigestItem>(DIG);
  const gone = dig.filter((r) => r.value.at < stale).map((r) => r.key);
  if (gone.length) await db.setting.deleteMany({ where: { key: { in: gone } } });
}

// ---------- the dashboard ----------

export async function telegramOverview(now = new Date()) {
  const p = await loadPolicy();
  const log = await telegramLog(pragueClock(now).day);
  const queued = (await rows<DigestItem>(DIG)).map((r) => r.value);
  const waiting = (await rows<{ at: string; category: string; refId: string }>(OUT)).map((r) => r.value);
  return {
    policy: p,
    quietNow: isQuiet(now, p),
    sentToday: log.filter((e) => e.status === "sent" && COUNTED.includes(e.category)).length,
    digestsToday: log.filter((e) => e.category === "digest" && e.status === "sent").length,
    log: log.reverse(),
    nextDigest: queued,
    waiting,
  };
}
