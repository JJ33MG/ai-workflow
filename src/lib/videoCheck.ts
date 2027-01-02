// The second agent (Jarne, 12 Dec): before a video goes online without his Approve, it is checked here. Technical checks
// run on the file itself (ffprobe/ffmpeg): sound, loudness, no beep, the right shape and a sane length. Text checks ask
// the cheap model whether the title, description and tags match what the video is about (its library note and captions),
// with a few fixed rules from productions/LEARNINGS.md. A video is checked once; again only when its file or kit changes.
import { execFile } from "node:child_process";
import { readFile, rename, rm, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { promisify } from "node:util";
import { z } from "zod";
import { config } from "../config.js";
import { getSetting, setSetting } from "../db.js";
import { askJson } from "./claude.js";
import { BudgetExceededError } from "./budget.js";
import { videoLibrary, videosDir, type KeptVideo } from "./videoPosts.js";

const run = promisify(execFile);

/** Thresholds (12 Dec). The What If master is -14 LUFS / -1.5 dBTP; YouTube and Instagram play at about -14. */
export const LIMITS = {
  minLufs: -18,
  maxLufs: -11,
  maxTruePeak: -1.0,
  /** A pure tone held this long (or longer) counts as a beep, like the old 385 Hz chime of one second. */
  beepSeconds: 0.6,
  minSeconds: 5,
  maxShortSeconds: 180,
  maxSeconds: 60 * 60,
} as const;

export interface CheckResult {
  ok: boolean;
  /** Why it may not go on its own (Dutch, for Jarne). Empty when ok. */
  reasons: string[];
  /** What was checked and passed, for the record. */
  passed: string[];
  at: string;
  /** Fingerprint of the file and the text that was checked; a change means a new check. */
  sig: string;
  target: Target;
}
export type Target = "youtube" | "social" | "clip";

// ---------- technical ----------

export interface Probe { width: number; height: number; duration: number; hasAudio: boolean }

export async function probeFile(file: string): Promise<Probe> {
  const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,width,height:format=duration", "-of", "json", file], { maxBuffer: 4 * 1024 * 1024 });
  const j = JSON.parse(stdout) as { streams?: { codec_type?: string; width?: number; height?: number }[]; format?: { duration?: string } };
  const v = (j.streams ?? []).find((s) => s.codec_type === "video");
  return { width: v?.width ?? 0, height: v?.height ?? 0, duration: Number(j.format?.duration ?? 0), hasAudio: (j.streams ?? []).some((s) => s.codec_type === "audio") };
}

/** 14 Dec: a fingerprint of the picture alone (the video packets, copied, not decoded): a sound-only remaster keeps it. */
export async function videoStreamHash(file: string): Promise<string> {
  const { stdout } = await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-i", file, "-map", "0:v:0", "-c", "copy", "-f", "md5", "-"], { maxBuffer: 1024 * 1024 });
  const m = /MD5=([0-9a-f]{32})/.exec(stdout);
  if (!m) throw new Error("beeld niet te lezen");
  return m[1];
}

/** Integrated loudness (LUFS) and true peak (dBTP), as ffmpeg's loudnorm measures them (the same as productions/whatif/mix.py). */
export async function measureLoudness(file: string): Promise<{ lufs: number; truePeak: number }> {
  const r = await run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vn", "-af", "loudnorm=print_format=json", "-f", "null", "-"], { maxBuffer: 16 * 1024 * 1024 })
    .catch((err: { stderr?: string }) => ({ stderr: err.stderr ?? "" }));
  const m = /\{[^{}]*"input_i"[^{}]*\}/.exec(r.stderr);
  if (!m) throw new Error("loudness niet te meten");
  const j = JSON.parse(m[0]) as { input_i: string; input_tp: string };
  return { lufs: Number(j.input_i), truePeak: Number(j.input_tp) };
}

/**
 * (27 Dec) Peaks above the limit: a limiter at -3 dBFS, in place, the picture copied untouched. Always 48 kHz: loudnorm
 * leaves 96 kHz, and AAC at that rate adds several dB of peak (a first version made one reel +2.7 dBTP). The new file is
 * measured and only kept when its peaks are fine. Returns true when the file changed.
 */
export async function tamePeaks(file: string): Promise<boolean> {
  if (!((await measureLoudness(file)).truePeak > LIMITS.maxTruePeak)) return false;
  const tmp = `${file}.tame.mp4`;
  try {
    await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", file, "-map", "0:v:0", "-map", "0:a:0", "-c:v", "copy", "-af", "alimiter=limit=0.7:level=false:attack=2:release=50", "-ar", "48000",
      "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", tmp], { maxBuffer: 16 * 1024 * 1024 });
    if ((await measureLoudness(tmp)).truePeak > LIMITS.maxTruePeak) return false;  // left for the check to report
    await rename(tmp, file);
  } finally { await rm(tmp, { force: true }); }
  return true;
}

/** Stills spread over the video (PNG, 400 px wide), so the text checker sees what the text is about. */
export async function clipFrames(file: string, duration: number, n = 8): Promise<Buffer[]> {
  const out: Buffer[] = [];
  for (let i = 0; i < n; i++) {
    const t = (duration * (i + 0.5)) / n;
    const { stdout } = await run("ffmpeg", ["-v", "error", "-ss", t.toFixed(2), "-i", file, "-frames:v", "1", "-vf", "scale=400:-2", "-f", "image2pipe", "-vcodec", "png", "-"],
      { encoding: "buffer", maxBuffer: 32 * 1024 * 1024 }) as unknown as { stdout: Buffer };
    if (stdout.length) out.push(stdout);
  }
  return out;
}

/** The sound as mono 16 kHz samples (-1..1). */
export async function decodeMono(file: string, rate = 16000): Promise<Float32Array> {
  const { stdout } = await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-i", file, "-vn", "-ac", "1", "-ar", String(rate), "-f", "s16le", "-"],
    { encoding: "buffer", maxBuffer: 512 * 1024 * 1024 }) as unknown as { stdout: Buffer };
  const n = Math.floor(stdout.length / 2);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = stdout.readInt16LE(i * 2) / 32768;
  return out;
}

function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

/**
 * The longest stretch where one narrow frequency (100-4000 Hz) carries most of the sound: a beep, chime or test tone.
 * Per window of 4096 samples (hop 1024) the share of the band's energy within ±2 bins of the loudest bin; a window is
 * "tonal" when that share is above `share`, its overtones (2f, 3f) are more than 28 dB below it (a bare sine; a voice or
 * an instrument holding a note has overtones) and it is not near-silent. A run is consecutive tonal windows at the same
 * pitch (±3 bins). Tuned 12 Dec: the 18 remade What If files reach at most 0.38 s; a 1 s 385 Hz chime under the voice
 * of one of them 1.09 s, a bare sine beep 1.4 s. A tone from 0.6 s counts as a beep.
 */
export function longestTone(samples: Float32Array, rate = 16000, share = 0.4, overtoneDb = -28): { seconds: number; hz: number; peakShare: number } {
  const N = 4096, hop = 1024;
  const lo = Math.floor((100 * N) / rate), hi = Math.ceil((4000 * N) / rate);
  const win = new Float64Array(N).map((_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)));
  const re = new Float64Array(N), im = new Float64Array(N);
  let best = { frames: 0, bin: 0 }, cur = { frames: 0, bin: -99 }, peakShare = 0;
  for (let start = 0; start + N <= samples.length; start += hop) {
    let rms = 0;
    for (let i = 0; i < N; i++) { const s = samples[start + i]; rms += s * s; re[i] = s * win[i]; im[i] = 0; }
    rms = Math.sqrt(rms / N);
    let tonalBin = -1;
    if (rms > 0.003) {  // about -50 dBFS: silence is never a beep
      fft(re, im);
      let total = 0, peak = lo;
      const p = new Float64Array(hi + 3);
      for (let k = lo; k <= hi; k++) { p[k] = re[k] * re[k] + im[k] * im[k]; total += p[k]; if (p[k] > p[peak]) peak = k; }
      let near = 0;
      for (let k = Math.max(lo, peak - 2); k <= Math.min(hi, peak + 2); k++) near += p[k];
      const s = total > 0 ? near / total : 0;
      // A generated beep is a bare sine; an instrument or voice holding a note has overtones at 2f and 3f.
      let over = 0;
      for (const m of [2, 3]) for (let k = peak * m - 3; k <= peak * m + 3; k++) if (k < N / 2) over += re[k] * re[k] + im[k] * im[k];
      if (s > share && 10 * Math.log10((over + 1e-12) / near) < overtoneDb) tonalBin = peak;
      peakShare = Math.max(peakShare, s);
    }
    if (tonalBin >= 0 && Math.abs(tonalBin - cur.bin) <= 3) cur.frames++;
    else cur = tonalBin >= 0 ? { frames: 1, bin: tonalBin } : { frames: 0, bin: -99 };
    if (cur.frames > best.frames) best = { ...cur };
  }
  const seconds = best.frames ? ((best.frames - 1) * hop + N) / rate : 0;
  return { seconds: +seconds.toFixed(2), hz: Math.round((best.bin * rate) / N), peakShare: +peakShare.toFixed(2) };
}

/** Shorts and reels: vertical 1080x1920, at most 3 minutes. Long videos: 16:9 landscape. */
export function shapeReasons(p: Probe, o: { short: boolean }): string[] {
  const r: string[] = [];
  if (!p.width || !p.height) return ["geen beeld gevonden in het bestand"];
  if (p.duration < LIMITS.minSeconds) r.push(`te kort (${p.duration.toFixed(1)} s)`);
  if (p.duration > LIMITS.maxSeconds) r.push(`te lang (${Math.round(p.duration / 60)} min)`);
  if (o.short) {
    if (p.width !== 1080 || p.height !== 1920) r.push(`een Short/reel moet staand 1080x1920 zijn, dit is ${p.width}x${p.height}`);
    if (p.duration > LIMITS.maxShortSeconds) r.push(`een Short/reel mag hoogstens 3 minuten duren (dit is ${Math.round(p.duration)} s)`);
  } else if (Math.abs(p.width / p.height - 16 / 9) > 0.01) {
    r.push(`een lange video moet 16:9 liggend zijn, dit is ${p.width}x${p.height}`);
  }
  return r;
}

export interface TechDeps {
  probe: (file: string) => Promise<Probe>;
  loudness: (file: string) => Promise<{ lufs: number; truePeak: number }>;
  samples: (file: string) => Promise<Float32Array>;
}
const realTech: TechDeps = { probe: probeFile, loudness: measureLoudness, samples: (f) => decodeMono(f) };

/** What the library title says about the shape: "(Short" = standing, "(16:9)" = lying however short it is, else null = by its length. */
export const wantsShort = (title: string): boolean | null => (/\(Short/i.test(title) ? true : /\(16:9\)/.test(title) ? false : null);

/** The technical checks on one local file. `short`: null = decide from the file (up to 3 minutes is a Short). */
export async function technicalCheck(file: string, o: { short?: boolean | null } = {}, deps: TechDeps = realTech): Promise<{ reasons: string[]; passed: string[] }> {
  const reasons: string[] = [], passed: string[] = [];
  let p: Probe;
  try { p = await deps.probe(file); } catch (err) { return { reasons: [`bestand niet te lezen (${(err as Error).message.slice(0, 120)})`], passed }; }
  const short = o.short ?? p.duration <= LIMITS.maxShortSeconds;
  const shape = shapeReasons(p, { short });
  reasons.push(...shape);
  if (!shape.length) passed.push(`${p.width}x${p.height}, ${Math.round(p.duration)} s`);
  if (!p.hasAudio) { reasons.push("geen geluid (geen audiospoor)"); return { reasons, passed }; }
  try {
    const l = await deps.loudness(file);
    if (!Number.isFinite(l.lufs) || l.lufs < LIMITS.minLufs) reasons.push(`te stil: ${l.lufs} LUFS (moet tussen ${LIMITS.minLufs} en ${LIMITS.maxLufs})`);
    else if (l.lufs > LIMITS.maxLufs) reasons.push(`te luid: ${l.lufs} LUFS (moet tussen ${LIMITS.minLufs} en ${LIMITS.maxLufs})`);
    if (l.truePeak > LIMITS.maxTruePeak) reasons.push(`pieken te hoog: ${l.truePeak} dBTP (hoogstens ${LIMITS.maxTruePeak})`);
    if (Number.isFinite(l.lufs) && l.lufs >= LIMITS.minLufs && l.lufs <= LIMITS.maxLufs && l.truePeak <= LIMITS.maxTruePeak) passed.push(`geluid ${l.lufs} LUFS, piek ${l.truePeak} dBTP`);
  } catch (err) { reasons.push(`geluid niet te meten (${(err as Error).message.slice(0, 120)})`); }
  try {
    const t = longestTone(await deps.samples(file));
    if (t.seconds >= LIMITS.beepSeconds) reasons.push(`een piep: een zuivere toon van ${t.seconds} s rond ${t.hz} Hz`);
    else passed.push("geen piep");
  } catch (err) { reasons.push(`piep-controle mislukt (${(err as Error).message.slice(0, 120)})`); }
  return { reasons, passed };
}

// ---------- text ----------

export interface TextInput {
  business: string;
  title: string;
  note?: string;
  /** The spoken words (captions), when there are any: also a source of facts. */
  captions?: string;
  target: Target;
  ytTitle?: string;
  ytDescription?: string;
  ytTags?: string;
  caption?: string;
  /** (22 Dec) Extra sources the text may repeat: a clipzss reel's campaign brief (discount, game names, required text). */
  sources?: string;
  /** (22 Dec) Text the campaign requires word for word in the caption (Dune: "Now up to 50% off. Blood and Ice expansion
   *  free."): taken out of what the model reads, because the model kept calling it a forbidden, unsourced offer. */
  required?: string[];
  /** (27 Dec) Stills of a clipzss reel: its note only says "type Combat", so what is on screen is a source too. */
  frames?: Buffer[];
}

/** The caption without the campaign's required texts (and the blank lines they leave). */
export function withoutRequired(caption: string, required: string[] = []): string {
  let out = caption;
  for (const r of [...required].filter((x) => x.trim()).sort((a, b) => b.length - a.length)) out = out.split(r.trim()).join("");
  return out === caption ? caption : out.split("\n").map((l) => l.replace(/[ \t]+$/, "")).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

const PLACEHOLDER = /(\bTODO\b|\bTBD\b|lorem ipsum|\bplaceholder\b|\bXXX\b|\{\{|\}\}|\[(?:insert|link|title|url|naam|name)[^\]]*\]|<(?:link|url|title)>)/i;
const REVEALS_ENDING = /\b(survived|survivors?|no one (?:was )?(?:hurt|injured|killed|died)|nobody died|everyone (?:lived|made it)|all \d[\d,]* (?:people )?(?:on board )?(?:lived|made it))\b/i;
export const hashtagCount = (s: string) => (s.match(/(?<![\w&#])#[\p{L}\p{N}_]+/gu) ?? []).length;
const isBlackBoxShort = (t: TextInput) => t.business === "black-box-files" && /\(Short/i.test(t.title);

/** The fixed rules that need no model. */
export function textRules(t: TextInput): string[] {
  const r: string[] = [];
  const all = [t.ytTitle, t.ytDescription, t.ytTags, t.caption].filter(Boolean).join("\n");
  if (t.target === "youtube") {
    if (!t.ytTitle?.trim()) r.push("geen YouTube-titel");
    if (!t.ytDescription?.trim()) r.push("geen YouTube-beschrijving");
    const n = hashtagCount(t.ytDescription ?? "");
    if (t.ytDescription?.trim() && n !== 3) r.push(`de beschrijving heeft ${n} hashtags; de regel is precies 3 (LEARNINGS.md)`);
  } else if (!t.caption?.trim()) r.push("geen caption");
  if (PLACEHOLDER.test(all)) r.push(`placeholder-tekst in de kit: "${PLACEHOLDER.exec(all)![0]}"`);
  if (isBlackBoxShort(t) && REVEALS_ENDING.test(`${t.ytTitle ?? ""}\n${t.ytDescription ?? ""}\n${t.caption ?? ""}`)) {
    r.push(`de Short verraadt het einde ("${REVEALS_ENDING.exec(`${t.ytTitle ?? ""}\n${t.ytDescription ?? ""}\n${t.caption ?? ""}`)![0]}")`);
  }
  if (t.business === "plotflight") r.push(...landRules(t));
  return r;
}

const NOT_FOR_SALE = /\bnot for sale\b|\bniet te koop\b/gi;
/** PlotFlight shows somebody's land as an example: the text says so and never offers it (30 Dec). */
function landRules(t: TextInput): string[] {
  const text = [t.ytTitle, t.ytDescription, t.caption].filter(Boolean).join("\n"), r: string[] = [];
  if (!new RegExp(NOT_FOR_SALE, "i").test(text)) r.push('de tekst zegt niet dat het een voorbeeld is dat niet te koop is ("example, not for sale")');
  if (/\b(for sale|te koop)\b/i.test(text.replace(NOT_FOR_SALE, ""))) r.push("de tekst doet alsof het perceel te koop is");
  return r;
}

/**
 * Facts about a business's own product that hold for every video, checked against the product itself
 * (RoamGem: roadgem frontend pricing.free1-8 and backend/src/costs/tables.ts `updated`). The checker reads them as sources,
 * so true boilerplate like "Plan yours free" is not sent to Jarne as unsourced (22 Dec: 8 of 13 approvals were only that).
 */
const STANDING_FACTS: Record<string, string> = {
  plotflight: "PlotFlight (plotflight.com) makes flyover videos of land and homes from official maps, elevation data and aerial photos, without a drone, "
    + "with a fact sheet that names the source of every fact; $99 for land, $49 for a home; one free preview picture. "
    + "The parcels in its public films are examples, not listings and not customers' orders.",
  roadgem: "RoamGem (roamgem.com) has a free plan: plan a whole trip for free (days, a place to sleep every night, the route), "
    + "with the real costs for every day (fuel, tolls, vignettes), the best checked gem of each day, editing the plan, and the route in Google Maps; "
    + "Plus is the paid plan. RoamGem's cost table (fuel, tolls, vignettes per country) holds prices of 22 Nov 2026. "
    + "When a trip has tolls, RoamGem checks the toll-free road and shows what it saves and how much longer it takes; switching to it is Plus.",
};
export const standingFacts = (business: string) => STANDING_FACTS[business] ?? "";

const TextVerdict = z.object({
  remarks: z.array(z.object({
    text: z.string().describe("one short Dutch sentence: what the text says and what the sources say"),
    isProblem: z.boolean().describe("true only when, after writing that sentence, this must stop the video; false when it turned out consistent, an opinion or a question"),
  })).describe("empty when everything is fine"),
});
export type AskText = (input: TextInput) => Promise<string[]>;

/** The cheap model reads the kit next to the note and captions; it returns the problems it finds (Dutch). */
export const askTextCheck: AskText = async (t) => {
  // His rules for this channel (the second brain, 29 Dec). Not part of the cache key: a new rule never re-checks every waiting video.
  const house = (await (await import("./breinData.js")).breinText({ agentId: null, businessId: t.business, own: false, maxChars: 2400 })).stable;
  const v = await askJson({
    agentId: "marketing", purpose: "video-tekst controleren", model: config.models.cheap, effort: "low", maxTokens: 1500, schema: TextVerdict, ...(t.frames?.length ? { images: t.frames } : {}),
    system: "You are the second checker before a video goes online without a human looking at it. Compare the text that goes with the video "
      + "(title, description, tags or caption) to the SOURCES (the library note and the spoken captions). Report a problem when: the text names a number, "
      + "date, place, airline, flight, person or claim that is not in the sources or contradicts them; the text is about something else than the video; "
      + "the text contains placeholder or unfinished text; "
      + (isBlackBoxShort(t) ? "this is a Black Box Short: its text must never reveal how the story ends (who survived, how it ended); " : "")
      + "Text the SOURCES mark as required caption text is the brand's own demand: never report it. "
      + (t.frames?.length ? "The images are stills of the video from start to end and are a SOURCE too: what they show may be described. The clip moves between the stills, so report a "
        + "visual detail only when the stills clearly contradict it. Example lines in the campaign brief are examples: the caption need not match them. A question to the viewer, "
        + "an opinion or an exaggerated reaction is not a claim. Do report invented numbers, prices, dates, features, names, or a text about another scene. " : "")
      + "Ignore style, channel boilerplate (series name, 'Full story on the channel', 'voice is synthetic', subscribe lines, hashtags, chapters) and links. "
      + (house ? "HOUSE RULES are the owner's decisions about this channel. Most are about making or planning videos: ignore those. Report one only when the TEXT TO CHECK itself clearly breaks it (for example a link it forbids). " : "")
      + "Write each problem as one short sentence in Dutch. If all is fine, return an empty list.",
    prompt: `${house ? `HOUSE RULES\n${house}\n\n` : ""}Channel/business: ${t.business}\nLibrary title: ${t.title}\n\nSOURCES\n${standingFacts(t.business) ? `Product facts: ${standingFacts(t.business)}\n` : ""}${t.sources ? `Campaign: ${t.sources}\n` : ""}Note: ${t.note || "(none)"}\nCaptions: ${(t.captions || "(none)").slice(0, 6000)}\n\n`
      + `TEXT TO CHECK\n${t.target === "youtube" ? `Title: ${t.ytTitle}\nDescription:\n${t.ytDescription}\nTags: ${t.ytTags ?? ""}` : `Caption:\n${t.caption}`}`,
  });
  return v.remarks.filter((r) => r.isProblem && r.text.trim()).map((r) => r.text);
};

/** The model gave no answer (credit gone, outage, day budget): nothing is wrong with the video, so it waits instead of going to Jarne (2 Jan). */
export class CheckUnavailable extends Error {}
const NO_ANSWER = /credit balance|billing|overloaded|rate.?limit|timed? ?out|ECONN|fetch failed|connection error|^(429|5\d\d)\b/i;
/** The model did not answer (empty credit, overloaded, network): nothing is wrong with the work itself. */
export const noAnswer = (err: unknown) => err instanceof BudgetExceededError || NO_ANSWER.test((err as Error).message);
const UNREAD = "tekstcontrole mislukt";

/** Rules first, then the model; without a note or captions the facts cannot be checked, so it goes to Jarne. */
export async function textCheck(t: TextInput, ask: AskText = askTextCheck): Promise<{ reasons: string[]; passed: string[] }> {
  const reasons = textRules(t);
  const passed: string[] = [];
  if (!reasons.length) passed.push(t.target === "youtube" ? "titel, beschrijving en precies 3 hashtags aanwezig" : "caption aanwezig");
  if (!t.note?.trim() && !t.captions?.trim()) {
    reasons.push("geen notitie of ondertitels in de bibliotheek: de feiten in de tekst zijn niet te controleren");
    return { reasons, passed };
  }
  const stripped = t.caption && t.required?.length ? withoutRequired(t.caption, t.required) : t.caption;
  if (stripped !== t.caption) passed.push("verplichte campagnetekst staat erin (letterlijk uit de campagne, niet door het model beoordeeld)");
  try {
    const problems = await ask(stripped !== t.caption ? { ...t, caption: stripped } : t);
    if (problems.length) reasons.push(...problems.map((p) => `tekst: ${p}`));
    else passed.push("tekst klopt met de notitie/ondertitels");
  } catch (err) {
    if (noAnswer(err)) throw new CheckUnavailable(`tekstcontrole kan nu niet: ${(err as Error).message.slice(0, 120)}`);
    reasons.push(`${UNREAD} (${(err as Error).message.slice(0, 120)})`);
  }
  return { reasons, passed };
}

// ---------- one video, cached ----------

const CACHE_KEY = "video.checks";
export type CheckCache = Record<string, CheckResult>;
export const checkCache = async () => (await getSetting<CheckCache>(CACHE_KEY)) ?? {};
const cacheKey = (videoUrl: string, target: Target) => (target === "youtube" ? videoUrl : `${videoUrl}#${target}`);
export const localFile = (url: string) => path.join(videosDir(), path.basename(new URL(url).pathname));

/** The cached result for a video and target, or null. */
export async function cachedCheck(videoUrl: string, target: Target = "youtube"): Promise<CheckResult | null> {
  return (await checkCache())[cacheKey(videoUrl, target)] ?? null;
}

export interface CheckDeps { tech?: TechDeps; ask?: AskText; file?: (videoUrl: string) => string }

/**
 * Checks one library video for one target: "youtube" (its upload kit), "social" (an Instagram/Facebook caption) or
 * "clip" (a clipzss reel caption). Cached per videoUrl and target; a new file or new text gives a new check.
 */
export async function checkVideo(videoUrl: string, o: { target?: Target; caption?: string; force?: boolean; sources?: string; required?: string[] } = {}, deps: CheckDeps = {}): Promise<CheckResult> {
  const target = o.target ?? "youtube";
  // 21 Dec: a video's own Instagram/Facebook file (version B) is checked against the note of its library entry.
  const v: KeptVideo | undefined = (await videoLibrary()).find((x) => x.videoUrl === videoUrl || x.social?.videoUrl === videoUrl);
  const file = (deps.file ?? localFile)(videoUrl);
  let fileSig = "missing";
  try { const s = await stat(file); fileSig = `${s.size}:${Math.round(s.mtimeMs)}`; } catch { /* missing: the probe says so */ }
  let captions = "";
  if (v?.captionsUrl) {
    try { captions = srtText(await readFile((deps.file ?? localFile)(v.captionsUrl), "utf8")); } catch { /* no captions file here */ }
  }
  const text: TextInput = {
    business: v?.business ?? "", title: v?.title ?? "", note: v?.note, captions, target, ...(o.sources ? { sources: o.sources } : {}),
    ...(o.required?.length ? { required: o.required } : {}),
    ...(target === "youtube" ? { ytTitle: v?.ytTitle, ytDescription: v?.ytDescription, ytTags: v?.ytTags } : { caption: o.caption ?? "" }),
  };
  const sig = createHash("sha1").update(JSON.stringify([fileSig, text.ytTitle, text.ytDescription, text.ytTags, text.caption, text.note, captions.length, standingFacts(text.business), ...(text.sources ? [text.sources] : []), ...(text.required?.length ? [text.required] : []), ...(target === "clip" ? ["frames-2"] : [])])).digest("hex").slice(0, 16);
  const key = cacheKey(videoUrl, target);
  const before = (await checkCache())[key];
  // A check whose model call failed says nothing about the video: it is done again.
  if (before && before.sig === sig && !o.force && !before.reasons.some((x) => x.startsWith(UNREAD))) return before;

  const reasons: string[] = [], passed: string[] = [];
  if (!v) reasons.push("staat niet in de videobibliotheek");
  const short = target === "youtube" ? wantsShort(v?.title ?? "") : true;
  const tech = await technicalCheck(file, { short }, deps.tech);
  reasons.push(...tech.reasons); passed.push(...tech.passed);
  // The text is only worth a model call when the file itself is fine.
  if (!tech.reasons.length) {
    if (target === "clip") text.frames = await clipFrames(file, (await (deps.tech ?? realTech).probe(file)).duration).catch(() => undefined);
    const t = await textCheck(text, deps.ask);
    reasons.push(...t.reasons); passed.push(...t.passed);
  } else {
    reasons.push(...textRules(text));
  }
  const result: CheckResult = { ok: reasons.length === 0, reasons, passed, at: new Date().toISOString(), sig, target };
  const all = await checkCache();
  all[key] = result;
  await setSetting(CACHE_KEY, all);
  return result;
}

/** The spoken text of an .srt file, without numbers and timestamps. */
export function srtText(srt: string): string {
  return srt.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim() && !/^\d+$/.test(l.trim()) && !/-->/.test(l)).join(" ");
}
