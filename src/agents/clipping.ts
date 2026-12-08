// Clipping (Jarne, 6 Dec): every two hours in US daytime the Brain makes one clip for a Content Rewards campaign and posts
// it on clipzss without approval (his exception for this channel only); once a day at 09:00 it sends him one Telegram
// message with every new clip and a button to submit it. Every clip is a moment nobody used, in the campaign's own types.
import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { stat } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { z } from "zod";
import { config } from "../config.js";
import { getSetting, setSetting } from "../db.js";
import { wrap } from "../lib/approvalCard.js";
import { askJson } from "../lib/claude.js";
import { fetchSource } from "../lib/clipSource.js";
import { scoutTask } from "../lib/crScout.js";
import {
  type Campaign, candidateWindows, digestMessage, loadCampaigns, loadPosted, loadUsed, pickCampaign, parseScenes, postedToday, savePosted, saveUsed,
} from "../lib/clipping.js";
import { notify } from "../lib/telegram.js";
import { keepVideo, setUploadKit, videoLibrary, videosDir } from "../lib/videoPosts.js";
import type { AgentDefinition, TaskContext } from "./types.js";
import { postClip } from "./youtubeUpload.js";

const ID = "clipping";
const run = promisify(execFile);
const perDay = () => Number(process.env.CLIP_POSTS_PER_DAY ?? 4);

/** The footage file on our storage, downloaded once (waits up to 30 minutes for a big file). */
async function footageFile(f: { id: string; name: string }): Promise<string> {
  const name = `cr-${f.id}${path.extname(f.name) || ".mp4"}`;
  const r = await fetchSource(`https://drive.google.com/file/d/${f.id}/view`, name);
  for (let i = 0; i < 180 && !(await stat(r.file).then(() => true, () => false)); i++) await new Promise((ok) => setTimeout(ok, 10_000));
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
export function textSvg(lines: string[]): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const wrapped = lines.flatMap((l) => wrap(l, 28));
  const lh = 74, bottom = 640, top = bottom - lh * wrapped.length;
  const rows = wrapped.map((l, i) => `<text x="540" y="${top + i * lh + 58}" text-anchor="middle" font-family="Noto Sans, DejaVu Sans, sans-serif" font-weight="600" font-size="62" fill="#fff" stroke="#000" stroke-width="8" paint-order="stroke" stroke-linejoin="round">${esc(l)}</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920">${rows.join("")}</svg>`;
}

async function render(file: string, [a, b]: [number, number], lines: string[], out: string) {
  const png = `${out}.text.png`;
  await sharp(Buffer.from(textSvg(lines))).png().toFile(png);
  const fc = "[0:v]fps=30,split[a][b];[a]scale=-2:1920,crop=1080:1920,boxblur=28:2,eq=brightness=-0.12:saturation=0.9[bg];"
    + "[b]scale=1080:-2[fg];[bg][fg]overlay=0:(H-h)/2[v1];[v1][1:v]overlay=0:0,format=yuv420p[v]";
  await run("ffmpeg", ["-v", "error", "-y", "-ss", String(a), "-t", String(b - a), "-i", file, "-i", png, "-filter_complex", fc,
    "-map", "[v]", "-map", "0:a?", "-c:v", "libx264", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-af", "loudnorm=I=-14:TP=-1.5", out], { maxBuffer: 16 * 1024 * 1024 });
}

const shuffle = <T>(xs: T[]) => xs.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

/** One clip: campaign, moment, text, render, post. */
export async function makeClip(_p: Record<string, unknown>, { log, taskId }: TaskContext) {
  const now = new Date();
  const posted = await loadPosted();
  if (postedToday(posted, now) >= perDay()) return { skipped: `al ${perDay()} clips in 24 uur` };
  const campaign = pickCampaign(await loadCampaigns(), posted, now);
  if (!campaign) return { skipped: "geen actieve campagne met materiaal" };
  if (campaign.kind !== "gameplay") return { skipped: `${campaign.name}: podcastclips volgen later` };
  const used = await loadUsed();
  // The footage file with the most room left.
  for (const f of shuffle(campaign.footage)) {
    const file = await footageFile(f);
    const sc = await scenes(f.id, file);
    const wins = shuffle(candidateWindows(sc.cuts, sc.duration, used[f.id] ?? [], { min: Math.max(8, campaign.minSec), max: Math.min(14, campaign.maxSec), skipStart: 1.5 })).slice(0, 8);
    if (!wins.length) continue;
    // Too dark to see (night scenes, fades): out before Claude looks.
    const all = await Promise.all(wins.map(async (w) => ({ w, img: await strip(file, w) })));
    const lit = [];
    for (const x of all) { const st = await sharp(x.img).stats(); const mean = st.channels.slice(0, 3).reduce((s, c) => s + c.mean, 0) / 3; if (mean >= 24) lit.push(x); }
    if (!lit.length) { used[f.id] = [...(used[f.id] ?? []), ...wins]; await saveUsed(used); continue; }
    const chosen = lit.slice(0, 5);
    wins.splice(0, wins.length, ...chosen.map((x) => x.w));
    const images = chosen.map((x) => x.img);
    const choice = await askJson({
      agentId: ID, purpose: `clip kiezen: ${campaign.name}`, model: config.models.cheap, effort: "low", maxTokens: 800, images, schema: Pick,
      system: "You pick the best moment for a short vertical clip and write its on-screen text, following the campaign brief exactly. "
        + "Each image shows one candidate window (start, middle, end). Reject windows that are too dark to see, show no real gameplay, or show menus or logos. "
        + "The on-screen text must match what happens in the clip. Use one of the campaign's video types and its text style; write your own line in the same style rather than repeating one word for word. "
        + "The first second decides whether people swipe away (Jarne, 7 Dec, from our numbers): prefer a window that opens on something striking, and make the text and title a hook that makes people want to see the rest, not a calm description.",
      prompt: `Campaign: ${campaign.name}\nBrief: ${campaign.brief}\nVideo types:\n${campaign.types.map((t) => `- ${t.name}: show ${t.show}. Text examples: ${t.lines.join(" | ")}`).join("\n")}\n\nThere are ${wins.length} candidate windows, images 0 to ${wins.length - 1}. Pick one.`,
    });
    if (choice.pick < 0 || choice.pick >= wins.length) { used[f.id] = [...(used[f.id] ?? []), ...wins]; await saveUsed(used); continue; }
    const win = wins[choice.pick];
    const name = `clip-${randomBytes(8).toString("hex")}.mp4`;
    const out = path.join(videosDir(), name);
    await render(file, win, choice.lines, out);
    const videoUrl = `${config.publicUrl.replace(/\/$/, "")}/files/videos/${name}`;
    await keepVideo({ business: "clipping", title: `${campaign.name}: ${choice.title}`.slice(0, 120), videoUrl, note: `${campaign.name}, ${f.name} ${win[0]}-${win[1]} s, type ${choice.type}` });
    const tags = campaign.hashtags.map((h) => h.replace(/^#/, ""));
    await setUploadKit(videoUrl, {
      ytTitle: `${choice.title.replace(/#\w+/g, "").trim()} #shorts`.slice(0, 100),
      ytDescription: `${choice.caption}\n\n${campaign.captionExtra ? `${campaign.captionExtra}\n` : ""}${campaign.hashtags.join(" ")}`,
      ytTags: tags.join(","),
    });
    used[f.id] = [...(used[f.id] ?? []), win];
    await saveUsed(used);
    posted.push({ campaignId: campaign.id, videoUrl, postedUrl: null, at: now.toISOString(), title: choice.title });
    await savePosted(posted);
    if (!config.dryRun) await postClip(videoUrl);
    await log.info(`Clip gemaakt voor ${campaign.name}: "${choice.lines.join(" ")}" (${f.name} ${win[0]}-${win[1]} s)${config.dryRun ? " · DRY_RUN: niet gepost" : " · naar clipzss"}`, undefined, taskId);
    return { campaign: campaign.name, videoUrl, window: win };
  }
  await log.warn(`${campaign.name}: geen ongebruikte momenten meer in het materiaal`, undefined, taskId);
  return { skipped: "materiaal op" };
}

/** 09:00: one Telegram message: how many clips wait to be published and submitted, with a button to the dashboard. */
export async function digest(_p: Record<string, unknown>, { log, taskId }: TaskContext) {
  const posted = await loadPosted();
  const lib = await videoLibrary();
  for (const p of posted) if (!p.postedUrl) p.postedUrl = lib.find((v) => v.videoUrl === p.videoUrl)?.postedUrl ?? null;
  await savePosted(posted);
  const m = digestMessage(posted, await loadCampaigns(), new Date(), `${config.publicUrl.replace(/\/$/, "")}/dashboard/`);
  await notify(m.text, m.buttons);
  await log.info(`Dagbericht clipzss verstuurd (${m.buttons.length} clips)`, undefined, taskId);
  return { clips: m.buttons.length };
}

export const clippingAgent: AgentDefinition = {
  id: ID,
  name: "Clipping-agent",
  phase: 4,
  businessId: "clipping",
  description: "Maakt clips voor Content Rewards-campagnes uit hun eigen materiaal, in hun eigen video-types, en post ze op clipzss (zonder goedkeuring, alleen dit kanaal). Elke ochtend één Telegram-bericht met de nieuwe clips en een knop om ze in te dienen.",
  dependsOn: ["database", "claude", "telegram"],
  handlers: {
    clip_make: makeClip, clip_digest: digest,
    // 8 Dec: new Content Rewards campaigns that allow YouTube, once a day (public pages only; joining stays Jarne's click)
    clip_scout: async (_p, { log, taskId }) => {
      const r = await scoutTask({ get: getSetting, set: setSetting, notify: (t, b) => notify(t, b) });
      await log.info(`Campagne-speurtocht: ${r.campaigns} campagnes op ${r.pages} pagina's, ${r.found} nieuw voor Jarne`, undefined, taskId);
      return r;
    },
  },
  taskInfo: {
    clip_make: "Elk uur tussen 01:00 en 06:00: één nieuwe clip maken voor een campagne en privé op clipzss zetten (hoogstens CLIP_POSTS_PER_DAY per dag); Jarne publiceert en dient ze in via Clips indienen",
    clip_scout: "Elke ochtend om 08:45: nieuwe campagnes op Content Rewards die YouTube toelaten (alleen openbare pagina's) naar Jarne op Telegram",
    clip_digest: "Elke ochtend om 09:00: de clips van de laatste 24 uur naar Jarne op Telegram, met een knop om elke clip in te dienen",
  },
  chatTasks: ["clip_digest", "clip_scout"],
  maxAttempts: { clip_make: 1, clip_digest: 2, clip_scout: 1 },
};
