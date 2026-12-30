// Competitors' ads, read through Meta's official Ad Library API (30 Dec, Jarne: "bekijk advertenties, onze concurrenten … om te
// kijken wat werkt, wat niet werkt"). Never by a robot on facebook.com: Meta allows automatic reading only through its API.
// Meta shows no results of other advertisers; what we can see is how long an ad has run and how many people in the EU it reached.

export interface LibraryAd {
  id: string; page: string; started: string; stopped: string | null; days: number; reachEu: number | null;
  text: string[]; title: string[]; platforms: string[]; url: string;
}
interface RawAd {
  id: string; page_name?: string; ad_delivery_start_time?: string; ad_delivery_stop_time?: string; eu_total_reach?: number;
  ad_creative_bodies?: string[]; ad_creative_link_titles?: string[]; publisher_platforms?: string[];
}
const FIELDS = "id,page_name,ad_delivery_start_time,ad_delivery_stop_time,eu_total_reach,ad_creative_bodies,ad_creative_link_titles,publisher_platforms";
export const EU_COUNTRIES = ["BE", "NL", "DE", "FR", "IT", "ES", "AT", "CZ"];

/** One clean row per ad. The link is Meta's public page of that ad, built from its id: the API's own link carries our token. */
export function toLibraryAd(r: RawAd, now: Date): LibraryAd {
  const started = r.ad_delivery_start_time ?? "", stopped = r.ad_delivery_stop_time ?? null;
  const end = stopped && Date.parse(stopped) < now.getTime() ? Date.parse(stopped) : now.getTime();
  const days = Number.isNaN(Date.parse(started)) ? 0 : Math.max(0, Math.floor((end - Date.parse(started)) / 86_400_000));
  return {
    id: r.id, page: r.page_name ?? "", started, stopped, days, reachEu: r.eu_total_reach ?? null,
    text: (r.ad_creative_bodies ?? []).map((x) => x.slice(0, 600)), title: r.ad_creative_link_titles ?? [], platforms: r.publisher_platforms ?? [],
    url: `https://www.facebook.com/ads/library/?id=${encodeURIComponent(r.id)}`,
  };
}

/** The ads that match a search, the longest running first. An error says what Meta said, never the token. */
export async function searchAdLibrary(o: { q: string; countries?: string[]; active?: boolean; limit?: number }, token: string, fetchFn: typeof fetch = fetch, now = new Date()): Promise<LibraryAd[]> {
  const qs = new URLSearchParams({
    search_terms: o.q, ad_type: "ALL", ad_reached_countries: JSON.stringify(o.countries?.length ? o.countries : EU_COUNTRIES),
    ad_active_status: o.active === false ? "ALL" : "ACTIVE", fields: FIELDS, limit: String(Math.min(o.limit ?? 50, 100)), access_token: token,
  });
  const res = await fetchFn(`https://graph.facebook.com/v25.0/ads_archive?${qs}`, { signal: AbortSignal.timeout(20_000) });
  const body = (await res.json().catch(() => ({}))) as { data?: RawAd[]; error?: { message?: string; code?: number; error_subcode?: number; error_user_msg?: string } };
  if (!res.ok || body.error) {
    const e = body.error, msg = `Meta ${res.status} (${e?.code ?? "?"}/${e?.error_subcode ?? "-"}): ${e?.error_user_msg ?? e?.message ?? "geen uitleg"}`;
    throw new Error(msg.split(token).join("***").slice(0, 400));
  }
  return (body.data ?? []).map((r) => toLibraryAd(r, now)).sort((a, b) => b.days - a.days);
}
