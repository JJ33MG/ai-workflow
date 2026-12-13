// A cost can name the business it was spent for (13 Dec): the names used around the Brain (video library, autonomy,
// production scripts) map to the ids in src/businesses.ts; anything else is no business (the agent's own then counts).
import { describe, expect, it } from "vitest";
import { BUSINESSES } from "../src/businesses.js";
import { costBusinessId } from "../src/lib/costBusiness.js";

describe("costBusinessId", () => {
  it("keeps every business id as it is", () => {
    for (const b of BUSINESSES) expect(costBusinessId(b.id)).toBe(b.id);
  });

  it("maps the names the video library and autonomy use to the business ids", () => {
    expect(costBusinessId("the-sticks")).toBe("cartoon-content");
    expect(costBusinessId("routify")).toBe("roadgem");
    expect(costBusinessId("roamgem")).toBe("roadgem");
    expect(costBusinessId("etsy")).toBe("etsy-pod");
    expect(costBusinessId("copytrade")).toBe("copy-trade");
    expect(costBusinessId(" Black-Box-Files ")).toBe("black-box-files");
  });

  it("gives null for nothing or an unknown name (never a guess)", () => {
    expect(costBusinessId(undefined)).toBeNull();
    expect(costBusinessId(null)).toBeNull();
    expect(costBusinessId("")).toBeNull();
    expect(costBusinessId("algemeen")).toBeNull();
    expect(costBusinessId("something-else")).toBeNull();
  });
});
