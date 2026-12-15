import { describe, expect, it } from "vitest";
// The dashboard is plain ES modules; the model part has no DOM so it runs here too.
// @ts-expect-error plain JS module without types
import { islandModel, buildingOf } from "../src/dashboard/js/islandModel.js";
// @ts-expect-error plain JS module without types
import { footprints, layoutIsland, PLOTS, FOOTPRINT } from "../src/dashboard/js/island.js";

const live = (state: string, tone: string, label: string, detail = "", closed: string | null = null) => ({ state, tone, label, detail, closed, facts: [], note: null });
const biz = (id: string, l: ReturnType<typeof live>, name = id) => ({ id, name, kind: "Bedrijf", live: l, revenueMonth: 0, costsMonth: 0 });
const base = () => ({
  brain: { nodes: [{ id: "brain", status: { state: "live", label: "Werkt", detail: "" } }] },
  businesses: [
    biz("roadgem", live("live", "live", "Live", "3 video's in 7 dagen")),
    biz("etsy-pod", live("stopped", "off", "Gestopt", "Gestopt sinds 15 dec", "Gesloten")),
    biz("black-box-files", live("paused", "parked", "Gepauzeerd", "YouTube gepauzeerd", "Gepauzeerd")),
    biz("whatif", live("live", "live", "Live")),
    biz("copy-trade", live("running", "live", "Draait")),
    biz("games", live("review", "warn", "In review", "Plank to Paradise ingediend (ID 234545)")),
    biz("apify-store", live("building", "test", "In opbouw"), "Datawinkel (Apify Store)"),
    biz("crash-explainer", live("building", "test", "In opbouw"), "Crash Explainer"),
  ],
  agents: [
    { id: "ceo", health: "ok" }, { id: "etsy-pod", health: "paused" }, { id: "copytrade", health: "ok" }, { id: "routify", health: "ok" }, { id: "scout", name: "Ideeënlab (Scout)", health: "ok", reason: "Werkt normaal" },
  ],
  approvals: [] as unknown[],
  routify: { items: [{ owner: "jarne", status: "todo", business: "roamgem" }, { owner: "jarne", status: "done", business: "etsy" }] },
  money: { revenueMonth: 1250, costsMonth: 10212 },
});

describe("island model from the derived status", () => {
  it("takes each business building's state, label and light from b.live", () => {
    const m = islandModel(base());
    expect(m.buildings.roamgem).toMatchObject({ state: "live", label: "Live", light: "warm", closed: null });
    expect(m.buildings.games).toMatchObject({ state: "warn", label: "In review", light: "amber" });
    expect(m.buildings.copy).toMatchObject({ label: "Draait", light: "warm" });
  });

  it("shows stopped and paused businesses dark and closed", () => {
    const m = islandModel(base());
    expect(m.buildings.etsy).toMatchObject({ light: "off", closed: "Gesloten", label: "Gestopt" });
    expect(m.buildings.blackbox).toMatchObject({ light: "off", closed: "Gepauzeerd", label: "Gepauzeerd" });
    expect(m.idlers).not.toContain("blackbox");
  });

  it("gives a business without a hand-drawn building a generic one on a free plot, and the idea lab its own", () => {
    const m = islandModel(base());
    expect(m.extra.map((e: { key: string }) => e.key)).toEqual(["biz:apify-store", "biz:crash-explainer", "lab"]);
    expect(m.extra[0]).toMatchObject({ tag: "Datawinkel", bizId: "apify-store" });
    expect(m.buildings["biz:apify-store"]).toMatchObject({ label: "In opbouw", light: "blue" });
    expect(m.buildings.lab).toMatchObject({ label: "Werkt", light: "warm", agentId: "scout" });
    const fp = footprints(m);
    const plots = ["biz:apify-store", "biz:crash-explainer", "lab"].map((k) => PLOTS.findIndex((p: number[]) => JSON.stringify(p) === JSON.stringify(fp[k])));
    expect(plots.every((i) => i >= 0)).toBe(true);
    expect(new Set(plots).size).toBe(3);
    // a hand-drawn building of a business that no longer exists is not drawn
    expect(fp.depot).toBeUndefined();
    expect(fp.etsy).toEqual(FOOTPRINT.etsy);
  });

  it("free plots never overlap a hand-drawn building, the pond or the runway, or each other", () => {
    const taken = new Set<string>();
    const mark = ([gx, gy, w, d]: number[], what: string) => {
      for (let x = gx; x < gx + w; x++) for (let y = gy; y < gy + d; y++) {
        expect(taken.has(`${x},${y}`), `${what} at ${x},${y}`).toBe(false);
        expect(x >= 0 && y >= 0 && x < 22 && y < 22, what).toBe(true);
        taken.add(`${x},${y}`);
      }
    };
    for (const [k, fp] of Object.entries(FOOTPRINT)) mark(fp as number[], k);
    for (let x = 5; x <= 7; x++) for (let y = 18; y <= 21; y++) taken.add(`${x},${y}`);
    for (let x = 12; x <= 20; x++) for (const y of [19, 20]) taken.add(`${x},${y}`);
    for (let i = 8; i <= 12; i++) for (const t of [[i, 8], [i, 12], [8, i], [12, i]]) taken.add(`${t[0]},${t[1]}`);
    PLOTS.forEach((p: number[], i: number) => mark(p, `plot ${i}`));
  });

  it("puts every name tag where it overlaps no other tag", () => {
    const m = islandModel(base());
    const L = layoutIsland(m);
    expect(Object.keys(L.anchors)).toEqual(expect.arrayContaining(["biz:apify-store", "biz:crash-explainer", "lab", "etsy", "blackbox"]));
    const boxes: number[][] = L.boxes;
    expect(boxes.length).toBe(Object.keys(L.anchors).length);
    const hit = (a: number[], b: number[]) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) expect(hit(boxes[i], boxes[j]), `${i}/${j}`).toBe(false);
  });

  it("maps every hand-drawn business to its building", () => {
    expect(buildingOf("black-box-files")).toBe("blackbox");
    expect(buildingOf("something-new")).toBe("biz:something-new");
  });

  it("puts Jarne's open steps and decisions on his house and in the totals", () => {
    const d = base();
    expect(islandModel(d).buildings.jij).toMatchObject({ label: "1 stap open" });
    d.approvals = [{}, {}];
    const m = islandModel(d);
    expect(m.buildings.jij).toMatchObject({ state: "warn", label: "2 beslissingen" });
    expect(m.stats).toEqual({ revenueMonth: 1250, costsMonth: 10212, openSteps: 1, approvals: 2 });
  });

  it("only lets agents that work walk the paths, and never to a closed building", () => {
    const m = islandModel(base());
    expect(m.walkers).toEqual(["jij", "roamgem", "copy", "lab"]);
    const d = base();
    d.agents.find((a) => a.id === "routify")!.health = "paused";
    expect(islandModel(d).walkers).toEqual(["jij", "copy", "lab"]);
  });

  it("puts a worker at the door of a lit business without an agent, never at a dark one", () => {
    const m = islandModel(base());
    expect(m.idlers).toEqual(expect.arrayContaining(["whatif", "games"]));
    expect(m.idlers).not.toContain("blackbox");
  });
});
