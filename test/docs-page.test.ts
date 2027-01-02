// The "Werklijst" page (10 Dec): Claude's backlog and the RoamGem launch kit, readable in the dashboard.
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DOCS, docPath } from "../src/lib/docsPage.js";

describe("docs page", () => {
  it("serves only the listed documents", () => {
    expect(DOCS.map((d) => d.id)).toEqual(["werklijst", "testers", "launch-posts", "where-to-share", "pixels", "partners", "crash-steps", "apify-steps", "apify-index", "jarne-week", "vastgoed-eindrapport", "vastgoed-fase-2", "vastgoed-fase-1", "vastgoed-cabins", "rank-and-rent", "amazon-automatiseren", "youtube-groeiers", "youtube-niches", "roamgem-reset-ads", "youtube-waarom-whatif", "crash-bounces", "beleggen-strategie", "plotflight-mailbox", "plotflight-ads", "plotflight-ads-nl", "plotflight-huisfilm-prijs", "plotflight-fiverr", "dropshipping"]);
    for (const d of DOCS) expect(existsSync(d.file), d.file).toBe(true);   // the steps docs linked from "Mijn to-do" exist
    expect(docPath("/app", "werklijst")).toBe("/app/docs/werklijst.md");
    expect(docPath("/app", "testers")).toBe("/app/docs/roamgem-launch/testers.md");
    expect(docPath("/app", "jarne-week")).toBe("/app/docs/jarne-todo-21dec.md");
    expect(docPath("/app", "vastgoed-cabins")).toBe("/app/docs/vastgoed-cabins-onderzoek-2026-12.md");
    expect(docPath("/app", "rank-and-rent")).toBe("/app/docs/rank-and-rent-europa-2026-12.md");
    expect(docPath("/app", "amazon-automatiseren")).toBe("/app/docs/amazon-automatiseren-onderzoek-2026-12.md");
    expect(docPath("/app", "youtube-groeiers")).toBe("/app/docs/youtube-groeiers-dec-2026.md");
    expect(docPath("/app", "youtube-niches")).toBe("/app/docs/youtube-niches-dec-2026.md");
    expect(docPath("/app", "crash-bounces")).toBe("/app/docs/crash-bounces-onderzoek-dec-2026.md");
    expect(docPath("/app", "beleggen-strategie")).toBe("/app/docs/beleggen/strategie.md");
    expect(docPath("/app", "roamgem-reset-ads")).toBe("/app/docs/roamgem-reset-en-ads-dec-2026.md");
    expect(docPath("/app", "../.env")).toBeNull();
  });
});
