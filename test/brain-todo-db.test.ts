// The Agency Brain group of Mijn to-do against the database (25 Dec): the Anthropic step follows the setting
// anthropic.credit, the pitches step counts the lab's open pitches (an older idea without a lab candidate, or an answered
// one, does not count), and a manual decision disappears after its tick. Needs TEST_DATABASE_URL.
import { afterAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("Agency Brain to-do (database)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const { COMPANY_ID, jarneTodo } = await import("../src/lib/brainTodo.js");
  const { jarneTodoGroups, TODO_PROVIDERS } = await import("../src/lib/jarneTodo.js");
  const MARK = "brain-todo-test";
  const reset = async () => {
    await db.ideaCandidate.deleteMany({ where: { runId: MARK } });
    await db.idea.deleteMany({ where: { title: { startsWith: MARK } } });
    await db.setting.deleteMany({ where: { key: "anthropic.credit" } });
  };
  afterAll(reset);
  const idea = (n: number, status: string) => db.idea.create({ data: { kind: "new_business", title: `${MARK} ${n}`, summary: "s", whyNow: "w", money: "m", cost: "c", effort: "e", firstStep: "f", risks: "r", origin: "pitch", status } });
  const cand = (ideaId: string | null, n: number) => db.ideaCandidate.create({ data: { day: "2026-12-25", runId: MARK, title: `c${n}`, concept: {}, ideaId } });

  it("derives both steps from the real state", async () => {
    await reset();
    const before = (await jarneTodo(COMPANY_ID)).map((i) => i.id);
    expect(before).toContain("anthropic-balance");
    const [a, b, c] = await Promise.all([idea(1, "new"), idea(2, "new"), idea(3, "no")]);
    await idea(4, "new");                                  // an old idea that never came from the lab
    await Promise.all([cand(a.id, 1), cand(b.id, 2), cand(c.id, 3), cand(null, 4)]);
    const open = (await jarneTodo(COMPANY_ID)).find((i) => i.id === "ideas-open")!;
    const n = Number(/de (\d+) open/.exec(open.title)?.[1]);
    expect(n).toBeGreaterThanOrEqual(2);
    await db.idea.update({ where: { id: a.id }, data: { status: "build" } });
    expect((await jarneTodo(COMPANY_ID)).find((i) => i.id === "ideas-open")?.title ?? "").toMatch(n - 1 === 1 ? /het ene open voorstel/ : new RegExp(`de ${n - 1} open`));
    await setSetting("anthropic.credit", { balanceEur: 25, setAt: new Date().toISOString() });
    expect((await jarneTodo(COMPANY_ID)).map((i) => i.id)).not.toContain("anthropic-balance");
  });

  it("the real providers give the Agency Brain group first, and a ticked decision is gone", async () => {
    const mine = TODO_PROVIDERS.filter((p) => p.module === "brainTodo");
    const groups = await jarneTodoGroups(mine, { "decide-wild-logic": "done" });
    expect(groups[0]).toMatchObject({ business: COMPANY_ID, name: "Agency Brain", stopped: null, error: null });
    const bb = groups.find((g) => g.business === "black-box-files")!;
    expect(bb.items.map((i) => i.id)).toEqual(["bb-wild-logic-3-voice"]);
    expect(groups.find((g) => g.business === "roadgem")!.items.map((i) => i.id)).toEqual(["roamgem-ad2-verdict", "yt-roamgem-profile-link", "decide-roamgem-ads"]);
    expect(groups.every((g) => g.error === null)).toBe(true);
  });
});
