import { describe, expect, it } from "vitest";
import { DealError, readDeal } from "../src/estateRoutes.js";
describe("the calculator on the page", () => {
  it("reads Belgian decimals, fills in what he leaves out, and refuses what cannot be", () => {
    expect(readDeal({ price: "120000", monthlyRent: "650,50", ltvPct: "" })).toMatchObject({ price: 120000, monthlyRent: 650.5, ltvPct: 0, growthPct: 0 });
    expect(() => readDeal({ price: 120000 })).toThrow(DealError);
    expect(() => readDeal({ monthlyRent: 700, growthPct: 40 })).toThrow(/tussen -5 en 8/);
    expect(() => readDeal({ monthlyRent: "veel" })).toThrow(DealError);
  });
});
