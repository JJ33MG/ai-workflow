// Archived 16 Dec with the Etsy shop's code (archive/README.md): the tests of test/shop-quality.test.ts that cover archived
// functions. Paths are as they were in test/, so the file works once moved back.
import { describe, expect, it } from "vitest";
import { nicheFocus } from "../src/agents/etsyPod.js";

describe("niche focus", () => {
  it("names the niches buyers already favour, best first, at most eight", () => {
    const rows = [
      { niche: "Land surveyors", favorites: 1 },
      { niche: "Ham radio", favorites: 4 },
      { niche: "Land surveyors", favorites: 2 },
      { niche: "Farriers", favorites: 0 },
    ];
    expect(nicheFocus(rows)).toEqual(["Ham radio (4 favorites)", "Land surveyors (3 favorites)"]);
  });
});
