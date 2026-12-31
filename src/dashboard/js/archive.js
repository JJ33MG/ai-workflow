// What Jarne stopped or parked is archived (31 Dec: "het verwijderen van oude bedrijven … alles is up-to-date"): off the
// island, the village, the overview, the agents page and the handbook. Its history stays under Alle bedrijven → Archief
// and the archived pages at the bottom of Meer. Pure, no DOM. A pause (agents or channel paused) is not an archive.
const GONE = new Set(["stopped", "parked"]);

export const archived = (b) => GONE.has(b?.status) || GONE.has(b?.stage) || GONE.has(b?.live?.state);

/** The dashboard data without archived businesses and what only served them. The data itself is not changed. */
export function current(d) {
  const all = d?.businesses ?? [];
  const gone = new Set(all.filter(archived).map((b) => b.id));
  const agents = d?.agents ?? [];
  const out = new Set(agents.filter((a) => gone.has(a.businessId)).map((a) => a.id));
  const keep = (n) => !(n.id.startsWith("biz:") && gone.has(n.id.slice(4))) && !(n.id.startsWith("agent:") && out.has(n.id.slice(6))) && !(n.id.startsWith("svc:") && n.status?.label === "Niet nodig");
  return {
    ...d,
    businesses: all.filter((b) => !gone.has(b.id)),
    agents: agents.filter((a) => !out.has(a.id)),
    checks: (d?.checks ?? []).filter((c) => !c.retired),
    brain: d?.brain ? { ...d.brain, nodes: d.brain.nodes.filter(keep) } : d?.brain,
  };
}
