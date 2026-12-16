// Archived 16 Dec with the Etsy shop's code (archive/README.md): the tests of test/fixes-1121.test.ts that cover archived
// functions. Paths are as they were in test/, so the file works once moved back.
import { describe, expect, it } from "vitest";
import { budgetSkip } from "../src/agents/etsyDigital.js";

describe("budget for a download product", () => {
  it("skips quietly when today's budget is too low, instead of failing", () => {
    expect(budgetSkip(83, 200)).toEqual({ skipped: "Niet genoeg Claude-budget vandaag (€0.83 over, nodig tot €2.00); morgen opnieuw." });
    expect(budgetSkip(300, 200)).toBeNull();
  });
});
