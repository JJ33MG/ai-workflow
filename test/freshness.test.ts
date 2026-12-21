// Jarne, 21 Dec: every block with fetched numbers says when they were fetched ("bijgewerkt om HH:MM", Prague time).
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module without types
import { updatedAt } from "../src/dashboard/js/freshness.js";

const NOW = new Date("2026-12-21T15:55:00Z"); // 16:55 in Prague

describe("bijgewerkt om", () => {
  it("names the Prague time, yesterday or the date", () => {
    expect(updatedAt("2026-12-21T15:41:00Z", NOW).text).toBe("bijgewerkt om 16:41");
    expect(updatedAt("2026-12-20T22:41:00Z", NOW).text).toBe("bijgewerkt gisteren om 23:41");
    expect(updatedAt("2026-12-20T23:41:00Z", NOW).text).toBe("bijgewerkt om 00:41"); // already the 21st in Prague
    expect(updatedAt("2026-12-18T07:10:00Z", NOW).text).toMatch(/^bijgewerkt op 18 dec\.? om 08:10$/);
  });

  it("says when the numbers are older than they should be", () => {
    expect(updatedAt("2026-12-21T11:41:00Z", NOW, 90)).toEqual({ text: "bijgewerkt om 12:41 · te oud", stale: true });
    expect(updatedAt("2026-12-21T15:41:00Z", NOW, 90).stale).toBe(false);
    expect(updatedAt(null, NOW)).toEqual({ text: "nog niet bijgewerkt", stale: true });
  });
});
