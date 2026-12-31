// Jarne, 31 Dec ("het verwijderen van oude bedrijven … echt gewoon alles is up-to-date"): a business he stopped or parked
// is off the island, the village, the overview, the agents list and the handbook. It stays under Alle bedrijven → Archief.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BUSINESSES } from "../src/businesses.js";
import { PLAN } from "../src/explain.js";
import { gamesTodo } from "../src/lib/games.js";
// @ts-expect-error plain JS module without types
import { archived, current } from "../src/dashboard/js/archive.js";
// @ts-expect-error plain JS module without types
import { menuModel } from "../src/dashboard/js/menu.js";

const d = {
  businesses: [{ id: "etsy-pod", status: "stopped", stage: "stopped" }, { id: "copy-trade", status: "parked", stage: "parked" }, { id: "whatif", status: "active", stage: "live", live: { state: "paused" } }],
  agents: [{ id: "ceo", businessId: null }, { id: "etsy-pod", businessId: "etsy-pod" }, { id: "yt-whatif", businessId: "whatif" }],
  checks: [{ id: "etsy", retired: "Etsy-winkel: gestopt" }, { id: "claude" }],
  brain: { nodes: [
    { id: "brain", status: { label: "Werkt" } }, { id: "agent:etsy-pod", status: { label: "Gepauzeerd" } }, { id: "agent:ceo", status: { label: "Werkt" } },
    { id: "biz:copy-trade", status: { label: "Geparkeerd" } }, { id: "biz:whatif", status: { label: "Live" } }, { id: "svc:etsy", status: { label: "Niet nodig" } },
  ] },
};

describe("archive: what Jarne stopped or parked is out of the daily pages", () => {
  it("only his own decision archives a business; a pause does not", () => {
    expect(d.businesses.map(archived)).toEqual([true, true, false]);
  });
  it("leaves out the businesses, their agents, their services and their checks, and counts what is hidden", () => {
    const c = current(d);
    expect(c.businesses.map((b: { id: string }) => b.id)).toEqual(["whatif"]);
    expect(c.agents.map((a: { id: string }) => a.id)).toEqual(["ceo", "yt-whatif"]);
    expect(c.checks.map((x: { id: string }) => x.id)).toEqual(["claude"]);
    expect(c.brain.nodes.map((n: { id: string }) => n.id)).toEqual(["brain", "agent:ceo", "biz:whatif"]);
    expect(d.businesses).toHaveLength(3); // the data itself is untouched
  });
  it("survives a dashboard without data", () => { expect(current({}).businesses).toEqual([]); });
  it("puts the pages of stopped businesses under Archief at the bottom of Meer, not among the running ones", () => {
    const m = menuModel(["today", "videos", "youtube", "clips", "copytrade", "invest", "games", "businesses", "plan"]);
    const of = (id: string) => m.find((g: { id: string }) => g.id === id).items.map((i: { section?: string }) => i.section);
    expect(of("video")).toEqual(["videos", "youtube"]);
    expect(of("proeven")).not.toContain("copytrade");
    const more = m.find((g: { id: string }) => g.id === "more").items;
    expect(more.slice(-3)).toEqual([{ heading: "Archief" }, { section: "clips", label: "Clips indienen" }, { section: "copytrade", label: "Copy-trade" }]);
  });
  it("the build plan is about running businesses only", () => {
    expect(PLAN.filter((p) => ["Etsy-winkel", "Kleurboeken", "Dropshipping"].includes(p.phase))).toEqual([]);
    for (const n of ["RoamGem", "PlotFlight", "Crash Explainer", "Podcast", "Games", "YouTube"]) expect(PLAN.some((p) => p.phase === n), n).toBe(true);
  });
  it("a shelved game asks nothing of Jarne", () => {
    expect(gamesTodo([{ name: "Dewlines", status: "shelved", added: "2026-12-10" }])).toEqual([]);
    const page = readFileSync("src/dashboard/js/games.js", "utf8");
    expect(page).toMatch(/shelved: \["/);
  });
  it("a running business does not describe a plan of weeks ago", () => {
    for (const b of BUSINESSES.filter((x) => !x.status || x.status === "active")) expect(`${b.plan} ${b.launching ?? ""}`, b.id).not.toMatch(/half december|3 Shorts per dag|18:45|in de maak|Eerst een korte proef/);
  });
});
