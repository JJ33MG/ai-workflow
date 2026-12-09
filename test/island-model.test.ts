import { describe, expect, it } from "vitest";
// The dashboard is plain ES modules; the model part has no DOM so it runs here too.
// @ts-expect-error plain JS module without types
import { islandModel } from "../src/dashboard/js/islandModel.js";

const node = (id: string, state: string, label = state, detail = "") => ({ id, status: { state, label, detail } });
const base = () => ({
  brain: { nodes: [node("brain", "live", "Werkt"), node("biz:roadgem", "test", "Preview"), node("biz:etsy-pod", "live", "Live", "138 product(en) live"), node("biz:cartoon-content", "planned", "Gepland")] },
  businesses: [
    { id: "copy-trade", stage: "setting-up", revenueMonth: 0, costsMonth: 0 },
    { id: "etsy-pod", stage: "setting-up", revenueMonth: 1250, costsMonth: 9000 },
  ],
  agents: [
    { id: "ceo", health: "ok" }, { id: "etsy-pod", health: "ok" }, { id: "ebay", health: "ok" }, { id: "copytrade", health: "ok" }, { id: "routify", health: "ok" },
  ],
  approvals: [] as unknown[],
  routify: { items: [{ owner: "jarne", status: "todo", business: "ebay" }, { owner: "jarne", status: "todo", business: "roamgem" }, { owner: "jarne", status: "done", business: "etsy" }, { owner: "claude", status: "todo", business: "roamgem" }] },
  money: { revenueMonth: 1250, costsMonth: 10212 },
});

describe("island model from the dashboard data", () => {
  it("takes each building's state from the live status, with the light that goes with it", () => {
    const m = islandModel(base());
    expect(m.buildings.hall).toMatchObject({ state: "live", label: "Werkt", light: "warm" });
    expect(m.buildings.roamgem).toMatchObject({ state: "test", label: "Preview", light: "blue" });
    expect(m.buildings.etsy).toMatchObject({ state: "live", light: "warm", detail: "138 product(en) live" });
    expect(m.buildings.sticks).toMatchObject({ state: "planned", light: "off" });
    expect(m.buildings.copy).toMatchObject({ state: "test", label: "Op papier", light: "blue" });
  });

  it("closes the eBay gate while Jarne still has eBay steps, and opens it when they are done", () => {
    const d = base();
    expect(islandModel(d).buildings.ebay).toMatchObject({ state: "warn", label: "Wacht op eBay", gateClosed: true });
    d.routify.items = d.routify.items.filter((i) => i.business !== "ebay");
    expect(islandModel(d).buildings.ebay).toMatchObject({ state: "live", gateClosed: false, light: "warm" });
  });

  it("turns a building red when its agent fails", () => {
    const d = base();
    d.agents.find((a) => a.id === "copytrade")!.health = "failing";
    expect(islandModel(d).buildings.copy).toMatchObject({ state: "error", light: "red" });
  });

  it("puts Jarne's open steps and decisions on his house and in the totals", () => {
    const d = base();
    expect(islandModel(d).buildings.jij).toMatchObject({ label: "2 stappen open" });
    d.approvals = [{}, {}];
    const m = islandModel(d);
    expect(m.buildings.jij).toMatchObject({ state: "warn", label: "2 beslissingen" });
    expect(m.stats).toEqual({ revenueMonth: 1250, costsMonth: 10212, openSteps: 2, approvals: 2 });
    expect(m.todo).toEqual({ ebay: 1, roamgem: 1 });
  });

  it("only lets agents that work walk the paths", () => {
    const d = base();
    d.agents.find((a) => a.id === "routify")!.health = "paused";
    expect(islandModel(d).walkers).toEqual(["jij", "etsy", "ebay", "copy"]);
  });

  it("gives every business its own building, with the state from its brain node", () => {
    const d = base();
    d.brain.nodes.push(
      node("biz:black-box-files", "live", "Live", "Online sinds 2026-12-01"),
      node("biz:beleggen", "live", "Live"),
      node("biz:kdp-coloring", "manual", "Live (handmatig)", "Boek staat op Amazon."),
      node("biz:dropshipping", "planned", "Gepland"),
    );
    const m = islandModel(d);
    for (const k of ["hall", "jij", "roamgem", "etsy", "sticks", "ebay", "copy", "blackbox", "whatif", "clips", "games", "books", "bank", "depot"]) expect(m.buildings[k]).toBeDefined();
    expect(m.buildings.blackbox).toMatchObject({ state: "live", label: "Live", light: "warm" });
    expect(m.buildings.bank).toMatchObject({ state: "live", light: "warm" });
    expect(m.buildings.books).toMatchObject({ state: "manual", label: "Live (handmatig)", light: "warm", detail: "Boek staat op Amazon." });
  });

  it("keeps the dropshipping warehouse dark until it starts", () => {
    const d = base();
    expect(islandModel(d).buildings.depot).toMatchObject({ state: "planned", label: "Nog niet gestart", light: "off" });
    d.brain.nodes.push(node("biz:dropshipping", "planned", "Gepland"));
    expect(islandModel(d).buildings.depot).toMatchObject({ state: "planned", label: "Nog niet gestart", light: "off" });
    d.brain.nodes.push(node("biz:dropshipping", "parked", "Geparkeerd"));
    d.brain.nodes = d.brain.nodes.filter((n) => !(n.id === "biz:dropshipping" && n.status.state === "planned"));
    expect(islandModel(d).buildings.depot).toMatchObject({ state: "parked", label: "Geparkeerd", light: "off" });
  });

  it("uses the business stage when a business has no brain node, and shows started work as in progress", () => {
    const d = base();
    d.businesses.push({ id: "clipping", stage: "live", revenueMonth: 0, costsMonth: 0 }, { id: "whatif", stage: "planned", revenueMonth: 0, costsMonth: 0 }, { id: "games", stage: "setting-up", revenueMonth: 0, costsMonth: 0 });
    const m = islandModel(d);
    expect(m.buildings.clips).toMatchObject({ state: "live", label: "Live", light: "warm" });
    expect(m.buildings.whatif).toMatchObject({ state: "test", label: "In opbouw", light: "blue" });
    expect(m.buildings.games).toMatchObject({ state: "test", label: "In opbouw", light: "blue" });
  });

  it("lets the new agents walk and turns their building red when they fail", () => {
    const d = base();
    d.agents.push({ id: "clipping", health: "ok" }, { id: "invest", health: "running" }, { id: "kdp-coloring", health: "failing" });
    const m = islandModel(d);
    expect(m.walkers).toEqual(["jij", "roamgem", "etsy", "ebay", "copy", "clips", "bank"]);
    expect(m.buildings.books).toMatchObject({ state: "error", light: "red" });
  });

  it("puts a worker at the door of a lit business without an agent, never at a dark one", () => {
    const d = base();
    d.brain.nodes.push(node("biz:black-box-files", "live", "Live"), node("biz:cartoon-content", "live", "Live"));
    d.brain.nodes = d.brain.nodes.filter((n) => !(n.id === "biz:cartoon-content" && n.status.state === "planned"));
    d.businesses.push({ id: "games", stage: "planned", revenueMonth: 0, costsMonth: 0 });
    const m = islandModel(d);
    expect(m.idlers).toEqual(expect.arrayContaining(["blackbox", "sticks", "games", "whatif"]));
    expect(m.idlers).not.toContain("depot");
    expect(m.idlers).not.toContain("etsy");
  });
});
