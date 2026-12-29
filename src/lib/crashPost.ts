// Crash Explainer's post (Jarne, 29 Dec: "ik zou niet willen dat we al antwoorden hebben ontvangen … of dat er nog geen
// enkele e-mail is toegekomen"). Until now a message that matched none of our e-mails was counted as "other" and gone, only
// unread INBOX mail was read, and the spam folder never. Now every message of the last 30 days is read once, in the inbox
// and in spam, seen or not; everything a person wrote is kept here and on the dashboard. The receivers' own daily DMARC
// reports say how many of our mails they really took in.
import { gunzipSync, inflateRawSync } from "node:zlib";
import { getSetting, updateSetting } from "../db.js";
import type { MailboxRow } from "./crashSending.js";
import { readInbound } from "./plotOutreach.js";

export const POST_KEY = "crash.post";
export interface PostItem { key: string; at: string; folder: string; from: string; subject: string; text: string; kind: "person" | "auto_reply" | "service" | "unsubscribe" }
export interface Report { org: string; day: string; count: number; pass: number; failed?: string[] }
export interface PostState { readAt: string | null; folders: Record<string, number>; known: string[]; items: PostItem[]; reports: Report[]; counts: Record<string, number>; v?: number }
/** Raised when the reader itself was wrong: the last 30 days are then read once more. */
export const READER_VERSION = 2;
const empty = (): PostState => ({ readAt: null, folders: {}, known: [], items: [], reports: [], counts: {}, v: READER_VERSION });
export interface RawPost { key: string; raw: string; at: Date; folder: string; seen: boolean }

const SERVICE = /(^|[._-])(no-?reply|do-?not-?reply|notifications?|mailer|postmaster|mailer-daemon)([._+-]|@)|@([\w-]+\.)*(google|cloudflare|stripe|railway)\.(com|app)$/i;
export const isService = (from: string) => SERVICE.test(from);

/** One receiver's DMARC report: how many of our mails it took in that day, and how many proved to be really ours. */
export function parseDmarc(raw: string): Report | null {
  for (const m of raw.matchAll(/(?:\r?\n){2}([A-Za-z0-9+/=\r\n]{80,})/g)) {
    const b = Buffer.from(m[1], "base64");
    try {
      const xml = b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b).toString("utf8")
        : b.readUInt32LE(0) === 0x04034b50 ? inflateRawSync(b.subarray(30 + b.readUInt16LE(26) + b.readUInt16LE(28))).toString("utf8") : "";
      if (!xml.includes("<feedback")) continue;
      const tag = (s: string, t: string) => new RegExp(`<${t}>\\s*([^<]*?)\\s*</${t}>`, "i").exec(s)?.[1] ?? "";
      let count = 0, pass = 0;
      const failed: string[] = [];
      for (const [rec] of xml.matchAll(/<record>[\s\S]*?<\/record>/gi)) {
        const n = Number(tag(rec, "count")) || 0, ev = /<policy_evaluated>[\s\S]*?<\/policy_evaluated>/i.exec(rec)?.[0] ?? "";
        count += n;
        if (tag(ev, "dkim") === "pass" || tag(ev, "spf") === "pass") pass += n;
        else failed.push(`${n}x ${tag(rec, "source_ip")} dkim ${tag(ev, "dkim")} spf ${tag(ev, "spf")} · ${/<auth_results>[\s\S]*?<\/auth_results>/i.exec(rec)?.[0].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160) ?? ""}`);
      }
      return { org: tag(xml, "org_name").slice(0, 60), day: new Date(Number(tag(xml, "begin")) * 1000).toISOString().slice(0, 10), count, pass, ...(failed.length ? { failed } : {}) };
    } catch { /* another part of the message */ }
  }
  return null;
}

/** Files what was read and returns the raw messages the bounce/reply numbers still have to see. Pure. */
export function filePost(state: PostState, posts: RawPost[], now: Date, folders: Record<string, number>): { state: PostState; fresh: string[] } {
  if (state.v !== READER_VERSION) state = empty();
  const s: PostState = { ...empty(), ...structuredClone(state), folders, readAt: now.toISOString() }, first = !state.readAt, fresh: string[] = [];
  for (const p of posts) {
    if (s.known.includes(p.key)) continue;
    s.known.push(p.key);
    const m = readInbound(p.raw);
    const kind = (m.kind === "reply" || m.kind === "unsubscribe" || m.kind === "auto_reply") && isService(m.from) && !m.token ? "service" : m.kind === "reply" ? "person" : m.kind;
    s.counts[kind] = (s.counts[kind] ?? 0) + 1;
    if (kind === "report") { const r = parseDmarc(p.raw); if (r) s.reports.push(r); continue; }
    if (kind === "person" || kind === "auto_reply" || kind === "service" || kind === "unsubscribe") s.items.push({ key: p.key, at: p.at.toISOString(), folder: p.folder, from: m.from, subject: m.subject.slice(0, 200), text: m.text.slice(0, 1500), kind });
    if (kind === "service") continue;
    // The first round also meets mail the old reader already counted; a counted bounce must not count twice.
    if (first && p.seen && kind !== "person" && kind !== "unsubscribe") continue;
    fresh.push(p.raw);
  }
  s.known = s.known.slice(-3000);
  s.items = s.items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 200);
  s.reports = s.reports.slice(-400);
  return { state: s, fresh };
}

export interface PostReader { (box: MailboxRow, known: Set<string>): Promise<{ posts: RawPost[]; folders: Record<string, number> }> }
/** INBOX and the spam folder, the last 30 days, seen or not; new inbox mail is marked seen like before. */
export const imapPost: PostReader = async (m, known) => {
  const { ImapFlow } = await import("imapflow");
  const env = process.env;
  const c = new ImapFlow({ host: env[m.imapHostEnv!]!, port: 993, secure: true, auth: { user: env[m.imapUserEnv!]!, pass: env[m.imapPassEnv!]! }, logger: false });
  c.on("error", () => undefined);
  await c.connect();
  const posts: RawPost[] = [], folders: Record<string, number> = {};
  try {
    const spam = (await c.list()).find((f) => f.specialUse === "\\Junk")?.path;
    for (const [folder, path] of [["inbox", "INBOX"], ...(spam ? [["spam", spam]] : [])]) {
      const lock = await c.getMailboxLock(path);
      try {
        const v = `${m.address}:${folder}:${c.mailbox ? c.mailbox.uidValidity : 0}`;
        const uids = (await c.search({ since: new Date(Date.now() - 30 * 86_400_000) }, { uid: true })) || [];
        folders[folder] = uids.length;
        const fresh = uids.filter((u) => !known.has(`${v}:${u}`)).slice(0, 100), unread: number[] = [];
        if (fresh.length) for await (const x of c.fetch(fresh.join(","), { source: { maxLength: 300_000 }, uid: true, internalDate: true, flags: true }, { uid: true })) {
          if (!x.source) continue;
          const seen = x.flags?.has("\\Seen") ?? false;
          posts.push({ key: `${v}:${x.uid}`, raw: x.source.toString("utf8"), at: new Date(x.internalDate ?? Date.now()), folder, seen });
          if (!seen && folder === "inbox") unread.push(x.uid);
        }
        if (unread.length) await c.messageFlagsAdd(unread.join(","), ["\\Seen"], { uid: true });
      } finally { lock.release(); }
    }
  } finally { await c.logout().catch(() => undefined); }
  return { posts, folders };
};

export async function readPost(box: MailboxRow, reader: PostReader = imapPost, now = new Date()): Promise<string[]> {
  const before = (await getSetting<PostState>(POST_KEY)) ?? empty();
  const r = await reader(box, new Set(before.v === READER_VERSION ? before.known : []));
  let fresh: string[] = [];
  await updateSetting<PostState>(POST_KEY, (cur) => { const f = filePost(cur ?? empty(), r.posts, now, r.folders); fresh = f.fresh; return f.state; });
  return fresh;
}

export async function postView() {
  const s = { ...empty(), ...((await getSetting<PostState>(POST_KEY)) ?? {}) };
  const failed = s.reports.flatMap((r) => (r.failed ?? []).map((f) => `${r.day} ${r.org}: ${f}`));
  const orgs = new Map<string, { org: string; count: number; pass: number }>();
  for (const r of s.reports) { const o = orgs.get(r.org) ?? { org: r.org, count: 0, pass: 0 }; o.count += r.count; o.pass += r.pass; orgs.set(r.org, o); }
  return { readAt: s.readAt, folders: s.folders, counts: s.counts, items: s.items, received: [...orgs.values()].sort((a, b) => b.count - a.count), failed };
}
