// Automatic YouTube uploads (Jarne, 1 Dec). Each channel is linked once through Google's consent screen; its refresh
// token is stored sealed. From the video library a video is sent to Jarne on Telegram (the finished video itself,
// title and channel); only after his Approve does the marketing agent upload it with its kit: title, description,
// tags, category, not for kids, and the thumbnail for long videos. Never twice; nothing at all while DRY_RUN.
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import { getSetting, setSetting } from "../db.js";
import * as ytApi from "../integrations/youtube.js";
import { registerApprovalExecutor, requestApproval } from "../lib/approvals.js";
import { type Sealed, openSealed, seal, sealSecret } from "../lib/seal.js";
import { enqueue } from "../lib/tasks.js";
import { notify } from "../lib/telegram.js";
import { markPosted, videoLibrary, videosDir } from "../lib/videoPosts.js";
import { authUrl, channelFor, videoResource, youtubeId } from "../lib/youtube.js";
import type { TaskContext } from "./types.js";

const LINKS_KEY = "youtube.links";
const STATE_KEY = "youtube.oauthState";
export const redirectUri = () => `${config.publicUrl.replace(/\/$/, "")}/api/youtube/callback`;

export interface Link { title: string; refresh: Sealed; linkedAt: string }
const links = async () => (await getSetting<Record<string, Link>>(LINKS_KEY)) ?? {};

export async function linkedChannels() {
  return Object.entries(await links()).map(([id, l]) => ({ id, title: l.title, linkedAt: l.linkedAt }));
}

/** The Google consent link for linking (or re-linking) one channel. */
export async function startLink(): Promise<string> {
  if (!config.youtube.clientId || !config.youtube.clientSecret) throw new Error("YOUTUBE_CLIENT_ID en YOUTUBE_CLIENT_SECRET staan nog niet in Railway.");
  const state = randomBytes(16).toString("hex");
  await setSetting(STATE_KEY, { state, at: new Date().toISOString() });
  return authUrl(config.youtube.clientId, redirectUri(), state);
}

/** Google sent Jarne back: check the state, swap the code for a refresh token, find which channel he picked, store it sealed. */
export async function finishLink(code: string, state: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  const s = await getSetting<{ state: string; at: string }>(STATE_KEY);
  if (!s || s.state !== state || Date.now() - Date.parse(s.at) > 30 * 60_000) throw new Error("Deze koppellink is verlopen of ongeldig: vraag een nieuwe aan in het dashboard.");
  await setSetting(STATE_KEY, null);
  const secret = sealSecret();
  if (!secret) throw new Error("Er is geen sleutel om de koppeling veilig te bewaren (COPYTRADE_SECRET_KEY of TOKEN_SECRET_KEY in Railway).");
  const t = await ytApi.exchangeCode(code, config.youtube.clientId, config.youtube.clientSecret, redirectUri(), fetchImpl);
  if (!t.refreshToken) throw new Error("Google gaf geen blijvende sleutel. Haal de toegang weg op myaccount.google.com/permissions en koppel opnieuw.");
  const ch = await ytApi.myChannel(t.accessToken, fetchImpl);
  const all = await links();
  all[ch.id] = { title: ch.title, refresh: seal(t.refreshToken, secret), linkedAt: new Date().toISOString() };
  await setSetting(LINKS_KEY, all);
  return ch.title;
}

/** From the library: ask Jarne on Telegram, with the finished video itself, its title and the channel. */
export async function requestUpload(videoUrl: string) {
  const v = (await videoLibrary()).find((x) => x.videoUrl === videoUrl);
  if (!v) throw new Error("Deze video staat niet in de bibliotheek.");
  if (v.postedUrl) throw new Error(`Al geplaatst: ${v.postedUrl}`);
  if (!v.ytTitle) throw new Error("Deze video heeft nog geen YouTube-titel en -beschrijving.");
  const all = await links();
  const channelId = channelFor(v.business, all);
  if (!channelId) throw new Error("Koppel eerst het YouTube-kanaal van dit bedrijf (Video's → YouTube koppelen).");
  await requestApproval({
    agentId: "marketing",
    kind: "youtube_upload",
    title: `YouTube · ${all[channelId].title}: ${v.ytTitle}`.slice(0, 200),
    details:
      `${(v.ytDescription ?? "").slice(0, 400)}\n\nTags: ${v.ytTags ?? "–"}\n` +
      `Na Approve zet de Brain deze video op ${all[channelId].title}, met titel, beschrijving, tags${v.thumbUrl ? ", thumbnail" : ""} en "niet voor kinderen". ` +
      "Zolang Google de koppeling niet gecontroleerd heeft, zet YouTube hem eerst op privé; dan zet jij hem met één tik openbaar.",
    payload: { videoUrl, channelId },
  });
}

registerApprovalExecutor("youtube_upload", async (p) => {
  await enqueue("marketing", "youtube_upload", { videoUrl: p.videoUrl, channelId: p.channelId }, { maxAttempts: 2 });
  return "De video gaat nu naar YouTube.";
});

type Api = Pick<typeof ytApi, "refreshAccess" | "uploadVideo" | "setThumbnail"> & Partial<Pick<typeof ytApi, "uploadCaptions">>;
const localFile = (url: string) => path.join(videosDir(), path.basename(new URL(url).pathname));

/** After the Approve: the upload itself. Safe to repeat: a video with a YouTube link is never uploaded again. */
export async function uploadTask(payload: Record<string, unknown>, { log, taskId }: TaskContext, api: Api = ytApi, dryRun = config.dryRun) {
  const videoUrl = String(payload.videoUrl ?? "");
  const channelId = String(payload.channelId ?? "");
  if (dryRun) return { skipped: "DRY_RUN: niets geplaatst" };
  const v = (await videoLibrary()).find((x) => x.videoUrl === videoUrl);
  if (!v) return { skipped: "niet meer in de bibliotheek" };
  if (v.postedUrl) return { skipped: `al geplaatst: ${v.postedUrl}` };
  const link = (await links())[channelId];
  const secret = sealSecret();
  if (!link || !secret) throw new Error("Het kanaal is niet (meer) gekoppeld: koppel het opnieuw in Video's.");
  const access = await api.refreshAccess(openSealed(link.refresh, secret), config.youtube.clientId, config.youtube.clientSecret);
  const mp4 = await readFile(localFile(videoUrl));
  const r = await api.uploadVideo(access, videoResource({ business: v.business, ytTitle: v.ytTitle ?? v.title, ytDescription: v.ytDescription ?? "", ytTags: v.ytTags ?? "" }), mp4);
  const url = `https://www.youtube.com/watch?v=${r.id}`;
  await markPosted(videoUrl, url);
  let thumb = "";
  if (v.thumbUrl) {
    try {
      const img = await readFile(localFile(v.thumbUrl));
      await api.setThumbnail(access, r.id, img, v.thumbUrl.endsWith(".png") ? "image/png" : "image/jpeg");
      thumb = ", met thumbnail";
    } catch (err) {
      thumb = ` (thumbnail lukte niet: ${(err as Error).message.slice(0, 100)}; zet hem met de hand in Studio)`;
    }
  }
  let caps = "";
  if (v.captionsUrl && api.uploadCaptions) {
    try {
      await api.uploadCaptions(access, r.id, await readFile(localFile(v.captionsUrl), "utf8"));
      caps = ", met ondertitels";
    } catch (err) {
      caps = ` (ondertitels lukten niet: ${(err as Error).message.slice(0, 120)})`;
    }
  }
  thumb += caps;
  const privateNote = r.privacyStatus === "private" ? " YouTube zette hem op privé (de koppeling is nog niet door Google gecontroleerd): zet hem in Studio op Openbaar." : "";
  await log.info(`Op YouTube (${link.title}): ${v.ytTitle} → ${url}${thumb}.${privateNote}`, undefined, taskId);
  await notify(`📺 Op YouTube gezet (${link.title}): ${v.ytTitle}\n${url}${thumb}.${privateNote}`).catch(() => undefined);
  return { id: r.id, url, privacyStatus: r.privacyStatus };
}

/** Captions for a video that is already on YouTube (2 Dec): from the library, to the linked channel. */
export async function captionsTask(payload: Record<string, unknown>, { log, taskId }: TaskContext, api: Pick<typeof ytApi, "refreshAccess" | "uploadCaptions"> = ytApi, dryRun = config.dryRun) {
  const videoUrl = String(payload.videoUrl ?? "");
  if (dryRun) return { skipped: "DRY_RUN: niets gezet" };
  const v = (await videoLibrary()).find((x) => x.videoUrl === videoUrl);
  const videoId = v?.postedUrl ? youtubeId(v.postedUrl) : null;
  if (!v || !videoId || !v.captionsUrl) throw new Error("Deze video staat niet op YouTube of heeft geen ondertitels.");
  const all = await links();
  const channelId = channelFor(v.business, all);
  const secret = sealSecret();
  if (!channelId || !secret) throw new Error("Koppel eerst het YouTube-kanaal van dit bedrijf.");
  const access = await api.refreshAccess(openSealed(all[channelId].refresh, secret), config.youtube.clientId, config.youtube.clientSecret);
  await api.uploadCaptions(access, videoId, await readFile(localFile(v.captionsUrl), "utf8"));
  await log.info(`Ondertitels gezet op YouTube: ${v.ytTitle ?? v.title}`, undefined, taskId);
  return { videoId };
}
