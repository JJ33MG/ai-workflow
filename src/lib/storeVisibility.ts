// Store visibility (GET-USERS.md action 8, 17 Dec 2026): Top Sights was public and listed for two days but did not
// appear in the Store's default search, which is also what AI agents use (Apify MCP `search-actors`). Only with
// `includeUnrunnableActors=true` did it show up; the API docs say that flag adds "Actors from developers who haven't
// passed KYC, or full-permission Actors without a large user base". This module looks each of our public Actors up
// in both searches for its key terms, read only, through the public Store API (no key). Pure apart from `fetchFn`.
import { USER_AGENT } from "./datawinkel.js";

const API = "https://api.apify.com/v2";
/** With `search`, the Store API returns one page of at most 100 records. */
export const SEARCH_LIMIT = 100;
/** A visible Actor moving in or out of this place counts as a change worth a digest line. */
export const TOP = 10;

export type VisState = "visible" | "hidden" | "not_found" | "not_public" | "error";
export interface TermRank { term: string; rank: number | null; rankAll: number | null; error?: string }
export interface ActorVisibility { slug: string; isPublic: boolean | null; state: VisState; terms: TermRank[]; line: string }

/** 1-based place of username/name in a Store answer, or null. */
export function rankIn(list: { username?: unknown; name?: unknown }[], username: string, name: string): number | null {
  const i = list.findIndex((a) => a.username === username && a.name === name);
  return i >= 0 ? i + 1 : null;
}

/** The search terms for an Actor: `searchTerms` from actors.json, else its slug as words. */
export function searchTermsFor(e: { slug: string; searchTerms?: unknown }): string[] {
  const own = Array.isArray(e.searchTerms) ? e.searchTerms.filter((t): t is string => typeof t === "string").map((t) => t.trim()).filter(Boolean) : [];
  return own.length ? own : [e.slug.replace(/-/g, " ")];
}

export function visibilityState(isPublic: boolean | null, terms: TermRank[]): VisState {
  if (isPublic === null) return "error";
  if (!isPublic) return "not_public";
  if (terms.some((t) => t.rank != null)) return "visible";
  if (terms.some((t) => t.error)) return "error";
  if (terms.some((t) => t.rankAll != null)) return "hidden";
  return "not_found";
}

const q = (t: string) => `'${t}'`;

/** One Dutch line for the dashboard and the digest. */
export function visibilityLine(v: { state: VisState; terms: TermRank[]; error?: string }): string {
  const { terms } = v;
  switch (v.state) {
    case "visible": {
      const first = terms.find((t) => t.rank != null)!;
      const rest = terms.filter((t) => t !== first).map((t) => (t.rank != null ? `${q(t.term)}: plaats ${t.rank}` : `${q(t.term)}: niet in de top ${SEARCH_LIMIT}`));
      return [`Zichtbaar, plaats ${first.rank} voor ${q(first.term)}`, ...rest].join(" · ");
    }
    case "hidden": {
      const found = terms.filter((t) => t.rankAll != null).map((t) => `plaats ${t.rankAll} voor ${q(t.term)}`);
      return `Onzichtbaar in de Store-zoekfunctie (waarschijnlijk KYC): alleen met includeUnrunnableActors gevonden, ${found.join(", ")}`;
    }
    case "not_found":
      return `Publiek, maar niet in de top ${SEARCH_LIMIT} voor ${terms.map((t) => q(t.term)).join(", ")} (ook niet met verborgen Actors)`;
    case "not_public":
      return "Niet publiek in de Store (nog niet gepubliceerd of privé)";
    default:
      return `Controle mislukt: ${v.error ?? terms.find((t) => t.error)?.error ?? "onbekende fout"}`;
  }
}

const bestRank = (v: { terms: TermRank[] }) => Math.min(...v.terms.map((t) => t.rank ?? Infinity));

/**
 * Worth a digest line: a different state, or a visible Actor moving in or out of the top 10. A failed check never
 * counts, and neither does a first look at an Actor that is simply not public yet.
 */
export function visibilityChanged(prev: Pick<ActorVisibility, "state" | "terms"> | undefined, next: Pick<ActorVisibility, "state" | "terms">): boolean {
  if (next.state === "error") return false;
  if (!prev) return next.state !== "not_public";
  if (prev.state !== next.state) return true;
  return next.state === "visible" && (bestRank(prev) <= TOP) !== (bestRank(next) <= TOP);
}

async function getData(fetchFn: typeof fetch, url: string): Promise<Record<string, unknown> | null> {
  const res = await fetchFn(url, { headers: { Accept: "application/json", "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(20_000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Store API antwoordde ${res.status}`);
  return ((await res.json()) as { data?: Record<string, unknown> }).data ?? null;
}

/**
 * Each Actor: is it public (GET /v2/acts, no key), then its place for each term in the default search and with
 * includeUnrunnableActors=true. A term shared by several Actors is searched once. Read only.
 */
export async function checkStoreVisibility(o: { fetchFn: typeof fetch; username: string; actors: { slug: string; terms: string[] }[] }): Promise<ActorVisibility[]> {
  const searches = new Map<string, Promise<{ username?: unknown; name?: unknown }[]>>();
  const search = (term: string, all: boolean) => {
    const key = `${all}|${term}`;
    if (!searches.has(key)) {
      const u = new URL(`${API}/store`);
      u.searchParams.set("search", term);
      u.searchParams.set("limit", String(SEARCH_LIMIT));
      if (all) u.searchParams.set("includeUnrunnableActors", "true");
      searches.set(key, getData(o.fetchFn, u.toString()).then((d) => (Array.isArray(d?.items) ? (d.items as { username?: unknown; name?: unknown }[]) : [])));
    }
    return searches.get(key)!;
  };
  const out: ActorVisibility[] = [];
  for (const a of o.actors) {
    let isPublic: boolean | null;
    let error: string | undefined;
    try {
      const d = await getData(o.fetchFn, `${API}/acts/${encodeURIComponent(`${o.username}~${a.slug}`)}`);
      isPublic = d?.isPublic === true;
    } catch (err) {
      isPublic = null;
      error = (err as Error).message;
    }
    const terms: TermRank[] = [];
    if (isPublic) {
      for (const term of a.terms) {
        try {
          const [def, all] = await Promise.all([search(term, false), search(term, true)]);
          terms.push({ term, rank: rankIn(def, o.username, a.slug), rankAll: rankIn(all, o.username, a.slug) });
        } catch (err) {
          terms.push({ term, rank: null, rankAll: null, error: (err as Error).message });
        }
      }
    }
    const state = visibilityState(isPublic, terms);
    out.push({ slug: a.slug, isPublic, state, terms, line: visibilityLine({ state, terms, error }) });
  }
  return out;
}
