import { describe, expect, it } from "vitest";
import { lifestyleFirst } from "../src/integrations/printful.js";

describe("mockup order", () => {
  it("puts photos of the product worn or held before flat and ghost shots", () => {
    const out = lifestyleFirst([
      { url: "a", label: "Front" },
      { url: "b", label: "Flat Front" },
      { url: "c", label: "Women's Lifestyle" },
      { url: "d", label: "Men's Front" },
      { url: "e", label: "Ghost" },
    ]);
    expect(out).toEqual(["c", "d", "a", "b", "e"]);
  });
});
