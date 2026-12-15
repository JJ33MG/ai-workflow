// Content Rewards campaign scout (Jarne, 8 Dec). Reads the public campaign and organizer pages (never logged in, never
// joins or submits anything: those stay Jarne's clicks) and finds new campaigns that allow YouTube and still have budget.

export interface ScoutCampaign {
  id: string; title: string; brand: string; handle: string; category: string; description: string;
  rate: number; left: number; total: number; creators: number; youtube: boolean; instagram: boolean; application: boolean; url: string;
}

const str = (o: string, k: string) => o.match(new RegExp(`"${k}":"((?:[^"\\\\]|\\\\.)*)"`))?.[1] ?? "";
const num = (o: string, k: string) => Number(o.match(new RegExp(`"${k}":(-?[\\d.]+)`))?.[1] ?? NaN);

/** Every campaign embedded in a Content Rewards page (the page carries them as escaped JSON), once each. */
export function parseCampaigns(html: string): ScoutCampaign[] {
  const text = html.replace(/\\"/g, '"');
  const out = new Map<string, ScoutCampaign>();
  for (const m of text.matchAll(/\{"availableBudgetRaw":[^{}]*?\}/g)) {
    const o = m[0];
    const id = str(o, "id");
    if (!/^[0-9a-f-]{36}$/.test(id) || out.has(id) || str(o, "type") !== "cpm") continue;
    const platforms = o.match(/"platforms":\[([^\]]*)\]/)?.[1] ?? "";
    out.set(id, {
      id, title: str(o, "title"), brand: str(o, "brand"), handle: str(o, "organizationProfileHandle"), category: str(o, "category"),
      description: str(o, "description"), rate: Number(str(o, "ratePer1kLabel").replace(/[^\d.]/g, "")) || 0,
      left: num(o, "availableBudgetRaw"), total: num(o, "budgetTotalRaw"), creators: num(o, "creatorCountRaw"),
      youtube: /"youtube"/.test(platforms), instagram: /"instagram"/.test(platforms), application: /"requiresApplication":true/.test(o),
      url: `https://contentrewards.com/c/campaigns/${id}`,
    });
  }
  return [...out.values()];
}

/** New campaigns worth a look: YouTube or Instagram allowed (clipzss posts both, 11 Dec), no application, at least $300 left; most pay for the least crowd first. */
export function pickNew(list: ScoutCampaign[], seen: Set<string>): ScoutCampaign[] {
  const score = (c: ScoutCampaign) => (c.rate * Math.sqrt(Math.max(c.left, 0))) / (c.creators + 5);
  return list.filter((c) => !seen.has(c.id) && (c.youtube || c.instagram) && !c.application && c.left >= 300 && c.rate > 0)
    .sort((a, b) => score(b) - score(a));
}

const usd = (n: number) => `$${n >= 1000 ? `${(n / 1000).toFixed(1)}K` : Math.round(n)}`;

/** The Telegram message: per campaign its pay, budget left and crowd, with a button to its page. */
export function scoutMessage(list: ScoutCampaign[]) {
  if (!list.length) return { text: "🔎 Content Rewards: geen nieuwe campagnes voor YouTube of Instagram.", buttons: [] as { text: string; url: string }[][] };
  const top = list.slice(0, 6);
  const lines = top.map((c, i) => `${i + 1}. ${c.title} (${c.category}, ${c.brand}): $${c.rate} per 1.000 views, nog ${usd(c.left)} van ${usd(c.total)}, ${c.creators} clippers, ${[c.youtube && "YouTube", c.instagram && "Instagram"].filter(Boolean).join(" + ")}`);
  return {
    text: `🔎 Nieuwe campagnes op Content Rewards voor clipzss (YouTube Shorts en/of Instagram Reels):\n\n${lines.join("\n")}\n\nPast er één bij clipzss? Klik Join en stuur me de link naar het materiaal.`,
    buttons: top.map((c) => [{ text: `Bekijk: ${c.title}`.slice(0, 60), url: c.url }]),
  };
}

const SEEN = "clipping.scoutSeen";
const LISTINGS = ["campaigns", "discover"];
const ORGS = "clipping.scoutOrgs";
type Deps = {
  get: (k: string) => Promise<unknown>; set: (k: string, v: unknown) => Promise<void>;
  notify: (text: string, buttons?: { text: string; url: string }[][]) => Promise<unknown>; fetchImpl?: typeof fetch;
};

/** Reads Content Rewards' listing pages and the known organizer pages (plus those discovered on them). */
async function collect(get: Deps["get"], fetchImpl: typeof fetch) {
  const orgs = new Set(((await get(ORGS)) as string[] | null) ?? ["bloxclips", "clipup"]);
  const all = new Map<string, ScoutCampaign>();
  const done = new Set<string>();
  // Content Rewards' own listing pages first (11 Dec): they show campaigns of organizers we do not know yet.
  for (const page of LISTINGS) {
    try {
      const res = await fetchImpl(`https://contentrewards.com/${page}`, { headers: { "user-agent": "Mozilla/5.0 (compatible; campaign-scout)" } });
      if (res.ok) for (const c of parseCampaigns(await res.text())) { all.set(c.id, c); if (c.handle) orgs.add(c.handle); }
    } catch { /* a listing page failing is fine */ }
  }
  for (let round = 0; round < 2; round++) {  // second round: organizers discovered in the first
    for (const h of [...orgs].filter((x) => !done.has(x)).slice(0, 15)) {
      done.add(h);
      try {
        const res = await fetchImpl(`https://contentrewards.com/${h}`, { headers: { "user-agent": "Mozilla/5.0 (compatible; campaign-scout)" } });
        if (!res.ok) continue;
        for (const c of parseCampaigns(await res.text())) { all.set(c.id, c); if (c.handle) orgs.add(c.handle); }
      } catch { /* one page failing is fine */ }
    }
  }
  return { orgs, all, done };
}

/** 15 Dec: every open campaign that fits right now, best first (also ones already reported), to choose from. Read-only. */
export async function listCampaigns({ get, fetchImpl = fetch }: Pick<Deps, "get" | "fetchImpl">): Promise<ScoutCampaign[]> {
  const { all } = await collect(get, fetchImpl);
  return pickNew([...all.values()], new Set());
}

/** Daily: read the known organizer pages (and the ones discovered on them), send the new campaigns once. */
export async function scoutTask({ get, set, notify, fetchImpl = fetch }: Deps) {
  const seen = new Set(((await get(SEEN)) as string[] | null) ?? []);
  const { orgs, all, done } = await collect(get, fetchImpl);
  await set(ORGS, [...orgs].slice(0, 40));
  const fresh = pickNew([...all.values()], seen);
  await set(SEEN, [...new Set([...seen, ...all.keys()])].slice(-3000));
  if (fresh.length) { const m = scoutMessage(fresh); await notify(m.text, m.buttons); }
  return { found: fresh.length, pages: done.size, campaigns: all.size };
}
