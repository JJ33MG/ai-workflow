// YouTube for The Sticks and The Black Box Files (Jarne, 1 Dec): what the Brain sends when a video goes up. The upload
// itself only happens after Jarne's Approve on Telegram (src/agents/youtubeUpload.ts).

// force-ssl: adding captions (2 Dec); links made before then lack it and need linking again for captions.
export const YT_SCOPES = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube", "https://www.googleapis.com/auth/youtube.force-ssl", "https://www.googleapis.com/auth/yt-analytics.readonly"];

/** Google's consent link. prompt=consent so a refresh token always comes back; select_account to pick the channel. */
export function authUrl(clientId: string, redirectUri: string, state: string): string {
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.searchParams.set("client_id", clientId);
  u.searchParams.set("redirect_uri", redirectUri);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", YT_SCOPES.join(" "));
  u.searchParams.set("access_type", "offline");
  u.searchParams.set("prompt", "consent select_account");
  u.searchParams.set("include_granted_scopes", "true");
  u.searchParams.set("state", state);
  return u.toString();
}

/** YouTube category per channel: Film & Animation (1) for The Sticks, Science & Technology (28) for The Black Box Files. */
const CATEGORY: Record<string, string> = { routify: "19", roadgem: "19", "the-sticks": "1", "black-box-files": "28", whatif: "28" };

export function videoResource(v: { business: string; ytTitle: string; ytDescription: string; ytTags: string }) {
  return {
    snippet: {
      title: v.ytTitle.slice(0, 100),
      description: v.ytDescription.slice(0, 5000),
      tags: v.ytTags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 30),
      categoryId: CATEGORY[v.business] ?? "22",
      defaultLanguage: "en",
      defaultAudioLanguage: "en",
    },
    // Not made for kids (Jarne, 1 Dec). Clips (7 Dec) go up private: Content Rewards takes a clip only within 30 minutes
    // of it going live, so it becomes public when Jarne clicks Publish, right before he submits it.
    status: { privacyStatus: v.business === "clipping" ? "private" : "public", selfDeclaredMadeForKids: false, embeddable: true },
  };
}

const CHANNEL_NAME: Record<string, RegExp> = { "the-sticks": /sticks/i, "black-box-files": /black\s*box|wild\s*logic|bad endings/i, routify: /roam\s*gem/i, roadgem: /roam\s*gem/i, clipping: /clip/i, whatif: /what\s*if/i };

/** The business a linked channel belongs to, by its name (null if none). */
export function businessForChannel(title: string): string | null {
  for (const biz of ["the-sticks", "black-box-files", "routify", "clipping", "whatif"]) if (CHANNEL_NAME[biz].test(title)) return biz;
  return null;
}

/** The linked channel for a business, by name. */
export function channelFor(business: string, links: Record<string, { title: string }>): string | null {
  const re = CHANNEL_NAME[business];
  if (!re) return null;
  return Object.entries(links).find(([, l]) => re.test(l.title))?.[0] ?? null;
}

/** The YouTube video id in a watch, Shorts or youtu.be link. */
export function youtubeId(url: string): string | null {
  const m = /(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{6,})/.exec(url);
  return m ? m[1] : null;
}

/** A title reduced to its words: lower case, without hashtags, punctuation or extra spaces (5 Dec, channel sync). */
export function normTitle(t: string): string {
  return t.toLowerCase().replace(/(\d)[,.](\d)/g, "$1$2").replace(/#\w+/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** Library videos that are on the channel now: unposted, with exactly one library video and one upload per title. */
export function matchUploads(
  library: { videoUrl: string; ytTitle?: string; postedUrl?: string }[],
  uploads: { id: string; title: string }[],
): { videoUrl: string; postedUrl: string; videoId: string }[] {
  const count = new Map<string, number>();
  for (const v of library) if (v.ytTitle) count.set(normTitle(v.ytTitle), (count.get(normTitle(v.ytTitle)) ?? 0) + 1);
  const taken = new Set(library.map((v) => (v.postedUrl ? youtubeId(v.postedUrl) : null)).filter(Boolean));
  const out: { videoUrl: string; postedUrl: string; videoId: string }[] = [];
  for (const v of library) {
    if (v.postedUrl || !v.ytTitle || count.get(normTitle(v.ytTitle)) !== 1) continue;
    const up = uploads.filter((u) => normTitle(u.title) === normTitle(v.ytTitle!) && !taken.has(u.id));
    if (up.length !== 1) continue;
    taken.add(up[0].id);
    out.push({ videoUrl: v.videoUrl, postedUrl: `https://www.youtube.com/watch?v=${up[0].id}`, videoId: up[0].id });
  }
  return out;
}

/** "Black Box Files 10:" for a Black Box library title (long video and its Shorts share it); null for anything else. */
export function episodeKey(title: string): string | null {
  return title.match(/^(Black Box Files \d+:)/)?.[1] ?? null;
}

/** 7 Dec: a Short's description points to the long video with its real link. */
export function fullStoryLink(description: string, longUrl: string): string {
  if (description.includes(`Full story: ${longUrl}`)) return description;
  if (description.includes("Full story on the channel.")) return description.replace("Full story on the channel.", `Full story: ${longUrl}`);
  return `Full story: ${longUrl}\n\n${description}`;
}

export type Localizations = Record<string, { title: string; description: string }>;
/** 8 Dec (blueprint rule 6, go global): the languages every title and description is also sent in. */
export const LANGUAGES = ["es", "pt", "de", "fr", "hi"] as const;

/** Adds translated titles and descriptions to an upload; YouTube shows them to viewers in those languages. */
export function withLocalizations<T extends object>(resource: T, loc: Localizations): T & { localizations: Localizations } {
  const clean = Object.fromEntries(Object.entries(loc).map(([k, v]) => [k, { title: v.title.slice(0, 100), description: v.description.slice(0, 5000) }]));
  return { ...resource, localizations: clean };
}

const episodeNumber = (title: string) => Number(/^Black Box Files (\d+):/.exec(title)?.[1] ?? NaN);
const isShortTitle = (title: string) => /\(Short/i.test(title);
/**
 * 21 Dec (Jarne: "upload eerst wat we hebben"): the order library videos go up in. Oldest episode first (by its first
 * saved video, then its number), and within an episode the long video before its Shorts, so each Short can point to it.
 */
export function uploadOrder<T extends { title: string; savedAt: string }>(list: T[]): T[] {
  const group = (v: T) => episodeKey(v.title) ?? `#${v.title}|${v.savedAt}`;
  const first = new Map<string, string>();
  for (const v of list) { const g = group(v); if (!first.has(g) || v.savedAt < first.get(g)!) first.set(g, v.savedAt); }
  const n = (v: T) => { const x = episodeNumber(v.title); return Number.isNaN(x) ? Infinity : x; };
  return [...list].sort((a, b) => first.get(group(a))!.localeCompare(first.get(group(b))!) || n(a) - n(b)
    || Number(isShortTitle(a.title)) - Number(isShortTitle(b.title)) || a.savedAt.localeCompare(b.savedAt));
}
