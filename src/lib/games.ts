// The Games page (Jarne, 10 Dec: "everything you build must always be in the dashboard"): per game its play link,
// status on CrazyGames and the kit to submit (zip, covers, preview videos, form answers). productions/games/games.json
// holds the list; the files come from each game's folder.
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

export interface GameInfo {
  slug: string; name: string; kind: string; status: string; added: string; crazygamesId: string | null; note: string | null;
  play: string | null; zip: string | null; covers: string[]; screenshots: string[]; videos: { name: string; url: string }[]; submit: string | null;
}

export async function gamesOverview(dir: string): Promise<GameInfo[]> {
  // Preview videos are not kept in git: games.json names them on the Brain's video storage.
  const list = JSON.parse(await readFile(path.join(dir, "games.json"), "utf8")) as Partial<GameInfo>[];
  const out: GameInfo[] = [];
  for (const g of list) {
    if (!g.slug || !/^[a-z0-9-]+$/.test(g.slug)) continue;
    const root = path.join(dir, g.slug);
    const url = (rel: string) => `/games/${g.slug}/${rel}`;
    const store = existsSync(path.join(root, "store")) ? (await readdir(path.join(root, "store"))).sort() : [];
    out.push({
      slug: g.slug, name: g.name ?? g.slug, kind: g.kind ?? "", status: g.status ?? "building", added: g.added ?? "",
      crazygamesId: g.crazygamesId ?? null, note: g.note ?? null,
      play: existsSync(path.join(root, "build/index.html")) ? url("build/index.html") : null,
      // the upload zip sits next to the game (older kits) or in its store/ folder (Plank to Paradise 3D)
      zip: existsSync(path.join(root, `${g.slug}.zip`)) ? url(`${g.slug}.zip`) : store.includes(`${g.slug}.zip`) ? url(`store/${g.slug}.zip`) : null,
      covers: store.filter((f) => f.startsWith("cover_") && f.endsWith(".png")).map((f) => url(`store/${f}`)),
      // In-game screenshots (e.g. a test version Jarne should look at before it has covers).
      screenshots: store.filter((f) => f.startsWith("screenshot_") && f.endsWith(".png")).map((f) => url(`store/${f}`)),
      videos: g.videos?.length ? g.videos : store.filter((f) => f.endsWith(".mp4")).map((f) => ({ name: f.replace(/\.mp4$/, "").replace(/_/g, " "), url: url(`store/${f}`) })),
      submit: store.includes("SUBMIT.md") ? await readFile(path.join(root, "store/SUBMIT.md"), "utf8") : null,
    });
  }
  return out;
}

// ------------------------------------------------------------------ Jarne's to-do (also on "Mijn to-do")
export const BUSINESS_ID = "games";
export interface TodoItem { id: string; title: string; detail?: string; section?: string; doc?: string; link?: string; priority?: "dringend" | "deze-week" | "later"; impact?: number }

/** Games that are ready but not submitted (games.json status "ready"): one step, gone once each is submitted or dropped. */
export function gamesTodo(games: Pick<GameInfo, "name" | "status" | "added">[]): TodoItem[] {
  const ready = games.filter((g) => g.status === "ready");
  if (!ready.length) return [];
  const since = ready.map((g) => g.added).sort()[0];
  return [{
    id: "games-submit-ready",
    title: `${ready.map((g) => g.name).join(", ")} indienen op CrazyGames, of zeg dat ze weg mogen (${ready.length * 5} min)`,
    detail: `Klaar om in te dienen sinds ${since}. Per spel: op de pagina Games de zip en de covers downloaden, dan op CrazyGames 'Submit game'. ` +
      "Wil je ze niet meer, zeg het tegen Claude: dan gaan ze uit de lijst. Verdwijnt vanzelf zodra geen spel meer op 'klaar' staat.",
    link: "https://developer.crazygames.com/",
    section: "games",
    priority: "deze-week",
    impact: 0,
  }];
}

export async function jarneTodo(dir = path.resolve("productions/games")): Promise<TodoItem[]> {
  return gamesTodo(await gamesOverview(dir));
}
