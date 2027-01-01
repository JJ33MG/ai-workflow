// The menu (Jarne, 16 Dec: from ~20 items to a handful). Pure: which page sits under which top item. Every section of
// index.html stays reachable (and keeps its #hash link, e.g. #decisions from Telegram); a section added later that is
// not listed here lands in "Meer" on its own, with the label the page gives itself.

/** Names of the pages as Jarne knows them. */
export const LABEL = {
  today: "Mijn dashboard",
  ceo: "Praat met de CEO",
  brein: "Tweede brein",
  crash: "Crash Explainer",
  routify: "RoamGem",
  videos: "Video's",
  youtube: "Cijfers per video",
  clips: "Clips indienen",
  copytrade: "Copy-trade",
  invest: "Beleggen",
  estate: "Vastgoed",
  games: "Games",
  apify: "Datawinkel",
  plotflight: "PlotFlight",
  ideas: "Ideeënlab",
  decisions: "Beslissingen",
  todo: "Mijn to-do",
  problems: "Problemen",
  map: "Het brein",
  overview: "Overzicht",
  overleg: "Overleg",
  businesses: "Alle bedrijven",
  economics: "Kosten vs. opbrengst",
  marketing: "Marketing & SEO",
  improve: "Verbeterlijst",
  experiments: "Experimenten",
  aivis: "AI-zichtbaarheid",
  calendar: "Kalender",
  docs: "Werklijst",
  telegram: "Telegram",
  agents: "Agents",
  chat: "Chat",
  activity: "Activiteit",
  brain: "Geheugen",
  handbook: "Handboek",
  guide: "Oplossingen",
  plan: "Bouwplan",
};

// Top items in order. A string is a page; { label, section, target } is a link into a page (opens that folded block).
// "Meer" lists its pages under small headings, then every section no group names.
const GROUPS = [
  // The front page (Jarne, 16 Dec: "mijn dashboard"): the village, with Vandaag's blocks under it; still #today.
  { id: "today", label: "Mijn dashboard", short: "Dashboard", pages: ["today"] },
  // Praat met de CEO (Jarne, 22 Dec: "een agent waar ik echt gesprekken mee kan hebben"): his thinking partner, one tap away.
  { id: "ceo", label: "Praat met de CEO", short: "CEO", pages: ["ceo"] },
  // Tweede brein (Jarne, 29 Dec): say what you think, look up what you decided, see what belongs together.
  { id: "brein", label: "Tweede brein", short: "Brein", pages: ["brein"] },
  { id: "crash", label: "Crash Explainer", short: "Crash", pages: ["crash"] },
  { id: "routify", label: "RoamGem", short: "RoamGem", pages: ["routify"] },
  { id: "video", label: "Video's", short: "Video's", pages: ["videos", "youtube"] },
  { id: "proeven", label: "Proeven", short: "Proeven", pages: ["plotflight", "games", "apify", "invest", { label: "Rustige belegger", section: "invest", target: "fold-robo" }, "estate", "ideas"] },
  {
    id: "more",
    label: "Meer",
    short: "Meer",
    pages: [
      { heading: "Op jou" }, "decisions", "todo", "problems", "improve",
      { heading: "Overzicht" }, "map", "overview", "overleg", "experiments", "businesses", "economics", "marketing", "aivis",
      { heading: "Plannen" }, "calendar", "docs", "telegram",
      { heading: "Beheer" }, "agents", "chat", "activity", "brain",
      { heading: "Uitleg" }, "handbook", "guide", "plan",
    ],
    rest: true,
    // 31 Dec: pages of businesses Jarne stopped or parked, after everything else.
    archive: ["clips", "copytrade"],
  },
];
export const TOP = GROUPS.length;

/**
 * The menu for the sections that exist: [{ id, label, short, items: [{ section, label, target?, heading? }] }].
 * labelOf(id) may give a label for a section LABEL does not know (the page's own heading).
 */
export function menuModel(sectionIds, labelOf = () => undefined) {
  const exists = new Set(sectionIds);
  const named = new Set();
  const label = (id) => LABEL[id] ?? labelOf(id) ?? id;
  const model = GROUPS.map((g) => {
    const items = [];
    for (const p of g.pages) {
      if (typeof p === "string") {
        if (!exists.has(p)) continue;
        named.add(p);
        items.push({ section: p, label: label(p) });
      } else if (p.heading) items.push({ heading: p.heading });
      else if (exists.has(p.section)) items.push({ ...p });
    }
    return { id: g.id, label: g.label, short: g.short, items, rest: Boolean(g.rest), archive: g.archive ?? [] };
  });
  const more = model.find((g) => g.rest);
  const old = more.archive.filter((id) => exists.has(id));
  for (const id of sectionIds) if (!named.has(id) && !old.includes(id)) more.items.push({ section: id, label: label(id) });
  if (old.length) more.items.push({ heading: "Archief" }, ...old.map((id) => ({ section: id, label: label(id) })));
  // drop headings with nothing under them
  for (const g of model) g.items = g.items.filter((it, i, all) => !it.heading || (all[i + 1] && !all[i + 1].heading));
  return model.map(({ rest, archive, ...g }) => g);
}

/** The top item a page belongs to. */
export function groupOf(model, section) {
  return model.find((g) => g.items.some((i) => i.section === section && !i.target))?.id ?? null;
}
