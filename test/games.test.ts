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
      slug: "dewlines", name: "Dewlines", kind: "Denkspel", status: "ready", added: "2026-12-10", crazygamesId: null,
      play: "/games/dewlines/build/index.html", zip: "/games/dewlines/dewlines.zip",
      covers: ["/games/dewlines/store/cover_square_800x800.png"], videos: [{ name: "preview portrait 1080x1620", url: "/games/dewlines/store/preview_portrait_1080x1620.mp4" }],
      submit: "# Dewlines",
    }]);
  });
});
