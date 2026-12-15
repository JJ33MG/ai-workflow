// What kind of place a Wikipedia article is, from its Wikidata classes: the direct "instance of" (P31) values plus
// every mapped class reached through "subclass of" (P279*), so a suspension bridge counts as a bridge and a historical
// country as a state. Priority: a specific sight class beats a non-sight class, which beats a generic structure class
// (building, architectural structure), so a station or hospital is never a sight just because it is a building.
// Anything unmapped is "other", which is not a sight unless the user asks for unclassified articles.
//
// Q-ids were checked against the Wikidata item of their English Wikipedia article (15 Dec 2026; Wikidata itself is not
// reachable from the build sandbox). Ids marked "unverified" have no matching article and are taken from memory.

/** Specific sight classes. Order matters only as a tie-break when an item reaches several groups through P279*. */
const SIGHT = {
  museum: [
    "Q33506", // museum
    "Q207694", // art museum
    "Q1007870", // art gallery
    "Q17431399", // national museum (unverified)
    "Q588140", // science museum
    "Q3329412", // archaeological museum
    "Q1595639", // local museum (unverified)
    "Q2772772", // military museum (unverified)
    "Q16735822", // history museum (unverified)
  ],
  religious: [
    "Q16970", // church building
    "Q2977", // cathedral
    "Q44613", // monastery
    "Q160742", // abbey
    "Q32815", // mosque
    "Q34627", // synagogue
    "Q44539", // temple
    "Q842402", // Hindu temple
    "Q5393308", // Buddhist temple
    "Q108325", // chapel
    "Q120560", // minor basilica (unverified)
    "Q163687", // basilica
    "Q1088552", // Catholic church building (unverified)
    "Q56242215", // Catholic cathedral (unverified)
    "Q697295", // shrine
    "Q845945", // Shinto shrine
    "Q1370598", // place of worship
    "Q24398318", // religious building (unverified)
  ],
  castle_palace: [
    "Q23413", // castle
    "Q16560", // palace
    "Q751876", // château
    "Q57821", // fortification
    "Q1785071", // fort
    "Q88291", // citadel
    "Q1802963", // mansion
  ],
  monument: [
    "Q4989906", // monument
    "Q575759", // war memorial
    "Q5003624", // memorial
    "Q179700", // statue
    "Q860861", // sculpture, the object (unverified: the article "Sculpture" is the art form Q11634)
    "Q483453", // fountain
  ],
  entertainment: [
    "Q24354", // theatre building (unverified: the article "Theatre" is the art form Q11635)
    "Q153562", // opera house
    "Q1060829", // concert hall (unverified)
    "Q483110", // stadium
    "Q194195", // amusement park
    "Q41253", // movie theater
    "Q641226", // arena
  ],
  nature_park: [
    "Q22698", // park
    "Q1107656", // garden
    "Q167346", // botanical garden
    "Q46169", // national park
    "Q8502", // mountain
    "Q23397", // lake
    "Q4022", // river
    "Q34038", // waterfall
    "Q40080", // beach
    "Q39816", // valley
    "Q35509", // cave
    "Q43501", // zoo
    "Q2281788", // public aquarium
    "Q473972", // protected area
    "Q179049", // nature reserve
    "Q8072", // volcano
    "Q23442", // island
    "Q4421", // forest
    "Q150784", // canyon
  ],
  shopping_market: [
    "Q11315", // shopping center
    "Q31374404", // shopping mall
    "Q330284", // marketplace (Q37654 "market" is the economic concept, left out)
  ],
  // landmark-specific classes; the generic building/structure classes are in GENERIC_LANDMARK below
  landmark: [
    "Q12518", // tower
    "Q11303", // skyscraper
    "Q1440300", // observation tower
    "Q12280", // bridge
    "Q39715", // lighthouse
    "Q174782", // square
    "Q53060", // gate
    "Q18870689", // aqueduct (bridge)
    "Q202570", // Ferris wheel
    "Q6017969", // scenic viewpoint (unverified)
    "Q15243209", // historic district
    "Q676050", // old town
    "Q1081138", // historic site
    "Q839954", // archaeological site
    "Q570116", // tourist attraction
  ],
};

/** Not sights: left out unless the user asks for everything. */
const NOT_SIGHT = {
  infrastructure: [
    "Q55488", // railway station
    "Q928830", // metro station
    "Q2175765", // tram stop
    "Q1248784", // airport
    "Q3914", // school
    "Q9842", // primary school
    "Q159334", // secondary school
    "Q3918", // university
    "Q16917", // hospital
    "Q16831714", // government building (unverified)
    "Q1137809", // courthouse
    "Q34442", // road
    "Q79007", // street
    "Q728937", // railway line (unverified)
    "Q13226383", // facility (unverified; direct P31 only, see DIRECT_ONLY)
    "Q3917681", // embassy (unverified)
  ],
  business: [
    "Q4830453", // business
    "Q6881511", // enterprise (unverified)
    "Q783794", // company
    "Q27686", // hotel
    "Q11707", // restaurant
  ],
  settlement: [
    "Q515", // city
    "Q3957", // town
    "Q532", // village
    "Q123705", // neighborhood
    "Q2983893", // quarter
    "Q5119", // capital
    "Q1549591", // big city (unverified)
    "Q15284", // municipality
    "Q747074", // comune of Italy
    "Q484170", // commune of France
    "Q262166", // municipality of Germany
    "Q486972", // human settlement
    "Q4286337", // city district
    "Q1907114", // metropolitan area
    "Q35657", // state of the United States
  ],
  // states, regimes, historical periods, events and organisations: articles about history, not places to visit
  state_organisation: [
    "Q7275", // state
    "Q3024240", // historical country (unverified)
    "Q6256", // country
    "Q3624078", // sovereign state
    "Q1307214", // form of government (unverified)
    "Q11514315", // historical period (unverified)
    "Q1190554", // occurrence (unverified)
    "Q1656682", // event (unverified)
    "Q43229", // organization
    "Q7278", // political party
    "Q56061", // administrative territorial entity
  ],
  person_event: [
    "Q5", // human
    "Q178561", // battle
  ],
};

/** Generic structure classes: a sight only when nothing more specific (sight or not) is known. */
const GENERIC_LANDMARK = [
  "Q41176", // building
  "Q811979", // architectural structure (unverified)
  "Q2319498", // landmark or structure (unverified: the brief says "structure", memory says "landmark")
  "Q4895393", // landmark (the item of the English article "Landmark")
];

/** Classes so broad that many sights are subclasses of them: they count only as a direct P31, never through P279*. */
const DIRECT_ONLY = new Set(["Q13226383"]);

export const SIGHT_GROUPS = [...Object.keys(SIGHT)];
export const NOT_SIGHT_GROUPS = [...Object.keys(NOT_SIGHT)];
export const CATEGORIES = [...SIGHT_GROUPS, "other", ...NOT_SIGHT_GROUPS];

const SIGHT_BY_QID = new Map();
const NOT_SIGHT_BY_QID = new Map();
for (const [group, ids] of Object.entries(SIGHT)) for (const id of ids) if (!SIGHT_BY_QID.has(id)) SIGHT_BY_QID.set(id, group);
for (const [group, ids] of Object.entries(NOT_SIGHT)) for (const id of ids) if (!NOT_SIGHT_BY_QID.has(id)) NOT_SIGHT_BY_QID.set(id, group);
const GENERIC = new Set(GENERIC_LANDMARK);

/** Every class the Wikidata hierarchy query looks for (P31/P279* targets). */
export const HIERARCHY_CLASSES = [...SIGHT_BY_QID.keys(), ...NOT_SIGHT_BY_QID.keys(), ...GENERIC].filter((q) => !DIRECT_ONLY.has(q));

/** The group for one tier: a direct P31 in the item's own order first, then classes reached via P279* by group order. */
function pick(byQid, order, instanceOf, reached) {
  for (const q of instanceOf) if (byQid.has(q)) return byQid.get(q);
  const groups = new Set(reached.filter((q) => !DIRECT_ONLY.has(q)).map((q) => byQid.get(q)).filter(Boolean));
  return order.find((g) => groups.has(g)) ?? null;
}

/**
 * The category for an item: `instanceOf` = its direct P31 ids, `classes` = the mapped classes it reaches through
 * P31/P279* (may be empty when only direct types are known). Specific sight > not a sight > generic structure > "other".
 */
export function classify(instanceOf = [], classes = []) {
  return (
    pick(SIGHT_BY_QID, SIGHT_GROUPS, instanceOf, classes) ??
    pick(NOT_SIGHT_BY_QID, NOT_SIGHT_GROUPS, instanceOf, classes) ??
    ([...instanceOf, ...classes].some((q) => GENERIC.has(q)) ? "landmark" : "other")
  );
}

/** Only mapped sight groups are sights; "other" (unclassified) is kept only with `includeUnclassified`. */
export const isSight = (category) => SIGHT_GROUPS.includes(category);
