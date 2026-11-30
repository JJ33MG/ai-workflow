import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module without types
import { result, whatIfSummary, pct } from "../src/dashboard/js/copytradeText.js";

describe("copy-trade numbers in plain words", () => {
  it("always says whether a result is profit or loss, with the sign and the word", () => {
    expect(result(0.953)).toMatchObject({ text: "+€0,95", word: "winst", tone: "pos" });
    expect(result(-63.97)).toMatchObject({ text: "−€63,97", word: "verlies", tone: "neg" });
    expect(result(0.001)).toMatchObject({ text: "€0,00", word: "gelijk", tone: "flat" });
    expect(result(null)).toMatchObject({ text: "–", word: "", tone: "flat" });
    expect(pct(-0.1828)).toBe("−18,3%");
    expect(pct(0.095)).toBe("+9,5%");
  });

  it("explains the copy-everything test: what went in, what it is worth now, and what is final", () => {
    const s = whatIfSummary({ trades: 35, closed: 7, open: 28, stakedEur: 350, totalEur: -63.97, realizedEur: -2.61, unrealizedEur: -61.36, winRate: 1 / 7, unpriced: 0 });
    expect(s.staked).toBe("€350,00");
    expect(s.worth).toBe("€286,03");
    expect(s.total).toMatchObject({ text: "−€63,97", word: "verlies" });
    expect(s.totalPct).toBe("−18,3%");
    expect(s.sentence).toBe(
      "Als je alle 35 trades van de toptraders had gekopieerd met €10 per trade (samen €350,00), had je nu €286,03. Dat is €63,97 verlies (−18,3%). " +
        "Daarvan is €2,61 verlies definitief (7 verkochte trades) en €61,36 verlies alleen op papier (28 trades staan nog open en kunnen nog stijgen of dalen).",
    );
    expect(s.winners).toBe("1 van de 7 verkochte trades was winst");
  });
});
