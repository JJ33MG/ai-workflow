// The Ideeën page while the idea lab stands still (Jarne, 25 Dec: "we moeten echt stoppen met geld te versmijten bij het
// ideeënlab; het draait elke dag, ik krijg er eigenlijk geen enkele, maar het kost wel geld"): the plain line on top with
// the pitches that wait for him, one run on demand with its price on the button, and what the lab really cost.
import { afterAll, beforeAll, describe, expect, it } from "vitest";

class FakeNode {
  children: FakeNode[] = [];
  attrs: Record<string, string> = {};
  className = "";
  onclick?: unknown;
  constructor(public tag: string, public text = "") {}
  append(...xs: FakeNode[]) { this.children.push(...xs); }
  replaceChildren(...xs: FakeNode[]) { this.children = xs; }
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  addEventListener() {}
  set textContent(t: string) { this.text = t; }
  get textContent(): string { return this.text + this.children.map((c) => c.textContent).join(" "); }
}
const all = (n: FakeNode): FakeNode[] => [n, ...n.children.flatMap(all)];

describe("Ideeën page: the lab stands still", () => {
  let mod: { pausePanel: (v: unknown) => FakeNode | null; spendPanel: (s: unknown) => FakeNode | null; untilPanel: (u: unknown, paused?: boolean) => FakeNode };
  beforeAll(async () => {
    const g = globalThis as Record<string, unknown>;
    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: () => null };
    // @ts-expect-error plain JS module without types
    mod = await import("../src/dashboard/js/ideas.js");
  });
  afterAll(() => { const g = globalThis as Record<string, unknown>; delete g.document; delete g.Node; });

  const view = {
    pause: { paused: true, since: "2026-12-25", by: "Jarne", line: "Ideeënlab staat stil sinds 25 dec (Jarne): kost nu €0. 2 voorstellen wachten op jouw antwoord.", inboxNote: "Een video of link die je zelf stuurt wordt nog wel bekeken." },
    openPitches: [{ id: "a1", title: "Ultimate Parent Resolver Actor", createdAt: "2026-12-25T07:24:00Z" }, { id: "b2", title: "990 Impact Explainer Animations", createdAt: "2026-12-25T08:04:00Z" }],
    waiting: 8, until: { status: "gestopt" },
  };

  it("says it plainly on top, lists the waiting pitches as links to their cards, and offers one run with its price", () => {
    const p = mod.pausePanel(view)!;
    expect(p.children[0].textContent).toBe(view.pause.line);
    const links = all(p).filter((n) => n.tag === "a");
    expect(links.map((a) => a.textContent)).toEqual(["Ultimate Parent Resolver Actor", "990 Impact Explainer Animations"]);
    expect(links[0].attrs.href).toBe("#ideas?idea=a1");
    const buttons = all(p).filter((n) => n.tag === "button").map((b) => b.textContent);
    expect(buttons).toEqual(["Start één run (max €0,60)", "Start één run (max €1,00)", "Weer elke dag laten draaien"]);
    expect(p.textContent).toMatch(/Er draait niets meer vanzelf/);
    expect(p.textContent).toMatch(/8 bedachte kandidaten klaar die nooit beoordeeld werden/);
  });

  it("nothing on top while the lab is not paused; no second run while one is busy; keep-going has no button while paused", () => {
    expect(mod.pausePanel({ pause: { paused: false } })).toBeNull();
    const busy = mod.pausePanel({ ...view, until: { status: "bezig" } })!;
    expect(all(busy).filter((n) => n.tag === "button")).toHaveLength(0);
    const until = mod.untilPanel({ status: "gestopt", line: "Gestopt na 8 rondes: 4 van 5 ideeën door", titles: [], rounds: [] }, true);
    expect(all(until).filter((n) => n.tag === "button")).toHaveLength(0);
    expect(until.textContent).toMatch(/Het lab staat stil/);
    expect(all(mod.untilPanel({ status: "gestopt", line: "x", titles: [], rounds: [] })).filter((n) => n.tag === "button")).toHaveLength(2);
  });

  it("what it cost: the total since the start, how many pitches reached him and their answers, the price per pitch, per day", () => {
    const s = mod.spendPanel({ since: "2026-12-15", sinceCents: 912.4, pitches: { total: 8, build: 1, later: 0, no: 0, open: 7 }, perPitchCents: 114.05, perBuildCents: 912.4,
      days: [{ day: "2026-12-25", claudeCents: 259.86, grokCents: 12.61, totalCents: 272.47 }, { day: "2026-12-24", claudeCents: 248, grokCents: 0, totalCents: 248 }] })!;
    expect(s.textContent).toMatch(/Wat het lab kostte: €9,12 sinds 15\/12/);
    expect(s.textContent).toMatch(/8 voorstellen bereikten jou in die tijd: 1 gekozen om te bouwen, 0 later, 0 nee, 7 wachten nog op jouw antwoord/);
    expect(s.textContent).toMatch(/€1,14 per voorstel en €9,12 per gekozen idee/);
    expect(s.textContent).toMatch(/25\/12.*€2,60.*€0,13.*€2,72/);
    expect(mod.spendPanel(null)).toBeNull();
  });
});
