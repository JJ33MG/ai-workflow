// Store visibility (GET-USERS.md action 8, 17 Dec): every day, each of our public Actors is looked up in the public
// Store search (the default search, which the Store and AI agents use) and again with includeUnrunnableActors=true. An
// Actor only in the second list is hidden (probably KYC). Pure parts with an injected fetch: never the real network.
import { describe, expect, it } from "vitest";
import { SCHEDULE } from "../src/scheduler.js";
import { agents } from "../src/agents/index.js";
import { clashes } from "./scheduleHelper.js";
import {
  type ActorVisibility, checkStoreVisibility, rankIn, searchTermsFor, visibilityChanged, visibilityLine, visibilityState,
} from "../src/lib/storeVisibility.js";

const json = (data: unknown, status = 200) => ({ ok: status < 400, status, headers: new Headers(), json: async () => ({ data }) }) as unknown as Response;
const items = (...names: string[]) => ({ total: names.length, items: names.map((n) => { const [username, name] = n.split("/"); return { username, name, title: name }; }) });

/** A fake Store: `search[term]` = [default list, list with the flag]; `public` = which of our Actors answer on /acts. */
function fakeStore(o: { search: Record<string, [string[], string[]]>; public: string[]; failSearch?: boolean; failActs?: boolean }) {
  const calls: string[] = [];
  const fetchFn = (async (input: string | URL, init?: RequestInit) => {
    const u = new URL(String(input));
    calls.push(u.toString());
    expect(init?.method ?? "GET").toBe("GET");
    if (u.pathname.startsWith("/v2/acts/")) {
      if (o.failActs) throw new Error("network down");
      const id = decodeURIComponent(u.pathname.slice("/v2/acts/".length)).replace("~", "/");
      return o.public.includes(id) ? json({ isPublic: true, name: id.split("/")[1] }) : json(null, 404);
    }
    if (u.pathname === "/v2/store") {
      if (o.failSearch) return json(null, 500);
      const term = u.searchParams.get("search") ?? "";
      const [def, all] = o.search[term] ?? [[], []];
      return json(items(...(u.searchParams.get("includeUnrunnableActors") === "true" ? all : def)));
    }
    throw new Error(`unexpected ${u}`);
  }) as unknown as typeof fetch;
  return { fetchFn, calls };
}

const OURS = "waypoint-data/top-sights-ranked";

describe("ranking in one search answer", () => {
  it("finds our Actor by username and name, 1-based, or null", () => {
    const a = items("x/a", OURS, "y/b").items;
    expect(rankIn(a, "waypoint-data", "top-sights-ranked")).toBe(2);
    expect(rankIn(a, "someone-else", "top-sights-ranked")).toBeNull();
    expect(rankIn([], "waypoint-data", "top-sights-ranked")).toBeNull();
  });

  it("search terms come from actors.json, else from the slug", () => {
    expect(searchTermsFor({ slug: "top-sights-ranked", searchTerms: ["sights", " tourist attractions ", ""] })).toEqual(["sights", "tourist attractions"]);
    expect(searchTermsFor({ slug: "route-corridor-places" })).toEqual(["route corridor places"]);
  });
});

describe("state and the dashboard line", () => {
  it("visible when the default search lists it; the line names the first term with a place", () => {
    const terms = [{ term: "sights", rank: 4, rankAll: 4 }, { term: "tourist attractions", rank: null, rankAll: 93 }];
    expect(visibilityState(true, terms)).toBe("visible");
    const line = visibilityLine({ state: "visible", terms });
    expect(line).toMatch(/^Zichtbaar, plaats 4 voor 'sights'/);
    expect(line).toMatch(/'tourist attractions': niet in de top 100/);
  });

  it("hidden when only the search with unrunnable Actors lists it (probably KYC)", () => {
    const terms = [{ term: "sights", rank: null, rankAll: 4 }, { term: "tourist attractions", rank: null, rankAll: null }];
    expect(visibilityState(true, terms)).toBe("hidden");
    expect(visibilityLine({ state: "hidden", terms })).toMatch(/^Onzichtbaar in de Store-zoekfunctie \(waarschijnlijk KYC\).*plaats 4 voor 'sights'/);
  });

  it("not found, not public and error have their own line", () => {
    const none = [{ term: "sights", rank: null, rankAll: null }];
    expect(visibilityState(true, none)).toBe("not_found");
    expect(visibilityLine({ state: "not_found", terms: none })).toMatch(/niet in de top 100 voor 'sights'/);
    expect(visibilityState(false, [])).toBe("not_public");
    expect(visibilityLine({ state: "not_public", terms: [] })).toMatch(/Niet publiek/);
    expect(visibilityState(null, [])).toBe("error");
    expect(visibilityState(true, [{ term: "sights", rank: null, rankAll: null, error: "Store API 500" }])).toBe("error");
    expect(visibilityLine({ state: "error", terms: [{ term: "sights", rank: null, rankAll: null, error: "Store API 500" }] })).toMatch(/Controle mislukt.*500/);
  });

  it("a change is a different state, or a visible Actor moving in or out of the top 10; errors never count", () => {
    const v = (state: ActorVisibility["state"], rank: number | null = null): Pick<ActorVisibility, "state" | "terms"> => ({ state, terms: [{ term: "sights", rank, rankAll: rank }] });
    expect(visibilityChanged(undefined, v("hidden"))).toBe(true);
    expect(visibilityChanged(undefined, v("not_public"))).toBe(false);
    expect(visibilityChanged(v("hidden"), v("hidden"))).toBe(false);
    expect(visibilityChanged(v("hidden"), v("visible", 4))).toBe(true);
    expect(visibilityChanged(v("visible", 4), v("visible", 6))).toBe(false);
    expect(visibilityChanged(v("visible", 4), v("visible", 14))).toBe(true);
    expect(visibilityChanged(v("visible", 4), v("error"))).toBe(false);
  });
});

describe("the check against a fake Store", () => {
  it("hidden today: in the flagged list only, like 17 Dec; one request per term and list, GET only", async () => {
    const store = fakeStore({ public: [OURS], search: { sights: [["a/x", "b/y"], ["a/x", "b/y", "c/z", OURS]], "tourist attractions": [["a/x"], ["a/x"]] } });
    const [r] = await checkStoreVisibility({ fetchFn: store.fetchFn, username: "waypoint-data", actors: [{ slug: "top-sights-ranked", terms: ["sights", "tourist attractions"] }] });
    expect(r).toMatchObject({ slug: "top-sights-ranked", isPublic: true, state: "hidden" });
    expect(r.terms).toEqual([{ term: "sights", rank: null, rankAll: 4 }, { term: "tourist attractions", rank: null, rankAll: null }]);
    expect(r.line).toMatch(/Onzichtbaar/);
    expect(store.calls.filter((c) => c.includes("/v2/store")).length).toBe(4);
    for (const c of store.calls.filter((x) => x.includes("/v2/store"))) expect(new URL(c).searchParams.get("limit")).toBe("100");
  });

  it("after KYC: visible with its place", async () => {
    const store = fakeStore({ public: [OURS], search: { sights: [["a/x", OURS], [OURS, "a/x"]] } });
    const [r] = await checkStoreVisibility({ fetchFn: store.fetchFn, username: "waypoint-data", actors: [{ slug: "top-sights-ranked", terms: ["sights"] }] });
    expect(r.state).toBe("visible");
    expect(r.line).toBe("Zichtbaar, plaats 2 voor 'sights'");
  });

  it("an Actor that is not public is not searched; a shared term is searched once", async () => {
    const store = fakeStore({ public: [OURS], search: { sights: [[OURS], [OURS]] } });
    const res = await checkStoreVisibility({ fetchFn: store.fetchFn, username: "waypoint-data", actors: [
      { slug: "top-sights-ranked", terms: ["sights"] }, { slug: "route-corridor-places", terms: ["sights"] },
    ] });
    expect(res.map((r) => r.state)).toEqual(["visible", "not_public"]);
    expect(store.calls.filter((c) => c.includes("/v2/store")).length).toBe(2);
  });

  it("a Store or network failure is an error state, not 'hidden'", async () => {
    const down = fakeStore({ public: [OURS], search: {}, failSearch: true });
    const [a] = await checkStoreVisibility({ fetchFn: down.fetchFn, username: "waypoint-data", actors: [{ slug: "top-sights-ranked", terms: ["sights"] }] });
    expect(a.state).toBe("error");
    const off = fakeStore({ public: [OURS], search: {}, failActs: true });
    const [b] = await checkStoreVisibility({ fetchFn: off.fetchFn, username: "waypoint-data", actors: [{ slug: "top-sights-ranked", terms: ["sights"] }] });
    expect(b.state).toBe("error");
    expect(b.line).toMatch(/network down/);
  });
});

describe("wiring", () => {
  it("runs three times a day (Jarne, 21 Dec), the first before the morning digest, at a free minute, handled by the datawinkel agent", () => {
    const job = SCHEDULE.find((s) => s.agentId === "datawinkel" && s.type === "store_visibility");
    expect(job?.cron).toBe("43 7,13,19 * * *");
    expect(clashes(job!, SCHEDULE)).toEqual([]);
    expect(typeof agents.get("datawinkel")!.handlers.store_visibility).toBe("function");
  });
});
