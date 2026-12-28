// What If-optimalisatie (Jarne, 22 Dec: "de perfecte sweet spot van uploadtijd met speeltijd"): the rows of the
// dashboard block, pure (no DOM), tested in test/whatif-dashboard.test.ts. Input: GET /api/whatif/optimiser.

const n = (x) => (x == null ? "–" : Number(x).toLocaleString("nl-BE"));

/** One table row per group of every factor: factor, group, n (+ waiting), median views at 48 h, % watched, engaged, subs/1000, verdict. */
export function sweetSpotRows(analysis) {
  const out = [];
  for (const f of analysis ?? []) {
    const groups = f.groups?.length ? f.groups : [];
    groups.forEach((g, i) => {
      const isWinner = f.winner === g.value;
      out.push({
        factor: i === 0 ? f.label : "",
        group: g.value,
        n: `${g.n}${g.waiting ? ` (+${g.waiting} jonger)` : ""}`,
        views48: n(g.median48),
        pct: g.medianPct == null ? "–" : `${g.medianPct}%`,
        engaged: g.engagedPct == null ? "–" : `${g.engagedPct}%`,
        subs: g.subsPer1000 == null ? "–" : String(g.subsPer1000).replace(".", ","),
        verdict: isWinner ? `🏆 ${f.confidence}` : i === 0 ? (f.winner ? "" : f.confidence) : "",
        winner: isWinner,
      });
    });
  }
  return out;
}

/** What is being tested now: the rotation (today, tomorrow, per band) and the content arms that still lack Shorts. */
export function testingNow(view) {
  const lines = [];
  const r = view?.rotation;
  if (r) {
    const open = (r.bands ?? []).filter((b) => !b.fixed);
    lines.push(`Uploaduur, ronde ${r.round} (sinds ${r.startedOn}): vandaag ${(r.today ?? []).join(", ")}, morgen ${(r.tomorrow ?? []).join(", ")}.`);
    for (const b of r.bands ?? []) lines.push(b.fixed ? `• ${b.name}: vast op ${b.fixed}${b.fixedWhy ? ` (${b.fixedWhy})` : ""}` : `• ${b.name}: roteert ${b.candidates.join(" / ")} (controle ${b.control})`);
    if (!open.length && r.settledOn) lines.push(`Ronde klaar op ${r.settledOn}; een nieuwe ronde start 28 dagen later met de landen van dat moment.`);
  } else lines.push("Uploaduur: vast op 12:45 en 17:30 (Jarne, 25 dec); er loopt geen uurtest.");
  const next = view?.brief?.next ?? [];
  if (next.length) {
    const keep = view.brief.keep;
    const varied = next.map((x) => Object.entries(x).filter(([k, v]) => keep[k] !== v).map(([k, v]) => `${k}=${v}`).join(", ") || "controle");
    lines.push(`Volgende ${next.length} Shorts (productie): ${varied.join(" · ")}.`);
  }
  return lines;
}

/** The current best combination: winners where there is one, else the control (said so). */
export function bestCombination(view) {
  const a = view?.analysis ?? [];
  const slots = a.filter((f) => f.factor === "slot" && f.scope).map((f) => {
    const band = view?.rotation?.bands?.find((b) => b.name === f.scope);
    return band?.fixed ? `${band.fixed}${band.fixed === band.control ? "" : " ✓"}` : f.winner ? `${f.winner} ✓` : `${band?.control ?? "?"} (nog testen)`;
  });
  const k = view?.brief?.keep;
  const pick = (factor, value) => (a.find((f) => f.factor === factor && !f.scope)?.winner ? `${value} ✓` : `${value} (huidig)`);
  return {
    slots: slots.length ? slots.join(", ") : "12:45, 17:30, 20:30 (huidig)",
    length: k ? `${pick("length", k.length)}, mik op ${view.brief.lengthSeconds}` : "–",
    hook: k ? pick("hook", k.hook) : "–",
    topic: k ? pick("topic", k.topic) : "–",
    end: k ? pick("end", k.end) : "–",
  };
}

/** A plain line when Analytics could not be read, with what Jarne does about it (only when it is a permission problem). */
export function analyticsLine(view) {
  const a = view?.analytics;
  if (!a) return null;
  if (a.relink) return "YouTube Analytics weigert (toestemming): koppel What If één keer opnieuw via Video's → YouTube koppelen en vink 'YouTube Analytics bekijken' aan.";
  if (!a.ok && a.error) return `YouTube Analytics deze keer niet gelezen (de vorige cijfers blijven): ${a.error}`;
  if (a.engagedViews === false) return "Engaged views geeft YouTube niet in dit rapport; % bekeken en abonnees per 1.000 views wel.";
  return null;
}
