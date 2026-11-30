// Videos for the socials (Jarne, 27 and 29 Nov): every video goes to him on Telegram first, with the video itself,
// its sound, the caption and the platforms, and goes online only after his Approve. Never a silent video.
// YouTube and TikTok are not connected yet: an approved video is kept in a list, ready to post once they are.
import { config } from "../config.js";
import { getSetting, setSetting } from "../db.js";
import { registerApprovalExecutor, requestApproval } from "./approvals.js";

export const VIDEO_KIND = "video_post";
const APPROVED_KEY = "video.approved";
const PLATFORM_NAME: Record<string, string> = { tiktok: "TikTok", youtube: "YouTube Shorts", instagram: "Instagram Reels", facebook: "Facebook" };

export interface VideoPost {
  agentId: string;
  business: string;
  title: string;
  videoUrl: string;
  caption: string;
  platforms: string[];
  /** The track or in-app sound; required. */
  sound: string;
}
export type ApprovedVideo = Omit<VideoPost, "agentId"> & { approvedAt: string };

export async function requestVideoPost(v: VideoPost) {
  if (!v.sound?.trim()) throw new Error("Een video zonder geluid gaat nooit naar buiten: geef het geluid op.");
  if (!/^https:\/\//.test(v.videoUrl)) throw new Error("De video moet een https-adres hebben, zodat Telegram hem kan tonen.");
  const platforms = v.platforms.filter((p) => PLATFORM_NAME[p]);
  if (!platforms.length) throw new Error("Kies minstens één platform (tiktok, youtube, instagram of facebook).");
  return requestApproval({
    agentId: v.agentId,
    kind: VIDEO_KIND,
    title: `Video voor ${platforms.map((p) => PLATFORM_NAME[p]).join(", ")}: ${v.title}`,
    details: `Geluid: ${v.sound.trim()}\nPlatforms: ${platforms.map((p) => PLATFORM_NAME[p]).join(", ")}\n\nCaption:\n${v.caption}`,
    payload: { business: v.business, title: v.title, videoUrl: v.videoUrl, caption: v.caption, platforms, sound: v.sound.trim() },
  });
}

export async function approvedVideos(): Promise<ApprovedVideo[]> {
  return (await getSetting<ApprovedVideo[]>(APPROVED_KEY)) ?? [];
}

registerApprovalExecutor(VIDEO_KIND, async (p) => {
  if (config.dryRun) return "DRY_RUN: niets bewaard of geplaatst.";
  const list = await approvedVideos();
  if (!list.some((v) => v.videoUrl === p.videoUrl)) {
    list.push({
      business: String(p.business), title: String(p.title), videoUrl: String(p.videoUrl), caption: String(p.caption),
      platforms: (p.platforms as string[]) ?? [], sound: String(p.sound), approvedAt: new Date().toISOString(),
    });
    await setSetting(APPROVED_KEY, list);
  }
  return "Goedgekeurd en bewaard. YouTube en TikTok zijn nog niet gekoppeld: de video wordt geplaatst zodra de accounts er zijn (of post hem zelf vanuit Telegram).";
});
