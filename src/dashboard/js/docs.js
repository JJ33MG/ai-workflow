// The Werklijst page (10 Dec): Claude's backlog and the RoamGem launch kit, as plain readable text.
import { api, empty, fill, h, openSection } from "./core.js";

let current = "werklijst", direct = false; // direct: opened from another page, so the document comes first

/** **bold**, *soft*, `code` and [links](https://…) inside a line; everything else stays plain text. */
export function inline(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|(?<![\w*])\*[^*\s][^*]*\*(?![\w*]))/).filter(Boolean).map((t) => {
    const link = t.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (link) return h("a", { href: link[2], target: "_blank", rel: "noopener" }, link[1]);
    if (/^\*\*[^*]+\*\*$/.test(t)) return h("strong", {}, t.slice(2, -2));
    if (/^`[^`]+`$/.test(t)) return h("code", {}, t.slice(1, -1));
    if (/^\*[^*]+\*$/.test(t)) return h("em", {}, t.slice(1, -1));
    return t;
  });
}

const cells = (line) => line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

/** The text as blocks: headings, ticked and open items, tables, lines. */
export function blocks(text) {
  const lines = text.split("\n"), out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*\|/.test(line) && /^\s*\|[\s:|-]+\|?\s*$/.test(lines[i + 1] ?? "")) {
      const rows = [];
      let j = i + 2;
      for (; /^\s*\|/.test(lines[j] ?? ""); j++) rows.push(cells(lines[j]));
      out.push({ kind: "table", head: cells(line), rows });
      i = j - 1;
    } else if (/^#{1,4} /.test(line)) out.push({ kind: "head", text: line.replace(/^#+ /, "") });
    else if (/^- \[x\] /i.test(line)) out.push({ kind: "done", text: line.slice(6) });
    else if (/^- \[ \] /.test(line)) out.push({ kind: "open", text: line.slice(6) });
    else if (!line.trim()) out.push({ kind: "gap" });
    else out.push({ kind: "line", text: line.replace(/^(\s*)- /, "$1• ") });
  }
  return out;
}

const render = (text) => blocks(text).map((b) =>
  b.kind === "table" ? h("div", { class: "table-wrap" }, h("table", { class: "doc-table" },
    h("thead", {}, h("tr", {}, b.head.map((c) => h("th", {}, inline(c))))),
    h("tbody", {}, b.rows.map((r) => h("tr", {}, r.map((c) => h("td", {}, inline(c)))))))) :
  b.kind === "head" ? h("h3", { class: "flush" }, inline(b.text)) :
  b.kind === "done" ? h("p", { class: "flush doc-done" }, "✅ ", inline(b.text)) :
  b.kind === "open" ? h("p", { class: "flush" }, "⬜ ", inline(b.text)) :
  b.kind === "gap" ? h("div", { class: "doc-gap" }) : h("p", { class: "flush doc-line" }, inline(b.text)));

export async function renderDocs() {
  const root = document.getElementById("docs-body");
  if (!root) return;
  try {
    const [list, doc] = await Promise.all([api("/api/docs"), api(`/api/docs/${current}`)]);
    fill(root,
      h("details", { class: "doc-list", open: !direct }, h("summary", {}, direct ? "Andere documenten" : "Documenten"), h("div", { class: "actions" }, list.map((d) => h("button", { class: `btn btn-sm${d.id === current ? " btn-primary" : ""}`, onclick: () => { current = d.id; direct = true; renderDocs(); } }, d.title)))),
      h("div", { class: "panel doc-text" }, render(doc.text)));
  } catch (err) {
    fill(root, empty(`Laden mislukt: ${err.message}`));
  }
}

/** Opens the Werklijst page on one document (e.g. a business's steps for Jarne, from "Mijn to-do"). */
export function openDoc(id) {
  current = id;
  direct = true;
  openSection("docs");
  renderDocs();
}
