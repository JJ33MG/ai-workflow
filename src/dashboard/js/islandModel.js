// Turns the dashboard data into what the island shows: per building its state, label and window light,
// who walks the paths, and the totals above the map. No DOM here, so it is tested on its own.

const LIGHT = { live: "warm", manual: "warm", test: "blue", warn: "amber", error: "red" };
const lightOf = (state) => LIGHT[state] ?? "off";
const FAILING = new Set(["failing", "blocked"]);

// Which agent walks to which building, and which agent's failure turns a building red.
const AGENT_OF = { jij: "ceo", roamgem: "routify", etsy: "etsy-pod", ebay: "ebay", copy: "copytrade", clips: "clipping", bank: "invest", books: "kdp-coloring" };
// Businesses without an agent of their own: a worker waits at the door while the business is lit.
const NO_AGENT = ["sticks", "blackbox", "whatif", "games", "depot"];
const LIT = new Set(["live", "manual", "test", "warn"]);
// A business without a brain node falls back to its stage from the businesses list.
const STAGE = { earning: ["live", "Verdient"], live: ["live", "Live"], "setting-up": ["test", "In opbouw"], planned: ["planned", "Gepland"], parked: ["parked", "Geparkeerd"], stopped: ["off", "Gestopt"] };

export function islandModel(d) {
  const node = (id) => d.brain?.nodes?.find((n) => n.id === id)?.status;
  const biz = (id) => d.businesses?.find((b) => b.id === id);
  const agent = (id) => d.agents?.find((a) => a.id === id);
  const steps = (d.routify?.items ?? []).filter((i) => i.owner === "jarne" && i.status !== "done" && !i.stopped);
  const todo = {};
  for (const s of steps) todo[s.business] = (todo[s.business] ?? 0) + 1;
  const approvals = d.approvals?.length ?? 0;

  const make = (state, label, detail = "") => ({ state, label, detail, light: lightOf(state) });
  const fromNode = (id, fallback) => {
    const s = node(id);
    if (s) return make(s.state, s.label, s.detail);
    const st = STAGE[biz(id.replace(/^biz:/, ""))?.stage];
    return st ? make(st[0], st[1]) : make(fallback, "Onbekend");
  };
  // Work that has started in the sessions but has no agent yet shows as in progress, not as dark.
  const started = (x) => (["planned", "off"].includes(x.state) ? make("test", "In opbouw", "Wordt gebouwd in de sessies met Claude; nog niet live.") : x);

  const b = {};
  b.hall = fromNode("brain", "off");
  b.jij = approvals
    ? make("warn", `${approvals} ${approvals === 1 ? "beslissing" : "beslissingen"}`, "Er wachten beslissingen op jou in Overzicht en op Telegram.")
    : make("live", `${steps.length} ${steps.length === 1 ? "stap" : "stappen"} open`, "Alles wat alleen jij kunt doen staat in Mijn to-do.");
  b.roamgem = fromNode("biz:roadgem", "test");
  b.etsy = fromNode("biz:etsy-pod", "test");
  b.sticks = fromNode("biz:cartoon-content", "planned");
  if (["planned", "off", "parked"].includes(b.sticks.state)) b.sticks.label = "In opbouw";

  b.blackbox = fromNode("biz:black-box-files", "live");
  b.whatif = started(fromNode("biz:whatif", "test"));
  b.clips = fromNode("biz:clipping", "test");
  b.games = started(fromNode("biz:games", "test"));
  b.books = fromNode("biz:kdp-coloring", "test");
  b.bank = fromNode("biz:beleggen", "live");
  b.depot = fromNode("biz:dropshipping", "planned");
  if (biz("dropshipping")?.stage === "stopped") b.depot = make("off", "Gestopt", biz("dropshipping").statusLine ?? "");
  else if (["planned", "off"].includes(b.depot.state)) b.depot = make("planned", "Nog niet gestart", "Webwinkel met trending producten; komt in een latere fase.");

  const ebaySteps = todo.ebay ?? 0;
  const ebayBiz = biz("ebay");
  // Jarne, 12 Dec: eBay stopped; the building stays dark with its gate closed.
  b.ebay = ebayBiz?.stage === "stopped"
    ? { ...make("off", "Gestopt", ebayBiz.statusLine ?? ""), gateClosed: true }
    : ebaySteps
    ? { ...make("warn", "Wacht op eBay", `${ebaySteps} ${ebaySteps === 1 ? "stap" : "stappen"} voor jou in Mijn to-do.`), gateClosed: true }
    : { ...make("live", "Live", "De eBay-agent zet producten online."), gateClosed: false };

  const ct = biz("copy-trade");
  b.copy = ct?.stage === "earning" ? make("live", "Live", "Handelt met echt geld.") : make("test", "Op papier", "Volgt de toptraders met nepgeld; het rapport komt elke avond om 20:00.");

  for (const [k, id] of Object.entries(AGENT_OF)) {
    const a = agent(id);
    if (a && FAILING.has(a.health) && b[k]) b[k] = { ...b[k], ...make("error", "Probleem", a.reason ?? "De agent faalt. Bekijk Problemen.") };
  }

  const walkers = Object.entries(AGENT_OF)
    .filter(([, id]) => ["ok", "running"].includes(agent(id)?.health))
    .map(([k]) => k);
  const idlers = NO_AGENT.filter((k) => LIT.has(b[k].state));

  return {
    buildings: b,
    walkers,
    idlers,
    todo,
    stats: { revenueMonth: d.money?.revenueMonth ?? 0, costsMonth: d.money?.costsMonth ?? 0, openSteps: steps.length, approvals },
  };
}
