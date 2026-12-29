// No rule is ever lost silently (Jarne, 29 Dec): every rule of CLAUDE.md and docs/brein stands in docs/brein/regels.json.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BUSINESSES } from "../src/businesses.js";
import { CORE, type RuleList, RULES_FILE, checkRules, parseNote, readNotes, ruleHash, ruleLines, updateRules } from "../src/lib/breinNotes.js";

const notes = readNotes();
const known = JSON.parse(readFileSync(RULES_FILE, "utf8")) as RuleList;
const say = (rows: { regel: string }[]) => rows.map((r) => r.regel);

describe("the rules in CLAUDE.md and the notes", () => {
  it("every known rule is in CLAUDE.md or a note, or retired with a reason (else: npm run brein -- --bijwerken \"reden\")", () => {
    const r = checkRules(known, notes.map((n) => n.text));
    expect(say(r.missing)).toEqual([]);
    expect(say(r.unknown)).toEqual([]);
    expect(Object.keys(known.regels).length).toBeGreaterThan(90);
    for (const v of known.vervallen) expect(v.datum && v.reden.length > 5).toBe(true);
  });

  it("no rule stands in two places", () => {
    const all = notes.flatMap((n) => ruleLines(n.text).map(ruleHash));
    expect(new Set(all).size).toBe(all.length);
  });

  it("CLAUDE.md stays short and names every note; links and business ids exist", () => {
    const core = notes[0];
    expect(core.slug).toBe(CORE);
    expect(Buffer.byteLength(core.text)).toBeLessThan(35_000);
    const slugs = new Set(notes.map((n) => n.slug));
    const ids = new Set(BUSINESSES.map((b) => b.id));
    for (const n of notes.slice(1)) {
      expect(core.text).toContain(`docs/brein/${n.slug}.md`);
      expect(n.title).not.toBe(n.slug);
      expect(n.updated).toMatch(/^\d{4}-\d\d-\d\d$/);
      expect(ruleLines(n.text).length).toBeGreaterThan(0);
      for (const b of n.business) expect(ids.has(b), `${n.slug}: ${b}`).toBe(true);
      for (const l of n.links) expect(slugs.has(l), `${n.slug} -> ${l}`).toBe(true);
      const names = ruleLines(n.text).join("\n");
      for (const [from, to] of n.replaced) { expect(names).toContain(from); expect(names).toContain(to); }
    }
  });

  it("the server image holds CLAUDE.md and the notes", () => {
    const docker = readFileSync("Dockerfile", "utf8");
    expect(docker).toMatch(/^COPY docs \.\/docs$/m);
    expect(docker).toMatch(/^COPY CLAUDE\.md \.\/$/m);
  });
});

describe("the check itself", () => {
  const files = ["- Rule A (Jarne, 1 Dec): x\n- Rule B: y\n## Notes\n- Before work on z read it"];
  const start = updateRules({ regels: {}, vervallen: [] }, files, { day: "2026-12-29" });

  it("sees a lost and a changed rule, and leaves the index of notes out", () => {
    expect(Object.values(start.regels)).toEqual(["Rule A (Jarne, 1 Dec): x", "Rule B: y"]);
    expect(checkRules(start, ["- Rule  A (Jarne, 1 Dec): x "]).missing.map((m) => m.regel)).toEqual(["Rule B: y"]);
    const changed = checkRules(start, ["- Rule A (Jarne, 1 Dec): x\n- Rule B: y2"]);
    expect([changed.missing.length, changed.unknown.length]).toEqual([1, 1]);
  });

  it("a rule only goes away with a reason", () => {
    expect(() => updateRules(start, ["- Rule B: y"], { day: "2026-12-29" })).toThrow(/Rule A/);
    const next = updateRules(start, ["- Rule B: y"], { day: "2026-12-29", reason: "Jarne trok hem in" });
    expect(next.vervallen).toMatchObject([{ datum: "2026-12-29", reden: "Jarne trok hem in" }]);
    expect(checkRules(next, ["- Rule B: y"]).missing).toEqual([]);
  });

  it("reads front matter and links", () => {
    const n = parseNote("x", '---\ntitle: "A: b"\nbusiness: [whatif, roadgem]\ntags: []\nupdated: 2026-12-29\nvervangen:\n  - "Old = one => New = two"\n---\n# T\nZie [[y]], [[z-1]]\n');
    expect(n).toMatchObject({ title: "A: b", business: ["whatif", "roadgem"], tags: [], updated: "2026-12-29", links: ["y", "z-1"] });
    expect([...n.replaced]).toEqual([["Old = one", "New = two"]]);
  });
});
