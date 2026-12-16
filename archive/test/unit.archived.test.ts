// Archived 16 Dec with the Etsy shop's code (archive/README.md): the tests of test/unit.test.ts that cover archived
// functions. Paths are as they were in test/, so the file works once moved back.
import { describe, expect, it } from "vitest";
import { normaliseListing } from "../src/agents/etsyPod.js";

describe("normaliseListing", () => {
  it("enforces Etsy title and tag limits", () => {
    const idea = normaliseListing({
      product: "mug",
      title: "t".repeat(200),
      description: "d",
      tags: ["Nurse Gift!", "nurse gift", "a".repeat(21), "", ...Array.from({ length: 20 }, (_, i) => `tag ${i}`)],
    });
    expect(idea.title).toHaveLength(140);
    expect(idea.tags).toHaveLength(13);
    expect(idea.tags[0]).toBe("nurse gift");
    expect(idea.tags.every((t) => t.length <= 20)).toBe(true);
  });
});
