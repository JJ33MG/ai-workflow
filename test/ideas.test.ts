import { describe, expect, it } from "vitest";
import { formatIdea, ideaButtons, tasteDigest } from "../src/lib/ideas.js";
import { parseButton } from "../src/lib/telegram.js";

const idea = {
  id: "abc123",
  kind: "trend",
  title: "Valentine's mugs for nurses",
  summary: "Nurse gifts peak in February.",
  whyNow: "Valentine's is 12 weeks away and Etsy searches start in January.",
  money: "€100-300 in February",
  cost: "€0 (existing agent)",
  effort: "low",
  firstStep: "Tell the Etsy agent to make 10 Valentine nurse designs.",
  risks: "Crowded niche.",
  outsideBox: false,
  sources: [{ url: "https://example.com/a", title: "Example" }],
};

describe("idea buttons", () => {
  it("offers Ja, Nee and Later, and Telegram turns a tap back into the command", () => {
    const [row] = ideaButtons("abc123");
    expect(row.map((b) => b.text)).toEqual(["👍 Ja", "👎 Nee", "🕐 Later"]);
    expect(row.map((b) => b.callback_data)).toEqual(["idea_build:abc123", "idea_no:abc123", "idea_later:abc123"]);
    expect(parseButton("idea_build:abc123")).toEqual({ command: "idea_build", args: ["abc123"] });
    expect(parseButton("approve:xyz")).toEqual({ command: "approve", args: ["xyz"] });
    expect(parseButton("idea_hack:abc")).toBeNull();
  });
});

describe("formatIdea: Jarne's fixed short format (12 Dec)", () => {
  it("shows what it is, what it earns with its source, the cost and the risk, in at most six lines", () => {
    const text = formatIdea(idea);
    const lines = text.split("\n");
    expect(lines.length).toBeLessThanOrEqual(6);
    expect(lines[0]).toBe("💡 Valentine's mugs for nurses");
    expect(lines[1]).toBe("Wat: Nurse gifts peak in February.");
    expect(lines[2]).toBe("Verdienen: €100-300 in February (bron: example.com)");
    expect(lines[3]).toBe("Kost: €0 (existing agent) · moeite low");
    expect(lines[4]).toBe("Risico: Crowded niche.");
    expect(text).not.toContain("12 weeks away"); // the why-now and first step stay on the dashboard
  });

  it("keeps long fields to one short sentence", () => {
    const long = { ...idea, summary: "A tool that does one thing very well. It also does many other things nobody asked for, and more.", risks: "x".repeat(300) };
    const lines = formatIdea(long).split("\n");
    expect(lines[1]).toBe("Wat: A tool that does one thing very well.");
    expect(lines[4].length).toBeLessThanOrEqual(110);
  });

  it("marks the outside-the-box idea", () => {
    expect(formatIdea({ ...idea, outsideBox: true })).toContain("buiten de lijntjes");
  });
});

describe("tasteDigest", () => {
  it("lists Jarne's votes with his reasons, newest first", () => {
    const text = tasteDigest([
      { title: "Dropshipping store", status: "no", feedback: "not now, no ad budget" },
      { title: "Printify for Etsy", status: "build", feedback: null },
    ]);
    expect(text).toContain("NO: Dropshipping store (not now, no ad budget)");
    expect(text).toContain("BUILD: Printify for Etsy");
  });

  it("says so when there are no votes yet", () => {
    expect(tasteDigest([])).toMatch(/no votes yet/i);
  });
});
