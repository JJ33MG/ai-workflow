// YouTube Data API v3 and Google OAuth: exchange the consent code, refresh the access token, name the linked channel,
// upload a video (resumable) and set its thumbnail.

const TOKEN = "https://oauth2.googleapis.com/token";

export async function exchangeCode(code: string, clientId: string, clientSecret: string, redirectUri: string, fetchImpl: typeof fetch = fetch) {
  const res = await fetchImpl(TOKEN, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code" }) });
  const j = (await res.json().catch(() => ({}))) as { access_token?: string; refresh_token?: string; error?: string; error_description?: string };
  if (!res.ok || !j.access_token) throw new Error(`Google gaf geen sleutel terug: ${j.error_description ?? j.error ?? res.status}`);
  return { accessToken: j.access_token, refreshToken: j.refresh_token ?? null };
}

export async function refreshAccess(refreshToken: string, clientId: string, clientSecret: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  const res = await fetchImpl(TOKEN, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ refresh_token: refreshToken, client_id: clientId, client_secret: clientSecret, grant_type: "refresh_token" }) });
  const j = (await res.json().catch(() => ({}))) as { access_token?: string; error?: string };
  if (!res.ok || !j.access_token) throw new Error(`YouTube-koppeling verlopen of ingetrokken (${j.error ?? res.status}): koppel het kanaal opnieuw.`);
  return j.access_token;
}

/** The channel the user picked on Google's screen. */
export async function myChannel(accessToken: string, fetchImpl: typeof fetch = fetch): Promise<{ id: string; title: string }> {
  const res = await fetchImpl("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", { headers: { authorization: `Bearer ${accessToken}` } });
  const j = (await res.json().catch(() => ({}))) as { items?: { id: string; snippet?: { title?: string } }[] };
  const c = j.items?.[0];
  if (!res.ok || !c) throw new Error(`Geen YouTube-kanaal gevonden voor dit account (HTTP ${res.status}).`);
  return { id: c.id, title: c.snippet?.title ?? c.id };
}

/** A film on disk, read piece by piece: a long film (31 Dec, Bad Endings: hundreds of MB) never sits in memory. */
export interface VideoFile { length: number; read: (start: number, end: number) => Promise<Buffer> }
/** YouTube wants pieces in multiples of 256 KB; a film up to this size goes in one request, as before. */
export const UPLOAD_PIECE = 32 * 1024 * 1024;

/** Resumable upload: one request opens a session with the metadata, then the file goes in one or more pieces. */
export async function uploadVideo(accessToken: string, resource: unknown, mp4: Buffer | VideoFile, fetchImpl: typeof fetch = fetch, piece = UPLOAD_PIECE, waitMs = 5000): Promise<{ id: string; privacyStatus: string }> {
  const size = mp4.length;
  const read = Buffer.isBuffer(mp4) ? async (from: number, to: number) => mp4.subarray(from, to) : mp4.read;
  const parts = (resource as { localizations?: unknown }).localizations ? "snippet,status,localizations" : "snippet,status";
  const start = await fetchImpl(`https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=${parts}`, {
    method: "POST",
    headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json; charset=UTF-8", "x-upload-content-type": "video/mp4", "x-upload-content-length": String(size) },
    body: JSON.stringify(resource),
  });
  const session = start.headers.get("location");
  if (!start.ok || !session) throw new Error(`YouTube weigerde de upload te starten (HTTP ${start.status}): ${(await start.text().catch(() => "")).slice(0, 200)}`);
  const result = async (put: Response) => {
    const j = (await put.json().catch(() => ({}))) as { id?: string; status?: { privacyStatus?: string }; error?: { message?: string } };
    if (!put.ok || !j.id) throw new Error(`Upload naar YouTube mislukt (HTTP ${put.status}): ${j.error?.message ?? ""}`);
    return { id: j.id, privacyStatus: j.status?.privacyStatus ?? "unknown" };
  };
  if (size <= piece) {
    return result(await fetchImpl(session, { method: "PUT", headers: { "content-type": "video/mp4", "content-length": String(size) }, body: new Uint8Array(await read(0, size)) }));
  }
  let from = 0, failures = 0;
  for (;;) {
    const to = Math.min(size, from + piece);
    // from === size: everything was sent, only the answer got lost; an empty request asks for it.
    const body = from < size ? new Uint8Array(await read(from, to)) : undefined;
    let put: Response | null = await fetchImpl(session, { method: "PUT", headers: body ? { "content-type": "video/mp4", "content-range": `bytes ${from}-${to - 1}/${size}` } : { "content-range": `bytes */${size}` }, body }).catch(() => null);
    if (!put || put.status >= 500) {
      // The connection broke: ask YouTube how far it got and go on from there. Never a second session, so never a second video.
      if (++failures > 5) throw new Error(`Upload naar YouTube mislukt: 5 keer onderbroken bij ${Math.round(from / 1e6)} van ${Math.round(size / 1e6)} MB`);
      await new Promise((r) => setTimeout(r, waitMs * failures));
      put = await fetchImpl(session, { method: "PUT", headers: { "content-range": `bytes */${size}` } }).catch(() => null);
      if (!put || put.status >= 500) continue;
    } else failures = 0;
    if (put.status !== 308) return result(put);
    from = Number(/-(\d+)$/.exec(put.headers.get("range") ?? "")?.[1] ?? -1) + 1;
  }
}

export async function setThumbnail(accessToken: string, videoId: string, image: Buffer, type: "image/jpeg" | "image/png", fetchImpl: typeof fetch = fetch) {
  const res = await fetchImpl(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(videoId)}`, {
    method: "POST", headers: { authorization: `Bearer ${accessToken}`, "content-type": type }, body: new Uint8Array(image),
  });
  if (!res.ok) throw new Error(`Thumbnail weigerde (HTTP ${res.status}): ${(await res.text().catch(() => "")).slice(0, 160)}`);
}

/** Captions (an .srt file) for a video, in English (2 Dec: AI search reads captions). Needs the youtube.force-ssl scope. */
export async function uploadCaptions(accessToken: string, videoId: string, srt: string, fetchImpl: typeof fetch = fetch) {
  const boundary = `brain${Date.now().toString(36)}`;
  const meta = JSON.stringify({ snippet: { videoId, language: "en", name: "English", isDraft: false } });
  const body = `--${boundary}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\ncontent-type: application/octet-stream\r\n\r\n${srt}\r\n--${boundary}--`;
  const res = await fetchImpl("https://www.googleapis.com/upload/youtube/v3/captions?part=snippet&uploadType=multipart", {
    method: "POST", headers: { authorization: `Bearer ${accessToken}`, "content-type": `multipart/related; boundary=${boundary}` }, body,
  });
  if (!res.ok) {
    const msg = ((await res.json().catch(() => ({}))) as { error?: { message?: string } }).error?.message ?? "";
    if (res.status === 403 && /scope/i.test(msg)) throw new Error("Deze koppeling mag nog geen ondertitels zetten: koppel het kanaal opnieuw in Video's (één keer).");
    throw new Error(`Ondertitels weigerden (HTTP ${res.status}): ${msg.slice(0, 160)}`);
  }
}

/** Every video on the linked channel (its uploads playlist), newest first: id and title. Up to 200. */
export async function channelUploads(accessToken: string, fetchImpl: typeof fetch = fetch): Promise<{ id: string; title: string }[]> {
  const auth = { headers: { authorization: `Bearer ${accessToken}` } };
  const ch = await fetchImpl("https://www.googleapis.com/youtube/v3/channels?part=contentDetails&mine=true", auth);
  const cj = (await ch.json().catch(() => ({}))) as { items?: { contentDetails?: { relatedPlaylists?: { uploads?: string } } }[] };
  const playlist = cj.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!ch.ok || !playlist) throw new Error(`Kon de uploads van het kanaal niet lezen (HTTP ${ch.status}).`);
  const out: { id: string; title: string }[] = [];
  let page = "";
  for (let i = 0; i < 4; i++) {
    const res = await fetchImpl(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${encodeURIComponent(playlist)}${page ? `&pageToken=${encodeURIComponent(page)}` : ""}`, auth);
    const j = (await res.json().catch(() => ({}))) as { items?: { snippet?: { title?: string; resourceId?: { videoId?: string } } }[]; nextPageToken?: string };
    if (!res.ok) throw new Error(`Kon de uploads van het kanaal niet lezen (HTTP ${res.status}).`);
    for (const it of j.items ?? []) {
      const id = it.snippet?.resourceId?.videoId;
      if (id) out.push({ id, title: it.snippet?.title ?? "" });
    }
    if (!j.nextPageToken) break;
    page = j.nextPageToken;
  }
  return out;
}

// ---------- Statistics (6 Dec): read-only, for the dashboard ----------
export interface VideoStat { id: string; title: string; publishedAt: string; privacy: string; seconds: number; views: number; likes: number; comments: number; thumb: string }

/** ISO 8601 duration (PT1H2M3S) in seconds. */
export function isoSeconds(d: string): number {
  const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d ?? "") ?? [];
  return (+(m[1] ?? 0)) * 86400 + (+(m[2] ?? 0)) * 3600 + (+(m[3] ?? 0)) * 60 + (+(m[4] ?? 0));
}

/** Views, likes and comments of these videos (also private ones, with the owner's token), 50 per call. */
export async function videoStats(accessToken: string, ids: string[], fetchImpl: typeof fetch = fetch): Promise<VideoStat[]> {
  const out: VideoStat[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const part = ids.slice(i, i + 50);
    const res = await fetchImpl(`https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,status,contentDetails&maxResults=50&id=${part.map(encodeURIComponent).join(",")}`,
      { headers: { authorization: `Bearer ${accessToken}` } });
    const j = (await res.json().catch(() => ({}))) as { items?: { id: string; snippet?: { title?: string; publishedAt?: string; thumbnails?: Record<string, { url?: string }> }; statistics?: Record<string, string>; status?: { privacyStatus?: string }; contentDetails?: { duration?: string } }[] };
    if (!res.ok) throw new Error(`Kon de cijfers van de video's niet lezen (HTTP ${res.status}).`);
    for (const it of j.items ?? []) {
      const th = it.snippet?.thumbnails ?? {};
      out.push({
        id: it.id, title: it.snippet?.title ?? "", publishedAt: it.snippet?.publishedAt ?? "", privacy: it.status?.privacyStatus ?? "unknown",
        seconds: isoSeconds(it.contentDetails?.duration ?? ""), views: +(it.statistics?.viewCount ?? 0), likes: +(it.statistics?.likeCount ?? 0),
        comments: +(it.statistics?.commentCount ?? 0), thumb: (th.medium ?? th.default ?? th.high)?.url ?? "",
      });
    }
  }
  return out;
}

/** The linked channel's subscribers, total views and number of videos. */
export async function channelStats(accessToken: string, fetchImpl: typeof fetch = fetch): Promise<{ subscribers: number; views: number; videos: number; title?: string; longUploads?: string }> {
  const res = await fetchImpl("https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet,status&mine=true", { headers: { authorization: `Bearer ${accessToken}` } });
  const j = (await res.json().catch(() => ({}))) as { items?: { statistics?: Record<string, string>; snippet?: { title?: string }; status?: { longUploadsStatus?: string } }[] };
  // Whether this channel may post films over 15 minutes: allowed, eligible (after phone verification) or disallowed.
  const longUploads = j.items?.[0]?.status?.longUploadsStatus;
  const s = j.items?.[0]?.statistics, title = j.items?.[0]?.snippet?.title;
  if (!res.ok || !s) throw new Error(`Kon de cijfers van het kanaal niet lezen (HTTP ${res.status}).`);
  return { subscribers: +(s.subscriberCount ?? 0), views: +(s.viewCount ?? 0), videos: +(s.videoCount ?? 0), ...(title ? { title } : {}), ...(longUploads ? { longUploads } : {}) };
}

/** Clips (7 Dec): make a private video public. Content Rewards' 30 minutes start now. */
export async function setPublic(accessToken: string, videoId: string, fetchImpl: typeof fetch = fetch) {
  const res = await fetchImpl("https://www.googleapis.com/youtube/v3/videos?part=status", {
    method: "PUT",
    headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json" },
    body: JSON.stringify({ id: videoId, status: { privacyStatus: "public", selfDeclaredMadeForKids: false, embeddable: true } }),
  });
  if (!res.ok) throw new Error(`YouTube weigerde het publiceren (${res.status}): ${(await res.text()).slice(0, 200)}`);
}

/** 22 Dec (RoamGem reset): make a public video private again (views and stats stay; setPublic undoes it). 50 quota units. */
export async function setPrivate(accessToken: string, videoId: string, fetchImpl: typeof fetch = fetch) {
  const res = await fetchImpl("https://www.googleapis.com/youtube/v3/videos?part=status", {
    method: "PUT",
    headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json" },
    body: JSON.stringify({ id: videoId, status: { privacyStatus: "private", selfDeclaredMadeForKids: false, embeddable: true } }),
  });
  if (!res.ok) throw new Error(`YouTube weigerde het privé zetten (${res.status}): ${(await res.text()).slice(0, 200)}`);
}

/** 7 Dec: change a video's title, description, tags and category (a Short gets the link of its long video). */
export async function updateSnippet(accessToken: string, videoId: string, snippet: unknown, fetchImpl: typeof fetch = fetch) {
  const res = await fetchImpl("https://www.googleapis.com/youtube/v3/videos?part=snippet", {
    method: "PUT",
    headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json" },
    body: JSON.stringify({ id: videoId, snippet }),
  });
  if (!res.ok) throw new Error(`YouTube weigerde de nieuwe beschrijving (${res.status}): ${(await res.text()).slice(0, 200)}`);
}

export interface VideoAnalytics { avgSeconds: number; avgPercent: number; minutes: number }

/** 7 Dec: per video since the channel's start: average watch time, share of the video watched, minutes watched.
 * Needs the yt-analytics.readonly permission (channels linked before 7 Dec must be linked once more). */
export async function videoAnalytics(accessToken: string, fetchImpl: typeof fetch = fetch, today = new Date()): Promise<Record<string, VideoAnalytics>> {
  const u = new URL("https://youtubeanalytics.googleapis.com/v2/reports");
  u.searchParams.set("ids", "channel==MINE");
  u.searchParams.set("startDate", "2026-01-01");
  u.searchParams.set("endDate", today.toISOString().slice(0, 10));
  u.searchParams.set("metrics", "views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage");
  u.searchParams.set("dimensions", "video");
  u.searchParams.set("sort", "-views");
  u.searchParams.set("maxResults", "200");
  const res = await fetchImpl(u.toString(), { headers: { authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(`YouTube Analytics ${res.status}: ${(await res.text()).slice(0, 160)}`);
  const j = (await res.json()) as { rows?: (string | number)[][] };
  return Object.fromEntries((j.rows ?? []).map((r) => [String(r[0]), { minutes: Math.round(Number(r[2])), avgSeconds: Math.round(Number(r[3])), avgPercent: Math.round(Number(r[4])) }]));
}

export interface VideoEngagement { views: number; engagedViews: number | null; likes: number; shares: number; comments: number; subscribersGained: number }

async function analyticsReport(accessToken: string, params: Record<string, string>, fetchImpl: typeof fetch): Promise<(string | number)[][]> {
  const u = new URL("https://youtubeanalytics.googleapis.com/v2/reports");
  u.searchParams.set("ids", "channel==MINE");
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const res = await fetchImpl(u.toString(), { headers: { authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(`YouTube Analytics ${res.status}: ${(await res.text()).slice(0, 160)}`);
  return ((await res.json()) as { rows?: (string | number)[][] }).rows ?? [];
}

/**
 * 22 Dec (What If-optimalisatie): per video since the channel's start: views, engaged views (viewed past the first
 * seconds; the API's nearest thing to Studio's "viewed vs swiped away"), likes, shares, comments, subscribers gained.
 * engagedViews is a newer metric: when YouTube refuses it in this report, the same query runs without it (null).
 * Same yt-analytics.readonly permission as videoAnalytics.
 */
export async function videoEngagement(accessToken: string, fetchImpl: typeof fetch = fetch, today = new Date()): Promise<{ rows: Record<string, VideoEngagement>; engagedViews: boolean; note?: string }> {
  const base = { startDate: "2026-01-01", endDate: today.toISOString().slice(0, 10), dimensions: "video", sort: "-views", maxResults: "200" };
  const parse = (rows: (string | number)[][], withEngaged: boolean) => Object.fromEntries(rows.map((r) => {
    const x = r.map(Number);
    const [views, engaged, likes, shares, comments, subs] = withEngaged ? [x[1], x[2], x[3], x[4], x[5], x[6]] : [x[1], NaN, x[2], x[3], x[4], x[5]];
    return [String(r[0]), { views, engagedViews: withEngaged ? engaged : null, likes, shares, comments, subscribersGained: subs }];
  }));
  try {
    return { rows: parse(await analyticsReport(accessToken, { ...base, metrics: "views,engagedViews,likes,shares,comments,subscribersGained" }, fetchImpl), true), engagedViews: true };
  } catch (err) {
    if (!/Analytics 400/.test((err as Error).message)) throw err;
    return { rows: parse(await analyticsReport(accessToken, { ...base, metrics: "views,likes,shares,comments,subscribersGained" }, fetchImpl), false), engagedViews: false,
      note: `engagedViews niet in dit rapport: ${(err as Error).message.slice(0, 120)}` };
  }
}

export interface CountryShare { country: string; views: number; share: number }
const toShares = (rows: (string | number)[][]): CountryShare[] => {
  const list = rows.map((r) => ({ country: String(r[0]), views: Math.round(Number(r[1])) })).filter((r) => r.views > 0).sort((a, b) => b.views - a.views);
  const total = list.reduce((s, r) => s + r.views, 0);
  return list.map((r) => ({ ...r, share: Math.round((r.views / total) * 1000) / 10 }));
};

/** 22 Dec: the channel's views per country over the last `days` days (who watches, so when they are awake). One query. */
export async function channelCountries(accessToken: string, days = 28, fetchImpl: typeof fetch = fetch, today = new Date()): Promise<CountryShare[]> {
  const start = new Date(today.getTime() - days * 86_400_000).toISOString().slice(0, 10);
  return toShares(await analyticsReport(accessToken, { startDate: start, endDate: today.toISOString().slice(0, 10), metrics: "views", dimensions: "country", sort: "-views", maxResults: "50" }, fetchImpl));
}

/** 22 Dec: one video's views per country (US vs EU per Short). One query per video. */
export async function videoCountries(accessToken: string, videoId: string, fetchImpl: typeof fetch = fetch, today = new Date()): Promise<CountryShare[]> {
  return toShares(await analyticsReport(accessToken, { startDate: "2026-01-01", endDate: today.toISOString().slice(0, 10), metrics: "views", dimensions: "country", filters: `video==${videoId}`, sort: "-views", maxResults: "50" }, fetchImpl));
}

export interface TrafficSource { source: string; views: number; share: number }

/** 14 Dec: one video's views per traffic source since the channel's start (SHORTS, YT_SEARCH, RELATED_VIDEO, BROWSE,
 * EXTERNAL…), most first, with each one's share in %. The traffic-source report takes the video only as a filter, so this
 * is one Analytics query per video. Same yt-analytics.readonly permission as videoAnalytics. */
export async function trafficSources(accessToken: string, videoId: string, fetchImpl: typeof fetch = fetch, today = new Date()): Promise<TrafficSource[]> {
  const u = new URL("https://youtubeanalytics.googleapis.com/v2/reports");
  u.searchParams.set("ids", "channel==MINE");
  u.searchParams.set("startDate", "2026-01-01");
  u.searchParams.set("endDate", today.toISOString().slice(0, 10));
  u.searchParams.set("metrics", "views");
  u.searchParams.set("dimensions", "insightTrafficSourceType");
  u.searchParams.set("filters", `video==${videoId}`);
  u.searchParams.set("sort", "-views");
  const res = await fetchImpl(u.toString(), { headers: { authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(`YouTube Analytics ${res.status}: ${(await res.text()).slice(0, 160)}`);
  const j = (await res.json()) as { rows?: (string | number)[][] };
  const rows = (j.rows ?? []).map((r) => ({ source: String(r[0]), views: Math.round(Number(r[1])) })).filter((r) => r.views > 0).sort((a, b) => b.views - a.views);
  const total = rows.reduce((s, r) => s + r.views, 0);
  return rows.map((r) => ({ ...r, share: Math.round((r.views / total) * 100) }));
}

// ---------- Public data of other channels (16 Dec): the outlier finder (lib/ytOutliers.ts) ----------
// Official YouTube Data API v3 only, read-only, never youtube.com pages. An API key (YOUTUBE_API_KEY) when there is one,
// else the access token of one of our own linked channels. Quota: 1 unit per call (channels, playlistItems, videos).

export type YtAuth = { key: string } | { token: string };
export interface PublicChannel { id: string; title: string; uploads: string; subscribers: number | null; videos: number | null }
export interface PublicVideo { id: string; title: string; publishedAt: string; seconds: number; views: number }

async function ytGet<T>(auth: YtAuth, resource: string, params: Record<string, string>, fetchImpl: typeof fetch): Promise<T> {
  const u = new URL(`https://www.googleapis.com/youtube/v3/${resource}`);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  if ("key" in auth) u.searchParams.set("key", auth.key);
  const res = await fetchImpl(u.toString(), "token" in auth ? { headers: { authorization: `Bearer ${auth.token}` } } : {});
  const j = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!res.ok) throw new Error(`YouTube ${resource} weigerde (HTTP ${res.status}): ${(j.error?.message ?? "").slice(0, 160)}`);
  return j;
}

type ChannelItem = { id: string; snippet?: { title?: string }; contentDetails?: { relatedPlaylists?: { uploads?: string } }; statistics?: Record<string, string> };
const toChannel = (it: ChannelItem): PublicChannel | null => {
  const uploads = it.contentDetails?.relatedPlaylists?.uploads;
  if (!it.id || !uploads) return null;
  const s = it.statistics ?? {};
  return { id: it.id, title: it.snippet?.title ?? "", uploads, subscribers: s.subscriberCount != null ? +s.subscriberCount : null, videos: s.videoCount != null ? +s.videoCount : null };
};

/** One channel by its id (UC…) or handle (@name); null when YouTube does not know it. 1 unit. */
export async function lookupChannel(auth: YtAuth, ref: string, fetchImpl: typeof fetch = fetch): Promise<PublicChannel | null> {
  const by: Record<string, string> = ref.startsWith("@") ? { forHandle: ref } : { id: ref };
  const j = await ytGet<{ items?: ChannelItem[] }>(auth, "channels", { part: "snippet,contentDetails,statistics", maxResults: "1", ...by }, fetchImpl);
  const it = j.items?.[0];
  return it ? toChannel(it) : null;
}

/** The newest video ids of an uploads playlist (one page, at most 50). 1 unit. */
export async function recentUploadIds(auth: YtAuth, playlistId: string, max = 50, fetchImpl: typeof fetch = fetch): Promise<string[]> {
  const j = await ytGet<{ items?: { contentDetails?: { videoId?: string } }[] }>(auth, "playlistItems",
    { part: "contentDetails", maxResults: String(Math.max(1, Math.min(50, max))), playlistId }, fetchImpl);
  return (j.items ?? []).map((it) => it.contentDetails?.videoId).filter((x): x is string => !!x).slice(0, max);
}

/** Title, date, length and views of public videos, 50 per call (1 unit each). */
export async function publicVideos(auth: YtAuth, ids: string[], fetchImpl: typeof fetch = fetch): Promise<PublicVideo[]> {
  const out: PublicVideo[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const j = await ytGet<{ items?: { id: string; snippet?: { title?: string; publishedAt?: string }; statistics?: Record<string, string>; contentDetails?: { duration?: string } }[] }>(
      auth, "videos", { part: "snippet,statistics,contentDetails", maxResults: "50", id: ids.slice(i, i + 50).join(",") }, fetchImpl);
    for (const it of j.items ?? []) {
      // Hidden view counts are left out: a ratio needs a number.
      if (it.statistics?.viewCount == null) continue;
      out.push({ id: it.id, title: it.snippet?.title ?? "", publishedAt: it.snippet?.publishedAt ?? "", seconds: isoSeconds(it.contentDetails?.duration ?? ""), views: +it.statistics.viewCount });
    }
  }
  return out;
}

// ---------- Young channels that take off (29 Dec, lib/ytNewcomers.ts): search is 100 quota units per call ----------

/** Channel ids behind the most viewed recent videos for a search. 100 units. */
export async function searchChannelIds(auth: YtAuth, q: string, after: Date, length: "short" | "medium" | "long" | null, fetchImpl: typeof fetch = fetch): Promise<string[]> {
  const j = await ytGet<{ items?: { snippet?: { channelId?: string } }[] }>(auth, "search",
    { part: "snippet", type: "video", order: "viewCount", maxResults: "50", relevanceLanguage: "en", publishedAfter: after.toISOString(), q, ...(length ? { videoDuration: length } : {}) }, fetchImpl);
  return [...new Set((j.items ?? []).map((i) => i.snippet?.channelId).filter((x): x is string => !!x))];
}

/** Channels behind uploads in a window, by date and never by views: a sample that also holds what fails (100 units). Google: date order can be incomplete. */
export async function sampleChannelIds(auth: YtAuth, q: string, after: Date, before: Date, length: "medium" | "long", fetchImpl: typeof fetch = fetch): Promise<string[]> {
  const j = await ytGet<{ items?: { snippet?: { channelId?: string } }[] }>(auth, "search",
    { part: "snippet", type: "video", order: "date", maxResults: "50", relevanceLanguage: "en", publishedAfter: after.toISOString(), publishedBefore: before.toISOString(), q, videoDuration: length }, fetchImpl);
  return [...new Set((j.items ?? []).map((i) => i.snippet?.channelId).filter((x): x is string => !!x))];
}

export interface ChannelProfile extends PublicChannel { createdAt: string; views: number; country: string | null; about: string }
/** Creation date and totals of channels, 50 per call (1 unit each). */
export async function channelProfiles(auth: YtAuth, ids: string[], fetchImpl: typeof fetch = fetch): Promise<ChannelProfile[]> {
  const out: ChannelProfile[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const j = await ytGet<{ items?: (ChannelItem & { snippet?: { publishedAt?: string; country?: string; description?: string } })[] }>(
      auth, "channels", { part: "snippet,contentDetails,statistics", maxResults: "50", id: ids.slice(i, i + 50).join(",") }, fetchImpl);
    for (const it of j.items ?? []) {
      const c = toChannel(it);
      if (c && it.snippet?.publishedAt) out.push({ ...c, createdAt: it.snippet.publishedAt, views: +(it.statistics?.viewCount ?? 0), country: it.snippet.country ?? null, about: (it.snippet.description ?? "").slice(0, 300) });
    }
  }
  return out;
}
