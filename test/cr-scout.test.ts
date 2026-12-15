// Jarne, 8 Dec: the Brain looks for new Content Rewards campaigns every day (public pages only, never logged in) and
// sends the best ones that allow YouTube, so he only has to click Join.
import { describe, expect, it } from "vitest";
import { parseCampaigns, pickNew, scoutMessage, type ScoutCampaign } from "../src/lib/crScout.js";

// Two campaign objects as they are embedded (escaped) in a Content Rewards page, 8 Dec.
const HTML = String.raw`<script>self.__next_f.push([1,"[{\"availableBudgetRaw\":16954.63,\"brand\":\"BloxClips\",\"budgetSpentRaw\":545.37,\"budgetTotalRaw\":17500,\"category\":\"Roblox\",\"creatorCountRaw\":51,\"description\":\"Make Roblox videos for girls\",\"id\":\"60e6cbf1-73fb-4c96-b7f8-3b94d5806a31\",\"launchedAtMs\":1796143063000,\"organizationProfileHandle\":\"bloxclips\",\"platforms\":[\"instagram\",\"tiktok\",\"youtube\"],\"requiresApplication\":false,\"title\":\"Makeup Store Simulator by e.l.f\",\"ratePer1kLabel\":\"$$1\",\"type\":\"cpm\"},{\"availableBudgetRaw\":5897.37,\"brand\":\"BloxClips\",\"budgetSpentRaw\":102.63,\"budgetTotalRaw\":6000,\"category\":\"Gaming\",\"creatorCountRaw\":28,\"description\":\"Marvel game clips\",\"id\":\"a6a8334d-0430-4f01-bf53-cc6abef7068d\",\"launchedAtMs\":1796486533000,\"organizationProfileHandle\":\"bloxclips\",\"platforms\":[\"instagram\",\"tiktok\",\"youtube\"],\"requiresApplication\":false,\"title\":\"Marvel Contest of Champions [GAMING]\",\"ratePer1kLabel\":\"$$2\",\"type\":\"cpm\"},{\"availableBudgetRaw\":9000,\"brand\":\"X\",\"budgetSpentRaw\":0,\"budgetTotalRaw\":9000,\"category\":\"Gaming\",\"creatorCountRaw\":3,\"description\":\"TikTok only\",\"id\":\"11111111-1111-1111-1111-111111111111\",\"launchedAtMs\":1796486533000,\"organizationProfileHandle\":\"x\",\"platforms\":[\"tiktok\"],\"requiresApplication\":false,\"title\":\"TikTok only\",\"ratePer1kLabel\":\"$$3\",\"type\":\"cpm\"}]"])</script>`;

describe("campaign scout", () => {
  it("reads the campaigns embedded in a page, once each", () => {
    const list = parseCampaigns(HTML + HTML);
    expect(list.map((c) => c.id)).toEqual(["60e6cbf1-73fb-4c96-b7f8-3b94d5806a31", "a6a8334d-0430-4f01-bf53-cc6abef7068d", "11111111-1111-1111-1111-111111111111"]);
    expect(list[1]).toMatchObject({ title: "Marvel Contest of Champions [GAMING]", rate: 2, left: 5897.37, creators: 28, youtube: true, handle: "bloxclips", category: "Gaming" });
    expect(list[1].url).toBe("https://contentrewards.com/c/campaigns/a6a8334d-0430-4f01-bf53-cc6abef7068d");
  });

  it("keeps only new campaigns that allow YouTube and still have budget, best first", () => {
    const list = parseCampaigns(HTML);
    const picked = pickNew(list, new Set(["60e6cbf1-73fb-4c96-b7f8-3b94d5806a31"]));
    expect(picked.map((c) => c.title)).toEqual(["Marvel Contest of Champions [GAMING]"]);
    expect(pickNew([{ ...list[1], left: 50 } as ScoutCampaign], new Set())).toEqual([]);
  });

  it("one Telegram message with a Join button per campaign", () => {
    const m = scoutMessage(parseCampaigns(HTML).slice(1, 2));
    expect(m.text).toMatch(/Marvel Contest of Champions/);
    expect(m.text).toMatch(/\$2 per 1\.000 views/);
    expect(m.buttons[0][0]).toEqual({ text: "Bekijk: Marvel Contest of Champions [GAMING]", url: "https://contentrewards.com/c/campaigns/a6a8334d-0430-4f01-bf53-cc6abef7068d" });
    expect(scoutMessage([]).text).toMatch(/geen nieuwe/i);
  });
});

describe("the daily scout task", () => {
  it("reads the organizer pages it knows plus the ones it discovers, reports new campaigns once", async () => {
    const settings = new Map<string, unknown>();
    const fetched: string[] = [];
    const fetchImpl = (async (url: string) => { fetched.push(url); return new Response(HTML); }) as unknown as typeof fetch;
    const sent: string[] = [];
    const { scoutTask } = await import("../src/lib/crScout.js");
    const deps = { get: async (k: string) => settings.get(k) ?? null, set: async (k: string, v: unknown) => { settings.set(k, v); }, notify: async (t: string) => { sent.push(t); }, fetchImpl };
    const r1 = await scoutTask(deps);
    expect(fetched).toContain("https://contentrewards.com/bloxclips");
    expect(fetched).toContain("https://contentrewards.com/x");
    expect(r1.found).toBe(2); // the TikTok-only one is never sent
    expect(sent[0]).toMatch(/Marvel/);
    const r2 = await scoutTask(deps);
    expect(r2.found).toBe(0);
    expect(sent).toHaveLength(1); // nothing new: no message
  });
});

describe("wider scout (11 Dec: Trollheim and Sandbox ran out of moments; clipzss also posts Instagram Reels now)", () => {
  const IG = HTML.replace('[\\"tiktok\\"]', '[\\"tiktok\\",\\"instagram\\"]');
  it("also keeps campaigns that allow Instagram but not YouTube, and says which platforms", () => {
    const list = parseCampaigns(IG);
    expect(list[2]).toMatchObject({ youtube: false, instagram: true });
    expect(pickNew(list, new Set()).map((c) => c.title)).toContain("TikTok only");
    expect(scoutMessage(pickNew(list, new Set())).text).toMatch(/TikTok only.*Instagram/);
  });

  it("also reads Content Rewards' own campaign listing pages, not only the organizers it knows", async () => {
    const fetched: string[] = [];
    const fetchImpl = (async (url: string) => { fetched.push(url); return new Response(""); }) as unknown as typeof fetch;
    const { scoutTask } = await import("../src/lib/crScout.js");
    await scoutTask({ get: async () => null, set: async () => {}, notify: async () => {}, fetchImpl });
    expect(fetched).toContain("https://contentrewards.com/campaigns");
    expect(fetched).toContain("https://contentrewards.com/discover");
  });
});

describe("the current campaign list (15 Dec)", () => {
  it("lists every open campaign that fits, best first, without marking anything as seen or sending a message", async () => {
    const settings = new Map<string, unknown>([["clipping.scoutSeen", ["a6a8334d-0430-4f01-bf53-cc6abef7068d"]]]);
    const fetchImpl = (async () => new Response(HTML)) as unknown as typeof fetch;
    const { listCampaigns } = await import("../src/lib/crScout.js");
    const list = await listCampaigns({ get: async (k: string) => settings.get(k) ?? null, fetchImpl });
    expect(list.map((c) => c.title)).toEqual(["Marvel Contest of Champions [GAMING]", "Makeup Store Simulator by e.l.f"]);
    expect(settings.get("clipping.scoutSeen")).toEqual(["a6a8334d-0430-4f01-bf53-cc6abef7068d"]);
  });
});
