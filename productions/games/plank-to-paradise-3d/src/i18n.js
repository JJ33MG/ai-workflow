// Dutch and English text. The language follows the browser (nl* -> Dutch, everything else English) and can be
// switched in the settings panel. Static HTML uses data-t="key"; "[X]" in a string becomes a <kbd>X</kbd>.
const NL = {
  title: "Plank to Paradise", menuSub: "Hoofdstuk 1 — Op het vlot", menuSave: "Opgeslagen spel: dag {d}",
  continue: "Verder spelen", resume: "Verder spelen", newGame: "Nieuw spel", newConfirm: "Zeker? Klik nog eens: oud spel wissen",
  ctrl1: "[W][A][S][D] / [Z][Q][S][D] lopen · [Spatie] springen / zwemmen",
  ctrl2: "Muis kijken · [F] of klik: gebruiken (ingedrukt: binnenhalen) · [R] of rechts ingedrukt: blok weghalen",
  ctrl3: "[Q] / [E] (AZERTY: [A] / [E]) of [1]–[9]: kies · [C] maken · [P] instellingen",
  keysHud: "[Q]/[E] kiezen · [F] gebruiken · [C] maken · [P] instellingen",
  settings: "Instellingen", sens: "Muisgevoeligheid", smooth: "Vloeiend kijken", invy: "Omhoog/omlaag omkeren", language: "Taal", done: "Klaar",
  openWith: "Open met [P] of het tandwiel", loading: "Laden…", goals: "Doelen",
  intro1: "Ergens boven de oceaan. Vlucht PP-714 schudt.", intro2: "Een knal. Gegil. Dan water — koud, overal.", intro3: "Je klampt je vast aan een plank…", introSkip: "Druk op een toets om over te slaan",
  it_hook: "Haak", it_plank: "Plank", it_leaf: "Palmblad", it_rope: "Touw", it_scrap: "Schroot", it_spear: "Speer", it_knife: "Mes",
  it_campfire: "Kampvuur", it_catcher: "Regenvanger", it_chest: "Kist", it_fish: "Rauwe vis", it_cooked: "Gebakken vis", it_cup: "Beker",
  it_cupWater: "Beker water", it_bottle: "Fles water",
  the_plank: "plank", the_leaf: "palmblad", the_scrap: "schroot", the_barrel: "ton", the_crate: "kist", the_lost: "ton met je spullen", the_sail: "grote kist",
  d_rope: "Gevlochten uit palmbladeren", d_knife: "Kort, snel. Steek de haai van dichtbij", d_spear: "Lang bereik: vissen en de haai wegjagen",
  d_campfire: "Bak vis, kook zeewater in een beker", d_cup: "Kook er zeewater in op het vuur", d_catcher: "Vangt regen op om te drinken", d_chest: "Wat erin zit, raak je nooit kwijt",
  needs: "nodig", craftTitle: "Maken", craftKeys: "[W]/[S] of muis kiezen · [F] / [Enter] / klik maken · [1]–[7] direct · [C] sluiten",
  chestTitle: "Kist", chestYou: "Bij je", chestIn: "In kist", chestEmpty: "Nog niets om op te bergen",
  chestKeys: "[W]/[S] kiezen · [D]/[→] opbergen · [A]/[→←] pakken · [1] alles opbergen · [2] alles pakken · [C] sluiten",
  crafted: "{x} gemaakt!", cupHint: "Zet de beker op het kampvuur: kook zeewater",
  actTakeFish: "pak de gebakken vis", actTakeCup: "pak de beker met kookwater", actGrill: "leg de vis op het vuur", actBoil: "zet de beker met zeewater op het vuur",
  actCooking: "Aan het garen… {p}%", actFireIdle: "Leg een rauwe vis of een beker op het vuur", actFillCup: "vul je beker", actDrinkCatcher: "drink regenwater",
  actCatcherEmpty: "Regenvanger: wacht op regen ({p}%)", actChest: "open de kist", clickDo: "[F] / klik: {a}",
  grillTip: "Even wachten… de vis bakt", boilTip: "Het zeewater kookt: het zout blijft achter",
  fishDone: "De vis is gaar!", cupDone: "Het water is gekookt", ateCooked: "Heerlijk. Gebakken vis.", ateRaw: "Rauwe vis… bah. Liever bakken.", drank: "Ahh, water.",
  hAim: "Richt op drijfhout: het licht op", hHookTo: "[F] / klik: haak naar de {x}", hRelease: "Loslaten om te gooien", hReleaseTo: "Loslaten: haak naar de {x}",
  hReel: "Houd [F] / de muis ingedrukt om binnen te halen", hGotSome: "Beet! Houd [F] ingedrukt om binnen te halen", hReeling: "Binnenhalen… ({n} vast)", hReelingEmpty: "Binnenhalen…",
  hWait: "Wacht… misschien bijt er een vis", hFishOn: "Een vis! Houd [F] ingedrukt om binnen te halen", fishBite: "Beet! Een vis!",
  hRemoving: "Ingedrukt houden om weg te halen…", hPlace: "[F] / klik: plank op de gele + leggen", hLookPlus: "Kijk naar een + naast het vlot",
  hPlaceObj: "[F] / klik: {x} neerzetten", hLookCell: "Kijk naar een + op het vlot", hStabShark: "[F] / klik: steek de haai!", hStabFish: "[F] / klik: steek de vis", hSwitchWeapon: "De haai! Pak je speer of mes ([Q]/[E]) en steek!", hNoWeapon: "De haai! Maak een mes ([C]) om hem weg te jagen",
  hEatRaw: "[F] / klik: rauw eten (beter: bakken op het vuur)", hEat: "[F] / klik: opeten", hDrink: "[F] / klik: drinken",
  noPlanks: "Geen planken: haak er eerst een paar uit zee", placeWhere: "Kijk naar een vrij blok op het vlot",
  sharkComing: "De haai komt op het vlot af!", sharkBiting: "Hij bijt in het vlot! Raak hem!", blockLost: "Een blok is weg!", sharkFled: "Raak! De haai vlucht.",
  spearFish: "Gevangen met de speer!", splashShark: "In het water! De haai… snel terug op het vlot!", splashSafe: "Plons! De haai is weg: zwem snel terug",
  thirsty: "Je hebt dorst…", hungry: "Je hebt honger…", rainStarts: "Het regent", barrelSank: "Je ton met spullen is gezonken",
  deathTxt: "Alles wordt zwart…", dayN: "Dag {n}",
  goalsStart: "Wakker worden", goalsCh1: "Hoofdstuk 1 — Op het vlot", gCrate: "Haak de drijvende kist",
  gSurvive: "Overleef 2 dagen (dag {d}/2)", gRaft: "Bouw een vlot van 3×3 ({n}/9)", g_spear: "Maak een speer", g_scared: "Jaag de haai één keer weg", g_cooked: "Bak een vis",
  g_survive_s: "2 dagen overleven", g_raft_s: "vlot van 3×3", g_spear_s: "speer", g_scared_s: "haai weggejaagd", g_cooked_s: "vis gebakken",
  goalDone: "Doel gehaald: {g}",
  tipCrate: "Richt op de kist en klik of druk [F]", tipBuild: "Kies de plank en klik op een + om je vlot groter te maken",
  tipKnife: "Druk [C]: maak een mes (1 schroot, 1 plank)", tipSpear: "Druk [C]: maak een speer, de haai komt", tipRaft: "Maak het vlot 3×3 groot",
  tipFire: "Druk [C]: maak een kampvuur", tipCook: "Vang een vis (haak in open water of speer) en leg hem op het vuur", tipScare: "Steek de haai als hij bijt",
  tipCatcher: "Een regenvanger ([C]) vangt water op bij regen", tipChest: "Een kist ([C]) houdt je spullen veilig", tipSurvive: "Houd het vol tot zonsondergang op dag 2",
  tipThirst: "Dorst! Maak een beker of een regenvanger ([C])", tipBoil: "Kook zeewater: zet de beker op het kampvuur", tipRain: "Wacht op regen bij je regenvanger",
  tipHungry: "Honger! Vang een vis met de haak of de speer", tipFinish: "Nog te doen: {list}", tipSail: "Haak de grote kist!",
  rCrash: "…kzzt… zijn er nog… overlevenden? …een eiland… volg de zon… kzzt…",
  rMorning: "…kzzt… we hebben vuur… op het strand… we wachten op jullie… kzzt…",
  dWake: "Ik leef nog. Overal wrakstukken… en daar drijft een kist.",
  dGoal: "Iemand heeft het gehaald. Ik moet het volhouden tot ik ze vind.",
  dFin: "Een vin. Hij zwemt rondjes om me heen. Niet het water in.",
  dSharkBite: "Hij bijt in het vlot! Raak hem met een speer of mes. Druk [C] om te maken.",
  dScared: "Hij is weg… voor even. Hij komt terug.",
  dRain: "Regen! Met een regenvanger kan ik dit opvangen.", dFire: "Vuur. Warmte. Nu iets om te bakken.",
  dDusk: "De zon zakt in het westen. Volg de zon, zei de stem.", dNight: "Nacht. De sterren zijn zo helder hier. Blijf op het vlot.",
  dMorning: "Dag 2. Ze wachten op ons!", dSurvived: "Twee dagen. Ik ben er nog.",
  dSail: "Daar drijft iets groots… een kist met een zeil erop!",
  dMap: "Een zeildoek en een stuk kaart. Er staat een eiland op, met een kruisje: KAMP.",
  dRespawn: "Ik word wakker op het vlot. Mijn spullen drijven in een ton vlakbij. Snel, voor hij zinkt!",
  dRespawnEmpty: "Ik word wakker op het vlot. Dat was op het nippertje.", dGotBarrel: "Mijn spullen! Gelukkig.",
  dWelcomeBack: "Dag {d}. Nog steeds op het vlot.",
  cardKicker: "Plank to Paradise", cardTitle: "Hoofdstuk 1 voltooid", cardLead: "Je hebt het overleefd op het vlot. Met het zeildoek kun je eindelijk sturen.",
  stDays: "Dagen overleefd", stRaft: "Blokken vlot", stFish: "Vissen gevangen", stScared: "Haai weggejaagd", stDeaths: "Keer flauwgevallen",
  teaserHead: "Volgende keer — Hoofdstuk 2: Zeilen", teaserTxt: "Zet het zeil op en volg de kaart naar het westen. Onderweg drijft een deur voorbij… met daarop iets dat blaft. Of miauwt?",
  cardGo: "Verder dobberen",
};
const EN = {
  title: "Plank to Paradise", menuSub: "Chapter 1 — On the raft", menuSave: "Saved game: day {d}",
  continue: "Continue", resume: "Continue", newGame: "New game", newConfirm: "Sure? Click again: erase the old game",
  ctrl1: "[W][A][S][D] / arrows move · [Space] jump / swim",
  ctrl2: "Mouse to look · [F] or click: use (hold: reel in) · [R] or hold right: remove a block",
  ctrl3: "[Q] / [E] (AZERTY: [A] / [E]) or [1]–[9]: pick · [C] craft · [P] settings",
  keysHud: "[Q]/[E] pick · [F] use · [C] craft · [P] settings",
  settings: "Settings", sens: "Mouse sensitivity", smooth: "Smooth look", invy: "Invert up/down", language: "Language", done: "Done",
  openWith: "Open with [P] or the gear", loading: "Loading…", goals: "Goals",
  intro1: "Somewhere above the ocean. Flight PP-714 shakes.", intro2: "A bang. Screams. Then water — cold, everywhere.", intro3: "You cling to a plank…", introSkip: "Press any key to skip",
  it_hook: "Hook", it_plank: "Plank", it_leaf: "Palm leaf", it_rope: "Rope", it_scrap: "Scrap", it_spear: "Spear", it_knife: "Knife",
  it_campfire: "Campfire", it_catcher: "Rain catcher", it_chest: "Chest", it_fish: "Raw fish", it_cooked: "Cooked fish", it_cup: "Cup",
  it_cupWater: "Cup of water", it_bottle: "Water bottle",
  the_plank: "plank", the_leaf: "palm leaf", the_scrap: "scrap", the_barrel: "barrel", the_crate: "crate", the_lost: "barrel with your things", the_sail: "big crate",
  d_rope: "Braided from palm leaves", d_knife: "Short and quick. Stab the shark up close", d_spear: "Long reach: fishing and scaring the shark",
  d_campfire: "Cook fish, boil seawater in a cup", d_cup: "Boil seawater in it over the fire", d_catcher: "Catches rain to drink", d_chest: "What's inside is never lost",
  needs: "needed", craftTitle: "Craft", craftKeys: "[W]/[S] or mouse to pick · [F] / [Enter] / click to craft · [1]–[7] direct · [C] close",
  chestTitle: "Chest", chestYou: "Carried", chestIn: "In chest", chestEmpty: "Nothing to store yet",
  chestKeys: "[W]/[S] pick · [D]/[→] store · [A]/[←] take · [1] store all · [2] take all · [C] close",
  crafted: "{x} crafted!", cupHint: "Put the cup on the campfire: boil seawater",
  actTakeFish: "take the cooked fish", actTakeCup: "take the cup of boiled water", actGrill: "put the fish on the fire", actBoil: "put the cup of seawater on the fire",
  actCooking: "Cooking… {p}%", actFireIdle: "Put a raw fish or a cup on the fire", actFillCup: "fill your cup", actDrinkCatcher: "drink rainwater",
  actCatcherEmpty: "Rain catcher: wait for rain ({p}%)", actChest: "open the chest", clickDo: "[F] / click: {a}",
  grillTip: "Wait a moment… the fish is cooking", boilTip: "The seawater boils: the salt stays behind",
  fishDone: "The fish is done!", cupDone: "The water has boiled", ateCooked: "Delicious. Cooked fish.", ateRaw: "Raw fish… yuck. Better cook it.", drank: "Ahh, water.",
  hAim: "Aim at floating debris: it lights up", hHookTo: "[F] / click: hook the {x}", hRelease: "Release to throw", hReleaseTo: "Release: hook the {x}",
  hReel: "Hold [F] / the mouse to reel in", hGotSome: "Got it! Hold [F] to reel in", hReeling: "Reeling in… ({n} hooked)", hReelingEmpty: "Reeling in…",
  hWait: "Wait… maybe a fish bites", hFishOn: "A fish! Hold [F] to reel in", fishBite: "A bite! A fish!",
  hRemoving: "Keep holding to remove…", hPlace: "[F] / click: put a plank on the yellow +", hLookPlus: "Look at a + next to the raft",
  hPlaceObj: "[F] / click: place the {x}", hLookCell: "Look at a + on the raft", hStabShark: "[F] / click: stab the shark!", hStabFish: "[F] / click: spear the fish", hSwitchWeapon: "The shark! Pick your spear or knife ([Q]/[E]) and stab!", hNoWeapon: "The shark! Make a knife ([C]) to scare it off",
  hEatRaw: "[F] / click: eat it raw (better: cook it)", hEat: "[F] / click: eat", hDrink: "[F] / click: drink",
  noPlanks: "No planks: hook a few out of the sea first", placeWhere: "Look at a free block on the raft",
  sharkComing: "The shark is heading for the raft!", sharkBiting: "It's biting the raft! Hit it!", blockLost: "A block is gone!", sharkFled: "Hit! The shark flees.",
  spearFish: "Caught with the spear!", splashShark: "In the water! The shark… get back on the raft!", splashSafe: "Splash! The shark is away: swim back fast",
  thirsty: "You're thirsty…", hungry: "You're hungry…", rainStarts: "It's raining", barrelSank: "Your barrel of things has sunk",
  deathTxt: "Everything goes dark…", dayN: "Day {n}",
  goalsStart: "Waking up", goalsCh1: "Chapter 1 — On the raft", gCrate: "Hook the floating crate",
  gSurvive: "Survive 2 days (day {d}/2)", gRaft: "Build a 3×3 raft ({n}/9)", g_spear: "Make a spear", g_scared: "Scare off the shark once", g_cooked: "Cook a fish",
  g_survive_s: "survive 2 days", g_raft_s: "3×3 raft", g_spear_s: "spear", g_scared_s: "shark scared off", g_cooked_s: "fish cooked",
  goalDone: "Goal done: {g}",
  tipCrate: "Aim at the crate and click or press [F]", tipBuild: "Pick the plank and click a + to grow your raft",
  tipKnife: "Press [C]: make a knife (1 scrap, 1 plank)", tipSpear: "Press [C]: make a spear, the shark is coming", tipRaft: "Grow the raft to 3×3",
  tipFire: "Press [C]: make a campfire", tipCook: "Catch a fish (hook in open water or spear) and put it on the fire", tipScare: "Stab the shark when it bites",
  tipCatcher: "A rain catcher ([C]) collects water when it rains", tipChest: "A chest ([C]) keeps your things safe", tipSurvive: "Hold on until sunset on day 2",
  tipThirst: "Thirsty! Make a cup or a rain catcher ([C])", tipBoil: "Boil seawater: put the cup on the campfire", tipRain: "Wait for rain at your rain catcher",
  tipHungry: "Hungry! Catch a fish with the hook or the spear", tipFinish: "Still to do: {list}", tipSail: "Hook the big crate!",
  rCrash: "…kzzt… any other… survivors? …an island… follow the sun… kzzt…",
  rMorning: "…kzzt… we've got a fire… on the beach… we're waiting for you… kzzt…",
  dWake: "I'm alive. Wreckage everywhere… and there's a crate floating.",
  dGoal: "Someone made it. I have to hold on until I find them.",
  dFin: "A fin. It's circling me. Stay out of the water.",
  dSharkBite: "It's biting the raft! Hit it with a spear or a knife. Press [C] to craft.",
  dScared: "It's gone… for now. It will be back.",
  dRain: "Rain! A rain catcher could collect this.", dFire: "Fire. Warmth. Now something to cook.",
  dDusk: "The sun sinks in the west. Follow the sun, the voice said.", dNight: "Night. The stars are so bright out here. Stay on the raft.",
  dMorning: "Day 2. They're waiting for us!", dSurvived: "Two days. I'm still here.",
  dSail: "Something big is floating there… a crate with a sail on it!",
  dMap: "Sail cloth and a piece of a map. It shows an island, with a cross: CAMP.",
  dRespawn: "I wake up on the raft. My things float in a barrel nearby. Quick, before it sinks!",
  dRespawnEmpty: "I wake up on the raft. That was close.", dGotBarrel: "My things! Thank goodness.",
  dWelcomeBack: "Day {d}. Still on the raft.",
  cardKicker: "Plank to Paradise", cardTitle: "Chapter 1 complete", cardLead: "You survived on the raft. With the sail cloth you can finally steer.",
  stDays: "Days survived", stRaft: "Raft blocks", stFish: "Fish caught", stScared: "Shark scared off", stDeaths: "Times passed out",
  teaserHead: "Next time — Chapter 2: Sailing", teaserTxt: "Raise the sail and follow the map west. On the way a door drifts by… with something on it that barks. Or meows?",
  cardGo: "Keep drifting",
};
NL.chestKeys = "[W]/[S] kiezen · [D]/[→] opbergen · [A]/[←] pakken · [1] alles opbergen · [2] alles pakken · [C] sluiten";
const TABLES = { nl: NL, en: EN };
let lang = (navigator.language || "en").toLowerCase().startsWith("nl") ? "nl" : "en";

export const getLang = () => lang;
export function setLang(l) { if (TABLES[l]) { lang = l; document.documentElement.lang = l; } }
export function tr(k, vars) {
  let s = TABLES[lang][k] ?? EN[k] ?? k;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, v) => (vars[v] ?? ""));
  return s.replace(/\[([^\]]+)\]/g, "$1");
}
// fill an element with text where [X] becomes a <kbd> (text nodes only, no innerHTML)
export function fillKeys(node, s) {
  node.replaceChildren();
  for (const part of s.split(/(\[[^\]]+\])/)) {
    if (!part) continue;
    if (part.startsWith("[")) { const k = document.createElement("kbd"); k.textContent = part.slice(1, -1); node.appendChild(k); }
    else node.appendChild(document.createTextNode(part));
  }
}
export const raw = (k, vars) => { let s = TABLES[lang][k] ?? EN[k] ?? k; if (vars) s = s.replace(/\{(\w+)\}/g, (_, v) => (vars[v] ?? "")); return s; };
export function applyStatic() {
  document.documentElement.lang = lang;
  for (const n of document.querySelectorAll("[data-t]")) fillKeys(n, raw(n.dataset.t));
}
