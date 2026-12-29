// The rule list (docs/brein/regels.json) against CLAUDE.md and the notes.
//   npm run brein                          what is missing or new
//   npm run brein -- --bijwerken "reden"   add new rules; the reason is needed when a rule changed or went away
//   npm run brein -- --van <git ref>       rules of that commit (CLAUDE.md and notes) that are in neither place now
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { type RuleList, RULES_FILE, checkRules, readNotes, ruleHash, ruleLines, updateRules } from "../lib/breinNotes.js";

const args = process.argv.slice(2);
const after = (flag: string) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
const files = readNotes().map((n) => n.text);
const known: RuleList = existsSync(RULES_FILE) ? JSON.parse(readFileSync(RULES_FILE, "utf8")) : { regels: {}, vervallen: [] };
const show = (title: string, rows: { regel: string }[]) => { if (rows.length) console.log(`${title}:\n${rows.map((r) => `- ${r.regel}`).join("\n")}`); };

const ref = after("--van");
if (ref) {
  const git = (...a: string[]) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1e8 });
  const names = git("ls-tree", "-r", "--name-only", ref, "--", "CLAUDE.md", "docs/brein").split("\n").filter((f) => f.endsWith(".md"));
  const here = new Set(files.flatMap(ruleLines).map(ruleHash));
  const gone = new Set(known.vervallen.map((v) => v.hash));
  const lost = names.flatMap((f) => ruleLines(git("show", `${ref}:${f}`))).filter((r) => !here.has(ruleHash(r)) && !gone.has(ruleHash(r)));
  // In full: these are the lines to move by hand.
  console.log(lost.length ? lost.map((r) => `- ${r}`).join("\n") : `Alle regels van ${ref} staan er.`);
  process.exitCode = lost.length ? 1 : 0;
} else if (args.includes("--bijwerken")) {
  const next = updateRules(known, files, { day: new Date().toISOString().slice(0, 10), reason: after("--bijwerken") });
  writeFileSync(RULES_FILE, `${JSON.stringify(next, null, 1)}\n`);
  console.log(`${Object.keys(next.regels).length} regels bekend, ${next.vervallen.length} vervallen.`);
} else {
  const r = checkRules(known, files);
  show("Weg zonder reden", r.missing);
  show("Nieuw, nog niet in de lijst", r.unknown);
  if (!r.missing.length && !r.unknown.length) console.log("Alle regels staan er.");
  process.exitCode = r.missing.length || r.unknown.length ? 1 : 0;
}
