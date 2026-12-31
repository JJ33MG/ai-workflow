// The brain map: the company as a pixel island (island.js), fed by live data (islandModel.js).
// Click a building for what it is, its numbers and what Jarne needs to do; the list below covers
// every agent and connection with the same explanation panel.
import { current } from "./archive.js";
import { act, empty, eur, fill, h, openSection, planNote, shortDay, state } from "./core.js";
import { buildIsland } from "./island.js";
import { islandModel } from "./islandModel.js";
import { openChat } from "./chat.js";
import { openBusiness } from "./businesses.js";

export const NODE_STATE = {
  live: { label: "Live", icon: "✓", tone: "good" },
  test: { label: "Test (dry run)", icon: "≈", tone: "test" },
  manual: { label: "Handmatig", icon: "✎", tone: "manual" },
  warn: { label: "Let op", icon: "!", tone: "warn" },
  error: { label: "Probleem", icon: "✕", tone: "error" },
  off: { label: "Niet ingesteld", icon: "–", tone: "off" },
  planned: { label: "Gepland", icon: "…", tone: "off" },
  parked: { label: "Geparkeerd", icon: "‖", tone: "off" },
};

export const STATE_HELP = {
  live: "Werkt echt, met echte klanten of echte gegevens.",
  test: "Werkt, maar in dry run: er gaat nog niets naar buiten en er wordt niets uitgegeven.",
  manual: "In gebruik, maar jij doet dit deel met de hand; het systeem is er nog niet mee verbonden.",
  warn: "Werkt, maar iets vraagt aandacht.",
  error: "Kapot. Klik erop voor de oorzaak en de oplossing.",
  off: "Nog niet ingesteld of gekoppeld.",
  planned: "Komt in een latere fase.",
  parked: "Bewust stilgezet.",
};

let selected = "hall"; // a building key, or a node id picked from the list below the map
let raf = 0;
let island = null;
let isleScroll = null; // sideways scroll of the island on a phone

// What each building on the island stands for, and where its buttons go.
const BUILDING = {
  hall: { name: "Het stadhuis", kind: "Het brein", node: "brain", go: [["Bekijk agents", () => openSection("agents")]] },
  jij: { name: "Jij", kind: "Eigenaar", node: "you", go: [["Naar mijn to-do", () => openSection("todo")], ["Beslissingen", () => openSection("overview")]] },
  roamgem: { name: "RoamGem", kind: "Bedrijf", node: "biz:roadgem", biz: "roadgem", todo: "roamgem", go: [["Lanceerplan", () => openSection("routify")]] },
  etsy: { name: "Etsy-winkel", kind: "Bedrijf", node: "biz:etsy-pod", biz: "etsy-pod", todo: "etsy" },
  ebay: { name: "eBay", kind: "Bedrijf", biz: "ebay", todo: "ebay" },
  copy: { name: "Copy-trade", kind: "Bedrijf", biz: "copy-trade", todo: "copytrade", go: [["Trades en rapporten", () => openSection("copytrade")]],
    explain: { what: "Volgt de beste traders van FOMO en koopt en verkoopt mee: eerst op papier, daarna met een klein bedrag.", how: ["Elke aankoop en verkoop van de toptraders komt binnen en wordt geprijsd.", "Vijf strategieën lopen naast elkaar; om 20:00 komt het rapport op Telegram.", "Live alleen na jouw akkoord, met harde limieten en de noodknop /stoptrading."] } },
  sticks: { name: "The Sticks", kind: "Bedrijf", node: "biz:cartoon-content", biz: "cartoon-content", todo: "sticks", go: [["Video's", () => openSection("videos")]] },
  blackbox: { name: "The Black Box Files", tag: "Black Box", kind: "Bedrijf", node: "biz:black-box-files", biz: "black-box-files", todo: "black-box-files", go: [["Video's", () => openSection("videos")]] },
  whatif: { name: "What If", kind: "Bedrijf", node: "biz:whatif", biz: "whatif", todo: "whatif", go: [["Video's", () => openSection("videos")]] },
  clips: { name: "Clipping", kind: "Bedrijf", node: "biz:clipping", biz: "clipping", todo: "clipping", go: [["Clips indienen", () => openSection("clips")]],
    explain: { what: "Korte clips uit betaalde campagnes op Content Rewards, op eigen kanalen (YouTube clipzss en Instagram). Betaald per 1.000 weergaven.", how: ["Elke nacht maakt de clipping-agent nieuwe clips, elk een ander moment met eigen tekst, binnen de regels van de campagne.", "De clips staan privé klaar; jij zet ze openbaar en dient ze binnen 30 minuten in op Clips indienen.", "Aparte accounts: nooit RoamGem of de andere YouTube-kanalen."] } },
  games: { name: "Browsergames", tag: "Games", kind: "Bedrijf", node: "biz:games", biz: "games", todo: "games", go: [["Naar Games", () => openSection("games")]],
    explain: { what: "Eigen kleine browsergames, met Claude gebouwd en gepubliceerd op CrazyGames.", how: ["CrazyGames test een nieuw spel eerst bij een klein publiek (Basic Launch).", "Goede cijfers geven Full Launch en een deel van de advertentie-inkomsten.", "Daarna om de week één nieuw spel, gekozen op de cijfers van het vorige."] } },
  books: { name: "Kleurboeken", kind: "Bedrijf", node: "biz:kdp-coloring", biz: "kdp-coloring", todo: "kdp-coloring" },
  bank: { name: "Beleggingsradar", tag: "Beleggen", kind: "Eigen beleggingen", node: "biz:beleggen", biz: "beleggen", todo: "beleggen", go: [["Naar Beleggen", () => openSection("invest")]] },
  depot: { name: "Dropshipping", kind: "Bedrijf", node: "biz:dropshipping", biz: "dropshipping", todo: "dropshipping" },
};
/** A building's description: the hand-written one above, or one made from the model for a building added later. */
function buildingDef(model, k) {
  if (BUILDING[k]) return BUILDING[k];
  const e = model.extra?.find((x) => x.key === k);
  if (!e) return { name: k, kind: "" };
  if (e.agentId) return { name: e.name, tag: e.tag, kind: e.kind, agent: e.agentId, go: [["Naar Ideeën", () => openSection("ideas")], ["Chat", () => openChat(e.agentId)]] };
  return { name: e.name, tag: e.tag, kind: e.kind, node: `biz:${e.bizId}`, biz: e.bizId, todo: e.bizId };
}
const LIGHT_LABEL = { warm: "Licht aan: live", blue: "Blauw: test", amber: "Oranje: wacht", red: "Rood: probleem", off: "Donker: nog niet gestart of gestopt" };

function select(id) {
  selected = id;
  renderBrainMap(state.data);
  document.getElementById("map-panel")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function islandView(d, model) {
  island = buildIsland(model);
  const world = h("div", { class: "world" }, island.canvas);
  island.canvas.setAttribute("role", "img");
  island.canvas.setAttribute("aria-label", "Het eiland: het stadhuis in het midden, elk bedrijf als gebouw met paden naar het stadhuis.");
  for (const [k, [x, y]] of Object.entries(island.anchors)) {
    const b = model.buildings[k];
    if (!b) continue;
    const def = buildingDef(model, k);
    world.append(
      h(
        "button",
        {
          class: `isle-tag light-${b.light} ${island.above.has(k) ? "up" : ""} ${b.closed ? "closed" : ""}`,
          style: `left:${(x / island.W) * 100}%;top:${(y / island.H) * 100}%`,
          "aria-pressed": String(selected === k),
          title: `${def.name}: ${b.label}`,
          onclick: () => select(k),
        },
        h("i", { "aria-hidden": "true" }),
        k === "hall" ? "Stadhuis" : (def.tag ?? def.name),
        b.closed && h("em", {}, b.closed),
      ),
    );
  }
  startLoop();
  // On a phone the island keeps a readable size and scrolls sideways; remember where Jarne scrolled to.
  const scroller = h("div", { class: "world-scroll", onscroll: (e) => (isleScroll = e.currentTarget.scrollLeft) }, world);
  requestAnimationFrame(() => { scroller.scrollLeft = isleScroll ?? (scroller.scrollWidth - scroller.clientWidth) / 2; });
  return scroller;
}

function startLoop() {
  cancelAnimationFrame(raf);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tick = (t) => {
    if (!island?.canvas.isConnected) return;
    if (island.canvas.offsetParent !== null) island.frame(t);
    if (!still) raf = requestAnimationFrame(tick);
  };
  if (still) island.frame(0);
  raf = requestAnimationFrame(tick);
}

function buildingPanel(d, model, k) {
  const def = buildingDef(model, k), b = model.buildings[k];
  const n = def.node ? d.brain.nodes.find((x) => x.id === def.node) : null;
  const biz = def.biz ? d.businesses.find((x) => x.id === def.biz) : null;
  const agentRow = def.agent ? d.agents.find((x) => x.id === def.agent) : null;
  const ex = def.explain ?? (n?.explain?.how?.length ? n.explain : null) ?? { what: biz?.description ?? agentRow?.description ?? n?.explain?.what ?? "", how: [] };
  const note = biz ? planNote(biz) : null;
  const steps = def.todo ? model.todo[def.todo] ?? 0 : k === "jij" ? model.stats.openSteps : 0;
  const facts = [];
  if (biz) {
    facts.push(["Omzet deze maand", eur(biz.revenueMonth ?? 0)], ["Kosten deze maand", eur(biz.costsMonth ?? 0)]);
    const live = biz.products?.byStatus?.active;
    if (live) facts.push(["Producten live", String(live)]);
  }
  if (steps) facts.push(["Voor jou", `${steps} ${steps === 1 ? "stap" : "stappen"} in Mijn to-do`]);
  if (k === "jij" && model.stats.approvals) facts.push(["Beslissingen", String(model.stats.approvals)]);
  return h(
    "aside",
    { class: "panel map-panel", id: "map-panel", "aria-live": "polite" },
    h("div", { class: "kind" }, def.kind),
    h("h2", { class: "flush" }, def.name),
    h("div", { class: `isle-state light-${b.light}` }, h("i", { "aria-hidden": "true" }), h("strong", {}, b.label), b.detail && h("span", {}, ` · ${b.detail}`)),
    ex.what && h("p", { class: "what" }, ex.what),
    facts.length > 0 && h("dl", { class: "isle-facts" }, facts.flatMap(([a, v]) => [h("dt", {}, a), h("dd", {}, v)])),
    biz?.live?.facts?.length > 0 && h("ul", { class: "live-facts" }, biz.live.facts.map((f) => h("li", {}, f))),
    ex.how.length > 0 && h("h3", {}, "Hoe het samenwerkt"),
    ex.how.length > 0 && h("ol", { class: "how" }, ex.how.map((x) => h("li", {}, x))),
    note && h("p", { class: "muted" }, note.date ? `Plan (${shortDay(note.date)}): ` : "Plan: ", note.text),
    h(
      "div",
      { class: "actions" },
      biz && h("button", { class: "btn btn-sm", onclick: () => openBusiness(biz.id) }, "Bekijk bedrijf"),
      (def.go ?? []).map(([label, f], i) => h("button", { class: `btn btn-sm ${i === 0 ? "btn-primary" : ""}`, onclick: f }, label)),
    ),
  );
}

function stats(model) {
  const s = model.stats;
  const tile = (value, label, cls = "") => h("div", { class: `isle-stat ${cls}` }, h("b", {}, value), label);
  return h(
    "div",
    { class: "isle-stats" },
    tile(eur(s.revenueMonth), "omzet deze maand"),
    tile(eur(s.costsMonth), "kosten deze maand"),
    tile(String(s.openSteps), "stappen voor jou", s.openSteps ? "warn" : ""),
    tile(String(s.approvals), s.approvals === 1 ? "beslissing wacht" : "beslissingen wachten", s.approvals ? "warn" : ""),
  );
}

function panel(d) {
  const n = d.brain.nodes.find((x) => x.id === selected) ?? d.brain.nodes[0];
  const meta = NODE_STATE[n.status.state] ?? NODE_STATE.off;
  const steps = d.plan.filter((p) => p.node === n.id);
  const agentId = n.id.startsWith("agent:") ? n.id.slice(6) : null;
  const bizId = n.id.startsWith("biz:") ? n.id.slice(4) : null;
  const problems = agentId ? d.problems.filter((p) => p.agentId === agentId) : [];

  return h(
    "aside",
    { class: "panel map-panel", id: "map-panel", "aria-live": "polite" },
    h("div", { class: "kind" }, { you: "Eigenaar", brain: "Kern", agent: "Agent", business: "Bedrijf", service: "Koppeling" }[n.kind]),
    h("h2", { class: "flush" }, n.label),
    h(
      "div",
      { class: `state-line tone-${meta.tone}` },
      h("span", { class: "chip-icon", "aria-hidden": "true" }, meta.icon),
      h("strong", {}, n.status.label),
      n.status.detail && h("span", {}, ` · ${n.status.detail}`),
    ),
    h("p", { class: "what" }, n.explain.what),
    h("h3", {}, "Hoe werkt het"),
    h("ol", { class: "how" }, n.explain.how.map((x) => h("li", {}, x))),
    n.explain.you && h("div", { class: "you-box" }, h("strong", {}, "Jouw deel: "), n.explain.you),
    steps.length > 0 &&
      h(
        "div",
        { class: "panel-steps" },
        h("h3", {}, "Stappen in het bouwplan"),
        steps.map((p) => planLine(p)),
      ),
    problems.length > 0 &&
      h("div", { class: "you-box error-box" }, `${problems.length} open probleem/problemen. `, h("button", { class: "link-btn", onclick: () => openSection("problems") }, "Bekijk →")),
    h("p", { class: "muted where" }, `Op het dashboard: ${n.explain.where}`),
    h(
      "div",
      { class: "actions" },
      agentId && h("button", { class: "btn btn-primary btn-sm", onclick: () => openChat(agentId) }, "Chat met deze agent"),
      agentId && h("button", { class: "btn btn-sm", onclick: () => openSection("agents", `agent-${agentId}`) }, "Bekijk agent"),
      bizId && h("button", { class: "btn btn-sm", onclick: () => openBusiness(bizId) }, "Bekijk bedrijf"),
    ),
  );
}

/** One plan step with a tick button when it's Jarne's own step. */
export function planLine(p) {
  const done = p.status === "done";
  return h(
    "div",
    { class: `plan-line status-${p.status}` },
    h("span", { class: "plan-mark", "aria-hidden": "true" }, done ? "✓" : p.status === "doing" ? "≈" : p.status === "parked" ? "‖" : "○"),
    h("div", {}, h("div", { class: "plan-title" }, p.title), h("div", { class: "muted" }, p.detail)),
    p.owner === "jarne" &&
      h(
        "button",
        {
          class: `btn btn-sm ${done ? "" : "btn-primary"}`,
          onclick: (e) => act(e.currentTarget, `/api/plan/${p.id}`, { status: done ? "todo" : "done" }),
        },
        done ? "Toch niet klaar" : "Klaar",
      ),
  );
}

function listView(d) {
  const groups = [
    ["Jij en het brein", ["you", "brain"]],
    ["Agents", ["agent"]],
    ["Bedrijven", ["business"]],
    ["Koppelingen", ["service"]],
  ];
  return h(
    "div",
    { class: "map-list" },
    groups.map(([title, kinds]) =>
      h(
        "div",
        {},
        h("h3", {}, title),
        current(d).brain.nodes
          .filter((n) => kinds.includes(n.kind) || kinds.includes(n.id))
          .map((n) => {
            const meta = NODE_STATE[n.status.state] ?? NODE_STATE.off;
            return h(
              "button",
              { class: `map-item tone-${meta.tone}`, "aria-pressed": String(n.id === selected), onclick: () => select(n.id) },
              h("span", { class: "chip-icon", "aria-hidden": "true" }, meta.icon),
              h("span", { class: "map-item-label" }, n.label),
              h("span", { class: "muted" }, n.status.label),
            );
          }),
      ),
    ),
  );
}

export function renderBrainMap(d) {
  if (!d?.brain) {
    fill("map", empty("Laden…"));
    return;
  }
  const model = islandModel(d);
  const isBuilding = Boolean(model.buildings[selected]) && selected !== "you";
  fill(
    "map",
    h(
      "div",
      { class: "map-head" },
      h(
        "div",
        {},
        h("h1", { class: "flush" }, "Het brein"),
        h("p", { class: "muted flush" }, "Je bedrijf als eiland. Het stadhuis is het brein, elk gebouw een bedrijf, de paden zijn hoe alles samenwerkt. Het licht in de ramen is de echte status; de poppetjes zijn agents die nu werken. Klik op een naam voor uitleg."),
      ),
    ),
    stats(model),
    h("div", { class: "map-wrap" }, h("div", {}, islandView(d, model), h("div", { class: "isle-legend" }, Object.entries(LIGHT_LABEL).map(([k, t]) => h("span", { class: `light-${k}` }, h("i", { "aria-hidden": "true" }), t)))), isBuilding ? buildingPanel(d, model, selected) : panel(d)),
    h("div", { class: "panel map-list-panel" }, h("h2", {}, "Alle onderdelen: bedrijven, agents en koppelingen"), listView(d)),
  );
}
