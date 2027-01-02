import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain browser module
import { blocks } from "../src/dashboard/js/docs.js";
describe("the document reader", () => {
  it("makes a table of a table, and keeps the lines around it", () => {
    const b = blocks("# Kop\n\n| A | B |\n|---|---|\n| 1 | **2** |\n\nklaar\n- punt\n- [x] af");
    expect(b.map((x: { kind: string }) => x.kind)).toEqual(["head", "gap", "table", "gap", "line", "line", "done"]);
    expect(b[2]).toMatchObject({ head: ["A", "B"], rows: [["1", "**2**"]] });
  });
  it.each(["docs/beleggen/strategie.md", "docs/vastgoed/fase-1-rapport.md"])("%s: no row falls apart", (f) => {
    const t = blocks(readFileSync(f, "utf8")).filter((x: { kind: string }) => x.kind === "table");
    expect(t.length).toBeGreaterThan(1);
    for (const x of t) for (const r of x.rows) expect(r.length, r.join("|")).toBe(x.head.length);
  });
});
