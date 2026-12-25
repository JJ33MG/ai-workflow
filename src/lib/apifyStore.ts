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
  /** The title the Store shows (Jarne sets it in Apify Console; it can differ from actor.json). */
  title?: string | null;
}

/** Our Apify account. Public Actors can be read without a key, so the Brain knows what is live even without APIFY_TOKEN. */
export const APIFY_PUBLIC_USER = "waypoint-data";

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
  /** When the live numbers (users, runs, public) were fetched from Apify; null without live data. */
  liveAt: string | null;
}

interface ActorEntry { slug?: string; status?: string; added?: string; priceUsdPer1000?: number; unit?: string; note?: string }

const SLUG = /^[a-z0-9][a-z0-9-]{1,60}$/;
const readText = async (file: string) => (existsSync(file) ? readFile(file, "utf8") : null);

/** Live state per Actor name from the Apify API: who we are, then each Actor (404 = not created yet). */
export async function fetchApifyLive(
  token: string | null,
  names: string[],
  fetchFn: typeof fetch = fetch,
  publicUser: string | null = null,
): Promise<{ username: string | null; byName: Map<string, ApifyLive>; error: string | null }> {
  const byName = new Map<string, ApifyLive>();
  const get = async (url: string) => {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetchFn(url, { headers, signal: AbortSignal.timeout(15_000) });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Apify API antwoordde ${res.status}`);
    return ((await res.json()) as { data?: unknown }).data as Record<string, unknown>;
  };
  try {
    // Without a key only public Actors answer (a private one reads as not found).
    const me = token ? await get("https://api.apify.com/v2/users/me") : { username: publicUser };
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
        title: typeof a.title === "string" ? a.title : null,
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
  {
    token = process.env.APIFY_TOKEN,
    fetchFn = fetch,
    now = Date.now(),
    // Tests pass their own; under vitest no real network call is made by default.
    publicUser = process.env.VITEST ? null : APIFY_PUBLIC_USER,
  }: { token?: string; fetchFn?: typeof fetch; now?: number; publicUser?: string | null } = {},
): Promise<ApifyStoreView> {
  const dir = path.join(root, "productions/apify");
  const entries = JSON.parse(await readFile(path.join(dir, "actors.json"), "utf8")) as ActorEntry[];
  const valid = entries.filter((e): e is ActorEntry & { slug: string } => typeof e.slug === "string" && SLUG.test(e.slug) && existsSync(path.join(dir, e.slug, ".actor/actor.json")));

  let live: Awaited<ReturnType<typeof fetchApifyLive>> | null = null;
  let liveAt: string | null = null;
  if (token || publicUser) {
    if (!cache || now - cache.at > CACHE_MS) cache = { at: now, value: await fetchApifyLive(token ?? null, valid.map((e) => e.slug), fetchFn, publicUser) };
    live = cache.value;
    liveAt = new Date(cache.at).toISOString();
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
    api: { configured: Boolean(token), username: token ? live?.username ?? null : null, error: token ? live?.error ?? null : null },
    liveAt,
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

// ------------------------------------------------------------------ Jarne's to-do (also on "Mijn to-do")
export const BUSINESS_ID = "apify-store";
/** The Brain's copy of the weekly map index URL (the same r2.dev URL as INDEX_BASE_URL on the Actor, STEPS-INDEX.md stap 7). */
export const INDEX_ENV = "OSM_INDEX_BASE_URL";
const ROUTE_ACTOR = "route-corridor-places";
export interface TodoItem {
  id: string; title: string; detail?: string; section?: string; doc?: string; link?: string;
  /** To-do priority (Jarne, 22 Dec): dringend / deze-week / later; impact = revenue impact 0-3 (lib/jarneTodo.ts ranks). */
  priority?: "dringend" | "deze-week" | "later"; impact?: number;
  /** A step no live state can prove (KYC, a logo): Jarne ticks it with Klaar (lib/jarneTodo.ts, setting todo.ticks). */
  manual?: boolean;
}

/**
 * What only Jarne can do for the Datawinkel, derived from the real state: each Actor not live on Apify yet (account,
 * upload, payout, publish: STEPS-JARNE.md 1-5), no APIFY_TOKEN on the Brain (step 6) or one Apify refuses, and the route
 * Actor waiting for the weekly OpenStreetMap index (STEPS-INDEX.md) while OSM_INDEX_BASE_URL is not set.
 */
export async function jarneTodo(
  root = path.resolve("."),
  o: { token?: string; indexUrl?: string; fetchFn?: typeof fetch; now?: number; publicUser?: string | null } = {},
): Promise<TodoItem[]> {
  const token = "token" in o ? o.token : process.env.APIFY_TOKEN;
  const indexUrl = "indexUrl" in o ? o.indexUrl : process.env[INDEX_ENV];
  const v = await apifyStoreOverview(root, { token, fetchFn: o.fetchFn, now: o.now, ...("publicUser" in o ? { publicUser: o.publicUser } : {}) });
  const at = { section: "apify", doc: "apify-steps" };
  const items: TodoItem[] = [];
  const waiting = v.actors.filter((a) => a.status !== "live" && a.status !== "paused");
  if (waiting.length && !v.actors.some((a) => a.live)) {
    items.push({ id: "apify-account", title: "Apify-account maken, de Actors opladen en een testrun doen (stappen 1-3)", detail: "Gratis plan; samen ongeveer 20 minuten.", link: "https://console.apify.com/sign-up", priority: "deze-week", impact: 2, ...at });
  }
  // 25 Dec: the route Actor cannot be published before its own map index exists (the public OpenStreetMap servers failed
  // on its first real run), so while the index is not set its publish step is not shown: the index step comes first.
  const needsIndex = !(indexUrl ?? "").trim();
  for (const a of waiting) {
    if (a.slug === ROUTE_ACTOR && needsIndex) continue;
    items.push({ id: `apify-publish-${a.slug}`, title: `Zet de Actor "${a.title}" openbaar in de Apify Store, met prijs (Apify Console → Actors → Publication; 10 min, stappen 4-5)`, detail: a.priceUsdPer1000 != null ? `$${a.priceUsdPer1000} per 1.000 (${a.unit}).` : undefined, link: "https://console.apify.com/actors", priority: "deze-week", impact: 2, ...at });
  }
  // The Store shows the title set in Apify Console; when it is not the one we chose (actor.json), Jarne changes it there.
  for (const a of v.actors) {
    if (a.live?.isPublic && a.live.title && a.live.title !== a.title) {
      items.push({ id: `apify-title-${a.slug}`, title: `Pas in Apify Console de Store-titel van de Actor ${a.slug} aan naar "${a.title}" (2 min)`, detail: `Nu staat er "${a.live.title}". Apify Console > Actors > ${a.slug} > Publication > Title, dan Save. Een titel met de zoekwoorden wordt beter gevonden in de Store.`, link: "https://console.apify.com/actors", priority: "later", impact: 1, ...at });
    }
  }
  if (!token) items.push({ id: "apify-token", title: "Maak in Apify Console een sleutel die alleen mag lezen en zet hem in Railway: service ai-workflow → Variables → APIFY_TOKEN (5 min, stap 6)", detail: "Dan ziet de Brain zelf welke Actor live staat en hoeveel gebruikers hij heeft. Apify Console → Settings → API & Integrations; zet de sleutel niet in de chat.", link: "https://console.apify.com/settings/integrations", priority: "later", impact: 0, ...at });
  else if (v.api.error) items.push({ id: "apify-token", title: `De Apify-sleutel werkt niet: ${v.api.error} (stap 6 opnieuw)`, link: "https://console.apify.com/settings/integrations", priority: "deze-week", impact: 1, ...at });
  if (v.actors.some((a) => a.slug === ROUTE_ACTOR) && needsIndex) {
    items.push({ id: "apify-osm-index", title: "Maak op GitHub een lege openbare repository \"osm-poi-index\" en zeg het tegen Claude (1 min): de Actor Places Along a Route wacht op zijn eigen kaartbestand", link: "https://github.com/new", detail: `Eerst (1 min): open https://github.com/new, naam osm-poi-index, Public, niets aanvinken, Create repository, en zeg het tegen Claude. Daarna de Cloudflare R2-bucket en de eerste bouw; zet daarna dezelfde r2.dev-URL ook als ${INDEX_ENV} op Railway, dan verdwijnt deze regel. Alles samen ongeveer 30 minuten, €0 per maand; pas daarna kan deze Actor de Store in.`, section: "apify", doc: "apify-index", priority: "deze-week", impact: 1 });
  }
  // 22 Dec: once an Actor is live, payouts need Jarne's identity check (KYC; needs a photo at home) and the listing his
  // logo. Apify's API shows neither, so they are manual steps (Klaar on Mijn to-do).
  if (v.actors.some((a) => a.live)) {
    items.push({ id: "apify-kyc", manual: true, priority: "later", impact: 1, title: "Apify: identiteit verifiëren (KYC) voor de uitbetalingen, als je thuis bent (10 min)",
      detail: "Zonder verificatie betaalt Apify niets uit. Console → Development → Insights → Payouts → Verify identity; je hebt je ID en een foto bij je thuis nodig.", link: "https://console.apify.com", ...at });
    items.push({ id: "apify-logo", manual: true, priority: "later", impact: 0, title: "Apify: logo opladen bij de Actors in de Store (5 min)",
      detail: "Console → Actors → de Actor → Publication → Image. Een eigen logo valt meer op in de zoekresultaten van de Store.", link: "https://console.apify.com/actors", ...at });
  }
  return items;
}
