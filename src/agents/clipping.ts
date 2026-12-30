import { existsSync } from "node:fs";
// Clipping (Jarne, 6 Dec): every two hours in US daytime the Brain makes one clip for a Content Rewards campaign and posts
// it on clipzss without approval (his exception for this channel only); once a day at 09:00 it sends him one Telegram
// message with every new clip and a button to submit it. Every clip is a moment nobody used, in the campaign's own types.
import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { z } from "zod";
import { config } from "../config.js";
import { getSetting, setSetting } from "../db.js";
import { wrap } from "../lib/approvalCard.js";
import { askJson } from "../lib/claude.js";
import { clipsDir, downloadError, fetchSource, fetchStream } from "../lib/clipSource.js";
import { scoutTask } from "../lib/crScout.js";
import { transcribe } from "../lib/transcribe.js";
import {
  type Campaign, type Footage, candidateWindows, clipDescription, clipLength, loadCampaigns, loadPosted, loadUsed, pickCampaign, parseScenes, postedToday, addUsed, appendPosted, updatePosted,
  type Segment, srtFor, submitList, talkWindows, CLIP_LAYOUT, CLIP_LAYOUTS, type ClipLayout,
  footageName, missingFootage, campaignHashtags, footageDownload, forbiddenIn, clipFilter, onScreenLines,
} from "../lib/clipping.js";
import { toDigest, urgent } from "../lib/notify.js";
import { agentLogger } from "../lib/logger.js";
import { isActiveBusiness } from "../businesses.js";
import { clipsInstagram } from "../integrations/instagramClips.js";
import { postReelToInstagram } from "../integrations/meta.js";
import { tamePeaks } from "../lib/videoCheck.js";
import { keepVideo, setUploadKit, videoLibrary, videosDir } from "../lib/videoPosts.js";
import type { AgentDefinition, TaskContext } from "./types.js";
import { postClip } from "./youtubeUpload.js";
import { runClipLearnDaily, runClipLearnPropose, runClipLearnRetro } from "./clipLearning.js";

const ID = "clipping";
const run = promisify(execFile);
const perDay = () => Number(process.env.CLIP_POSTS_PER_DAY ?? 4);
// Instagram (9 Dec): a new account starts slow (2-3 Reels a day), raised later with IG_CLIPS_PER_DAY.
const igPerDay = () => Number(process.env.IG_CLIPS_PER_DAY ?? 3);
type Platform = "youtube" | "instagram";

/** The footage file on our storage, downloaded once (waits up to 45 minutes for a big file or a stream). */
/** 12 Dec: "material used up" once a day per campaign, not every 15 minutes all night. */
async function firstToday(campaignId: string): Promise<boolean> {
  const day = new Date().toISOString().slice(0, 10);
  const seen = (await getSetting<Record<string, string>>("clipping.usedUpWarned")) ?? {};
  if (seen[campaignId] === day) return false;
  await setSetting("clipping.usedUpWarned", { ...seen, [campaignId]: day });
  return true;
}

async function footageFile(f: Footage): Promise<string> {
  const name = footageName(f);
  const dl = footageDownload(f);
  const r = dl ? await fetchSource(dl, name) : await fetchStream(f.url!, name, f.from ?? 0, f.to ?? 3600);
  for (let i = 0; i < 270 && !(await stat(r.file).then(() => true, () => false)); i++) {
    const err = downloadError(r.file);
    if (err) throw new Error(`Materiaal ${f.name} kwam niet binnen: ${err}`);
    await new Promise((ok) => setTimeout(ok, 10_000));
  }
  if (!(await stat(r.file).then(() => true, () => false))) throw new Error(`Materiaal ${f.name} kwam niet binnen.`);
  return r.file;
}

/** Duration and scene cuts of a footage file, worked out once and kept. */
async function scenes(fileId: string, file: string): Promise<{ duration: number; cuts: number[] }> {
  const key = `clipping.scenes.${fileId}`;
  const have = await getSetting<{ duration: number; cuts: number[] }>(key);
  if (have) return have;
  const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
  const { stderr } = await run("ffmpeg", ["-hide_banner", "-i", file, "-vf", "scale=480:-2,select='gt(scene,0.3)',showinfo", "-an", "-f", "null", "-"], { maxBuffer: 64 * 1024 * 1024 });
  const out = { duration: Number(stdout.trim()), cuts: parseScenes(stderr) };
  await setSetting(key, out);
  return out;
}

/** Three frames of a window side by side, for Claude to look at. */
async function strip(file: string, [a, b]: [number, number]): Promise<Buffer> {
  const frames: Buffer[] = [];
  for (const t of [a + 0.3, (a + b) / 2, b - 0.4]) {
    const { stdout } = await run("ffmpeg", ["-v", "error", "-ss", String(t), "-i", file, "-frames:v", "1", "-vf", "scale=400:-2", "-f", "image2pipe", "-vcodec", "png", "-"], { encoding: "buffer", maxBuffer: 32 * 1024 * 1024 }) as unknown as { stdout: Buffer };
    frames.push(stdout);
  }
  const metas = await Promise.all(frames.map((f) => sharp(f).metadata()));
  const h = Math.max(...metas.map((m) => m.height ?? 225));
  return sharp({ create: { width: 1210, height: h, channels: 3, background: "#000" } })
    .composite(frames.map((f, i) => ({ input: f, left: i * 405, top: 0 }))).png().toBuffer();
}

const Pick = z.object({
  pick: z.number().int().describe("index of the chosen window, or -1 if none is good enough"),
  type: z.string(),
  lines: z.array(z.string()).min(1).max(3).describe("on-screen text lines, e.g. ['POV', 'you just found the game']"),
  title: z.string().describe("YouTube Shorts title, under 70 characters, no hashtags"),
  caption: z.string().describe("a short caption in English, like telling a friend, that invites a comment"),
});

/** The on-screen text as a transparent layer: white with a black outline, ending just above the footage strip. */
export function textSvg(lines: string[], layout: ClipLayout = CLIP_LAYOUT): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const wrapped = lines.flatMap((l) => wrap(l, 28));
  const lh = 74, bottom = CLIP_LAYOUTS[layout].textBottom, top = bottom - lh * wrapped.length;
  const rows = wrapped.map((l, i) => `<text x="540" y="${top + i * lh + 58}" text-anchor="middle" font-family="Noto Sans, DejaVu Sans, sans-serif" font-weight="600" font-size="62" fill="#fff" stroke="#000" stroke-width="8" paint-order="stroke" stroke-linejoin="round">${esc(l)}</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920">${rows.join("")}</svg>`;
}

async function render(file: string, [a, b]: [number, number], lines: string[], out: string, srt?: string, logo?: string) {
  const png = `${out}.text.png`;
  await sharp(Buffer.from(textSvg(lines))).png().toFile(png);
  // Talk clips (8 Dec): the spoken words burned in under the picture; 15 Dec: a campaign's required logo top right.
  await run("ffmpeg", ["-v", "error", "-y", "-ss", String(a), "-t", String(b - a), "-i", file, "-i", png, ...(logo ? ["-i", logo] : []), "-filter_complex", clipFilter({ srt, logo: !!logo }),
    "-map", "[v]", "-map", "0:a?", "-c:v", "libx264", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-af", "loudnorm=I=-14:TP=-2", out], { maxBuffer: 16 * 1024 * 1024 });
  await tamePeaks(out).catch(() => false);  // 27 Dec: AAC can push the peaks over the check's limit; a clip without sound stays as it is
}

const shuffle = <T>(xs: T[]) => xs.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

/** One clip: campaign, moment, text, render, post. */
export async function makeClip(p: Record<string, unknown>, { log, taskId }: TaskContext) {
  const now = new Date();
  const posted = await loadPosted();
  const platform: Platform = p.platform === "instagram" ? "instagram" : "youtube";
  const limit = platform === "instagram" ? igPerDay() : perDay();
  if (postedToday(posted, now, platform) >= limit) return { skipped: `al ${limit} ${platform}-clips in 24 uur` };
  // 15 Dec: a test clip for one campaign (POST /api/clips/make { campaignId }, YouTube only: it uploads private); the night run picks itself.
  const only = typeof p.campaignId === "string" ? p.campaignId : null;
  // A test clip may be made while the campaign is still off (new campaigns stay off until Jarne saw the test clip).
  const all = (await loadCampaigns()).filter((c) => !only || c.id === only).map((c) => (only ? { ...c, active: true } : c));
  const used = await loadUsed();
  // The campaign with the fewest clips first; when its footage will not come (Drive quota, all moments used), the next one.
  const tried = new Set<string>();
  for (;;) {
    const campaign = pickCampaign(all.filter((c) => !tried.has(c.id)), posted, now);
    if (!campaign) return { skipped: tried.size ? "geen campagne met bruikbaar materiaal" : "geen actieve campagne met materiaal" };
    tried.add(campaign.id);
    // One campaign going wrong (an answer cut off, a render error) must not cost the night's clip: on to the next one.
    try {
      const r = campaign.kind === "talk" ? await makeTalkClip(campaign, posted, used, now, { log, taskId, platform }) : await makeGameplayClip(campaign, posted, used, now, { log, taskId, platform });
      if (!("skipped" in r)) return r;
    } catch (err) {
      await log.warn(`${campaign.name}: clip niet gelukt (${(err as Error).message.slice(0, 200)}); de volgende campagne`, undefined, taskId);
    }
  }
}

async function makeGameplayClip(campaign: Campaign, posted: Awaited<ReturnType<typeof loadPosted>>, used: Awaited<ReturnType<typeof loadUsed>>,
  now: Date, { log, taskId, platform = "youtube" }: Pick<TaskContext, "log" | "taskId"> & { platform?: Platform }) {
  // The footage file with the most room left.
  for (const f of shuffle(campaign.footage)) {
    let file: string;
    // A source that will not download (Drive quota, a stream that is gone): try the next one instead of failing the clip.
    try { file = await footageFile(f); } catch (err) { await log.warn(`${campaign.name}: ${(err as Error).message}`, undefined, taskId); continue; }
    const sc = await scenes(f.id, file);
    const wins = shuffle(candidateWindows(sc.cuts, sc.duration, used[f.id] ?? [], { ...clipLength(campaign), skipStart: 1.5 })).slice(0, 8);
    if (!wins.length) continue;
    // Too dark to see (night scenes, fades): out before Claude looks.
    const all = await Promise.all(wins.map(async (w) => ({ w, img: await strip(file, w) })));
    const lit = [];
    for (const x of all) { const st = await sharp(x.img).stats(); const mean = st.channels.slice(0, 3).reduce((s, c) => s + c.mean, 0) / 3; if (mean >= 24) lit.push(x); }
    if (!lit.length) { used[f.id] = [...(used[f.id] ?? []), ...wins]; await addUsed(f.id, wins); continue; }
    const chosen = lit.slice(0, 5);
    wins.splice(0, wins.length, ...chosen.map((x) => x.w));
    const images = chosen.map((x) => x.img);
    const choice = await askJson({
      agentId: ID, purpose: `clip kiezen: ${campaign.name}`, model: config.models.cheap, effort: "low", maxTokens: 2000, images, schema: Pick,
      system: "You pick the best moment for a short vertical clip and write its on-screen text, following the campaign brief exactly. "
        + "Each image shows one candidate window (start, middle, end). Reject windows that are too dark to see, show no real gameplay, or show menus or logos. "
        + "The on-screen text must match what happens in the clip. Use one of the campaign's video types and its text style; write your own line in the same style rather than repeating one word for word. "
        + "The first second decides whether people swipe away (Jarne, 7 Dec, from our numbers): prefer a window that opens on something striking, and make the text and title a hook that makes people want to see the rest, not a calm description.",
      prompt: `Campaign: ${campaign.name}\nBrief: ${campaign.brief}${campaign.forbidden?.length ? `\nNever write any of these: ${campaign.forbidden.map((w) => `"${w}"`).join(", ")}.` : ""}${campaign.fixedLines ? "\nThe on-screen text must be exactly one of the text examples below, word for word, the one that matches the clip." : ""}\nVideo types:\n${campaign.types.map((t) => `- ${t.name}: show ${t.show}. Text examples: ${t.lines.join(" | ")}`).join("\n")}\n\nThere are ${wins.length} candidate windows, images 0 to ${wins.length - 1}. Pick one.`,
    });
    if (choice.pick < 0 || choice.pick >= wins.length) { used[f.id] = [...(used[f.id] ?? []), ...wins]; await addUsed(f.id, wins); continue; }
    const bad = forbiddenIn([...choice.lines, choice.title, choice.caption], campaign);
    if (bad) { await log.warn(`${campaign.name}: tekst bevatte "${bad}" (verboden door de campagne); geen clip`, undefined, taskId); continue; }
    const win = wins[choice.pick];
    choice.lines = onScreenLines(choice.lines, choice.type, campaign);
    const name = `clip-${randomBytes(8).toString("hex")}.mp4`;
    const out = path.join(videosDir(), name);
    await render(file, win, choice.lines, out, undefined, campaign.logo ? await footageFile(campaign.logo) : undefined);
    const videoUrl = `${config.publicUrl.replace(/\/$/, "")}/files/videos/${name}`;
    await keepVideo({ business: "clipping", title: `${campaign.name}: ${choice.title}`.slice(0, 120), videoUrl, note: `${campaign.name}, ${f.name} ${win[0]}-${win[1]} s, type ${choice.type}` });
    const hashtags = campaignHashtags(campaign, f, now);
    const tags = hashtags.map((h) => h.replace(/^#/, ""));
    await setUploadKit(videoUrl, {
      ytTitle: `${choice.title.replace(/#\w+/g, "").trim()} #shorts`.slice(0, 100),
      ytDescription: clipDescription(choice.caption, campaign, hashtags, "youtube"),
      ytTags: tags.join(","),
    });
    used[f.id] = [...(used[f.id] ?? []), win];
    await addUsed(f.id, [win]);
    const clip = { campaignId: campaign.id, videoUrl, postedUrl: null, at: now.toISOString(), title: choice.title, platform,
      ...(platform === "instagram" ? { caption: clipDescription(choice.caption, campaign, hashtags, "instagram") } : {}) };
    posted.push(clip);
    await appendPosted(clip);
    // Instagram clips wait on our storage: a Reel is live the moment it is posted, so Jarne's Publish tap posts it.
    if (!config.dryRun && platform === "youtube") await postClip(videoUrl);
    await log.info(`Clip gemaakt voor ${campaign.name}: "${choice.lines.join(" ")}" (${f.name} ${win[0]}-${win[1]} s)${config.dryRun ? " · DRY_RUN: niet gepost" : " · naar clipzss"}`, undefined, taskId);
    return { campaign: campaign.name, videoUrl, window: win };
  }
  if (await firstToday(campaign.id)) await log.warn(`${campaign.name}: geen ongebruikte momenten meer in het materiaal`, undefined, taskId);
  return { skipped: "materiaal op" };
}

const TalkPick = z.object({
  pick: z.number().int().describe("index of the chosen moment, or -1 if none stands on its own"),
  lines: z.array(z.string()).min(1).max(2).describe("on-screen hook above the picture, short"),
  title: z.string().describe("YouTube Shorts title, under 70 characters, no hashtags"),
  caption: z.string().describe("a short caption in English that invites a comment"),
});

/** What is said in a footage file, written down once and kept next to it. */
async function transcriptOf(f: { id: string }, file: string): Promise<Segment[]> {
  const p = path.join(clipsDir(), `${f.id.replace(/[^\w-]/g, "_")}.transcript.json`);
  try { return JSON.parse(await readFile(p, "utf8")) as Segment[]; } catch { /* not yet */ }
  const segs = await transcribe(file, config.storageDir);
  await writeFile(p, JSON.stringify(segs));
  return segs;
}

/** Jarne, 8 Dec: a clip from a podcast or interview: a moment that stands on its own, chosen from what is said,
 * with the words burned in. Same daily cap, campaign rules and private upload as the gameplay clips. */
async function makeTalkClip(campaign: Campaign, posted: Awaited<ReturnType<typeof loadPosted>>, used: Awaited<ReturnType<typeof loadUsed>>,
  now: Date, { log, taskId, platform = "youtube" }: Pick<TaskContext, "log" | "taskId"> & { platform?: Platform }) {
  for (const f of shuffle(campaign.footage)) {
    let file: string;
    // A source that will not download (Drive quota, a stream that is gone): try the next one instead of failing the clip.
    try { file = await footageFile(f); } catch (err) { await log.warn(`${campaign.name}: ${(err as Error).message}`, undefined, taskId); continue; }
    const segs = await transcriptOf(f, file);
    // 15 Dec (Miki Agrawal: no other brands, no health claims): a moment whose words hold a forbidden word is never offered.
    const wins = shuffle(talkWindows(segs, used[f.id] ?? [], { min: Math.max(15, campaign.minSec), max: Math.min(55, campaign.maxSec) })
      .filter((w) => !forbiddenIn([w.text], campaign))).slice(0, 12);
    if (!wins.length) continue;
    const choice = await askJson({
      agentId: ID, purpose: `podcastclip kiezen: ${campaign.name}`, model: config.models.cheap, effort: "low", maxTokens: 2000, schema: TalkPick,
      system: "You pick the best moment for a short vertical clip from a podcast, interview or game stream, following the campaign brief exactly. "
        + "The moment must make sense on its own to someone who never heard the show: a clear point, story or strong line, no half sentences, no ad reads, no 'as I said earlier'. "
        + "The first second decides whether people swipe away: prefer a moment that opens strong, and make the on-screen hook and the title make people want to hear the rest. Never put words in the speaker's mouth.",
      prompt: `Campaign: ${campaign.name}\nBrief: ${campaign.brief}${campaign.forbidden?.length ? `\nNever write any of these: ${campaign.forbidden.map((w) => `"${w}"`).join(", ")}.` : ""}\n\nCandidate moments (what is said):\n${wins.map((w, i) => `${i}. [${Math.round(w.end - w.start)} s] ${w.text.slice(0, 700)}`).join("\n")}\n\nPick one.`,
    });
    if (choice.pick < 0 || choice.pick >= wins.length) { const add = wins.map((w) => [w.start, w.end] as [number, number]); used[f.id] = [...(used[f.id] ?? []), ...add]; await addUsed(f.id, add); continue; }
    const bad = forbiddenIn([...choice.lines, choice.title, choice.caption], campaign);
    if (bad) { await log.warn(`${campaign.name}: tekst bevatte "${bad}" (verboden door de campagne); geen clip`, undefined, taskId); continue; }
    const w = wins[choice.pick];
    const name = `clip-${randomBytes(8).toString("hex")}.mp4`;
    const out = path.join(videosDir(), name);
    const srt = `${out}.srt`;
    await writeFile(srt, srtFor(segs, w, CLIP_LAYOUTS[CLIP_LAYOUT].captionWords));
    await render(file, [w.start, w.end], choice.lines, out, srt, campaign.logo ? await footageFile(campaign.logo) : undefined);
    const videoUrl = `${config.publicUrl.replace(/\/$/, "")}/files/videos/${name}`;
    await keepVideo({ business: "clipping", title: `${campaign.name}: ${choice.title}`.slice(0, 120), videoUrl, note: `${campaign.name}, ${f.name} ${Math.round(w.start)}-${Math.round(w.end)} s (talk)` });
    const hashtags = campaignHashtags(campaign, f, now);
    await setUploadKit(videoUrl, {
      ytTitle: `${choice.title.replace(/#\w+/g, "").trim()} #shorts`.slice(0, 100),
      ytDescription: clipDescription(choice.caption, campaign, hashtags, "youtube"),
      ytTags: hashtags.map((h) => h.replace(/^#/, "")).join(","),
    });
    used[f.id] = [...(used[f.id] ?? []), [w.start, w.end]];
    await addUsed(f.id, [[w.start, w.end]]);
    const clip = { campaignId: campaign.id, videoUrl, postedUrl: null, at: now.toISOString(), title: choice.title, platform,
      ...(platform === "instagram" ? { caption: clipDescription(choice.caption, campaign, hashtags, "instagram") } : {}) };
    posted.push(clip);
    await appendPosted(clip);
    // Instagram clips wait on our storage: a Reel is live the moment it is posted, so Jarne's Publish tap posts it.
    if (!config.dryRun && platform === "youtube") await postClip(videoUrl);
    await log.info(`Podcastclip gemaakt voor ${campaign.name}: "${choice.lines.join(" ")}" (${f.name} ${Math.round(w.start)}-${Math.round(w.end)} s)`, undefined, taskId);
    return { campaign: campaign.name, videoUrl, window: [w.start, w.end] };
  }
  if (await firstToday(campaign.id)) await log.warn(`${campaign.name}: geen ongebruikte momenten meer in de podcast`, undefined, taskId);
  return { skipped: "materiaal op" };
}

/** 20:52: how many clips wait to be published and submitted, as one line in the evening digest (21:05, US afternoon). */
export async function digest(_p: Record<string, unknown>, { log, taskId }: TaskContext) {
  const lib = await videoLibrary();
  const posted = await updatePosted((list) => list.map((p) => (p.postedUrl ? p : { ...p, postedUrl: lib.find((v) => v.videoUrl === p.videoUrl)?.postedUrl ?? null })));
  const ready = submitList(posted, await loadCampaigns(), new Date()).filter((r) => r.state === "ready").length;
  if (ready) await toDigest("clipzss", `${ready} clip${ready > 1 ? "s" : ""} klaar om te publiceren en in te dienen → Clips indienen`, { kind: "clip_digest", key: "clip-digest" });
  await log.info(`Dagregel clipzss in het avondoverzicht (${ready} clips klaar)`, undefined, taskId);
  return { clips: ready };
}

export const clippingAgent: AgentDefinition = {
  id: ID,
  name: "Clipping-agent",
  phase: 4,
  businessId: "clipping",
  description: "Maakt clips voor Content Rewards-campagnes uit hun eigen materiaal, in hun eigen video-types, en post ze op clipzss (zonder goedkeuring, alleen dit kanaal). Elke avond een regel in het overzicht met de clips die klaarstaan; een reel die live gaat meldt hij meteen (30 minuten om in te dienen).",
  dependsOn: ["database", "claude", "telegram"],
  handlers: {
    clip_make: makeClip, clip_digest: digest,
    // Every agent learns (Jarne, 15 Dec): the shared learning loop (agents/clipLearning.ts). Proposes what to cut next only.
    learn_daily: (_p, ctx) => runClipLearnDaily({ log: ctx.log, taskId: ctx.taskId }),
    learn_propose: (_p, ctx) => runClipLearnPropose({ log: ctx.log, taskId: ctx.taskId }),
    learn_retro: (_p, ctx) => runClipLearnRetro({ log: ctx.log, taskId: ctx.taskId }),
    clip_make_ig: (p, ctx) => makeClip({ ...p, platform: "instagram" }, ctx),
    // 10 Dec: Drive refused the Marvel footage every night (download quota); fetch missing footage by day instead.
    clip_prefetch: async (_p, { log, taskId }) => {
      const missing = missingFootage(await loadCampaigns(), (n) => existsSync(path.join(clipsDir(), n)));
      for (const f of missing) await fetchSource(footageDownload(f)!, footageName(f)).catch(() => undefined);
      if (missing.length) await log.info(`Materiaal ophalen overdag: ${missing.length} bestand(en) gestart (${missing.map((f) => f.name).join(", ").slice(0, 300)})`, undefined, taskId);
      return { started: missing.length };
    },
    // 8 Dec: new Content Rewards campaigns that allow YouTube, once a day (public pages only; joining stays Jarne's click)
    clip_scout: async (_p, { log, taskId }) => {
      // 12 Dec: the new campaigns as one line in the morning digest; the list with links is in the log (Activiteit).
      let list = "";
      const r = await scoutTask({ get: getSetting, set: setSetting, notify: async (t) => { list = t; } });
      if (r.found) await toDigest("clipzss", `${r.found} nieuwe campagne(s) op Content Rewards → Activiteit`, { kind: "clip_scout", key: "clip-scout" });
      await log.info(`Campagne-speurtocht: ${r.campaigns} campagnes op ${r.pages} pagina's, ${r.found} nieuw voor Jarne`, list ? { list } : undefined, taskId);
      return r;
    },
  },
  taskInfo: {
    clip_make: "Elk uur tussen 01:00 en 06:00: één nieuwe clip maken voor een campagne en privé op clipzss zetten (hoogstens CLIP_POSTS_PER_DAY per dag); Jarne publiceert en dient ze in via Clips indienen",
    clip_make_ig: "Elke nacht 01:26-06:56: een clip voor Instagram (hoogstens IG_CLIPS_PER_DAY per dag, andere momenten dan YouTube); hij wacht op de server tot Jarne op Publiceren op Instagram tikt",
    clip_prefetch: "Overdag om de twee uur (08:05-22:05): materiaal van Google Drive ophalen dat 's nachts niet binnenkwam (Drive-quota), zodat de nachtclips het klaar hebben",
    clip_scout: "Elke ochtend om 08:45: nieuwe campagnes op Content Rewards voor YouTube of Instagram (alleen openbare pagina's); één regel in het overzicht, de lijst in Activiteit",
    clip_digest: "Elke dag om 20:52: hoeveel clips klaarstaan, als regel in het avondoverzicht (21:05, middag in de VS)",
    learn_daily: "Elke nacht om 02:18: KPI's uit de eigen clips (gemaakt, live, ingediend, views per clip), tests bijwerken, één onderzoeksvraag met bronnen, papierstudie per campagne en openingstype.",
    learn_propose: "Dinsdag en vrijdag om 02:23: hoogstens één test voor wat we als volgende knippen (criticus eerst), max 2 per week, naar jou ter goedkeuring. Post en dient niets in.",
    learn_retro: "Elke zondag om 02:28: lessen uit de papierstudie (alleen met nieuwe live clips), richtlijnen bijwerken, één regel in het overzicht.",
  },
  chatTasks: ["clip_digest", "clip_scout"],
  maxAttempts: { clip_make: 1, clip_make_ig: 1, clip_digest: 2, clip_scout: 1, learn_daily: 1, learn_propose: 1, learn_retro: 2 },
};

// ---------- Instagram (Jarne, 9 Dec) ----------
const publishing = new Set<string>();
/** Jarne tapped Publish on an Instagram clip: post the Reel now (Meta needs a minute or two to process it), then mark it
 *  live with its link and tell him on Telegram, because his 30 minutes to submit start then. Runs in the background. */
export async function publishInstagramClip(videoUrl: string): Promise<string> {
  // 30 Dec: this Instagram account is PlotFlight's now; a game clip never goes there again.
  if (!isActiveBusiness("clipping")) throw new Error("Clipping is gestopt; dit Instagram-account is nu van PlotFlight.");
  const clip = (await loadPosted()).find((p) => p.videoUrl === videoUrl && p.platform === "instagram");
  if (!clip) throw new Error("Deze clip is geen Instagram-clip.");
  if (clip.liveAt) throw new Error(`Staat al online: ${clip.postedUrl ?? ""}`);
  if (publishing.has(videoUrl)) return "Is al bezig, nog even geduld.";
  const link = await clipsInstagram();
  if (!link?.igId) throw new Error("Instagram is nog niet gekoppeld. Download de clip en post hem met de hand, of koppel eerst het account.");
  if (config.dryRun) throw new Error("DRY_RUN staat aan: niets wordt gepost.");
  publishing.add(videoUrl);
  void (async () => {
    const log = agentLogger(ID);
    try {
      const conn = { pageId: "", pageName: "", pageToken: link.token, instagramId: link.igId, instagramUsername: link.username };
      const r = await postReelToInstagram(conn, videoUrl, clip.caption ?? clip.title);
      await updatePosted((all) => all.map((p) => (p.videoUrl === videoUrl ? { ...p, postedUrl: r.url, liveAt: new Date().toISOString() } : p)));
      await log.info(`Instagram-reel online: ${clip.title} → ${r.url}`);
      const c = (await loadCampaigns()).find((x) => x.id === clip.campaignId);
      // Urgent (12 Dec): his 30 minutes to submit start now. Reels that go live together become one message.
      const until = new Date(Date.now() + 30 * 60_000).toLocaleTimeString("nl-BE", { timeZone: config.timezone, hour: "2-digit", minute: "2-digit" });
      await urgent(`📸 Reel online: ${clip.title.slice(0, 50)}\nIndienen vóór ${until}: ${r.url}`, {
        kind: "reel_live",
        buttons: c ? [[{ text: `📤 Indienen: ${c.name}`.slice(0, 60), url: c.url }]] : undefined,
        batch: { key: "reel-live", summary: (texts) => `📸 ${texts.length} reels online\nIndienen vóór ${until} → Clips indienen` },
      });
    } catch (err) {
      await log.warn(`Instagram-reel niet gelukt (${clip.title}): ${(err as Error).message}`);
      await urgent(`⚠️ Reel niet gelukt: ${clip.title.slice(0, 50)}\n${(err as Error).message.slice(0, 120)}`, { kind: "reel_failed" });
    } finally {
      publishing.delete(videoUrl);
    }
  })();
  return "Bezig met posten op Instagram (1 à 2 minuten). Je krijgt een Telegram-bericht zodra hij online staat; dan begint je half uur.";
}
export const isPublishing = (videoUrl: string) => publishing.has(videoUrl);
