// Instagram for the clips account (Jarne, 9 Dec). Its own Meta app (CLIPS_META_APP_ID / CLIPS_META_APP_SECRET, apart from
// the shop's META_APP_ID) with Unified login: Jarne opens the configuration's login link, logs in as the clips account,
// and Meta sends a code here. The Brain swaps it for a token that does not expire and keeps it with the account's id.
import { config } from "../config.js";
import { getSetting, setSetting } from "../db.js";

const KEY = "instagram.clips";
export interface ClipsInstagram { token: string; igId: string | null; username: string | null; businessId: string | null; at: string }

const graph = () => `https://graph.facebook.com/${config.meta.graphVersion}`;
export const clipsRedirectUri = () => `${config.publicUrl.replace(/\/$/, "")}/api/instagram/callback`;
export const clipsInstagram = () => getSetting<ClipsInstagram>(KEY);

async function get(path: string, params: Record<string, string>): Promise<Record<string, unknown>> {
  const res = await fetch(`${graph()}${path}?${new URLSearchParams(params)}`);
  return (await res.json().catch(() => ({}))) as Record<string, unknown>;
}

type IgRow = { id?: string; username?: string; instagram_business_account?: { id?: string; username?: string } };
/** The Instagram account in Meta's answers: behind a Page, or listed directly; the wanted username first. */
export function pickInstagram(answers: Record<string, unknown>[], wanted = ""): { id: string; username: string | null } | null {
  const found: { id: string; username: string | null }[] = [];
  for (const a of answers) {
    for (const row of (Array.isArray(a.data) ? a.data : []) as IgRow[]) {
      const ig = row.instagram_business_account ?? (row.username ? row : undefined);
      if (ig?.id) found.push({ id: ig.id, username: ig.username ?? null });
    }
  }
  return found.find((f) => wanted && f.username?.toLowerCase() === wanted.toLowerCase()) ?? found[0] ?? null;
}

/** What Meta lets this token see. Unified login gives a business-integration system-user token: the Instagram accounts
 *  are under /me/assigned_instagram_accounts and the business under /me?fields=client_business_id (Meta's docs, 9 Dec). */
export async function probe(token: string) {
  return {
    me: await get("/me", { fields: "id,client_business_id", access_token: token }),
    instagram: await get("/me/assigned_instagram_accounts", { fields: "id,username", access_token: token }),
  };
}

export async function finishClipsLink(code: string, wanted = process.env.CLIPS_INSTAGRAM_USERNAME ?? "clipssz83"): Promise<ClipsInstagram> {
  const appId = process.env.CLIPS_META_APP_ID ?? "";
  const secret = process.env.CLIPS_META_APP_SECRET ?? "";
  if (!appId || !secret) throw new Error("CLIPS_META_APP_ID en CLIPS_META_APP_SECRET staan nog niet in Railway.");
  if (!code) throw new Error("Meta stuurde geen code mee.");
  const t = await get("/oauth/access_token", { client_id: appId, client_secret: secret, redirect_uri: clipsRedirectUri(), code });
  const token = typeof t.access_token === "string" ? t.access_token : "";
  if (!token) throw new Error(`Meta gaf geen sleutel: ${JSON.stringify(t.error ?? t).slice(0, 300)}`);
  const p = await probe(token);
  const ig = pickInstagram([p.instagram], wanted);
  const businessId = typeof p.me.client_business_id === "string" ? p.me.client_business_id : null;
  const link: ClipsInstagram = { token, igId: ig?.id ?? null, username: ig?.username ?? null, businessId, at: new Date().toISOString() };
  await setSetting(KEY, link);
  return link;
}
