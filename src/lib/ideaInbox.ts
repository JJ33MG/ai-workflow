// "Stuur het naar het lab" (Jarne, 22 Dec: he often forwards a TikTok or Instagram video, or a link, and asks "is dit
// een interessant idee?"). A video or link sent on the dashboard's Ideeën page or to the Telegram bot is analysed by the
// lab: what it shows, the business model behind it, which claims cannot be checked, a verdict against the Idea bar
// (build / adapt / no) and what we can learn from it (format, hook). Pure: routing, robots.txt, page text, the
// analysis schema, the prompt and the 3-line reply.
import { z } from "zod";
import { LAB_ABOUT, UNFAIR_ADVANTAGES, normalizeUrl } from "./ideaLab.js";
import { decodeEntities } from "./demandGaps.js";

/** Largest video the dashboard takes (Jarne's phone videos are rarely larger). */
export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
/** The Telegram Bot API only lets a bot download files up to 20 MB (getFile). */
export const TG_MAX_DOWNLOAD = 20 * 1024 * 1024;
/** Frames taken from a video for the model to look at. */
export const FRAME_COUNT = 12;

// ---------- Telegram routing ----------

export interface TgFile { file_id: string; file_size?: number; mime_type?: string; file_name?: string; duration?: number }
/** The part of a Telegram message the lab cares about. */
export interface TgLabMessage {
  text?: string;
  caption?: string;
  video?: TgFile;
  video_note?: TgFile;
  animation?: TgFile;
  document?: TgFile;
  photo?: unknown[];
}

export type LabRoute =
  | { kind: "video"; fileId: string; name: string; mime: string; size: number | null; note: string; tooBig: boolean }
  | { kind: "link"; url: string; note: string };

const URL_RE = /\bhttps?:\/\/[^\s<>"']+/i;
/** The first web link in a text (trailing punctuation dropped). */
export function extractUrl(text: string | undefined | null): string | null {
  const m = (text ?? "").match(URL_RE)?.[0];
  return m ? m.replace(/[),.;:!?\]]+$/, "") : null;
}

/**
 * Whether a message from Jarne is for the lab: a video (also a forwarded one, a round video note, or a video sent as a
 * file), or a text with a link that is not a /command. Photos, PDFs and other files keep going to the CEO agent.
 */
export function labRoute(msg: TgLabMessage | undefined): LabRoute | null {
  if (!msg) return null;
  const note = (msg.caption ?? "").trim();
  const vid = msg.video ?? msg.video_note ?? msg.animation ?? (msg.document?.mime_type?.startsWith("video/") ? msg.document : undefined);
  if (vid?.file_id) {
    const size = typeof vid.file_size === "number" ? vid.file_size : null;
    return { kind: "video", fileId: vid.file_id, name: (vid.file_name ?? "video.mp4").slice(0, 120), mime: vid.mime_type ?? "video/mp4", size, note: note.slice(0, 500), tooBig: size != null && size > TG_MAX_DOWNLOAD };
  }
  if (msg.photo?.length || msg.document) return null;
  const text = (msg.text ?? "").trim();
  if (!text || text.startsWith("/")) return null;
  const url = extractUrl(text);
  if (!url || !normalizeUrl(url)) return null;
  return { kind: "link", url, note: text.replace(text.match(URL_RE)?.[0] ?? url, "").replace(/\s+/g, " ").trim().slice(0, 500) };
}

// ---------- links: robots.txt, oEmbed, page text ----------

/** Our crawler's name in robots.txt groups. */
export const INBOX_UA = "brain-idea-lab";

/**
 * Whether robots.txt lets us fetch `path`: the group for our name, else the "*" group; the longest matching rule wins
 * and Allow wins a tie (RFC 9309). `*` and `$` are supported. An empty or missing file allows everything.
 */
export function robotsAllows(robotsTxt: string, path: string, ua = INBOX_UA): boolean {
  const groups: { agents: string[]; rules: { allow: boolean; path: string }[] }[] = [];
  let cur: (typeof groups)[number] | null = null;
  let lastWasAgent = false;
  for (const raw of robotsTxt.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const val = m[2].trim();
    if (key === "user-agent") {
      if (!cur || !lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(val.toLowerCase());
      lastWasAgent = true;
    } else if ((key === "allow" || key === "disallow") && cur) {
      lastWasAgent = false;
      if (val || key === "allow") cur.rules.push({ allow: key === "allow", path: val });
    } else lastWasAgent = false;
  }
  const mine = groups.filter((g) => g.agents.some((a) => a !== "*" && ua.toLowerCase().includes(a)));
  const rules = (mine.length ? mine : groups.filter((g) => g.agents.includes("*"))).flatMap((g) => g.rules);
  let best: { allow: boolean; len: number } | null = null;
  for (const r of rules) {
    if (!r.path) continue;
    const re = new RegExp(`^${r.path.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*").replace(/\\\$$/, "$")}`);
    if (!re.test(path)) continue;
    const len = r.path.length;
    if (!best || len > best.len || (len === best.len && r.allow)) best = { allow: r.allow, len };
  }
  return best ? best.allow : true;
}

/** The official public oEmbed endpoint for a link, when the platform has one without a key (TikTok, YouTube, Vimeo). */
export function oembedFor(url: string): { provider: string; url: string } | null {
  let host: string;
  try { host = new URL(url).hostname.replace(/^www\.|^m\./, ""); } catch { return null; }
  const enc = encodeURIComponent(url);
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) return { provider: "TikTok", url: `https://www.tiktok.com/oembed?url=${enc}` };
  if (host === "youtube.com" || host === "youtu.be") return { provider: "YouTube", url: `https://www.youtube.com/oembed?format=json&url=${enc}` };
  if (host === "vimeo.com") return { provider: "Vimeo", url: `https://vimeo.com/api/oembed.json?url=${enc}` };
  return null;
}

/** Platforms we never fetch pages of (login walls; their terms forbid it): only the link itself and Jarne's note are used. */
export const NO_FETCH_HOSTS = ["instagram.com", "facebook.com", "fb.watch", "threads.net", "linkedin.com"];
export const isNoFetch = (url: string) => {
  try { const h = new URL(url).hostname.replace(/^www\.|^m\./, ""); return NO_FETCH_HOSTS.some((x) => h === x || h.endsWith(`.${x}`)); } catch { return false; }
};

/** oEmbed answer -> the parts we use. */
export function parseOembed(body: unknown): { title: string; author: string; thumbnail: string | null } | null {
  const b = body as Record<string, unknown> | null;
  if (!b || typeof b !== "object") return null;
  const title = typeof b.title === "string" ? b.title.trim() : "";
  const author = typeof b.author_name === "string" ? b.author_name.trim() : "";
  if (!title && !author) return null;
  return { title, author, thumbnail: typeof b.thumbnail_url === "string" && /^https:\/\//.test(b.thumbnail_url) ? b.thumbnail_url : null };
}

/** A page's title, description, preview image and readable text (scripts, styles and tags dropped). */
export function pageText(html: string, max = 6000): { title: string; description: string; image: string | null; text: string } {
  const meta = (name: string) => {
    const re = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*>`, "i");
    const tag = html.match(re)?.[0] ?? "";
    return decodeEntities(tag.match(/content=["']([^"']*)["']/i)?.[1] ?? "").trim();
  };
  const title = meta("og:title") || decodeEntities(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").replace(/\s+/g, " ").trim();
  const description = meta("og:description") || meta("description");
  const img = meta("og:image");
  const text = decodeEntities(html
    .replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/(p|div|li|h[1-6]|br|tr|section|article)>/gi, "\n")
    .replace(/<[^>]+>/g, " "))
    .replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").replace(/\n{2,}/g, "\n").trim();
  return { title: title.slice(0, 200), description: description.slice(0, 400), image: /^https:\/\//.test(img) ? img : null, text: text.slice(0, max) };
}

// ---------- video frames ----------

/** Evenly spread moments (seconds) to take `n` frames from a video of `duration` seconds, never the very first black frame. */
export function frameTimes(duration: number, n = FRAME_COUNT): number[] {
  if (!(duration > 0)) return [0];
  const count = Math.max(1, Math.min(n, Math.ceil(duration * 2)));
  return Array.from({ length: count }, (_, i) => Math.round(((i + 0.5) * duration * 1000) / count) / 1000);
}

// ---------- the analysis ----------

export const VERDICTS = ["build", "adapt", "no"] as const;
export type Verdict = (typeof VERDICTS)[number];
export const VERDICT_NL: Record<Verdict, string> = { build: "✅ Bouwen", adapt: "🔁 Aanpassen", no: "❌ Nee" };

export const InboxSchema = z.object({
  title: z.string().describe("A short Dutch title of what was sent, max 10 words"),
  shows: z.string().describe("What it shows or says, concretely (Dutch, max 60 words)"),
  businessModel: z.string().describe("The business model behind it: who pays whom, for what, how much if stated (Dutch, max 50 words)"),
  claims: z.array(z.object({ claim: z.string(), verifiable: z.boolean(), why: z.string() })).max(6)
    .describe("The money or result claims it makes; verifiable=false for income screenshots, 'I made $X' and other claims nobody can check"),
  verdict: z.enum(VERDICTS).describe("build = meets the Idea bar as is; adapt = the core is useful but must change to meet it; no = does not"),
  why: z.string().describe("Why that verdict, against the Idea bar (Dutch, max 50 words)"),
  adaptation: z.string().describe("With 'adapt' or 'build': the version we would make (buyer, product, price); else empty"),
  learn: z.object({ format: z.string(), hook: z.string() }).describe("What we can learn for our own videos/products: the format and the hook of the first seconds (Dutch)"),
});
export type InboxAnalysis = z.infer<typeof InboxSchema>;

export const IDEA_BAR =
  "The Idea bar (Jarne, 17 Dec): as good as Crash Explainer: a professional business buyer with money and a recurring, costly problem, " +
  "$300-1,500 per job, made fast by our own production (animation, video, data, AI); not $9 subscriptions for hobbyists. Needing an own audience " +
  "is not a blocker. Basic (anyone can copy it in an afternoon), unproven (nobody pays for anything similar), local (one small country) and " +
  "ban-risk (against a platform's terms) block. Start costs must stay low: at most €100/month or €300 one-off before the first sale. " +
  "Most viral 'side hustle' videos sell a dream: treat income claims as unverifiable unless there is outside proof.";

/** The analyst's system prompt (a function: lib/telegram.ts imports this module early, before lib/ideaLab.ts is ready). */
export const inboxSystem = () => `You are the idea lab's analyst. ${LAB_ABOUT}\n\nOur unfair advantages:\n${UNFAIR_ADVANTAGES.map((a) => `- ${a}`).join("\n")}\n\n${IDEA_BAR}\n\n` +
  "Jarne forwarded something he saw (a video or a link) and asks whether it is an interesting idea. Judge it honestly in Dutch. " +
  "Use only what is in the material; when frames, transcript or page text are missing, say what you could not see instead of guessing.";

export interface InboxMaterial {
  kind: "video" | "link";
  url?: string | null;
  note?: string;
  /** Spoken text (local transcription), when there is one. */
  transcript?: string | null;
  /** Why there is no transcript (no speech model, no audio). */
  transcriptNote?: string | null;
  frames?: number;
  duration?: number | null;
  page?: { title?: string; description?: string; text?: string; author?: string; provider?: string } | null;
  /** What could not be read (robots.txt, login wall, a failed fetch). */
  limits?: string[];
}

export function inboxPrompt(m: InboxMaterial): string {
  const parts = [`Jarne sent a ${m.kind === "video" ? "video" : "link"}${m.url ? `: ${m.url}` : ""}.`];
  if (m.note) parts.push(`His note: "${m.note}"`);
  if (m.kind === "video") parts.push(`${m.frames ?? 0} frames from the video are shown above, in order${m.duration ? ` (length ${Math.round(m.duration)} s)` : ""}; read any text on screen from them.`);
  if (m.transcript) parts.push(`What is said (local transcription, English model; may be rough):\n${m.transcript.slice(0, 6000)}`);
  else if (m.kind === "video") parts.push(`No transcript: ${m.transcriptNote ?? "none available"}. Judge from the frames and the text on screen only.`);
  if (m.page) {
    const p = m.page;
    parts.push([p.provider ? `Platform: ${p.provider}` : "", p.author ? `Author: ${p.author}` : "", p.title ? `Title: ${p.title}` : "", p.description ? `Description: ${p.description}` : "",
      p.text ? `Page text:\n${p.text}` : ""].filter(Boolean).join("\n"));
  }
  if (m.limits?.length) parts.push(`Could not read: ${m.limits.join("; ")}.`);
  parts.push("Answer with: title, shows, businessModel, claims (each money/result claim, verifiable or not and why), verdict (build/adapt/no) and why against the Idea bar, adaptation, learn (format and hook).");
  return parts.join("\n\n");
}

/** The answer in Telegram: three short lines and the dashboard link. */
export function verdictReply(a: Pick<InboxAnalysis, "title" | "verdict" | "why" | "businessModel" | "claims">, link: string): string {
  const unverifiable = a.claims.filter((c) => !c.verifiable).length;
  const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
  return [
    `🧪 ${VERDICT_NL[a.verdict]}: ${cut(a.title, 80)}`,
    `💰 ${cut(a.businessModel, 140)}${unverifiable ? ` (${unverifiable} claim${unverifiable === 1 ? "" : "s"} niet te checken)` : ""}`,
    `🧭 ${cut(a.why, 160)}`,
    link,
  ].join("\n");
}

/** What the inbox row stores in `analysis`. */
export interface InboxRecord {
  status: "pending" | "done" | "failed";
  kind: "video" | "link";
  origin: "telegram" | "dashboard";
  note?: string;
  file?: string | null;
  name?: string | null;
  link?: string | null;
  /** Reply in Telegram when done (only for something Jarne sent there). */
  reply?: boolean;
  result?: InboxAnalysis;
  frames?: number;
  transcript?: string | null;
  limits?: string[];
  error?: string;
  at: string;
  doneAt?: string;
}

/** The dedupe key of a link (tracking parameters and "www." dropped). */
export const normalizeInboxLink = (raw: string) => normalizeUrl(raw);
