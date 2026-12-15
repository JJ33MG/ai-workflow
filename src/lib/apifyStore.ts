// Datawinkel (Apify Store), Jarne 15 Dec: "begin met de datawinkel voor AI-bouwers". Our data robots (Actors) live in
// productions/apify/<slug>/; actors.json lists them with their status. This module builds the dashboard view: each
// Actor's title, status, price, README, zip to upload and, once APIFY_TOKEN is set on Railway, its live state and users
// from the Apify API (read only). The token never leaves the server.
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

export const APIFY_STATUSES = ["building", "waiting", "live", "paused"] as const;
export type ApifyStatus = (typeof APIFY_STATUSES)[number];

export interface ApifyLive {
  isPublic: boolean;
  users30d: number | null;
  totalRuns: number | null;
  storeUrl: string | null;
}

export interface ApifyActorView {
  slug: string;
  title: string;
  description: string;
  status: ApifyStatus;
  /** Where the status comes from: the Apify API (live data) or actors.json (our own bookkeeping). */
  statusSource: "apify" | "actors.json";
  added: string;
  priceUsdPer1000: number | null;
  unit: string;
  note: string | null;
  readme: string | null;
  zip: string | null;
  /** Square logo for the Store listing (Publishing > Display information). */
  logo: string | null;
  tests: number;
  live: ApifyLive | null;
}

export interface ApifyStoreView {
  actors: ApifyActorView[];
  steps: string | null;
  research: string | null;
  /** Whether the Brain has an Apify token (never the token itself) and what the API said. */
  api: { configured: boolean; username: string | null; error: string | null };
}

interface ActorEntry { slug?: string; status?: string; added?: string; priceUsdPer1000?: number; unit?: string; note?: string }

const SLUG = /^[a-z0-9][a-z0-9-]{1,60}$/;
const readText = async (file: string) => (existsSync(file) ? readFile(file, "utf8") : null);

/** Live state per Actor name from the Apify API: who we are, then each Actor (404 = not created yet). */
export async function fetchApifyLive(
  token: string,
  names: string[],
  fetchFn: typeof fetch = fetch,
): Promise<{ username: string | null; byName: Map<string, ApifyLive>; error: string | null }> {
  const byName = new Map<string, ApifyLive>();
  const get = async (url: string) => {
    const res = await fetchFn(url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, signal: AbortSignal.timeout(15_000) });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Apify API antwoordde ${res.status}`);
    return ((await res.json()) as { data?: unknown }).data as Record<string, unknown>;
  };
  try {
    const me = await get("https://api.apify.com/v2/users/me");
    const username = typeof me?.username === "string" ? me.username : null;
    if (!username) return { username: null, byName, error: "Apify gaf geen gebruikersnaam terug" };
    for (const name of names) {
      const a = await get(`https://api.apify.com/v2/acts/${encodeURIComponent(`${username}~${name}`)}`);
      if (!a) continue;
      const stats = (a.stats ?? {}) as Record<string, unknown>;
      const num = (v: unknown) => (typeof v === "number" ? v : null);
      byName.set(name, {
        isPublic: a.isPublic === true,
        users30d: num(stats.totalUsers30Days),
        totalRuns: num(stats.totalRuns),
        storeUrl: a.isPublic === true ? `https://apify.com/${username}/${name}` : null,
      });
    }
    return { username, byName, error: null };
  } catch (err) {
    return { username: null, byName, error: (err as Error).message };
  }
}

let cache: { at: number; value: Awaited<ReturnType<typeof fetchApifyLive>> } | null = null;
const CACHE_MS = 10 * 60_000;

/** The dashboard view. `root` is the repository root; `token` is APIFY_TOKEN (optional). */
export async function apifyStoreOverview(
  root: string,
  { token = process.env.APIFY_TOKEN, fetchFn = fetch, now = Date.now() }: { token?: string; fetchFn?: typeof fetch; now?: number } = {},
): Promise<ApifyStoreView> {
  const dir = path.join(root, "productions/apify");
  const entries = JSON.parse(await readFile(path.join(dir, "actors.json"), "utf8")) as ActorEntry[];
  const valid = entries.filter((e): e is ActorEntry & { slug: string } => typeof e.slug === "string" && SLUG.test(e.slug) && existsSync(path.join(dir, e.slug, ".actor/actor.json")));

  let live: Awaited<ReturnType<typeof fetchApifyLive>> | null = null;
  if (token) {
    if (!cache || now - cache.at > CACHE_MS) cache = { at: now, value: await fetchApifyLive(token, valid.map((e) => e.slug), fetchFn) };
    live = cache.value;
  }

  const actors: ApifyActorView[] = [];
  for (const e of valid) {
    const actorDir = path.join(dir, e.slug);
    const def = JSON.parse(await readFile(path.join(actorDir, ".actor/actor.json"), "utf8")) as { title?: string; description?: string; name?: string };
    const testDir = path.join(actorDir, "test");
    // number of test cases in the Actor's own test files (node --test)
    let tests = 0;
    if (existsSync(testDir)) {
      for (const f of (await readdir(testDir)).filter((n) => n.endsWith(".node-test.mjs"))) {
        tests += (await readFile(path.join(testDir, f), "utf8")).match(/^test\(/gm)?.length ?? 0;
      }
    }
    const l = live?.byName.get(def.name ?? e.slug) ?? null;
    const own = APIFY_STATUSES.includes(e.status as ApifyStatus) ? (e.status as ApifyStatus) : "building";
    // Live data wins: public on Apify = live, whatever actors.json still says.
    const status: ApifyStatus = l?.isPublic ? "live" : own;
    actors.push({
      slug: e.slug,
      title: def.title ?? e.slug,
      description: def.description ?? "",
      status,
      statusSource: l ? "apify" : "actors.json",
      added: e.added ?? "",
      priceUsdPer1000: typeof e.priceUsdPer1000 === "number" ? e.priceUsdPer1000 : null,
      unit: e.unit ?? "result",
      note: e.note ?? null,
      readme: await readText(path.join(actorDir, "README.md")),
      zip: existsSync(path.join(dir, "dist", `${e.slug}.zip`)) ? `/apify/${e.slug}.zip` : null,
      logo: existsSync(path.join(dir, "dist", `${e.slug}-logo.png`)) ? `/apify/${e.slug}-logo.png` : null,
      tests,
      live: l,
    });
  }
  return {
    actors,
    steps: await readText(path.join(root, "docs/apify-store/STEPS-JARNE.md")),
    research: await readText(path.join(root, "docs/apify-store/RESEARCH.md")),
    api: { configured: Boolean(token), username: live?.username ?? null, error: live?.error ?? null },
  };
}

/** Only "<slug>.zip" and "<slug>-logo.png" from productions/apify/dist may be downloaded; anything else is refused. */
export function zipPath(root: string, file: string): string | null {
  const m = /^([a-z0-9][a-z0-9-]{1,60})(\.zip|-logo\.png)$/.exec(file);
  if (!m) return null;
  const p = path.join(root, "productions/apify/dist", file);
  return existsSync(p) ? p : null;
}

/** For tests: forget the cached Apify answer. */
export function resetApifyCache() {
  cache = null;
}
