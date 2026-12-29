// The scan behind lib/ytNewcomers.ts: read only, official YouTube Data API, on demand (POST /api/youtube/newcomers/scan).
import { getSetting, setSetting } from "../db.js";
import * as ytApi from "../integrations/youtube.js";
import { MAX_AGE_DAYS, MAX_QUERIES, MAX_READ, mergeNewcomers, newcomer, type Newcomer, NEWCOMERS_KEY, youngOnes } from "../lib/ytNewcomers.js";
import { readAccess } from "./youtubeUpload.js";
import type { TaskContext } from "./types.js";

export interface NewcomerApi {
  access: () => Promise<{ auth: ytApi.YtAuth; via: string } | null>;
  search: typeof ytApi.searchChannelIds; profiles: typeof ytApi.channelProfiles; uploads: typeof ytApi.recentUploadIds; videos: typeof ytApi.publicVideos;
}
export const realNewcomerApi: NewcomerApi = { access: () => readAccess(), search: ytApi.searchChannelIds, profiles: ytApi.channelProfiles, uploads: ytApi.recentUploadIds, videos: ytApi.publicVideos };
export interface NewcomerState { at: string; searched: number; young: number; units: number; errors: string[]; channels: Newcomer[] }

/** Payload: { queries: string[], format?: "short" | "medium" | "long", days?: 14, maxAgeDays?: 120 }. */
export async function newcomersTask(p: Record<string, unknown>, ctx: Pick<TaskContext, "log" | "taskId">, api: NewcomerApi = realNewcomerApi, now = new Date()) {
  const queries = [...new Set((Array.isArray(p.queries) ? p.queries : []).map((q) => String(q).trim().slice(0, 80)).filter(Boolean))].slice(0, MAX_QUERIES);
  if (!queries.length) throw new Error("queries is verplicht");
  const a = await api.access();
  if (!a) throw new Error("geen YouTube-toegang om andere kanalen te lezen");
  const after = new Date(now.getTime() - Math.min(60, Number(p.days) || 14) * 86_400_000);
  // YouTube's own words: short = under 4 minutes, medium = 4-20, long = over 20.
  const length = p.format === "long" || p.format === "short" || p.format === "medium" ? p.format : null;
  const found = new Map<string, string[]>();
  const errors: string[] = [];
  let units = 0;
  for (const q of queries) {
    try { units += 100; for (const id of await api.search(a.auth, q, after, length)) found.set(id, [...(found.get(id) ?? []), q]); }
    catch (err) { errors.push(`${q}: ${(err as Error).message}`.slice(0, 200)); if (/quota/i.test((err as Error).message)) break; }
  }
  if (!found.size && errors.length) throw new Error(errors[0]);
  const profiles = await api.profiles(a.auth, [...found.keys()]);
  units += Math.ceil(found.size / 50);
  const young = youngOnes(profiles, now, Math.min(365, Number(p.maxAgeDays) || MAX_AGE_DAYS)).slice(0, MAX_READ);
  const fresh: Newcomer[] = [];
  for (const c of young) {
    try {
      units += 2;
      const n = newcomer(c, await api.videos(a.auth, await api.uploads(a.auth, c.uploads, 50)), found.get(c.id) ?? [], now);
      if (n) fresh.push(n);
    } catch (err) { errors.push(`${c.title}: ${(err as Error).message}`.slice(0, 200)); if (/quota/i.test((err as Error).message)) break; }
  }
  const old = await getSetting<NewcomerState>(NEWCOMERS_KEY);
  await setSetting(NEWCOMERS_KEY, { at: now.toISOString(), searched: found.size, young: young.length, units, errors: errors.slice(0, 20), channels: mergeNewcomers(old?.channels ?? [], fresh, now) } satisfies NewcomerState);
  await ctx.log.info(`Jonge YouTube-kanalen: ${found.size} kanalen bekeken, ${young.length} jong en al gezien, ${fresh.length} gelezen (${units} quota-eenheden via ${a.via})`, { errors }, ctx.taskId);
  return { searched: found.size, young: young.length, read: fresh.length, units, errors: errors.length };
}
