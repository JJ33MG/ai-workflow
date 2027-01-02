import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
const read = (f: string) => readFileSync(new URL(`../src/dashboard/${f}`, import.meta.url), "utf8");
/** Jarne, 2 Jan: "Een goede, duidelijke, simpele layout" for both agents. */
describe("the calm layout of Beleggen and Vastgoed", () => {
  it.each([["js/wealth.js", "wealth-body"], ["js/estate.js", "estate-body"]])("%s: one answer, then at most four tabs, nothing else on the page", (file, id) => {
    const js = read(file), from = js.slice(js.indexOf("const view = tabs("));
    expect(js).toMatch(new RegExp(`fill\\("${id}", answer\\(\\{[\\s\\S]+?\\}\\), view\\.el\\);`));
    const tabs = [...from.slice(0, from.indexOf("fill(")).matchAll(/\{ id: "(\w+)", label: "([^"]+)", make:/g)];
    expect(tabs.length).toBeGreaterThan(1); expect(tabs.length).toBeLessThanOrEqual(4);
    // Four of them must fit beside each other on a phone.
    expect(tabs.map((t) => t[2]).join("").length).toBeLessThanOrEqual(34);
  });
  it("every part of Beleggen stands in a tab", () => {
    const js = read("js/wealth.js"), names = [...js.matchAll(/^ {4}(\w+): \(\) => lazy\("sec-/gm)].map((m) => m[1]);
    expect(names.length).toBe(20);
    for (const n of names) expect(js, n).toContain(`sec.${n}()`);
  });
  it("never puts server text in as html", () => { expect(read("js/calmPage.js")).not.toMatch(/innerHTML|insertAdjacentHTML/); });
});
