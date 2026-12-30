// Removing one uploaded video (25 Dec): files from POST /api/videos/upload stay public under /files/videos/ forever,
// also a first version that showed a private address. One file at a time, by its exact name, and never one that
// something still uses: a setting (video library, approved posts, PlotFlight orders, ads), a request, a task, any
// other row of the database, or a page of a site we serve.
import { lstat, readdir, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { db } from "../db.js";
import { agentLogger } from "./logger.js";
import { videosDir } from "./videoPosts.js";

/** What saveVideo hands out: 16 hex characters and .mp4. Nothing else is ever deleted, so no path can get in. */
export const isUploadName = (name: unknown): name is string => typeof name === "string" && name.length === 20 && /^[0-9a-f]{16}\.mp4$/.test(name);

/** Films ready for plotflight.com but not on a page yet (`live: false` in productions/plotflight_site/build/config.mjs, which
 *  is not in the Docker image). Named here, in src, they count as used. Remove a line once its example is live or dropped. */
export const PREPARED_FILMS = [
  "7df0f1f7dd26069f.mp4", "2a6fc8741f7c6748.mp4", // beemster
  "b1e0ad16181150d0.mp4", "4c833dcb06526a19.mp4", // zwalm
  "fcffafcb8d1f2da1.mp4", "e4e03be932f99586.mp4", // tieltwinge
  "078c33b5b086696c.mp4", "5b367cb0a82a9a5f.mp4", // watauga, off the site since 30 Dec
];

/** The sites and pages the Brain serves (all in the Docker image). */
const SITES = ["productions/plotflight_site/site", "productions/crash-explainer/site-v2", "productions/games", "src"].map((d) => path.resolve(d));
const TEXT = /\.(html?|m?js|ts|css|json|xml|txt|svg|webmanifest)$/i;

/** The pages and data files of our sites that name this file. */
export async function filesNaming(name: string, dirs: string[] = SITES): Promise<string[]> {
  const out: string[] = [];
  for (const dir of dirs) {
    const entries = await readdir(dir, { recursive: true, withFileTypes: true }).catch((err: NodeJS.ErrnoException) => {
      if (err.code === "ENOENT") return [];
      throw err;
    });
    for (const e of entries) {
      if (!e.isFile() || !TEXT.test(e.name)) continue;
      const file = path.join(e.parentPath, e.name);
      if ((await readFile(file, "utf8")).includes(name)) out.push(file);
    }
  }
  return out;
}

/** Tables that only tell what happened or was said: a name there uses nothing. */
const HISTORY = new Set(["_prisma_migrations", "Log", "Cost", "ChatMessage", "CeoMessage", "CouncilMessage"]);
/** Rows that will never use their file any more. */
const OVER: Record<string, string> = { Task: `"status" <> 'dismissed'`, Approval: `"status" NOT IN ('rejected', 'failed')` };

/** Every row that names this file, over all tables, so a new table or setting is covered without an edit here. */
export async function databaseNaming(name: string): Promise<string[]> {
  if (!isUploadName(name)) throw new Error("Ongeldige bestandsnaam.");
  const columns = await db.$queryRaw<{ table: string; column: string }[]>`
    SELECT c.table_name AS "table", c.column_name AS "column" FROM information_schema.columns c
    JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name AND t.table_type = 'BASE TABLE'
    WHERE c.table_schema = current_schema() AND (c.data_type IN ('text', 'character varying', 'json', 'jsonb') OR c.udt_name = '_text')
    ORDER BY c.table_name, c.ordinal_position`;
  if (!columns.length) throw new Error("De database gaf geen tabellen; er is niets nagekeken.");
  const tables = new Map<string, string[]>();
  for (const { table, column } of columns) if (!HISTORY.has(table)) tables.set(table, [...(tables.get(table) ?? []), column]);
  const q = (id: string) => `"${id.replace(/"/g, '""')}"`;
  const out: string[] = [];
  for (const [table, cols] of tables) {
    const id = table === "Setting" ? "key" : cols.includes("id") ? "id" : null;
    const hit = cols.map((c) => `${q(c)}::text LIKE $1`).join(" OR ");
    const rows = await db.$queryRawUnsafe<{ id: string }[]>(
      `SELECT ${id ? `${q(id)}::text` : "''"} AS id FROM ${q(table)} WHERE (${hit})${OVER[table] ? ` AND ${OVER[table]}` : ""} LIMIT 5`, `%${name}%`);
    out.push(...rows.map((r) => (table === "Setting" ? `instelling ${r.id}` : `${table} ${r.id}`.trim())));
  }
  return out;
}

const references = async (name: string) => [
  ...(await databaseNaming(name)),
  ...(await filesNaming(name)).map((f) => `bestand ${path.relative(process.cwd(), f)}`),
];

export interface DeleteDeps { dir?: string; references?: (name: string) => Promise<string[]>; log?: (message: string, data: unknown) => Promise<void> }

export async function deleteUploadedVideo(name: unknown, o: DeleteDeps = {}): Promise<{ status: number; body: Record<string, unknown> }> {
  if (!isUploadName(name)) return { status: 400, body: { error: "Geef de exacte bestandsnaam: 16 tekens (0-9, a-f) en .mp4." } };
  const file = path.join(o.dir ?? videosDir(), name);
  // lstat: a link or a folder with this name is not an upload.
  const info = await lstat(file).catch((err: NodeJS.ErrnoException) => { if (err.code === "ENOENT") return null; throw err; });
  if (!info?.isFile()) return { status: 404, body: { error: `${name} staat niet in de opslag.` } };
  const usedBy = await (o.references ?? references)(name);
  if (usedBy.length) return { status: 409, body: { error: `${name} wordt nog gebruikt en blijft staan.`, usedBy } };
  await unlink(file);
  const data = { name, bytes: info.size, uploadedAt: info.mtime.toISOString() };
  await (o.log ?? ((m, d) => agentLogger("marketing").info(m, d)))(`Geüploade video verwijderd: ${name} (${info.size} bytes, geüpload ${data.uploadedAt})`, data);
  return { status: 200, body: { deleted: name, bytes: info.size, uploadedAt: data.uploadedAt } };
}
