// The Games page (Jarne, 10 Dec): every game with a play link, its status and its CrazyGames kit.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { gamesOverview } from "../src/lib/games.js";

describe("games overview", () => {
  it("lists each game with what exists on disk", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "games-"));
    writeFileSync(path.join(dir, "games.json"), JSON.stringify([{ slug: "dewlines", name: "Dewlines", kind: "Denkspel", status: "ready", added: "2026-12-10" }, { slug: "../etc", name: "x", status: "ready" }]));
    mkdirSync(path.join(dir, "dewlines/build"), { recursive: true });
    mkdirSync(path.join(dir, "dewlines/store"), { recursive: true });
    writeFileSync(path.join(dir, "dewlines/build/index.html"), "<title>Dewlines</title>");
    writeFileSync(path.join(dir, "dewlines/dewlines.zip"), "zip");
    writeFileSync(path.join(dir, "dewlines/store/cover_square_800x800.png"), "png");
    writeFileSync(path.join(dir, "dewlines/store/preview_portrait_1080x1620.mp4"), "mp4");
    writeFileSync(path.join(dir, "dewlines/store/SUBMIT.md"), "# Dewlines");
    const list = await gamesOverview(dir);
    expect(list).toEqual([{
      slug: "dewlines", name: "Dewlines", kind: "Denkspel", status: "ready", added: "2026-12-10", crazygamesId: null, note: null,
      play: "/games/dewlines/build/index.html", zip: "/games/dewlines/dewlines.zip",
      covers: ["/games/dewlines/store/cover_square_800x800.png"], screenshots: [], videos: [{ name: "preview portrait 1080x1620", url: "/games/dewlines/store/preview_portrait_1080x1620.mp4" }],
      submit: "# Dewlines",
    }]);
  });

  // Plank to Paradise (Jarne, 12 Dec): a test version ("testing") with its note and in-game screenshots on the page.
  it("passes the note and lists store screenshots that are not covers", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "games-"));
    writeFileSync(path.join(dir, "games.json"), JSON.stringify([{ slug: "plank-to-paradise", name: "Plank to Paradise", kind: "Overleven", status: "testing", added: "2026-12-12", note: "Proefversie: oceaan" }]));
    mkdirSync(path.join(dir, "plank-to-paradise/build"), { recursive: true });
    mkdirSync(path.join(dir, "plank-to-paradise/store"), { recursive: true });
    writeFileSync(path.join(dir, "plank-to-paradise/build/index.html"), "<title>P</title>");
    for (const f of ["screenshot_2_onboarding.png", "screenshot_1_crash.png", "cover_square_800x800.png", "notes.txt"]) writeFileSync(path.join(dir, "plank-to-paradise/store", f), "x");
    const [g] = await gamesOverview(dir);
    expect(g.status).toBe("testing");
    expect(g.note).toBe("Proefversie: oceaan");
    expect(g.play).toBe("/games/plank-to-paradise/build/index.html");
    expect(g.covers).toEqual(["/games/plank-to-paradise/store/cover_square_800x800.png"]);
    expect(g.screenshots).toEqual(["/games/plank-to-paradise/store/screenshot_1_crash.png", "/games/plank-to-paradise/store/screenshot_2_onboarding.png"]);
  });
  // Plank to Paradise 3D (13 Dec): the CrazyGames zip lives in store/ with the covers.
  it("finds the upload zip in the store folder", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "games-"));
    writeFileSync(path.join(dir, "games.json"), JSON.stringify([{ slug: "plank-to-paradise-3d", name: "Plank to Paradise 3D", kind: "3D", status: "ready", added: "2026-12-12" }]));
    mkdirSync(path.join(dir, "plank-to-paradise-3d/store"), { recursive: true });
    for (const f of ["plank-to-paradise-3d.zip", "cover_landscape_1920x1080.png", "frame_landscape.png"]) writeFileSync(path.join(dir, "plank-to-paradise-3d/store", f), "x");
    const [g] = await gamesOverview(dir);
    expect(g.zip).toBe("/games/plank-to-paradise-3d/store/plank-to-paradise-3d.zip");
    expect(g.covers).toEqual(["/games/plank-to-paradise-3d/store/cover_landscape_1920x1080.png"]);
  });
});
