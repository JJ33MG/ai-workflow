// The Werklijst page (10 Dec): Claude's backlog and the RoamGem launch kit, as plain readable text.
import { api, empty, fill, h, openSection } from "./core.js";

let current = "werklijst";

function render(text) {
  // Light formatting: headings, ticked and open items; everything as text nodes.
  return text.split("\n").map((line) => {
    if (/^#{1,3} /.test(line)) return h("h3", { class: "flush" }, line.replace(/^#+ /, ""));
    if (/^- \[x\] /i.test(line)) return h("p", { class: "flush doc-done" }, "✅ " + line.replace(/^- \[x\] /i, ""));
    if (/^- \[ \] /.test(line)) return h("p", { class: "flush" }, "⬜ " + line.replace(/^- \[ \] /, ""));
    if (!line.trim()) return h("div", { class: "doc-gap" });
    return h("p", { class: "flush doc-line" }, line);
  });
}

export async function renderDocs() {
  const root = document.getElementById("docs-body");
  if (!root) return;
  try {
    const [list, doc] = await Promise.all([api("/api/docs"), api(`/api/docs/${current}`)]);
    fill(root,
      h("div", { class: "actions" }, list.map((d) => h("button", { class: `btn btn-sm${d.id === current ? " btn-primary" : ""}`, onclick: () => { current = d.id; renderDocs(); } }, d.title))),
      h("div", { class: "panel doc-text" }, render(doc.text)));
  } catch (err) {
    fill(root, empty(`Laden mislukt: ${err.message}`));
  }
}

/** Opens the Werklijst page on one document (e.g. a business's steps for Jarne, from "Mijn to-do"). */
export function openDoc(id) {
  current = id;
  openSection("docs");
  renderDocs();
}
