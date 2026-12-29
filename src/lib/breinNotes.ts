// The rules as short linked notes (Jarne, 29 Dec: "gewoon het agency brain aanpassen aan sommige regels van Obsidian"):
// CLAUDE.md holds what counts for every task, docs/brein/<note>.md the rules per business or subject. Plain Markdown with
// small front matter (title, business, tags, updated, vervangen) and [[links]], so Obsidian could open the folder too.
// This file reads and parses them, and proves that no rule disappears: every rule ever seen stands as a hash in
// docs/brein/regels.json, and one that is gone needs a line in its `vervallen` list with a date and a reason.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { type JarneDoc, parseClaudeRules } from "./selfImprove.js";

export const NOTES_DIR = "docs/brein";
export const RULES_FILE = `${NOTES_DIR}/regels.json`;
export const CORE = "CLAUDE.md";

export interface BreinNote {
  /** File name without .md; "CLAUDE.md" for the rules that count everywhere. */
  slug: string;
  title: string;
  /** Business ids of src/businesses.ts; empty = company-wide. */
  business: string[];
  tags: string[];
  updated: string | null;
  /** Names of rules a newer rule replaces in so many words: "old name" -> "new name". */
  replaced: Map<string, string>;
  links: string[];
  text: string;
}

const list = (v: string | undefined) => (v ?? "").replace(/^\[|\]$/g, "").split(",").map((x) => unquote(x)).filter(Boolean);
const unquote = (v: string) => v.trim().replace(/^"(.*)"$/, "$1");

/** One note file: front matter, [[links]] and the text under it. Without front matter the title is the first heading. */
export function parseNote(slug: string, md: string): BreinNote {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(md);
  const text = m ? md.slice(m[0].length) : md;
  const fields = new Map<string, string>();
  const replaced = new Map<string, string>();
  for (const line of (m?.[1] ?? "").split("\n")) {
    const f = /^([a-z]+):\s*(.*)$/.exec(line);
    if (f) { fields.set(f[1], f[2]); continue; }
    const r = /^\s+-\s+(.+)$/.exec(line);
    // Split on "=>" (a rule's own name may hold "=").
    const [from, to] = r ? unquote(r[1]).split(" => ") : [];
    if (from && to) replaced.set(from.trim(), to.trim());
  }
  return {
    slug, text, replaced,
    title: unquote(fields.get("title") ?? "") || (/^# (.+)$/m.exec(text)?.[1] ?? slug),
    business: list(fields.get("business")), tags: list(fields.get("tags")), updated: fields.get("updated") || null,
    links: [...new Set([...text.matchAll(/\[\[([a-z0-9-]+)\]\]/g)].map((x) => x[1]))],
  };
}

/** The rule lines of a file: its bullets, without the index of notes in CLAUDE.md ("## Notes"). */
export function ruleLines(md: string): string[] {
  const out: string[] = [];
  let index = false;
  for (const line of md.split("\n")) {
    if (/^## /.test(line)) index = /^## Notes\b/.test(line);
    if (!index && line.startsWith("- ")) out.push(line.slice(2).trim());
  }
  return out;
}

export const normalRule = (s: string) => s.replace(/^- /, "").replace(/\s+/g, " ").trim();
export const ruleHash = (s: string) => createHash("sha256").update(normalRule(s)).digest("hex").slice(0, 16);

/** CLAUDE.md first, then every note, by name. A missing folder gives only CLAUDE.md. */
export function readNotes(root = path.resolve(".")): BreinNote[] {
  const read = (f: string) => { try { return readFileSync(path.join(root, f), "utf8"); } catch { return ""; } };
  let files: string[] = [];
  try { files = readdirSync(path.join(root, NOTES_DIR)).filter((f) => f.endsWith(".md")).sort(); } catch { /* no notes */ }
  return [{ ...parseNote(CORE, read(CORE)), title: "Regels voor alles" }, ...files.map((f) => parseNote(f.slice(0, -3), read(`${NOTES_DIR}/${f}`)))];
}

/** His dated rules of CLAUDE.md and every note, each passage with the note it stands in. */
export function ruleDocs(now: Date, notes: BreinNote[] = readNotes()): JarneDoc[] {
  return notes.flatMap((n) => parseClaudeRules(n.text, now).map((d) => ({
    ...d, note: n.slug, ...([...n.replaced.keys()].some((name) => d.quote.startsWith(name)) ? { replaced: true } : {}),
  })));
}

// ---------- no rule is lost ----------

/** `regels`: hash -> first words of the rule. `vervallen`: rules that are gone on purpose. */
export interface RuleList {
  regels: Record<string, string>;
  vervallen: { hash: string; regel: string; datum: string; reden: string }[];
}

export interface RuleCheck { missing: { hash: string; regel: string }[]; unknown: { hash: string; regel: string }[] }

const head = (s: string) => normalRule(s).slice(0, 110);

/** missing = known but in no file and not retired; unknown = in a file but not in the list yet. */
export function checkRules(known: RuleList, files: string[]): RuleCheck {
  const now = new Map(files.flatMap(ruleLines).map((r) => [ruleHash(r), head(r)]));
  const gone = new Set(known.vervallen.map((v) => v.hash));
  return {
    missing: Object.entries(known.regels).filter(([hash]) => !now.has(hash) && !gone.has(hash)).map(([hash, regel]) => ({ hash, regel })),
    unknown: [...now].filter(([hash]) => !(hash in known.regels)).map(([hash, regel]) => ({ hash, regel })),
  };
}

/** Adds the new rules; a rule that is gone is only accepted with a reason. */
export function updateRules(known: RuleList, files: string[], o: { day: string; reason?: string }): RuleList {
  const { missing, unknown } = checkRules(known, files);
  if (missing.length && !o.reason?.trim()) throw new Error(`Deze regels zijn weg zonder reden:\n${missing.map((m) => `- ${m.regel}`).join("\n")}`);
  return {
    regels: { ...known.regels, ...Object.fromEntries(unknown.map((u) => [u.hash, u.regel])) },
    vervallen: [...known.vervallen, ...missing.map((m) => ({ ...m, datum: o.day, reden: o.reason!.trim() }))],
  };
}
