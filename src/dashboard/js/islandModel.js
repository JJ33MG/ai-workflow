// Turns the dashboard data into what the island shows: per building its state, label and window light,
// who walks the paths, and the totals above the map. No DOM here, so it is tested on its own.
// Brain always current (Jarne, 15 Dec): a business building takes its state from the server's derived status
// (b.live, lib/liveStatus.ts), never from words written here. Every business gets a building: a hand-drawn one
// (HAND_DRAWN) or, for any business added later, a generic one on a free plot (model.extra).

import { archived } from "./archive.js";

const LIGHT = { live: "warm", manual: "warm", test: "blue", warn: "amber", error: "red" };
const lightOf = (state) => LIGHT[state] ?? "off";

/** Business id → its hand-drawn building on the island. */
export const HAND_DRAWN = {
  roadgem: "roamgem", "etsy-pod": "etsy", ebay: "ebay", "copy-trade": "copy", clipping: "clips", beleggen: "bank",
  "kdp-coloring": "books", "cartoon-content": "sticks", "black-box-files": "blackbox", whatif: "whatif", games: "games", dropshipping: "depot",
};
/** Agents with a building of their own (not a business): the idea lab (Scout, 15 Dec). */
export const AGENT_BUILDINGS = [{ key: "lab", agent: "scout", name: "Ideeënlab" }];
/** The building key of a business. */
export const buildingOf = (bizId) => HAND_DRAWN[bizId] ?? `biz:${bizId}`;

// Which agent walks to which building (the little people).
const AGENT_OF = { jij: "ceo", roamgem: "routify", etsy: "etsy-pod", ebay: "ebay", copy: "copytrade", clips: "clipping", bank: "belegger", books: "kdp-coloring", lab: "scout" };
// Businesses without an agent of their own: a worker waits at the door while the business is lit.
const NO_AGENT = ["sticks", "blackbox", "whatif", "games", "depot"];
const LIT = new Set(["live", "manual", "test", "warn"]);
const AGENT_STATE = { ok: ["live", "Werkt"], running: ["live", "Bezig"], waiting: ["test", "Wacht op eerste taak"], paused: ["parked", "Gepauzeerd"], retrying: ["warn", "Probeert opnieuw"], stale: ["warn", "Te laat"], blocked: ["error", "Geblokkeerd"], failing: ["error", "Faalt"] };

/** Short name for a tag: without "(YouTube)" or "(Apify Store)". */
export const shortName = (name) => String(name ?? "").replace(/\s*\([^)]*\)\s*$/, "").trim() || name;

export function islandModel(d) {
  const node = (id) => d.brain?.nodes?.find((n) => n.id === id)?.status;
  const agent = (id) => d.agents?.find((a) => a.id === id);
  const steps = (d.routify?.items ?? []).filter((i) => i.owner === "jarne" && i.status !== "done" && !i.stopped);
  const todo = {};
  for (const s of steps) todo[s.business] = (todo[s.business] ?? 0) + 1;
  // Other businesses' own to-do (lib/jarneTodo.ts), keyed by business id; stopped/parked ones are not counted.
  let derived = 0;
  for (const g of d.jarneTodo ?? []) if (!g.stopped && g.items.length) { todo[g.business] = (todo[g.business] ?? 0) + g.items.length; derived += g.items.length; }
  const approvals = d.approvals?.length ?? 0;

  const make = (state, label, detail = "", more = {}) => ({ state, label, detail, light: lightOf(state), ...more });

  const b = {};
  const hall = node("brain");
  b.hall = hall ? make(hall.state, hall.label, hall.detail) : make("off", "Onbekend");
  b.jij = approvals
    ? make("warn", `${approvals} ${approvals === 1 ? "beslissing" : "beslissingen"}`, "Er wachten beslissingen op jou in Overzicht en op Telegram.")
    : make("live", `${steps.length} ${steps.length === 1 ? "stap" : "stappen"} open`, "Alles wat alleen jij kunt doen staat in Mijn to-do.");

  // Every business: its derived state. A paused one is dark with a sign; stopped and parked ones left the island (31 Dec).
  const extra = [];
  for (const biz of (d.businesses ?? []).filter((x) => !archived(x))) {
    const k = buildingOf(biz.id);
    const lv = biz.live;
    b[k] = lv
      ? make(lv.tone, lv.label, lv.detail, { live: lv.state, closed: lv.closed ?? null, bizId: biz.id, gateClosed: Boolean(lv.closed) })
      : make("off", "Onbekend", "", { bizId: biz.id, closed: null });
    if (!(biz.id in HAND_DRAWN)) extra.push({ key: k, bizId: biz.id, name: biz.name, tag: shortName(biz.name), kind: biz.kind ?? "Bedrijf" });
  }
  // Agents with their own building.
  for (const ab of AGENT_BUILDINGS) {
    const a = agent(ab.agent);
    if (!a) continue;
    const [state, label] = AGENT_STATE[a.health] ?? ["off", a.health];
    b[ab.key] = make(state, label, a.reason ?? "", { agentId: ab.agent, closed: state === "parked" ? "Gepauzeerd" : null });
    extra.push({ key: ab.key, agentId: ab.agent, name: ab.name, tag: ab.name, kind: `Agent (${a.name})` });
  }

  const walkers = Object.entries(AGENT_OF)
    .filter(([k, id]) => b[k] && !b[k].closed && ["ok", "running"].includes(agent(id)?.health))
    .map(([k]) => k);
  const idlers = NO_AGENT.filter((k) => b[k] && LIT.has(b[k].state) && !b[k].closed);

  return {
    buildings: b,
    extra,
    walkers,
    idlers,
    todo,
    stats: { revenueMonth: d.money?.revenueMonth ?? 0, costsMonth: d.money?.costsMonth ?? 0, openSteps: steps.length + derived, approvals },
  };
}
