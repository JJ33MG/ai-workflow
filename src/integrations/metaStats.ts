// Instagram and Facebook statistics (Jarne, 6 Dec), read-only. Likes and comments come with the posting permissions;
// views and reach need Meta's insights permissions (instagram_manage_insights, read_insights). Without them a post
// still shows its likes and comments, and its views stay unknown (null) instead of failing.
import { config } from "../config.js";
import type { MetaConnection } from "./meta.js";

export interface SocialPost { id: string; title: string; kind: string; url: string; at: string; thumb: string; likes: number; comments: number; shares?: number; views: number | null; reach: number | null }
export interface SocialAccount { followers: number; posts: SocialPost[]; insights: boolean }

const graph = () => `https://graph.facebook.com/${config.meta.graphVersion}`;
async function get<T>(path: string, params: Record<string, string>, f: typeof fetch): Promise<T> {
  const res = await f(`${graph()}${path}?${new URLSearchParams(params)}`);
  const j = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!res.ok || j.error) throw new Error(`Meta ${path}: ${res.status} ${j.error?.message ?? ""}`.trim());
  return j;
}
type Metric = { name: string; values?: { value?: number }[]; total_value?: { value?: number } };
const metric = (data: Metric[], name: string): number | null => {
  const m = data.find((x) => x.name === name);
  const v = m?.total_value?.value ?? m?.values?.[0]?.value;
  return typeof v === "number" ? v : null;
};
/** Insights of one post, or {} when Meta refuses (no permission, or a metric this post does not have). */
async function insights(id: string, metrics: string, token: string, f: typeof fetch): Promise<Metric[] | null> {
  try { return (await get<{ data: Metric[] }>(`/${id}/insights`, { metric: metrics, access_token: token }, f)).data ?? []; } catch { return null; }
}
const firstLine = (s: string) => (s ?? "").split("\n")[0].slice(0, 120);
const IG_KIND: Record<string, string> = { REELS: "Reel", STORY: "Story", VIDEO: "Video", IMAGE: "Foto", CAROUSEL_ALBUM: "Carrousel" };

export async function instagramStats(c: MetaConnection, f: typeof fetch = fetch): Promise<SocialAccount> {
  if (!c.instagramId) throw new Error("geen Instagram aan deze pagina gekoppeld");
  const acc = await get<{ followers_count?: number }>(`/${c.instagramId}`, { fields: "followers_count,media_count,username", access_token: c.pageToken }, f);
  const media = await get<{ data: { id: string; caption?: string; media_type?: string; media_product_type?: string; permalink?: string; timestamp?: string; thumbnail_url?: string; media_url?: string; like_count?: number; comments_count?: number }[] }>(
    `/${c.instagramId}/media`, { fields: "id,caption,media_type,media_product_type,permalink,timestamp,thumbnail_url,media_url,like_count,comments_count", limit: "50", access_token: c.pageToken }, f);
  let any = false;
  const posts: SocialPost[] = [];
  for (const m of media.data ?? []) {
    const ins = await insights(m.id, "views,reach", c.pageToken, f);
    if (ins) any = true;
    posts.push({
      id: m.id, title: firstLine(m.caption ?? ""), kind: IG_KIND[m.media_product_type === "REELS" ? "REELS" : m.media_type ?? ""] ?? "Post",
      url: m.permalink ?? "", at: m.timestamp ?? "", thumb: m.thumbnail_url ?? m.media_url ?? "", likes: m.like_count ?? 0, comments: m.comments_count ?? 0,
      views: ins ? metric(ins, "views") : null, reach: ins ? metric(ins, "reach") : null,
    });
  }
  return { followers: acc.followers_count ?? 0, posts, insights: any };
}

export async function facebookStats(c: MetaConnection, f: typeof fetch = fetch): Promise<SocialAccount> {
  const page = await get<{ followers_count?: number; fan_count?: number }>(`/${c.pageId}`, { fields: "followers_count,fan_count,name", access_token: c.pageToken }, f);
  const list = await get<{ data: { id: string; message?: string; created_time?: string; permalink_url?: string; full_picture?: string; shares?: { count?: number }; reactions?: { summary?: { total_count?: number } }; comments?: { summary?: { total_count?: number } } }[] }>(
    `/${c.pageId}/posts`, { fields: "id,message,created_time,permalink_url,full_picture,shares,reactions.summary(total_count).limit(0),comments.summary(total_count).limit(0)", limit: "50", access_token: c.pageToken }, f);
  let any = false;
  const posts: SocialPost[] = [];
  for (const p of list.data ?? []) {
    // Meta replaced the impressions metrics with "media views" (Nov 2025): try the new one first, then the old.
    let ins = await insights(p.id, "post_total_media_view_unique", c.pageToken, f);
    let reach = ins ? metric(ins, "post_total_media_view_unique") : null;
    if (reach == null) {
      ins = await insights(p.id, "post_impressions_unique", c.pageToken, f);
      reach = ins ? metric(ins, "post_impressions_unique") : null;
    }
    if (reach != null) any = true;
    posts.push({
      id: p.id, title: firstLine(p.message ?? ""), kind: "Post", url: p.permalink_url ?? "", at: p.created_time ?? "", thumb: p.full_picture ?? "",
      likes: p.reactions?.summary?.total_count ?? 0, comments: p.comments?.summary?.total_count ?? 0, shares: p.shares?.count ?? 0,
      views: null, reach,
    });
  }
  return { followers: page.followers_count ?? page.fan_count ?? 0, posts, insights: any };
}
