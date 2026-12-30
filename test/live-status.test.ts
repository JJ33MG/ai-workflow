// Jarne, 15 Dec ("Brain always current"): what the dashboard shows per business is derived from the data, never from
// hand-written text. Pure parts of src/lib/liveStatus.ts.
import { describe, expect, it } from "vitest";
import { BUSINESSES } from "../src/businesses.js";
import { deriveLive, liveMismatches, noteOf, retireChecks, retiredService, type LiveInputs } from "../src/lib/liveStatus.js";

const NOW = new Date("2026-12-15T12:00:00Z");
const day = (d: string) => `${d}T10:00:00.000Z`;

// Plan texts as they stood on 15 Dec, so the staleness checks below keep testing old text against newer facts.
const OLD_PLANS: Record<string, string> = {
  whatif: "Vanaf 8 dec (Jarne): 1 Short per dag; eerst naar Jarne op Telegram, online pas na zijn Approve.",
  games: "9 dec: Gravity Toss ingediend (Game ID 206745, wacht op review).",
};
// Copy-trade was still active on 15 Dec (parked on 22 Dec), so these checks keep using it as the running example.
const AS_OF_15DEC = (b: (typeof BUSINESSES)[number]) => (b.id === "copy-trade" ? { ...b, status: undefined, statusSince: undefined, statusReason: undefined, keepRunning: undefined } : b);
const BUSINESSES_15DEC = BUSINESSES.map(AS_OF_15DEC).map((b) => (OLD_PLANS[b.id] ? { ...b, plan: OLD_PLANS[b.id] } : b));

function inputs(over: Partial<LiveInputs> = {}): LiveInputs {
  return {
    now: NOW,
    businesses: BUSINESSES_15DEC,
    agents: [
      { id: "copytrade", businessId: "copy-trade", enabled: true, health: "ok", lastRunAt: day("2026-12-15") },
      { id: "invest", businessId: "beleggen", enabled: true, health: "ok", lastRunAt: day("2026-12-15") },
      { id: "etsy-pod", businessId: "etsy-pod", enabled: false, health: "paused", lastRunAt: day("2026-12-14") },
      { id: "routify", businessId: "roadgem", enabled: true, health: "ok", lastRunAt: day("2026-12-15") },
      { id: "clipping", businessId: "clipping", enabled: false, health: "ok", lastRunAt: day("2026-12-15") },
      { id: "crash-explainer", businessId: "crash-explainer", enabled: true, health: "ok", lastRunAt: day("2026-12-15") },
      { id: "plotflight", businessId: "plotflight", enabled: true, health: "ok", lastRunAt: day("2026-12-15") },
      { id: "datawinkel", businessId: "apify-store", enabled: true, health: "ok", lastRunAt: day("2026-12-15") },
    ],
    pauses: { "black-box-files:youtube": "Jarne 12 dec: Black Box Shorts even stil", "etsy-pod:instagram": "Etsy uit", "routify:instagram": "Account in beroep" },
    autonomy: { "black-box-files": { youtube: false }, whatif: { youtube: true }, "the-sticks": { youtube: true }, routify: { youtube: true, instagram: true, facebook: true }, clipping: { instagram: true } },
    channels: [
      { business: "black-box-files", title: "The Black Box Files", views: 1175, list: [{ publishedAt: day("2026-12-12"), views: 4 }] },
      { business: "whatif", title: "whatif", views: 212, list: [{ publishedAt: day("2026-12-14"), views: 30 }, { publishedAt: day("2026-12-10"), views: 50 }] },
      { business: "the-sticks", title: "The Sticks", views: 2308, list: [{ publishedAt: day("2026-12-14") }] },
    ],
    library: [
      { business: "whatif", postedAt: day("2026-12-15") },
      { business: "routify", postedAt: day("2026-12-15") },
      { business: "clipping", postedAt: day("2026-12-15") },
    ],
    sales: [],
    games: [
      { name: "Gravity Toss", status: "rejected", crazygamesId: "206745", added: "2026-12-09", note: "CrazyGames 12 dec: afgewezen" },
      { name: "Dewlines", status: "ready", crazygamesId: null, added: "2026-12-10", note: null },
      { name: "Plank to Paradise", status: "submitted", crazygamesId: "234545", added: "2026-12-14", note: "Ingediend op CrazyGames op 15 Dec (Game ID 234545)" },
    ],
    products: {},
    ...over,
  };
}

describe("derived business status", () => {
  const live = deriveLive(inputs());

  it("covers every business in src/businesses.ts", () => {
    expect(Object.keys(live).sort()).toEqual(BUSINESSES.map((b) => b.id).sort());
  });

  it("shows stopped and parked businesses closed, with Jarne's reason", () => {
    expect(live["etsy-pod"]).toMatchObject({ state: "stopped", label: "Gestopt", tone: "off", closed: "Gesloten" });
    expect(live["etsy-pod"].detail).toMatch(/^Gestopt sinds 15 dec/);
    expect(live.ebay).toMatchObject({ state: "stopped", closed: "Gesloten" });
    expect(live.dropshipping).toMatchObject({ state: "stopped", closed: "Gesloten" });
    expect(live["kdp-coloring"]).toMatchObject({ state: "parked", label: "Geparkeerd", closed: "Geparkeerd" });
  });

  it("shows a channel whose every platform is paused as paused, with the reason", () => {
    expect(live["black-box-files"]).toMatchObject({ state: "paused", label: "Gepauzeerd", tone: "parked", closed: "Gepauzeerd" });
    expect(live["black-box-files"].detail).toContain("Black Box Shorts even stil");
  });

  it("shows a channel that posts as live from its real posts, and hides the plan text that is older than that", () => {
    expect(live.whatif).toMatchObject({ state: "live", label: "Live", tone: "live", lastActivityAt: day("2026-12-15") });
    expect(live.whatif.detail).toMatch(/15 dec/);
    expect(live.whatif.note).toMatchObject({ date: "2026-12-08", stale: true });
    expect(live["cartoon-content"]).toMatchObject({ state: "live" });
    expect(live.clipping).toMatchObject({ state: "stopped" }) // Jarne 29 dec;
  });

  // 21 Dec: a video that is on YouTube and in the library ("posted") is one video, not two (The Sticks showed 14 for 7).
  it("counts a video once when YouTube and the library both know it", () => {
    const l = deriveLive(inputs({
      channels: [{ business: "the-sticks", title: "The Sticks", views: 10, list: [{ publishedAt: "2026-12-14T18:45:03Z" }, { publishedAt: "2026-12-13T18:45:00Z" }] }],
      library: [{ business: "the-sticks", postedAt: "2026-12-14T18:44:10Z" }, { business: "the-sticks", postedAt: "2026-12-13T18:46:00Z" }, { business: "the-sticks", postedAt: "2026-12-15T09:00:00Z" }],
    }));
    expect(l["cartoon-content"].detail).toMatch(/^3 video\('s\) online in 7 dagen/);
  });

  it("keeps a partly paused business live and says which platform is paused", () => {
    expect(live.roadgem.state).toBe("live");
    expect(live.roadgem.pausedPlatforms).toEqual([{ platform: "instagram", reason: "Account in beroep" }]);
    expect(live.roadgem.facts.join(" ")).toMatch(/Instagram gepauzeerd/);
  });

  it("takes the games' state from games.json", () => {
    expect(live.games).toMatchObject({ state: "review", label: "In review", tone: "warn" });
    expect(live.games.detail).toContain("Plank to Paradise ingediend (ID 234545)");
    expect(live.games.detail).toContain("Gravity Toss afgewezen");
    expect(live.games.note?.stale).toBe(true); // "9 dec: Gravity Toss ingediend" is older than the games' facts
  });

  it("shows new businesses that are still launching as in progress, with why", () => {
    const launching = BUSINESSES.map((b) => (b.id === "apify-store" ? { ...b, liveSince: undefined, launching: "wacht op publicatie" } : b));
    const l = deriveLive(inputs({ businesses: launching, agents: [] }));
    expect(l["apify-store"]).toMatchObject({ state: "building", label: "In opbouw", tone: "test", detail: "wacht op publicatie" });
  });

  it("shows Crash Explainer and the Datawinkel as live once they are online and their agent runs (15 Dec)", () => {
    expect(live["crash-explainer"]).toMatchObject({ state: "live", tone: "live" });
    expect(live["apify-store"]).toMatchObject({ state: "live", tone: "live" });
    expect(live["crash-explainer"].detail).toMatch(/Online sinds 15 dec/);
  });

  it("shows a business whose agent runs as running, and turns it red when the agent fails", () => {
    expect(live["copy-trade"]).toMatchObject({ state: "running", label: "Draait", tone: "live" });
    expect(live.beleggen).toMatchObject({ state: "live", tone: "live" });
    const failing = deriveLive(inputs({ agents: [{ id: "copytrade", businessId: "copy-trade", enabled: true, health: "failing", lastRunAt: null, reason: "kapot" }] }));
    expect(failing["copy-trade"]).toMatchObject({ state: "problem", tone: "error" });
  });

  it("calls a business that went online in the last 3 days live, even before its agent ran", () => {
    const l = deriveLive(inputs({ agents: [] }));
    expect(l["apify-store"]).toMatchObject({ state: "live", tone: "live" });
    expect(l["apify-store"].detail).toBe("Online sinds 15 dec");
  });

  it("says a channel is quiet when nothing went online in 7 days", () => {
    const l = deriveLive(inputs({ library: [], channels: [{ business: "whatif", list: [{ publishedAt: day("2026-12-01") }] }] }));
    expect(l.whatif).toMatchObject({ state: "quiet", label: "Stil", tone: "warn" });
  });

  it("earns when there were sales in 30 days", () => {
    const l = deriveLive(inputs({ sales: [{ businessId: "whatif", at: day("2026-12-10") }] }));
    expect(l.whatif).toMatchObject({ state: "earning", label: "Verdient" });
  });
});

describe("plan text as context only", () => {
  it("finds the newest date in a plan and calls it stale when the facts are newer", () => {
    expect(noteOf("9 dec: X. Vanaf 12 dec Y.", "2026-12-15T10:00:00Z", NOW)).toMatchObject({ date: "2026-12-12", stale: true });
    expect(noteOf("Sinds 15 dec: Z.", "2026-12-15T10:00:00Z", NOW)).toMatchObject({ date: "2026-12-15", stale: false });
    expect(noteOf("Zonder datum.", null, NOW)).toMatchObject({ date: null, stale: false });
  });
});

describe("integrations of a stopped business", () => {
  it("are shown as not needed, never as working", () => {
    const checks = [
      { id: "etsy", label: "Etsy", status: "ok", detail: "Winkel gekoppeld" },
      { id: "printful", label: "Printful", status: "ok", detail: "Gekoppeld" },
      { id: "meta", label: "Instagram + Facebook", status: "ok", detail: "Pagina All You Can Wish" },
      { id: "claude", label: "Claude API", status: "ok", detail: "ok" },
    ] as const;
    const out = retireChecks([...checks], BUSINESSES);
    for (const id of ["etsy", "printful"]) {
      const c = out.find((x) => x.id === id)!;
      expect(c.status, id).toBe("off");
      expect(c.retired, id).toMatch(/Etsy-winkel/);
      expect(c.detail).toMatch(/^Niet nodig/);
    }
    expect(out.find((x) => x.id === "claude")).toMatchObject({ status: "ok" });
    // 22 Dec (audit): RoamGem and clipzss post through Meta, so Instagram + Facebook is needed while either runs. 30 Dec: PlotFlight too.
    expect(out.find((x) => x.id === "meta")).toMatchObject({ status: "ok" });
    expect(retiredService("svc:meta", BUSINESSES)).toBeNull();
    const onlyEtsy = BUSINESSES.map((b) => (["roadgem", "clipping", "plotflight"].includes(b.id) ? { ...b, status: "stopped" as const, statusSince: "2026-12-22", statusReason: "test" } : b));
    expect(retireChecks([checks[2]], onlyEtsy)[0]).toMatchObject({ status: "off" });
    expect(retiredService("svc:kdp", BUSINESSES)).toMatch(/Kleurboeken/);
    expect(retiredService("svc:claude", BUSINESSES)).toBeNull();
  });
});

describe("daily check against reality", () => {
  it("names a channel that may post on its own but stayed quiet, an agent still on for a stopped business, and a business without activity", () => {
    const i = inputs({
      library: [],
      channels: [{ business: "whatif", list: [{ publishedAt: day("2026-12-01") }] }],
      agents: [
        { id: "etsy-pod", businessId: "etsy-pod", enabled: true, health: "ok", lastRunAt: day("2026-12-15") },
        { id: "copytrade", businessId: "copy-trade", enabled: true, health: "ok", lastRunAt: day("2026-11-20") },
      ],
    });
    const lines = liveMismatches(i, deriveLive(i));
    expect(lines.some((l) => /What If/.test(l) && /7 dagen/.test(l))).toBe(true);
    expect(lines.some((l) => /etsy-pod/.test(l) && /Etsy-winkel/.test(l))).toBe(true);
    expect(lines.some((l) => /Copy-trade/.test(l) && /14 dagen/.test(l))).toBe(true);
    expect(lines.every((l) => l.length <= 200)).toBe(true);
  });

  it("does not call a business stuck while its games wait on the portal, until six weeks have passed", () => {
    const at = (d: string) => { const i = inputs({ now: new Date(`${d}T09:00:00Z`) }); return liveMismatches(i, deriveLive(i)).filter((l) => /games/i.test(l) && /geen activiteit/.test(l)); };
    expect(at("2027-01-05")).toEqual([]);
    expect(at("2027-03-01")[0]).toMatch(/45 dagen geen activiteit/);
  });

  it("says nothing when everything matches", () => {
    const i = inputs();
    expect(liveMismatches(i, deriveLive(i))).toEqual([]);
  });

  it("flags a paused channel that still posted", () => {
    const i = inputs({ library: [{ business: "black-box-files", postedAt: day("2026-12-15") }] });
    expect(liveMismatches(i, deriveLive(i)).some((l) => /Bad Endings/.test(l) && /gepauzeerd/.test(l))).toBe(true);
  });
});
