// What kind of place a Wikipedia article is, from its Wikidata "instance of" (P31) values.
// Only well-known classes are mapped; anything else is "other" (kept, because many real sights have rare classes).

const GROUPS = {
  museum: ["Q33506", "Q207694", "Q1007870", "Q17431399", "Q588140", "Q3329412", "Q1595639", "Q2772772", "Q16735822"],
  religious: ["Q16970", "Q2977", "Q44613", "Q160742", "Q32815", "Q34627", "Q44539", "Q842402", "Q5393308", "Q108325", "Q120560", "Q163687", "Q1088552", "Q56242215", "Q697295", "Q845945"],
  castle_palace: ["Q23413", "Q16560", "Q751876", "Q57821", "Q1785071", "Q88291", "Q1802963"],
  monument: ["Q4989906", "Q575759", "Q5003624", "Q179700", "Q860861", "Q483453"],
  landmark: ["Q12518", "Q11303", "Q12280", "Q174782", "Q2319498", "Q570116", "Q53060", "Q15243209", "Q1081138", "Q839954", "Q811979"],
  nature_park: ["Q22698", "Q1107656", "Q167346", "Q46169", "Q8502", "Q23397", "Q4022", "Q34038", "Q40080", "Q39816", "Q35509", "Q43501", "Q2281788", "Q473972", "Q179049", "Q8072", "Q23442", "Q4421", "Q150784"],
  entertainment: ["Q24354", "Q153562", "Q1060829", "Q483110", "Q194195", "Q41253"],
  shopping_market: ["Q11315", "Q37654", "Q330284"],
  // not sights: left out unless the user asks for everything
  infrastructure: ["Q55488", "Q928830", "Q2175765", "Q1248784", "Q3914", "Q9842", "Q159334", "Q3918", "Q16917", "Q16831714", "Q1137809", "Q34442", "Q79007", "Q728937", "Q13226383", "Q3917681"],
  business: ["Q4830453", "Q6881511", "Q783794", "Q43229", "Q27686", "Q11707"],
  settlement: ["Q515", "Q3957", "Q532", "Q123705", "Q2983893", "Q5119", "Q1549591", "Q15284", "Q747074", "Q484170", "Q262166", "Q486972", "Q4286337", "Q1907114", "Q56061", "Q6256", "Q35657"],
  person_event: ["Q5", "Q1656682", "Q178561"],
};

export const SIGHT_GROUPS = ["museum", "religious", "castle_palace", "monument", "landmark", "nature_park", "entertainment", "shopping_market", "other"];
export const NOT_SIGHT_GROUPS = ["infrastructure", "business", "settlement", "person_event"];

const BY_QID = new Map();
for (const [group, ids] of Object.entries(GROUPS)) for (const id of ids) if (!BY_QID.has(id)) BY_QID.set(id, group);

/**
 * The category for a list of P31 ids. A sight class wins over a non-sight class (a palace that is also a
 * government building is a sight), the first sight class in the list wins among sights.
 */
export function classify(instanceOf = []) {
  const groups = instanceOf.map((q) => BY_QID.get(q)).filter(Boolean);
  return groups.find((g) => SIGHT_GROUPS.includes(g)) ?? groups[0] ?? "other";
}

export const isSight = (category) => !NOT_SIGHT_GROUPS.includes(category);
