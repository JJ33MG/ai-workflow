// Handbook: how the whole company works, every part explained in plain Dutch.
import { current } from "./archive.js";
import { fill, h } from "./core.js";
import { NODE_STATE, STATE_HELP } from "./brainmap.js";

const TERMS = [
  ["Agent", "Een AI-medewerker met één taak, bijvoorbeeld RoamGem opvolgen of mails voor Crash Explainer klaarzetten. Hij denkt via Claude en werkt via taken."],
  ["Taak", "Eén klus voor een agent, zoals \"zoek nieuwe kantoren\". Taken staan in een wachtrij en worden opnieuw geprobeerd als ze mislukken."],
  ["Dry run", "Oefenstand: alles werkt, maar er gaat niets naar buiten en er wordt niets uitgegeven."],
  ["Goedkeuring", "Alles wat geld kost boven de limiet, of risico heeft, wacht op jouw ja of nee."],
  ["Gedeeld geheugen", "Wat de agents geleerd hebben: wat werkt, welke fouten opgelost zijn, jouw beslissingen. Elke agent leest het voor hij begint."],
  ["Claude-budget", "Het maximum dat de agents per dag aan Claude mogen uitgeven. Daarboven stoppen ze tot middernacht."],
  ["Archief", "Bedrijven die je stopte of parkeerde. Ze staan nergens meer in de weg; hun cijfers blijven te lezen onder Alle bedrijven → Archief."],
  ["Railway", "De dienst waar het systeem online staat, zodat het 24/7 draait."],
];

const FLOW = [
  ["Gevonden worden", "Video's, reclame, zoekmachines en mails brengen iemand naar een van je sites of kanalen."],
  ["De eerste stap", "Een bezoeker plant een trip, vraagt een voorbeeld of beantwoordt een mail."],
  ["Betalen", "Stripe int het geld; jij krijgt meteen een bericht en ziet de klant bij Klanten."],
  ["Leveren", "De klant krijgt de bevestiging en daarna de film, de trip of het bestand op zijn eigen adres."],
  ["Meten", "Het blok 'Dichter bij de eerste euro?' toont per bedrijf bij welke stap bezoekers afhaken."],
  ["Leren", "Wat werkt gaat naar het gedeelde geheugen, zodat elke agent er de volgende keer op verder bouwt."],
];

export function renderHandbook(d) {
  if (!d?.brain) return;
  const { nodes } = current(d).brain;
  const byKind = (kinds) => nodes.filter((n) => kinds.includes(n.kind));
  const article = (n) =>
    h(
      "article",
      { class: "hb-item", id: `hb-${n.id.replace(/[^a-z0-9-]/gi, "-")}` },
      h("h3", {}, n.label, h("span", { class: `hb-state tone-${(NODE_STATE[n.status.state] ?? NODE_STATE.off).tone}` }, `${(NODE_STATE[n.status.state] ?? NODE_STATE.off).icon} ${n.status.label}`)),
      h("p", {}, n.explain.what),
      h("ol", {}, n.explain.how.map((x) => h("li", {}, x))),
      n.explain.you && h("p", { class: "you-line" }, h("strong", {}, "Jouw deel: "), n.explain.you),
      h("p", { class: "muted" }, `Waar: ${n.explain.where}`),
    );

  fill(
    "handbook",
    h(
      "div",
      { class: "panel hb-intro" },
      h("h1", { class: "flush" }, "Hoe je bedrijf werkt"),
      h(
        "p",
        {},
        "Je bedrijf is een team van AI-agents. Elke agent runt één bedrijf of houdt het systeem draaiende. Ze delen één geheugen en één takenlijst: het brein. Jij bent de eigenaar: je geeft richting, keurt uitgaven goed en praat met de agents. De CEO Agent houdt je elke ochtend op de hoogte.",
      ),
      h("h2", {}, "Van idee tot geld"),
      h("ol", { class: "flow" }, FLOW.map(([t, x]) => h("li", {}, h("strong", {}, t), h("span", {}, x)))),
    ),
    h("div", { class: "panel" }, h("h2", {}, "Jij en het brein"), byKind(["you", "brain"]).map(article)),
    h("div", { class: "panel" }, h("h2", {}, "De agents"), byKind(["agent"]).map(article)),
    h("div", { class: "panel" }, h("h2", {}, "De bedrijven"), byKind(["business"]).map(article)),
    h("div", { class: "panel" }, h("h2", {}, "De koppelingen"), byKind(["service"]).map(article)),
    h(
      "div",
      { class: "panel" },
      h("h2", {}, "Wat betekent elke status"),
      h("dl", { class: "legend-list" }, Object.entries(NODE_STATE).flatMap(([k, m]) => [h("dt", { class: `tone-${m.tone}` }, h("span", { class: "chip-icon" }, m.icon), m.label), h("dd", {}, STATE_HELP[k])])),
    ),
    h("div", { class: "panel" }, h("h2", {}, "Woordenlijst"), h("dl", { class: "terms" }, TERMS.flatMap(([t, x]) => [h("dt", {}, t), h("dd", {}, x)]))),
  );
}
