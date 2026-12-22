// "Stuur het naar het lab" (Jarne, 22 Dec): a video or link Jarne sends on the Ideeën page or to the Telegram bot is
// stored as IdeaEvidence of kind "inbox" and analysed as a task (scout:idea_inbox), so a long video never blocks the
// bot and a failure is retried:
//   video  ~12 frames (ffmpeg) + the spoken text when the free local Whisper model works (else frames + on-screen text)
//   link   the platform's official oEmbed (TikTok, YouTube, Vimeo) with its thumbnail, or the page itself when robots.txt
//          allows it; Instagram/Facebook pages are never fetched (login wall)
// then one vision-capable model call through askJson (daily budget enforced there) writes what it shows, the business
// model, unverifiable claims, a verdict against the Idea bar and what we can learn. A Telegram item gets a 3-line reply.
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { config } from "../config.js";
import { db } from "../db.js";
import { askJson } from "../lib/claude.js";
import {
  INBOX_UA, inboxSystem, type InboxAnalysis, type LabRoute, type InboxMaterial, type InboxRecord, InboxSchema, inboxPrompt, isNoFetch, normalizeInboxLink,
  oembedFor, pageText, parseOembed, robotsAllows, verdictReply,
} from "../lib/ideaInbox.js";
import { feedbackLink } from "../lib/ideaFeedback.js";
import { type SafeResponse, safeFetch } from "../lib/safeFetch.js";
import { enqueue } from "../lib/tasks.js";
import type { TaskContext } from "./types.js";

export const INBOX_AGENT = "scout";
export const inboxDir = () => path.resolve(config.storageDir, "inbox");
const UA = `Mozilla/5.0 (compatible; ${INBOX_UA}/1.0; read-only)`;

export interface InboxDeps {
  json: typeof askJson;
  /** A guarded GET (https only, no private addresses, byte cap). */
  get: (url: string, maxBytes: number) => Promise<SafeResponse>;
  frames: (file: string) => Promise<{ frames: Buffer[]; duration: number; audio: boolean }>;
  /** The spoken text, or null with the reason. */
  transcribe: (file: string) => Promise<{ text: string | null; note: string | null }>;
  /** Sends a reply to Jarne in Telegram. */
  reply: (text: string) => Promise<void>;
  toPng: (img: Buffer) => Promise<Buffer>;
}

export const realInboxDeps: InboxDeps = {
  json: askJson,
  get: (url, maxBytes) => safeFetch(url, { maxBytes, truncate: true, timeoutMs: 15_000, headers: { "user-agent": UA, accept: "text/html,application/json;q=0.9,*/*;q=0.5" } }),
  frames: async (file) => (await import("../lib/videoFrames.js")).extractFrames(file),
  transcribe: async (file) => {
    try {
      const { transcribe } = await import("../lib/transcribe.js");
      const segs = await transcribe(file, config.storageDir, 600);
      const text = segs.map((s) => s.text).join(" ").replace(/\s+/g, " ").trim();
      return text ? { text, note: null } : { text: null, note: "niets verstaanbaars gezegd (of alleen muziek)" };
    } catch (err) {
      return { text: null, note: `geen lokale transcriptie beschikbaar (${(err as Error).message.slice(0, 100)})` };
    }
  },
  reply: async (text) => {
    const { sendText } = await import("../lib/telegram.js");
    await sendText(text);
    const { noteReply } = await import("../lib/notify.js");
    await noteReply("idea_inbox", text.split("\n")[0]);
  },
  toPng: (img) => sharp(img).resize({ width: 640, withoutEnlargement: true }).png().toBuffer(),
};

export const inboxLink = (id: string) => `${feedbackLink(config.publicUrl)}?inbox=${encodeURIComponent(id)}`;

const record = (r: unknown) => r as InboxRecord;

/** A video Jarne sent: stored on disk (by its hash: the same video twice is one item) and queued for analysis. */
export async function addInboxVideo(buf: Buffer, o: { name: string; origin: InboxRecord["origin"]; note?: string; reply?: boolean; now?: Date }) {
  const now = o.now ?? new Date();
  const hash = createHash("sha256").update(buf).digest("hex").slice(0, 24);
  const url = `inbox:video:${hash}`;
  const existing = await db.ideaEvidence.findUnique({ where: { url } });
  if (existing) return { id: existing.id, existing: true, analysis: record(existing.analysis) };
  const ext = (path.extname(o.name).toLowerCase().match(/^\.(mp4|mov|webm|m4v|mkv|avi|3gp)$/)?.[0]) ?? ".mp4";
  await mkdir(inboxDir(), { recursive: true });
  const file = path.join(inboxDir(), `${hash}${ext}`);
  await writeFile(file, buf);
  const analysis: InboxRecord = { status: "pending", kind: "video", origin: o.origin, note: o.note ?? "", file: path.basename(file), name: o.name.slice(0, 120), reply: !!o.reply, at: now.toISOString() };
  const row = await db.ideaEvidence.create({ data: { url, kind: "inbox", what: `Video van Jarne: ${o.name}`.slice(0, 400), payer: "nog te analyseren", amount: "wacht op analyse",
    dated: now.toISOString().slice(0, 10), sector: "inbox", source: `inbox:${o.origin}`, analysis: analysis as object } });
  await enqueue(INBOX_AGENT, "idea_inbox", { id: row.id }, { maxAttempts: 2 });
  return { id: row.id, existing: false, analysis };
}

/** A link Jarne sent: one item per (normalised) link, queued for analysis. */
export async function addInboxLink(raw: string, o: { origin: InboxRecord["origin"]; note?: string; reply?: boolean; now?: Date }) {
  const now = o.now ?? new Date();
  const url = normalizeInboxLink(raw);
  if (!url) throw new Error("geen geldige http(s)-link");
  const existing = await db.ideaEvidence.findUnique({ where: { url } });
  if (existing && existing.kind === "inbox") return { id: existing.id, existing: true, analysis: record(existing.analysis) };
  const analysis: InboxRecord = { status: "pending", kind: "link", origin: o.origin, note: o.note ?? "", link: raw.slice(0, 1000), reply: !!o.reply, at: now.toISOString() };
  // A link the bank already has as a trend or money example gets its own inbox row under a marked URL.
  const key = existing ? `${url}#inbox` : url;
  const row = await db.ideaEvidence.upsert({ where: { url: key }, update: {}, create: { url: key, kind: "inbox", what: `Link van Jarne: ${url}`.slice(0, 400), payer: "nog te analyseren",
    amount: "wacht op analyse", dated: now.toISOString().slice(0, 10), sector: "inbox", source: `inbox:${o.origin}`, analysis: analysis as object } });
  await enqueue(INBOX_AGENT, "idea_inbox", { id: row.id }, { maxAttempts: 2 });
  return { id: row.id, existing: false, analysis };
}

/** What a link lets us read: oEmbed (official), else the page when robots.txt allows it. Never a login-walled page. */
export async function readLink(link: string, deps: Pick<InboxDeps, "get" | "toPng">): Promise<{ page: InboxMaterial["page"]; images: Buffer[]; limits: string[] }> {
  const limits: string[] = [];
  const images: Buffer[] = [];
  const image = async (u: string | null) => {
    if (!u) return;
    try {
      const r = await deps.get(u, 5 * 1024 * 1024);
      if (r.ok && /^image\//.test(r.headers.get("content-type") ?? "")) images.push(await deps.toPng(r.body));
    } catch { limits.push("voorbeeldbeeld niet op te halen"); }
  };
  if (isNoFetch(link)) {
    limits.push("Instagram/Facebook-pagina's worden niet opgehaald (alleen met inloggen); stuur de video zelf door voor een volledige analyse");
    return { page: null, images, limits };
  }
  const oe = oembedFor(link);
  if (oe) {
    try {
      const r = await deps.get(oe.url, 256 * 1024);
      const o = r.ok ? parseOembed(JSON.parse(r.body.toString("utf8"))) : null;
      if (o) {
        await image(o.thumbnail);
        limits.push(`alleen titel en voorbeeldbeeld via de officiële ${oe.provider}-oEmbed; de video zelf wordt niet gedownload (stuur het bestand door voor beelden en gesproken tekst)`);
        return { page: { provider: oe.provider, title: o.title, author: o.author }, images, limits };
      }
      limits.push(`${oe.provider}-oEmbed gaf niets (HTTP ${r.status}): verwijderd of privé?`);
    } catch (err) { limits.push(`${oe.provider}-oEmbed mislukt: ${(err as Error).message.slice(0, 80)}`); }
    return { page: { provider: oe.provider }, images, limits };
  }
  const u = new URL(link);
  let allowed = false;
  try {
    const r = await deps.get(`${u.origin}/robots.txt`, 256 * 1024);
    allowed = r.status >= 400 && r.status < 500 ? true : r.ok ? robotsAllows(r.body.toString("utf8"), `${u.pathname}${u.search}`) : false;
    if (!allowed) limits.push(r.ok ? "robots.txt van de site verbiedt het ophalen van deze pagina" : `robots.txt niet te lezen (HTTP ${r.status})`);
  } catch (err) { limits.push(`robots.txt niet te lezen: ${(err as Error).message.slice(0, 80)}`); }
  if (!allowed) return { page: null, images, limits };
  try {
    const r = await deps.get(link, 2 * 1024 * 1024);
    if (!r.ok) { limits.push(`pagina gaf HTTP ${r.status}`); return { page: null, images, limits }; }
    if (!/html|text\/plain/.test(r.headers.get("content-type") ?? "text/html")) { limits.push(`geen webpagina (${r.headers.get("content-type")})`); return { page: null, images, limits }; }
    const p = pageText(r.body.toString("utf8"));
    await image(p.image);
    return { page: { title: p.title, description: p.description, text: p.text }, images, limits };
  } catch (err) {
    limits.push(`pagina niet op te halen: ${(err as Error).message.slice(0, 80)}`);
    return { page: null, images, limits };
  }
}

/** The task: analyse one inbox item, store the verdict, and answer in Telegram when it came from there. Safe to re-run. */
export async function analyseInbox(id: string, o: { deps?: InboxDeps; now?: Date; log?: TaskContext["log"]; taskId?: string } = {}) {
  const deps = o.deps ?? realInboxDeps;
  const now = o.now ?? new Date();
  const row = await db.ideaEvidence.findUnique({ where: { id } });
  if (!row || row.kind !== "inbox") return { skipped: "niet gevonden" };
  const rec = record(row.analysis);
  if (rec.status === "done") return { skipped: "al geanalyseerd" };

  let material: InboxMaterial;
  let images: Buffer[] = [];
  try {
    if (rec.kind === "video") {
      const file = path.join(inboxDir(), path.basename(rec.file ?? ""));
      const f = await deps.frames(file);
      images = f.frames;
      const t = f.audio ? await deps.transcribe(file) : { text: null, note: "de video heeft geen geluid" };
      material = { kind: "video", note: rec.note, frames: f.frames.length, duration: f.duration, transcript: t.text, transcriptNote: t.note };
    } else {
      const r = await readLink(rec.link ?? row.url, deps);
      images = r.images;
      material = { kind: "link", url: rec.link ?? row.url, note: rec.note, page: r.page, limits: r.limits };
    }
  } catch (err) {
    const failed: InboxRecord = { ...rec, status: "failed", error: (err as Error).message.slice(0, 200) };
    await db.ideaEvidence.update({ where: { id }, data: { analysis: failed as object, amount: "analyse mislukt" } });
    if (rec.reply) await deps.reply(`🧪 Kon het niet bekijken: ${failed.error}\n${inboxLink(id)}`).catch(() => {});
    await o.log?.warn(`Ideeënlab-inbox: ${failed.error}`, { id }, o.taskId);
    return { failed: failed.error };
  }

  const a: InboxAnalysis = await deps.json({ agentId: INBOX_AGENT, purpose: "idea_inbox", model: config.models.mid, effort: "medium", maxTokens: 6000, schema: InboxSchema,
    system: inboxSystem(), prompt: inboxPrompt(material), images });
  const done: InboxRecord = { ...rec, status: "done", result: a, frames: material.frames ?? images.length, transcript: material.transcript ?? null,
    limits: [...(material.limits ?? []), ...(material.kind === "video" && !material.transcript ? [`geen gesproken tekst: ${material.transcriptNote ?? "onbekend"}`] : [])], doneAt: now.toISOString() };
  await db.ideaEvidence.update({ where: { id }, data: {
    what: `${a.title} — ${a.shows}`.slice(0, 400), payer: a.businessModel.slice(0, 200), amount: `oordeel: ${a.verdict}`.slice(0, 120),
    demand: a.why.slice(0, 400), answers: a.learn.hook.slice(0, 200), analysis: done as object,
  } });
  if (rec.reply) await deps.reply(verdictReply(a, inboxLink(id))).catch(async (err) => { await o.log?.warn(`Ideeënlab-inbox: antwoord niet verstuurd: ${(err as Error).message}`, undefined, o.taskId); });
  await o.log?.info(`Ideeënlab-inbox: ${a.verdict} — ${a.title}`, { id, verdict: a.verdict }, o.taskId);
  return { verdict: a.verdict, title: a.title };
}

/** The Ideeën page's inbox: newest first. */
export async function inboxView(take = 20) {
  const rows = await db.ideaEvidence.findMany({ where: { kind: "inbox" }, orderBy: { createdAt: "desc" }, take });
  return rows.map((r) => {
    const a = record(r.analysis) ?? ({} as InboxRecord);
    return { id: r.id, at: r.createdAt, kind: a.kind, origin: a.origin, status: a.status, note: a.note ?? "", name: a.name ?? null,
      link: a.kind === "link" ? (a.link ?? r.url) : null, result: a.result ?? null, limits: a.limits ?? [], transcript: a.transcript ? a.transcript.slice(0, 1500) : null,
      frames: a.frames ?? null, error: a.error ?? null };
  });
}

const ACK_VIDEO = "📥 Naar het lab: ik bekijk de beelden en wat er gezegd wordt; het oordeel volgt hier.";
const ACK_LINK = "📥 Naar het lab: ik lees de link na; het oordeel volgt hier.";

/**
 * What the bot does with a video or link from Jarne (lib/telegram.ts calls it): a video above Telegram's 20 MB bot
 * limit is refused with the way round (the Ideeën page takes 100 MB); otherwise the item is stored and queued, and the
 * answer is the acknowledgement (or the earlier verdict when he sends the same thing again).
 */
export async function labFromTelegram(route: LabRoute, download: (fileId: string) => Promise<Buffer>, now = new Date()): Promise<string> {
  if (route.kind === "video") {
    if (route.tooBig) return `📥 Deze video is te groot voor de Telegram-bot (max 20 MB). Zet hem op de Ideeën-pagina (tot 100 MB): ${feedbackLink(config.publicUrl)}`;
    const r = await addInboxVideo(await download(route.fileId), { name: route.name, origin: "telegram", note: route.note, reply: true, now });
    return r.existing ? earlier(r.id, r.analysis) : ACK_VIDEO;
  }
  const r = await addInboxLink(route.url, { origin: "telegram", note: route.note, reply: true, now });
  return r.existing ? earlier(r.id, r.analysis) : ACK_LINK;
}

function earlier(id: string, a: InboxRecord | null): string {
  if (a?.status === "done" && a.result) return `Dit had het lab al bekeken:\n${verdictReply(a.result, inboxLink(id))}`;
  return `Dit staat al in het lab (${a?.status === "failed" ? "analyse mislukt" : "analyse loopt"}): ${inboxLink(id)}`;
}
