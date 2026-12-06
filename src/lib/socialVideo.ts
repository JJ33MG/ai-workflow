// Posting finished videos (Jarne, 5 Dec: "alles automatisch plaatsen op YouTube, Instagram, Facebook"). Each video still
// goes to Jarne on Telegram first (requestVideoPost); only after his Approve is it planned for the next good time, and
// this task puts it online: an Instagram Reel and a Facebook Reel on the business's OWN Page, and a YouTube Short on its
// own channel (through the existing upload). Safe to re-run: what is posted is recorded and never posted twice.
import { config } from "../config.js";
import { getSetting, setSetting } from "../db.js";
import type { TaskContext } from "../agents/types.js";
import { metaConnectionFor, pageNameFor, postReelToFacebook, postReelToInstagram, type MetaConnection, type Posted } from "../integrations/meta.js";
import { enqueue } from "./tasks.js";
import { APPROVED_KEY, setUploadKit, videoLibrary, type ApprovedVideo } from "./videoPosts.js";
export { nextFreeSlot, nextPostSlot } from "./postSlot.js";

type Kept = ApprovedVideo & { posted?: Record<string, string> };
export interface PublishDeps {
  instagram: (c: MetaConnection, videoUrl: string, caption: string) => Promise<Posted>;
  facebook: (c: MetaConnection, videoUrl: string, caption: string) => Promise<Posted>;
  /** The linked YouTube channel of the business, or null. */
  youtubeChannel: (business: string) => Promise<string | null>;
}

async function linkedChannel(business: string) {
  const { linkedChannels } = await import("../agents/youtubeUpload.js");
  const { channelFor } = await import("./youtube.js");
  return channelFor(business, Object.fromEntries((await linkedChannels()).map((c) => [c.id, c])));
}
const realDeps: PublishDeps = { instagram: (c, v, t) => postReelToInstagram(c, v, t), facebook: (c, v, t) => postReelToFacebook(c, v, t), youtubeChannel: linkedChannel };

/** YouTube text from the caption when the video has no kit yet: first sentence as title, caption as description, hashtags as tags. */
export function shortKit(caption: string) {
  const first = caption.split("\n")[0].replace(/#\w+/g, "").trim();
  const title = (first.split(/(?<=[.!?])\s/)[0] || first).slice(0, 95);
  const tags = [...caption.matchAll(/#(\w+)/g)].map((m) => m[1]).join(", ");
  return { ytTitle: title, ytDescription: caption, ytTags: tags };
}

export async function publishVideoTask(payload: Record<string, unknown>, { log, taskId }: TaskContext, deps: PublishDeps = realDeps) {
  const videoUrl = String(payload.videoUrl ?? "");
  if (config.dryRun) return { skipped: "DRY_RUN: niets geplaatst" };
  const list = (await getSetting<Kept[]>(APPROVED_KEY)) ?? [];
  const v = list.find((x) => x.videoUrl === videoUrl);
  if (!v) return { skipped: "niet goedgekeurd" };
  v.posted ??= {};
  const save = () => setSetting(APPROVED_KEY, list);
  const done: string[] = [];
  const errors: string[] = [];
  for (const platform of v.platforms) {
    if (v.posted[platform]) { done.push(platform); continue; }
    try {
      if (platform === "instagram" || platform === "facebook") {
        const c = await metaConnectionFor(v.business);
        if (!c) throw new Error(`de Facebook-pagina ${pageNameFor(v.business)} is niet gekoppeld (koppel hem eerst)`);
        const r = await deps[platform](c, videoUrl, v.caption);
        v.posted[platform] = r.url;
      } else if (platform === "youtube") {
        const channelId = await deps.youtubeChannel(v.business);
        if (!channelId) throw new Error("het YouTube-kanaal van dit bedrijf is niet gekoppeld");
        const kept = (await videoLibrary()).find((k) => k.videoUrl === videoUrl);
        if (kept && !kept.ytTitle) await setUploadKit(videoUrl, shortKit(v.caption));
        await enqueue("marketing", "youtube_upload", { videoUrl, channelId }, { maxAttempts: 2 });
        v.posted[platform] = "queued";
      } else {
        continue;  // TikTok: no account yet; Jarne posts it himself
      }
      await save();
      done.push(platform);
    } catch (err) {
      errors.push(`${platform}: ${(err as Error).message}`);
    }
  }
  await save();
  await log.info(`Video "${v.title}" geplaatst op ${done.join(", ") || "niets"}${errors.length ? `; mislukt: ${errors.join("; ")}` : ""}`, { posted: v.posted }, taskId);
  // A failure makes the task retry; what is already online is skipped then.
  if (errors.length) throw new Error(`Niet alles geplaatst: ${errors.join("; ")}`);
  return { done, posted: v.posted };
}
