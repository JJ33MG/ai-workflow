// Mijn to-do, complete (Jarne, 25 Dec: "zorg dat mijn to-do-list gans up-to-date is voor alles, zodat ik weet wat ik nog
// allemaal moet doen voor al mijn bedrijven"): what belongs to no single business (the Anthropic balance, the open
// pitches), the dated decisions he takes himself, and one-off asks, all from the real state or ticked by him.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BUSINESSES } from "../src/businesses.js";
import { ASKS, COMPANY_ID, DECISIONS, companyTodo, decisionTodo } from "../src/lib/brainTodo.js";
import { TODO_PROVIDERS, jarneTodoGroups } from "../src/lib/jarneTodo.js";

describe("Agency Brain: what belongs to no single business", () => {
  it("asks for the Anthropic balance while none is set, with the billing link and the dashboard page", () => {
    const [a] = companyTodo({ creditSet: false, openPitches: 0 });
    expect(a).toMatchObject({ id: "anthropic-balance", priority: "deze-week", link: "https://console.anthropic.com/settings/billing", section: "routify" });
    expect(a.title).toMatch(/Vul je huidige Anthropic-saldo in op de RoamGem-pagina \(blok Planner en Anthropic-tegoed\)/);
    expect(a.title).toMatch(/na elke bijvulling/);
    expect(a.manual).toBeFalsy();                       // derived: gone only when the setting holds a balance
    expect(companyTodo({ creditSet: true, openPitches: 0 })).toEqual([]);
  });
  it("counts the open pitches live and disappears at 0", () => {
    const [i] = companyTodo({ creditSet: true, openPitches: 7 });
    expect(i).toMatchObject({ id: "ideas-open", priority: "deze-week", section: "ideas" });
    expect(i.title).toMatch(/^Beantwoord de 7 open voorstellen op de Ideeën-pagina \(Bouwen \/ Later \/ Nee/);
    expect(i.link).toMatch(/#ideas$/);
    expect(companyTodo({ creditSet: true, openPitches: 1 })[0].title).toMatch(/^Beantwoord het ene open voorstel/);
    expect(companyTodo({ creditSet: true, openPitches: 0 })).toEqual([]);
  });
});

describe("Dated decisions and one-off asks", () => {
  it("every decision names its date, belongs to an active business and is a manual step", () => {
    expect(DECISIONS.map((d) => d.date)).toEqual(["2027-01-12", "2027-01-14", "2027-01-15", "2027-02-17"]);
    for (const d of DECISIONS) {
      const b = BUSINESSES.find((x) => x.id === d.business);
      expect(b && (b.status ?? "active"), d.id).toBe("active");
      const [item] = decisionTodo(d.business, "2026-12-25").filter((i) => i.id === d.id);
      expect(item.manual).toBe(true);
      expect(item.priority).toBe("later");
      expect(item.title).toMatch(/^Beslis (op|rond) \d{1,2} (jan|feb) 2027/);
      expect(item.link).toMatch(/\/dashboard\/#\w+$/);   // the page with the numbers he decides on
    }
  });
  it("a decision moves to 'deze week' in its last 7 days and stays there until ticked", () => {
    const at = (day: string) => decisionTodo("black-box-files", day).find((i) => i.id === "decide-wild-logic")!.priority;
    expect(at("2027-01-06")).toBe("later");
    expect(at("2027-01-07")).toBe("deze-week");
    expect(at("2027-01-20")).toBe("deze-week");
  });
  it("one-off asks are manual, concrete and never about his personal accounts", () => {
    expect(ASKS.length).toBeGreaterThan(0);
    for (const a of ASKS) {
      expect(a.manual).toBe(true);
      expect(a.title).toMatch(/\(\d+ min\)/);
      expect(BUSINESSES.some((b) => b.id === a.business)).toBe(true);
    }
  });
  it("is registered: the Agency Brain group comes first and every decision's business has a provider", async () => {
    expect(TODO_PROVIDERS.some((p) => p.module === "brainTodo" && p.business === COMPANY_ID)).toBe(true);
    for (const d of DECISIONS) expect(TODO_PROVIDERS.some((p) => p.module === "brainTodo" && p.business === d.business), d.business).toBe(true);
    const groups = await jarneTodoGroups([
      { module: "x", business: "roadgem", jarneTodo: async () => [{ id: "a", title: "a" }] },
      { module: "brainTodo", business: COMPANY_ID, jarneTodo: async () => [{ id: "b", title: "b" }] },
    ], {});
    expect(groups.map((g) => [g.business, g.name, g.stopped])).toEqual([[COMPANY_ID, "Agency Brain", null], ["roadgem", "RoamGem", null]]);
  });
});

// The page itself, on a fake DOM (not viewed in a browser).
class FakeNode {
  children: FakeNode[] = [];
  attrs: Record<string, string> = {};
  className = "";
  hidden = false;
  checked = false;
  onclick?: unknown;
  constructor(public tag: string, public text = "") {}
  append(...xs: FakeNode[]) { this.children.push(...xs); }
  replaceChildren(...xs: FakeNode[]) { this.children = xs; }
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  addEventListener() {}
  set textContent(t: string) { this.text = t; this.children = []; }
  get textContent(): string { return this.text + this.children.map((c) => c.textContent).join(" "); }
}
const all = (n: FakeNode): FakeNode[] => [n, ...n.children.flatMap(all)];

describe("Mijn to-do page renders the new steps", () => {
  const nodes: Record<string, FakeNode> = { "todo-body": new FakeNode("div"), "todo-count": new FakeNode("span") };
  let mod: { renderTodo: (d: unknown) => void; openTodos: (d: unknown) => { id: string }[] };
  beforeAll(async () => {
    const g = globalThis as Record<string, unknown>;
    g.Node = FakeNode;
    g.window = g.window ?? {};   // the page's imports read browser speech support at load
    g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: (id: string) => nodes[id] ?? null, querySelectorAll: () => [] };
    // @ts-expect-error plain JS module without types
    mod = await import("../src/dashboard/js/todo.js");
  });
  afterAll(() => { const g = globalThis as Record<string, unknown>; delete g.document; delete g.Node; delete g.window; });

  it("shows them in their level with the business, the link, the page button and Klaar only on manual steps", async () => {
    const { plotflightTodo } = await import("../src/lib/plotflightTodo.js");
    const all7 = { home: "x", home_kit: "x", land: "x", land_kit: "x", bundle10: "x", bundle25: "x", plan5: "x" };
    const jarneTodo = await jarneTodoGroups([
      { module: "brainTodo", business: COMPANY_ID, jarneTodo: async () => companyTodo({ creditSet: false, openPitches: 7 }) },
      { module: "brainTodo", business: "black-box-files", jarneTodo: async () => decisionTodo("black-box-files", "2026-12-25") },
      { module: "plotflightTodo", business: "plotflight", jarneTodo: async () => plotflightTodo({ domainLive: true, payLinks: all7, resendKey: true }) },
    ], {});
    const d = { jarneTodo, routify: { items: [] } };
    mod.renderTodo(d);
    const body = nodes["todo-body"];
    const panels = body.children.filter((c) => c.children.some((x) => x.tag === "h2"));
    const heads = panels.map((p) => p.children.find((x) => x.tag === "h2")!.textContent);
    expect(heads[0]).toMatch(/Dringend/);
    expect(heads[1]).toMatch(/Deze week/);
    expect(heads[2]).toMatch(/Later/);
    const text = (p: FakeNode) => p.textContent;
    expect(text(panels[0])).toMatch(/PlotFlight.*testmails/s);
    expect(text(panels[0])).toMatch(/hello@plotflight\.com/);
    expect(text(panels[1])).toMatch(/Agency Brain/);
    expect(text(panels[1])).toMatch(/Beantwoord de 7 open voorstellen/);
    expect(text(panels[1])).toMatch(/Anthropic-saldo/);
    expect(text(panels[2])).toMatch(/Beslis op 14 jan 2027/);
    expect(nodes["todo-count"].textContent).toBe(String(mod.openTodos(d).length));
    // a derived step has no Klaar button; a manual one has
    const lines = all(body).filter((n) => n.className === "plan-line status-todo");
    const line = (re: RegExp) => lines.find((l) => re.test(l.textContent))!;
    const buttons = (l: FakeNode) => all(l).filter((n) => n.tag === "button").map((b) => b.textContent);
    expect(buttons(line(/Anthropic-saldo/))).toEqual(["Naar de pagina"]);
    expect(buttons(line(/testmails/))).toContain("Klaar");
    expect(all(line(/Anthropic-saldo/)).some((n) => n.tag === "a" && n.attrs.href === "https://console.anthropic.com/settings/billing")).toBe(true);
  });
});
