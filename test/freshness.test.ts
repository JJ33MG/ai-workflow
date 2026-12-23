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

describe("laatste poging mislukt (23 Dec)", async () => {
  // @ts-expect-error plain JS module without types
  const { failNote, freshLine } = await import("../src/dashboard/js/freshness.js");
  it("says plainly that the last try failed and that these are the last good numbers", () => {
    expect(failNote({ failedAt: "2026-12-21T15:32:00Z", error: "HTTP  502\nbad gateway" }, NOW)).toBe("laatste poging mislukt om 16:32 (HTTP 502 bad gateway); dit zijn de laatste goede cijfers");
    expect(failNote({ fetchErrorAt: "2026-12-21T15:32:00Z", fetchError: "token expired" }, NOW)).toMatch(/^laatste poging mislukt om 16:32 \(token expired\)/);
    expect(failNote({ failedAt: null, refreshing: true }, NOW)).toBe("wordt nu ververst");
    expect(failNote(null, NOW)).toBe("");
    expect(failNote({ failedAt: null, refreshing: false }, NOW)).toBe("");
  });
  it("one line for a block", () => {
    expect(freshLine("2026-12-21T15:41:00Z", { failedAt: "2026-12-21T15:51:00Z", error: "x" }, NOW, 10)).toEqual({
      text: "bijgewerkt om 16:41 · te oud · laatste poging mislukt om 16:51 (x); dit zijn de laatste goede cijfers", stale: true, failed: true,
    });
    expect(freshLine("2026-12-21T15:51:00Z", undefined, NOW).text).toBe("bijgewerkt om 16:51");
  });
});
