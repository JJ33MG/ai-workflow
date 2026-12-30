// Meta Graph API: one Meta app posts to a Facebook Page and the Instagram business account linked
// to it. Connect once with Facebook Login (open /auth/meta/start?token=ADMIN_TOKEN); the Page
// token that comes out of it does not expire.
import { clipsInstagram } from "./instagramClips.js";
import { randomBytes } from "node:crypto";
import { config } from "../config.js";
import { getSetting, setSetting } from "../db.js";

const SCOPES = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_posts",
  "instagram_basic",
  "instagram_content_publish",
  "business_management",
  // 6 Dec: views and reach for the dashboard's statistics (read-only).
  "instagram_manage_insights",
  "read_insights",
  // 12 Dec: a Page reached through a business portfolio only shows its Instagram account when the token also has
  // ads_read (Meta's Page reference). Read-only; nothing is ever spent or changed in ads.
  "ads_read",
];
/**
 * 22 Dec (Jarne: "1 keer instellen, daarna doet de Brain het"): RoamGem's link also asks ads_management, so the Brain can
 * build, start and pause the paid test on the RoamGem ad account itself (agents/roamgemAdsManager.ts). Only for RoamGem:
 * the other businesses keep their scopes, so their relink never depends on the app's Marketing API access.
 */
export const ADS_SCOPES = ["ads_management"];
export const scopesFor = (business: string) => (business === "routify" || business === "roadgem" ? [...SCOPES, ...ADS_SCOPES] : SCOPES);
const CONNECTION_KEY = "meta.connection";
const PENDING_KEY = "meta.oauth.pending";

export interface MetaConnection {
  pageId: string;
  pageName: string;
  pageToken: string;
  instagramId: string | null;
  instagramUsername: string | null;
  /**
   * 22 Dec (RoamGem ads watcher): the long-lived user token (about 60 days) that came with this connection, kept only to
   * READ ad insights with ads_read (a Page token cannot read an ad account). Never sent anywhere else, never logged.
   */
  userToken?: string;
  userTokenAt?: string;
}

export const isMetaConfigured = () => Boolean(config.meta.appId && config.meta.appSecret);
export const metaConnection = () => getSetting<MetaConnection>(CONNECTION_KEY);

// Each business posts on its own Page (5 Dec): the shop keeps its connection (CONNECTION_KEY); every other business has
// its own, under CONNECTION_KEY.<business>. A business without its own connection never borrows another's.
const SHOP = "etsy-pod";
// 14 Dec: clipzss (clipping) by its own Page name, once Jarne has a Page for it.
const PAGE_NAME: Record<string, string> = { routify: "RoamGem", roadgem: "RoamGem", clipping: "clipzss", plotflight: "PlotFlight" };
const connectionKey = (business: string) => {
  if (business === SHOP) return CONNECTION_KEY;
  return `${CONNECTION_KEY}.${business === "roadgem" ? "routify" : business}`;
};
/** The name of the business's own Facebook Page. */
export const pageNameFor = (business: string) => (business === SHOP ? config.meta.pageName : PAGE_NAME[business] ?? business);
export async function metaConnectionFor(business: string): Promise<MetaConnection | null> {
  const own = await getSetting<MetaConnection>(connectionKey(business));
  if (own || business !== "plotflight") return own;
  // Jarne, 30 Dec: the old clipping Instagram (clipssz83) is PlotFlight's now. Same account and login (instagram.clips), no Facebook Page.
  const link = await clipsInstagram();
  return link?.igId ? { pageId: "", pageName: "", pageToken: link.token, instagramId: link.igId, instagramUsername: "plotflight" } : null;
}

const graph = () => `https://graph.facebook.com/${config.meta.graphVersion}`;
const redirectUri = () => `${config.publicUrl}/auth/meta/callback`;

export async function buildAuthUrl(business = SHOP): Promise<string> {
  const state = randomBytes(16).toString("hex");
  const open = ((await getSetting<{ state: string; business?: string }[] | { state: string; business?: string }>(PENDING_KEY)) ?? []);
  const list = (Array.isArray(open) ? open : [open]).filter((p) => p.business !== business).slice(-4);
  await setSetting(PENDING_KEY, [...list, { state, business }]);
  const params = new URLSearchParams({
    client_id: config.meta.appId,
    redirect_uri: redirectUri(),
    state,
    scope: scopesFor(business).join(","),
    response_type: "code",
  });
  return `https://www.facebook.com/${config.meta.graphVersion}/dialog/oauth?${params}`;
}

async function call<T>(method: "GET" | "POST", path: string, params: Record<string, string>): Promise<T> {
  const query = new URLSearchParams(params);
  const res =
    method === "GET"
      ? await fetch(`${graph()}${path}?${query}`)
      : await fetch(`${graph()}${path}`, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: query,
        });
  const json = (await res.json().catch(() => ({}))) as T & { error?: { message?: string; code?: number; error_subcode?: number } };
  if (!res.ok || json.error) {
    const e = json.error;
    const code = e?.code != null ? ` (code ${e.code}${e.error_subcode != null ? `/${e.error_subcode}` : ""})` : "";
    throw new Error(`Meta ${method} ${path} failed: ${res.status} ${e?.message ?? ""}${code}`);
  }
  return json;
}

/**
 * Meta no longer lets this Page token act on the account (9 Dec: RoamGem's Instagram answered "does not exist, cannot be
 * loaded due to missing permissions" while Facebook still worked). Retrying does not help; linking the Page again does.
 */
export function isMetaPermissionError(message: string): boolean {
  return /missing permissions|does not have permission|\(#(10|200|190)\)|code (10|190|200)\b|code 100\/33\b|access token|OAuthException|session has been invalidated/i.test(message);
}

interface PageInfo {
  id: string;
  name: string;
  access_token: string;
  instagram_business_account?: { id: string };
}

/** The business's own Page: META_PAGE_ID (shop only), else the Page with its name, else (shop only) the only Page. Never a guess. */
export function pickPage(pages: PageInfo[], wanted = config.meta.pageId, shopName = config.meta.pageName, onlyPageOk = true): PageInfo | null {
  if (wanted) return pages.find((p) => p.id === wanted) ?? null;
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const named = pages.find((p) => norm(p.name) === norm(shopName));
  if (named) return named;
  return onlyPageOk && pages.length === 1 ? pages[0] : null;
}

export async function handleCallback(code: string, state: string): Promise<MetaConnection & { business: string }> {
  const stored = (await getSetting<{ state: string; business?: string }[] | { state: string; business?: string }>(PENDING_KEY)) ?? [];
  const all = Array.isArray(stored) ? stored : [stored];
  const pending = all.find((p) => p.state === state);
  if (!pending) throw new Error("OAuth state mismatch; start again");
  const business = pending.business ?? SHOP;
  const shop = business === SHOP;
  // A new connection replaces the old one entirely: if this attempt fails, nothing posts to an old Page.
  await setSetting(connectionKey(business), null);
  const short = await call<{ access_token: string }>("GET", "/oauth/access_token", {
    client_id: config.meta.appId,
    client_secret: config.meta.appSecret,
    redirect_uri: redirectUri(),
    code,
  });
  // A long-lived user token gives Page tokens that never expire.
  const long = await call<{ access_token: string }>("GET", "/oauth/access_token", {
    grant_type: "fb_exchange_token",
    client_id: config.meta.appId,
    client_secret: config.meta.appSecret,
    fb_exchange_token: short.access_token,
  });
  const pages = await call<{ data: PageInfo[] }>("GET", "/me/accounts", {
    fields: "id,name,access_token,instagram_business_account",
    access_token: long.access_token,
  });
  const page = shop ? pickPage(pages.data) : pickPage(pages.data, "", pageNameFor(business), false);
  if (!page) {
    const names = pages.data.map((p) => `${p.name} (${p.id})`).join(", ") || "geen";
    throw new Error(`Geen Facebook-pagina "${pageNameFor(business)}" gevonden. Pagina's die Meta toegaf: ${names}. Kies bij het koppelen de juiste pagina, of zet META_PAGE_ID in Railway.`);
  }

  let instagramUsername: string | null = null;
  const instagramId = page.instagram_business_account?.id ?? null;
  if (instagramId) {
    const ig = await call<{ username: string }>("GET", `/${instagramId}`, { fields: "username", access_token: page.access_token });
    instagramUsername = ig.username;
  }
  const connection: MetaConnection = { pageId: page.id, pageName: page.name, pageToken: page.access_token, instagramId, instagramUsername, userToken: long.access_token, userTokenAt: new Date().toISOString() };
  await setSetting(connectionKey(business), connection);
  await setSetting(PENDING_KEY, all.filter((p) => p.state !== state));
  return { ...connection, business };
}

/** A photo post on the Facebook Page; the link in the text is clickable there. */
export async function postToFacebook(c: MetaConnection, imageUrl: string, message: string): Promise<string> {
  const res = await call<{ id: string; post_id?: string }>("POST", `/${c.pageId}/photos`, {
    url: imageUrl,
    message,
    access_token: c.pageToken,
  });
  return res.post_id ?? res.id;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * An Instagram feed post: Meta first downloads the image into a container, then it is published.
 * Links in captions are not clickable on Instagram, so the caption points to the link in the bio.
 */
export async function postToInstagram(c: MetaConnection, imageUrl: string, caption: string, pollMs = 3000): Promise<string> {
  if (!c.instagramId) throw new Error("No Instagram business account is linked to the Facebook Page");
  const container = await call<{ id: string }>("POST", `/${c.instagramId}/media`, {
    image_url: imageUrl,
    caption: caption.slice(0, 2200),
    access_token: c.pageToken,
  });
  for (let i = 0; i < 10; i++) {
    const { status_code } = await call<{ status_code?: string }>("GET", `/${container.id}`, { fields: "status_code", access_token: c.pageToken });
    if (!status_code || status_code === "FINISHED") break;
    if (status_code === "ERROR" || status_code === "EXPIRED") throw new Error(`Instagram could not process the image (${status_code})`);
    await sleep(pollMs);
  }
  const published = await call<{ id: string }>("POST", `/${c.instagramId}/media_publish`, {
    creation_id: container.id,
    access_token: c.pageToken,
  });
  return published.id;
}

// ---------- Reels (5 Dec): finished vertical videos, fetched by Meta from their https address ----------
export interface Posted { id: string; url: string }

/** An Instagram Reel: a REELS container from the video's address, wait until Meta has processed it, then publish. */
export async function postReelToInstagram(c: MetaConnection, videoUrl: string, caption: string, pollMs = 10000): Promise<Posted> {
  if (!c.instagramId) throw new Error("Er is geen Instagram-bedrijfsaccount aan de Facebook-pagina gekoppeld");
  const container = await call<{ id: string }>("POST", `/${c.instagramId}/media`, {
    media_type: "REELS", video_url: videoUrl, caption: caption.slice(0, 2200), share_to_feed: "true", access_token: c.pageToken,
  });
  let done = false;
  for (let i = 0; i < 60 && !done; i++) {  // videos take a while: up to ten minutes
    const { status_code } = await call<{ status_code?: string }>("GET", `/${container.id}`, { fields: "status_code", access_token: c.pageToken });
    if (status_code === "ERROR" || status_code === "EXPIRED") throw new Error(`Instagram kon de video niet verwerken (${status_code})`);
    done = !status_code || status_code === "FINISHED";
    if (!done) await sleep(pollMs);
  }
  if (!done) throw new Error("Instagram was na tien minuten nog niet klaar met de video");
  const published = await call<{ id: string }>("POST", `/${c.instagramId}/media_publish`, { creation_id: container.id, access_token: c.pageToken });
  // Published is online: a failing permalink lookup must not make the caller post it a second time.
  const permalink = await call<{ permalink?: string }>("GET", `/${published.id}`, { fields: "permalink", access_token: c.pageToken })
    .then((r) => r.permalink).catch(() => undefined);
  return { id: published.id, url: permalink ?? `https://www.instagram.com/${c.instagramUsername ? `${c.instagramUsername}/` : ""}` };
}

/** A Facebook Reel on the Page: start, let Meta fetch the file from its address, then publish with the text. */
export async function postReelToFacebook(c: MetaConnection, videoUrl: string, description: string): Promise<Posted> {
  const { video_id } = await call<{ video_id: string }>("POST", `/${c.pageId}/video_reels`, { upload_phase: "start", access_token: c.pageToken });
  const up = await fetch(`https://rupload.facebook.com/video-upload/${config.meta.graphVersion}/${video_id}`, {
    method: "POST", headers: { authorization: `OAuth ${c.pageToken}`, file_url: videoUrl },
  });
  const upJson = (await up.json().catch(() => ({}))) as { success?: boolean; debug_info?: { message?: string } };
  if (!up.ok || !upJson.success) throw new Error(`Facebook kon de video niet ophalen: ${up.status} ${upJson.debug_info?.message ?? ""}`);
  await call("POST", `/${c.pageId}/video_reels`, {
    upload_phase: "finish", video_id, video_state: "PUBLISHED", description: description.slice(0, 2200), access_token: c.pageToken,
  });
  return { id: video_id, url: `https://www.facebook.com/reel/${video_id}` };
}
