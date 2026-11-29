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
});
