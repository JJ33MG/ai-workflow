import { $, LEVEL, ago, empty, fill, h, stamp, table } from "./core.js";
import { splitKnowledge } from "./todayModel.js";

const KIND_LABEL = {
  niche: "Niche",
  product: "Product",
  hook: "Haakje",
  fix: "Oplossing",
  lesson: "Les",
  opportunity: "Kans",
  note: "Notitie",
};

export function renderActivity(d) {
  const agentSel = $("filter-agent");
  if (agentSel.options.length === 0) {
    agentSel.append(h("option", { value: "" }, "Alle agents"), ...d.agents.map((a) => h("option", { value: a.id }, a.name)));
  }
  const agent = agentSel.value;
  const level = $("filter-level").value;
  const rows = d.activity.filter((l) => (!agent || l.agentId === agent) && (!level || l.level === level));
  fill(
    "activity",
    rows.length === 0
      ? empty("Nog niets gelogd.")
      : table(
          ["Wanneer", "Agent", "Soort", "Bericht"],
          rows.map((l) =>
            h(
              "tr",
              {},
              h("td", { class: "nowrap", title: stamp(l.createdAt) }, ago(l.createdAt)),
              h("td", { class: "nowrap" }, l.agentName),
              h("td", { class: "nowrap" }, h("span", { class: `level level-${l.level}` }, LEVEL[l.level] ?? l.level)),
              h("td", {}, l.message),
            ),
          ),
        ),
  );
}

export function renderBrain(d) {
  const kindSel = $("brain-kind");
  if (kindSel.options.length === 0) {
    kindSel.append(h("option", { value: "" }, "Alles"), ...Object.entries(KIND_LABEL).map(([k, v]) => h("option", { value: k }, v)));
  }
  const kind = kindSel.value;
  const q = $("brain-search").value.trim().toLowerCase();
  const match = (k) => (!kind || k.kind === kind) && (!q || `${k.title} ${k.body} ${k.tags.join(" ")}`.toLowerCase().includes(q));
  // Jarne, 16 Dec: notes of a stopped or parked business (the Etsy shop) are folded away, like Overzicht does.
  const split = splitKnowledge(d);
  const items = split.active.filter(match);
  const off = split.inactive.filter(match);
  const note = (k) =>
    h(
      "article",
      { class: "note" },
      h("div", { class: "note-head" }, h("span", { class: "chip" }, KIND_LABEL[k.kind] ?? k.kind), h("span", { class: "muted" }, `${k.agentName} · ${ago(k.updatedAt)}`)),
      h("h3", {}, k.title),
      h("p", {}, k.body),
    );
  const names = [...new Set(off.map((k) => d.businesses.find((b) => b.id === k.businessId)?.name ?? k.businessId))];
  fill(
    "brain",
    d.knowledge.length === 0
      ? empty("Het gedeelde brein is nog leeg. Agents bewaren hier wat verkoopt, wat werkt en wat ze oplosten; je kunt een agent in Chat ook vragen iets te onthouden.")
      : items.length === 0 && off.length === 0
        ? empty("Niets gevonden.")
        : [
            items.length ? h("div", { class: "brain-grid" }, items.map(note)) : empty("Niets gevonden bij de lopende bedrijven."),
            off.length > 0 &&
              h("details", { class: "panel" }, h("summary", {}, `Gestopt / geparkeerd · ${off.length} notitie${off.length === 1 ? "" : "s"} van ${names.join(", ")}`), h("div", { class: "brain-grid" }, off.map(note))),
          ],
  );
}
