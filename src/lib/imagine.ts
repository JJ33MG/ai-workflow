// AI pictures and short AI video shots for the videos (12 Dec: a new look for The Black Box Files, cheap enough for
// 10-minute episodes): realistic stills from xAI's cheapest image model, animated locally for free, and a few short
// video shots from its cheapest video model for the key moments. The key stays on the server; the result is kept on
// our own storage (/files/videos/...), because xAI's links are temporary.
// Docs (read 12 Dec): https://docs.grok.com/developers/rest-api-reference/inference/images and .../videos.
// Prices (https://docs.grok.com/developers/pricing, 12 Dec): grok-imagine-image $0.02 per 1K image ($0.002 per input
// image); grok-imagine-video-1.5-lite $0.02/s at 480p, $0.03/s at 720p ($0.01 per input image).
// Hard cap per day in US cents: setting `imagine.dailyCapCents` (default 250). Only Jarne raises it; the Brain never does.
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import { db, getSetting, setSetting, updateSetting } from "../db.js";
import { assertApiBudget, recordCost } from "./budget.js";
import { costBusinessId } from "./costBusiness.js";
import { startOfDay } from "./money.js";
import { saveVideo, videosDir } from "./videoPosts.js";

const API = "https://api.x.ai/v1";
export const IMAGE_MODEL = "grok-imagine-image";
export const VIDEO_MODEL = "grok-imagine-video-1.5-lite";
export const CATEGORY = "grok_imagine";
export const CAP_KEY = "imagine.dailyCapCents";
export const DEFAULT_CAP_CENTS = 250;
const JOBS_KEY = "imagine.jobs";

/** US cents per output image, per input (reference) image, and per video second by resolution. */
export const PRICE = { image: 2, imageInput: 0.2, videoInput: 1, videoPerSecond: { "480p": 2, "720p": 3 } as Record<VideoResolution, number> };
export type VideoResolution = "480p" | "720p";
const ASPECTS = new Set(["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3"]);
export const MAX_IMAGES_PER_CALL = 4;
export const MAX_VIDEO_SECONDS = 8;

/** xAI reports cost in ticks of 10^-10 USD; this is US cents. */
export const ticksToCents = (ticks: number | undefined) => (ticks ?? 0) / 1e8;

export interface Deps {
  fetch: typeof fetch;
  apiKey: string;
  now: () => Date;
  saveImage: (buf: Buffer, ext: string) => Promise<{ name: string; url: string }>;
  saveVideo: (buf: Buffer) => Promise<{ name: string; url: string }>;
}

async function saveImageFile(buf: Buffer, ext: string): Promise<{ name: string; url: string }> {
  const dir = videosDir();
  await mkdir(dir, { recursive: true });
  const name = `imagine-${randomBytes(8).toString("hex")}.${ext}`;
  await writeFile(path.join(dir, name), buf);
  return { name, url: `${config.publicUrl.replace(/\/$/, "")}/files/videos/${name}` };
}

const realDeps = (): Deps => ({ fetch, apiKey: config.grok.apiKey, now: () => new Date(), saveImage: saveImageFile, saveVideo: (b) => saveVideo(b) });

/** What the image and video calls spent today, in US cents. */
export async function spentTodayCents(now = new Date()): Promise<number> {
  const rows = await db.cost.findMany({ where: { category: CATEGORY, occurredAt: { gte: startOfDay(now, config.timezone) } }, select: { amountCents: true } });
  return rows.reduce((s, r) => s + r.amountCents, 0);
}

export async function dailyCapCents(): Promise<number> {
  const v = Number(await getSetting<number>(CAP_KEY));
  return Number.isFinite(v) && v > 0 ? v : DEFAULT_CAP_CENTS;
}

/** Refuses before a call that could take today's spend above the cap (and above the shared daily API budget). */
async function assertRoom(estimateCents: number, now: Date): Promise<void> {
  await assertApiBudget();
  const [spent, cap] = await Promise.all([spentTodayCents(now), dailyCapCents()]);
  if (spent + estimateCents > cap) {
    throw new Error(`Imagine-daglimiet: vandaag $${(spent / 100).toFixed(2)} uitgegeven, deze opdracht ~$${(estimateCents / 100).toFixed(2)}, grens $${(cap / 100).toFixed(2)}`);
  }
}

async function xai(deps: Deps, method: "GET" | "POST", p: string, body?: unknown): Promise<{ status: number; json: Record<string, unknown> }> {
  const res = await deps.fetch(`${API}${p}`, {
    method,
    headers: { authorization: `Bearer ${deps.apiKey}`, ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`xAI ${res.status}: ${text.slice(0, 300)}`);
  return { status: res.status, json: text ? (JSON.parse(text) as Record<string, unknown>) : {} };
}

async function download(deps: Deps, url: string): Promise<Buffer> {
  const res = await deps.fetch(url);
  if (!res.ok) throw new Error(`download ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

/** `businessId`: the business the picture or shot is for (e.g. black-box-files); its cost is counted there. */
export interface ImageRequest { prompt: string; aspectRatio?: string; n?: number; imageUrl?: string; agentId?: string; note?: string; businessId?: string }

/** The business a request names (older names mapped), null for none; an unknown one is refused, not guessed. */
function requestBusiness(name: unknown): string | null {
  if (name == null || name === "") return null;
  const id = costBusinessId(String(name));
  if (!id) throw new Error(`businessId onbekend: ${String(name).slice(0, 40)}`);
  return id;
}

/** Checks and normalises an image request; throws a readable error. */
export function imageBody(r: ImageRequest): { path: string; body: Record<string, unknown>; estimateCents: number; n: number; businessId: string | null } {
  const prompt = String(r.prompt ?? "").trim();
  if (!prompt) throw new Error("prompt ontbreekt");
  if (prompt.length > 4000) throw new Error("prompt is te lang (max 4000 tekens)");
  const n = Math.max(1, Math.min(MAX_IMAGES_PER_CALL, Math.floor(Number(r.n ?? 1)) || 1));
  if (r.aspectRatio && !ASPECTS.has(r.aspectRatio)) throw new Error(`aspectRatio moet een van ${[...ASPECTS].join(", ")} zijn`);
  const body: Record<string, unknown> = { model: IMAGE_MODEL, prompt, n, response_format: "b64_json" };
  if (r.aspectRatio) body.aspect_ratio = r.aspectRatio;
  if (r.imageUrl) {
    if (!/^https:\/\//.test(r.imageUrl)) throw new Error("imageUrl moet een https-adres zijn");
    body.image = { url: r.imageUrl, type: "image_url" };
  }
  const businessId = requestBusiness(r.businessId);
  return { path: r.imageUrl ? "/images/edits" : "/images/generations", body, n, estimateCents: n * PRICE.image + (r.imageUrl ? PRICE.imageInput : 0), businessId };
}

/** Generates (or, with imageUrl, edits from a reference) 1-4 images, keeps them and records the cost. */
export async function generateImages(r: ImageRequest, d: Partial<Deps> = {}): Promise<{ urls: string[]; costCents: number }> {
  const deps = { ...realDeps(), ...d };
  if (!deps.apiKey) throw new Error("XAI_API_KEY ontbreekt");
  const req = imageBody(r);
  const now = deps.now();
  await assertRoom(req.estimateCents, now);
  const { json } = await xai(deps, "POST", req.path, req.body);
  const data = (json.data as { b64_json?: string | null; url?: string | null; mime_type?: string }[] | undefined) ?? [];
  const usage = json.usage as { cost_in_usd_ticks?: number } | undefined;
  const costCents = usage?.cost_in_usd_ticks != null ? ticksToCents(usage.cost_in_usd_ticks) : req.estimateCents;
  // The cost is recorded before anything else can fail: xAI has already billed it.
  await recordCost({ agentId: r.agentId ?? "marketing", category: CATEGORY, amountCents: costCents, currency: "USD", note: r.note ?? `image x${req.n}`, data: { model: IMAGE_MODEL, prompt: req.body.prompt, usage }, occurredAt: now, businessId: req.businessId });
  const urls: string[] = [];
  for (const item of data) {
    const buf = item.b64_json ? Buffer.from(item.b64_json, "base64") : item.url ? await download(deps, item.url) : null;
    if (!buf) continue;
    const ext = item.mime_type === "image/png" ? "png" : "jpg";
    urls.push((await deps.saveImage(buf, ext)).url);
  }
  if (!urls.length) throw new Error("xAI gaf geen afbeelding terug (moderatie?)");
  return { urls, costCents };
}

export interface VideoRequest { prompt?: string; imageUrl?: string; duration?: number; resolution?: string; aspectRatio?: string; agentId?: string; note?: string; businessId?: string }
interface Job { requestId: string; estimateCents: number; startedAt: string; agentId: string; note: string; businessId?: string | null; url?: string; costCents?: number; failed?: string }

export function videoBody(r: VideoRequest): { body: Record<string, unknown>; estimateCents: number; businessId: string | null } {
  const prompt = String(r.prompt ?? "").trim();
  if (!prompt && !r.imageUrl) throw new Error("prompt of imageUrl ontbreekt");
  const duration = Math.floor(Number(r.duration ?? 5));
  if (!(duration >= 1 && duration <= MAX_VIDEO_SECONDS)) throw new Error(`duration moet 1 tot ${MAX_VIDEO_SECONDS} seconden zijn`);
  const resolution = (r.resolution ?? "480p") as VideoResolution;
  if (!(resolution in PRICE.videoPerSecond)) throw new Error("resolution moet 480p of 720p zijn");
  if (r.aspectRatio && !ASPECTS.has(r.aspectRatio)) throw new Error(`aspectRatio moet een van ${[...ASPECTS].join(", ")} zijn`);
  const body: Record<string, unknown> = { model: VIDEO_MODEL, duration, resolution };
  if (prompt) body.prompt = prompt.slice(0, 4000);
  if (r.aspectRatio) body.aspect_ratio = r.aspectRatio;
  if (r.imageUrl) {
    if (!/^https:\/\//.test(r.imageUrl)) throw new Error("imageUrl moet een https-adres zijn");
    body.image = { url: r.imageUrl };
  }
  return { body, estimateCents: duration * PRICE.videoPerSecond[resolution] + (r.imageUrl ? PRICE.videoInput : 0), businessId: requestBusiness(r.businessId) };
}

const jobs = async () => (await getSetting<Record<string, Job>>(JOBS_KEY)) ?? {};
/** Stores one job record. Under the setting's row lock (updateSetting): 23 Dec, five shots started in parallel lost one
 * record with a plain read-modify-write, so its status call answered "onbekende video-opdracht" after xAI billed it. */
export async function saveJob(job: Job): Promise<void> {
  await updateSetting<Record<string, Job>>(JOBS_KEY, (cur) => {
    const all = { ...(cur ?? {}), [job.requestId]: job };
    // keep the last 100
    const keep = Object.values(all).sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, 100);
    return Object.fromEntries(keep.map((j) => [j.requestId, j]));
  });
}

/**
 * Starts a video shot. The price-list cost is recorded at the start (so the cap counts a running job); when the job is
 * done, the difference with what xAI reports is recorded as a correction.
 */
export async function startVideo(r: VideoRequest, d: Partial<Deps> = {}): Promise<{ requestId: string; estimateCents: number }> {
  const deps = { ...realDeps(), ...d };
  if (!deps.apiKey) throw new Error("XAI_API_KEY ontbreekt");
  const { body, estimateCents, businessId } = videoBody(r);
  const now = deps.now();
  await assertRoom(estimateCents, now);
  const { json } = await xai(deps, "POST", "/videos/generations", body);
  const requestId = String(json.request_id ?? "");
  if (!requestId) throw new Error("xAI gaf geen request_id terug");
  const agentId = r.agentId ?? "marketing";
  const note = r.note ?? `video ${body.duration}s ${body.resolution}`;
  await recordCost({ agentId, category: CATEGORY, amountCents: estimateCents, currency: "USD", note, data: { model: VIDEO_MODEL, requestId, estimate: true, prompt: body.prompt }, occurredAt: now, businessId });
  await saveJob({ requestId, estimateCents, startedAt: now.toISOString(), agentId, note, businessId });
  return { requestId, estimateCents };
}

/** Where a started shot is; when done, keeps the video on our storage (once) and returns its address. */
export async function videoStatus(requestId: string, d: Partial<Deps> = {}): Promise<{ status: "pending" | "done" | "failed"; url?: string; costCents?: number; progress?: number; error?: string }> {
  const deps = { ...realDeps(), ...d };
  const job = (await jobs())[requestId];
  if (!job) throw new Error("onbekende video-opdracht");
  if (job.url) return { status: "done", url: job.url, costCents: job.costCents };
  if (job.failed) return { status: "failed", error: job.failed };
  const { json } = await xai(deps, "GET", `/videos/${encodeURIComponent(requestId)}`);
  const status = String(json.status ?? "pending");
  if (status === "failed" || status === "expired") {
    const error = JSON.stringify(json.error ?? status).slice(0, 300);
    await saveJob({ ...job, failed: error });
    return { status: "failed", error };
  }
  if (status !== "done") return { status: "pending", progress: typeof json.progress === "number" ? json.progress : undefined };
  const video = json.video as { url?: string } | undefined;
  if (!video?.url) {
    await saveJob({ ...job, failed: "geen video (moderatie?)" });
    return { status: "failed", error: "geen video (moderatie?)" };
  }
  const saved = await deps.saveVideo(await download(deps, video.url));
  const ticks = (json.usage as { cost_in_usd_ticks?: number } | undefined)?.cost_in_usd_ticks;
  const costCents = ticks != null ? ticksToCents(ticks) : job.estimateCents;
  if (Math.abs(costCents - job.estimateCents) > 1e-9) {
    await recordCost({ agentId: job.agentId, category: CATEGORY, amountCents: costCents - job.estimateCents, currency: "USD", note: `${job.note} (correctie naar xAI's prijs)`, data: { requestId, ticks }, businessId: job.businessId });
  }
  await saveJob({ ...job, url: saved.url, costCents });
  return { status: "done", url: saved.url, costCents };
}
