// The "brain map": every part of the company, how they connect, and a plain-language
// explanation of each, plus the build plan. Shown on the dashboard's Brain, Plan and
// Handbook sections. Written for Jarne, in Dutch. Keep it honest and current.

export type NodeKind = "you" | "brain" | "agent" | "business" | "service";

export interface Explanation {
  /** Wat is het, in één of twee zinnen. */
  what: string;
  /** Hoe werkt het: korte stappen. */
  how: string[];
  /** Waar zie je het op het dashboard. */
  where: string;
  /** Wat moet Jarne doen (leeg = niets). */
  you?: string;
}

export interface BrainNode {
  id: string;
  kind: NodeKind;
  label: string;
  explain: Explanation;
}

export const NODES: BrainNode[] = [
  {
    id: "you",
    kind: "you",
    label: "Jij (Jarne)",
    explain: {
      what: "De eigenaar. Jij beslist over alles wat geld kost of risico heeft, en je geeft de richting aan.",
      how: [
        "Agents vragen jouw akkoord voor uitgaven boven de limiet, het stoppen van een bedrijf of kanaal en echt geld beleggen; nieuwe accounts, zichtbare wijzigingen en banrisico beslissen ze sinds 22 dec zelf (nooit tegen de regels van een platform).",
        "Je keurt goed of af op het dashboard (Overzicht → Beslissingen) of via Telegram.",
        "Je kunt met elke agent praten in Chat en ze opdrachten geven.",
        "Elke ochtend om 07:00 krijg je de briefing van de CEO Agent.",
      ],
      where: "Overzicht → Beslissingen, en Chat.",
    },
  },
  {
    id: "brain",
    kind: "brain",
    label: "Het brein",
    explain: {
      what: "Het hart van het systeem: één gedeeld geheugen en één takenlijst voor alle agents.",
      how: [
        "Alles wat een agent doet, verkoopt of uitgeeft wordt opgeslagen in de database. Daardoor klopt de briefing en dit dashboard.",
        "Werk loopt als taken in een wachtrij. Elke 15 seconden pakt het systeem de volgende taak op.",
        "Mislukt een taak, dan probeert de Debug Agent het opnieuw: na 2, 4, 8 minuten. Lukt het 3 keer niet, dan krijg jij een melding met de oorzaak.",
        "Het gedeelde geheugen bewaart wat werkt: wat verkoopt, welke fouten opgelost zijn, jouw beslissingen. Elke agent leest dit voor hij begint.",
        "Een harde dagelijkse limiet op Claude-kosten voorkomt dat er ongemerkt te veel wordt uitgegeven.",
      ],
      where: "Geheugen (wat er geleerd is), Activiteit (alles wat er gebeurt), Problemen (wat mislukt).",
    },
  },
  {
    id: "agent:ceo",
    kind: "agent",
    label: "CEO Agent",
    explain: {
      what: "De leidinggevende: kijkt naar alle bedrijven tegelijk en houdt jou op de hoogte.",
      how: [
        "Elke dag om 07:00 verzamelt hij wat verdiend, uitgegeven, gelukt en mislukt is, en stuurt een korte briefing via Telegram.",
        "Elke briefing begint met de vraag of een bedrijf dichter bij de eerste euro kwam.",
        "In 'Praat met de CEO' denkt hij met je mee; elk gesprek eindigt in een plan per agent. Geld, stoppen en echt beleggen blijven jouw beslissing.",
      ],
      where: "Praat met de CEO, en Agents → CEO Agent.",
    },
  },
  {
    id: "agent:debug",
    kind: "agent",
    label: "Debug Agent",
    explain: {
      what: "De technische bewaker: houdt alles draaiende.",
      how: [
        "Elke 30 minuten controleert hij alle taken.",
        "Mislukte taken probeert hij opnieuw; vastgelopen taken (bijvoorbeeld na een herstart) zet hij terug.",
        "Wat 3 keer mislukt, meldt hij aan jou, met de waarschijnlijke oorzaak en de oplossing.",
        "Hij waarschuwt als de dagelijkse Claude-limiet bijna bereikt is.",
      ],
      where: "Problemen, en Agents → Debug Agent.",
    },
  },
  {
    id: "agent:etsy-pod",
    kind: "agent",
    label: "Etsy-agent",
    explain: {
      what: "Runt de Etsy-winkel: bedenkt ontwerpen en zet ze op mokken, T-shirts, hoodies, totebags en posters.",
      how: [
        "Elke dag om 10:00 kiest hij cadeau-niches (beroepen, hobby's, mijlpalen) en leest eerst in het gedeelde brein wat werkt.",
        "Per idee tekent Claude één ontwerp; het systeem controleert dat niets van de rand valt.",
        "Hij zet elk ontwerp op tot 3 producten die erbij passen (standaard), elk een eigen listing met maten en kleuren om uit te kiezen, met een eigen prijs per maat.",
        "Per product maakt hij de printbestanden: rond de mok, op de borst van een shirt, gecentreerd op een tas of poster, met witte inkt op donkere kleuren.",
        "Hij zet de listings als concept op Etsy met Printful-foto's per kleur, en vraagt jouw akkoord voor de listingkosten.",
        "Bij een verkoop bestelt hij bij Printful precies de maat en kleur die de klant koos.",
        "Welke producten actief zijn zie je bij Overzicht → Systemen → Productaanbod. Een product staat uit als er in Etsy nog geen verzendprofiel voor is.",
      ],
      where: "Bedrijven → Etsy-winkel (producten, verkopen) en Chat → Etsy-agent.",
      you: "Vraag nieuwe ontwerpen in Chat, bijvoorbeeld: \"Maak 5 mokken voor verpleegkundigen\".",
    },
  },
  {
    id: "agent:kdp-coloring",
    kind: "agent",
    label: "Kleurboek-agent",
    explain: {
      what: "Maakt kinderkleurboeken voor Amazon KDP.",
      how: [
        "Hij kiest een thema dat ouders zoeken (bijvoorbeeld dinosaurussen voor peuters) en bedenkt titel, beschrijving en 7 zoekwoorden.",
        "Hij tekent 30 kleurplaten met dikke lijnen. Claude bekijkt elke pagina en keurt hem af bij fouten; een afgekeurde pagina wordt opnieuw getekend.",
        "Hij maakt het binnenwerk (8,5 × 11 inch, elke tekening met een lege achterkant) en de omslag met de juiste rugbreedte.",
        "Hij zet alles in een uploadpakket met alle velden voor het KDP-formulier. Uploaden doe jij: Amazon heeft daar geen koppeling voor.",
      ],
      where: "Bedrijven → Kleurboeken, en Chat → Kleurboek-agent.",
      you: "Zeg wanneer hij een boek mag maken (kost ongeveer €0,50 aan Claude per boek).",
    },
  },
  {
    id: "agent:marketing",
    kind: "agent",
    label: "Marketing-agent",
    explain: {
      what: "Zet de goedgekeurde video's op het juiste moment online en houdt bij wat gevonden wordt.",
      how: [
        "Elk uur kijkt hij welke video's klaar zijn; een tweede controle bekijkt beeld, tekst en feiten voor iets online gaat.",
        "Vaste momenten: What If 12:45 en 17:30, The Sticks 19:45, RoamGem 12:15 en 19:45, PlotFlight 21:00.",
        "Per site is er een eigen marketing-agent (RoamGem, PlotFlight, Crash Explainer, Datawinkel) die elke nacht de zoekcijfers leest en één verbetering test.",
      ],
      where: "Marketing & SEO, Video's, en Chat → Marketing-agent.",
    },
  },
  {
    id: "biz:etsy-pod",
    kind: "business",
    label: "Etsy-winkel",
    explain: {
      what: "Print-on-demand mokken op Etsy. Jij koopt geen voorraad: een mok wordt pas gemaakt als iemand hem koopt.",
      how: [
        "Een klant koopt een mok op Etsy (€19,99 + verzending).",
        "Printful krijgt de bestelling automatisch, print de mok en verstuurt hem.",
        "Printful rekent de kostprijs af van jouw kaart; de verkoopprijs komt via Etsy bij jou.",
        "Na kosten blijft er ongeveer €8 per mok over (schatting).",
      ],
      where: "Bedrijven → Etsy-winkel.",
    },
  },
  {
    id: "biz:kdp-coloring",
    kind: "business",
    label: "Kleurboeken",
    explain: {
      what: "Kinderkleurboeken als paperback op Amazon, gedrukt wanneer iemand bestelt.",
      how: [
        "De kleurboek-agent maakt het boek; jij uploadt het in KDP (maximaal een paar nieuwe boeken per dag).",
        "Amazon drukt en verstuurt elk boek zelf.",
        "Jij krijgt 60% van de prijs min de drukkosten: ongeveer $3 per boek bij $7,99 (schatting, check de KDP-calculator).",
      ],
      where: "Bedrijven → Kleurboeken.",
    },
  },
  {
    id: "biz:dropshipping",
    kind: "business",
    label: "Dropshipping",
    explain: {
      what: "Webwinkels met trending producten die de leverancier zelf verstuurt. Gepland voor fase 3.",
      how: [
        "Een agent zoekt producten, bouwt de winkel en schrijft advertenties.",
        "Bezoekers komen vooral via betaalde advertenties: daar is budget voor nodig, met een harde limiet.",
      ],
      where: "Bedrijven → Dropshipping.",
    },
  },
  {
    id: "biz:cartoon-content",
    kind: "business",
    label: "The Sticks",
    explain: {
      what: "YouTube-kanaal: een tekenfilmserie over één familie. Elke Short is één levensles uit een klein familiemoment.",
      how: [
        "Claude maakt de aflevering in de nacht; na de controle gaat ze vanzelf online om 19:45.",
        "Inkomsten uit YouTube-advertenties zodra het kanaal de drempel haalt.",
      ],
      where: "Alle bedrijven → The Sticks, en Video's.",
    },
  },
  {
    id: "biz:black-box-files",
    kind: "business",
    label: "History's Bad Endings",
    explain: {
      what: "YouTube-kanaal met lange, getekende video's die beruchte heersers en hun einde vergelijken (sinds 29 dec; daarvoor The Black Box Files).",
      how: [
        "Elk feit uit minstens twee bronnen; het beeld vertelt het verhaal ook zonder geluid.",
        "Jij ziet film en thumbnail van deel 1 voor er iets online gaat.",
      ],
      where: "Alle bedrijven → History's Bad Endings, en Video's.",
    },
  },
  {
    id: "biz:beleggen",
    kind: "business",
    label: "Beleggen",
    explain: {
      what: "Oefenen met beleggen op papier: een rustige belegger met brede fondsen, en een wekelijkse zoektocht naar sterke bedrijven.",
      how: [
        "De rustige belegger verdeelt een oefenbedrag volgens het profiel Groei, houdt het in balans en legt elke beslissing uit.",
        "Elke zondag zoekt de radar in de grote beursbedrijven van de VS en Europa, met uitleg en risico's.",
        "Er gaat geen echt geld in; dat beslis jij, met een concreet plan op 16 februari 2027.",
      ],
      where: "Beleggen (in het menu Proeven).",
    },
  },
  {
    id: "biz:roadgem",
    kind: "business",
    label: "RoamGem",
    explain: {
      what: "Je roadtrip-planner op roamgem.com: een route per dag, verborgen plekken onderweg, kosten en slaapplekken.",
      how: [
        "Bezoekers komen via reclame op Instagram en Facebook, YouTube en zoekmachines, vaak op een kant-en-klare trip.",
        "Inkomsten: de Trip pass (€4,99), Plus (€9 per maand) en commissie op boekingen.",
        "Elk uur leest de RoamGem-agent hoeveel echte bezoekers een trip plannen, een aanbod openen en betalen.",
      ],
      where: "RoamGem (in het menu).",
    },
  },
  {
    id: "svc:claude",
    kind: "service",
    label: "Claude (AI)",
    explain: {
      what: "Het denkvermogen van alle agents: ideeën, ontwerpen, teksten, controles en chat.",
      how: [
        "Elke aanvraag wordt geteld en de kosten worden opgeslagen.",
        "Boven de dagelijkse limiet stoppen de agents met Claude tot middernacht.",
      ],
      where: "Overzicht → Claude-budget vandaag en Overzicht → Systemen.",
    },
  },
  {
    id: "svc:etsy",
    kind: "service",
    label: "Etsy",
    explain: {
      what: "De marktplaats waar de mokken verkocht worden.",
      how: [
        "Gekoppeld: het systeem zet nieuwe listings als concept op Etsy, vraagt jouw akkoord om te publiceren en haalt elk uur listings, bezoeken en verkopen op.",
        "Listings die je zelf plaatst (bijvoorbeeld via Printful) worden ook opgehaald; die bestellingen laat het aan Printful zelf over.",
      ],
      where: "Overzicht → Systemen → Etsy, en Bedrijven → Etsy-winkel.",
    },
  },
  {
    id: "svc:pinterest",
    kind: "service",
    label: "Pinterest",
    explain: {
      what: "Een zoekmachine voor ideeën: mensen zoeken er cadeaus. Elke pin linkt naar een product in je winkel.",
      how: [
        "Je koppelt je Pinterest-bedrijfsaccount één keer; daarna vraagt de marketing-agent één keer jouw akkoord om te starten.",
        "Elke dag om 18:00 pint hij een paar live Etsy-listings (standaard 3), de meest gefavoriete eerst, nooit twee keer dezelfde.",
        "Claude schrijft per pin een zoekvriendelijke titel en beschrijving en kiest een bord (bijvoorbeeld 'Gifts for Nurses'); ontbreekt het bord, dan maakt hij het.",
        "Bij de wekelijkse review vergelijkt hij de bezoeken van gepinde en niet-gepinde listings.",
      ],
      where: "Overzicht → Systemen → Pinterest, Activiteit, en Bedrijven → Etsy-winkel → Marketing.",
      you: "Pinterest-bedrijfsaccount en een app op developers.pinterest.com maken (ik help), dan koppelen.",
    },
  },
  {
    id: "svc:meta",
    kind: "service",
    label: "Instagram + Facebook",
    explain: {
      what: "De koppeling waarmee het Brain reels plaatst en de RoamGem-reclame opvolgt.",
      how: [
        "Reels voor RoamGem en PlotFlight gaan na de controle vanzelf online.",
        "De reclame blijft binnen €8 per dag en €168 in totaal; bij een probleem wordt ze gepauzeerd en krijg jij een bericht.",
      ],
      where: "Video's, en RoamGem → Reclametest.",
    },
  },
  {
    id: "svc:printful",
    kind: "service",
    label: "Printful",
    explain: {
      what: "Print en verstuurt de mokken. Gekoppeld aan je Etsy-winkel, zodat bestellingen automatisch doorkomen.",
      how: [
        "Nu: jij hebt de ontwerpen als sjablonen in Printful gezet.",
        "Automatisch (later, met een Printful-sleutel op de server): het systeem maakt mockups en bestellingen.",
      ],
      where: "Overzicht → Systemen → Printful, en Bouwplan.",
      you: "Printful aan Etsy koppelen zodra de winkel open is.",
    },
  },
  {
    id: "svc:kdp",
    kind: "service",
    label: "Amazon KDP",
    explain: {
      what: "Amazons zelfpublicatie-platform voor de kleurboeken.",
      how: [
        "Er is geen koppeling om automatisch te publiceren: jij uploadt elk boek in het KDP-formulier.",
        "De agent levert alle bestanden en alle velden in de juiste volgorde.",
      ],
      where: "Bedrijven → Kleurboeken, en Bouwplan.",
      you: "Een KDP-account aanmaken (kdp.amazon.com).",
    },
  },
  {
    id: "svc:telegram",
    kind: "service",
    label: "Telegram",
    explain: {
      what: "Je berichtenkanaal met het bedrijf: ochtendbriefing, meldingen en goedkeuren met /approve.",
      how: ["Alleen berichten uit jouw chat worden geaccepteerd, zodat niemand anders iets kan goedkeuren."],
      where: "Meer → Telegram.",
    },
  },
  {
    id: "svc:database",
    kind: "service",
    label: "Database",
    explain: {
      what: "Waar alles bewaard wordt: taken, logboek, verkopen, kosten, producten, chats en het gedeelde brein.",
      how: ["PostgreSQL. Draait bij Railway."],
      where: "Overzicht → Systemen → Database.",
    },
  },
  {
    id: "svc:server",
    kind: "service",
    label: "Server (online)",
    explain: {
      what: "De computer waarop het systeem 24/7 draait, zodat agents ook werken als jij slaapt en dit dashboard altijd bereikbaar is.",
      how: [
        "Het draait op Railway, met de database erbij.",
        "Na elke wijziging start het opnieuw; onderbroken taken worden vanzelf hervat.",
      ],
      where: "Het brein → Server (online).",
    },
  },
];

/** Who is connected to whom on the map. Dashed when one end hasn't started yet. */
export const EDGES: [string, string][] = [
  ["you", "brain"],
  ["you", "svc:telegram"],
  ["brain", "agent:ceo"],
  ["brain", "agent:debug"],
  ["brain", "agent:etsy-pod"],
  ["brain", "agent:kdp-coloring"],
  ["brain", "svc:claude"],
  ["brain", "svc:database"],
  ["brain", "svc:server"],
  ["agent:ceo", "svc:telegram"],
  ["brain", "agent:marketing"],
  ["agent:marketing", "biz:etsy-pod"],
  ["agent:marketing", "svc:pinterest"],
  ["agent:marketing", "svc:meta"],
  ["agent:marketing", "biz:kdp-coloring"],
  ["agent:etsy-pod", "biz:etsy-pod"],
  ["agent:kdp-coloring", "biz:kdp-coloring"],
  ["biz:etsy-pod", "svc:etsy"],
  ["biz:etsy-pod", "svc:printful"],
  ["biz:kdp-coloring", "svc:kdp"],
  ["brain", "biz:dropshipping"],
  ["brain", "biz:cartoon-content"],
  ["brain", "biz:black-box-files"],
  ["brain", "biz:beleggen"],
  ["brain", "biz:roadgem"],
];

export type PlanStatus = "done" | "doing" | "todo" | "parked";

export interface PlanItem {
  id: string;
  phase: string;
  title: string;
  detail: string;
  owner: "jarne" | "systeem";
  /** Starting status; Jarne's own steps can be ticked off on the dashboard. */
  status: PlanStatus;
  /** Map node this step unlocks (its status shows "done" steps). */
  node?: string;
}

// 31 Dec (Jarne: "echt gewoon alles is up-to-date"): rewritten for the businesses that run. Steps only Jarne can do live in
// Mijn to-do (lib/brainTodo.ts), which proves itself from the live state; here only the big line per business.
export const PLAN: PlanItem[] = [
  { id: "core", phase: "Fundament", title: "Server, database, takenwachtrij en logboek", detail: "Alles wat agents doen wordt opgeslagen; mislukte taken worden opnieuw geprobeerd.", owner: "systeem", status: "done" },
  { id: "budget", phase: "Fundament", title: "Kostenbewaking en dagelijkse Claude-limiet", detail: "Elke Claude-aanvraag wordt geteld; boven de limiet stoppen de agents.", owner: "systeem", status: "done" },
  { id: "approvals", phase: "Fundament", title: "Goedkeuringen voor geld", detail: "Uitgaven boven €20 wachten op jouw ja (dashboard of Telegram).", owner: "systeem", status: "done" },
  { id: "ceo", phase: "Fundament", title: "CEO Agent: ochtendbriefing en gesprekken", detail: "Elke dag 07:00 een briefing; in 'Praat met de CEO' eindigt elk gesprek in een plan.", owner: "systeem", status: "done" },
  { id: "brein", phase: "Fundament", title: "Tweede brein", detail: "Al je regels en beslissingen als korte notities per onderwerp, die elke agent leest (29 dec).", owner: "systeem", status: "done" },
  { id: "customers", phase: "Fundament", title: "Bericht bij elke betaling", detail: "Een eerste klant staat meteen op Telegram en op het dashboard, met controle van betaling, toegang en mail (29 dec).", owner: "systeem", status: "done" },
  { id: "archive", phase: "Fundament", title: "Archief voor gestopte bedrijven", detail: "Etsy, eBay, dropshipping, clipping, kleurboeken en copy-trade uit de dagelijkse pagina's; cijfers bewaard (31 dec).", owner: "systeem", status: "done" },
  { id: "zivnost", phase: "Fundament", title: "Handelsvergunning (živnost)", detail: "Aanvragen op rzp.gov.cz met Bank iD, ongeveer 30 minuten en 800 Kč. De uitleg staat in Mijn to-do.", owner: "jarne", status: "todo" },
  { id: "rg-live", phase: "RoamGem", title: "Site live in 6 talen, met betalingen", detail: "Planner, verborgen plekken, kosten per dag, Plus en Trip pass.", owner: "systeem", status: "done", node: "biz:roadgem" },
  { id: "rg-ads", phase: "RoamGem", title: "Reclametest op Instagram en Facebook", detail: "€8 per dag, hoogstens €168, tot rond 12 januari. Een nieuwe video zie jij altijd eerst.", owner: "systeem", status: "doing" },
  { id: "rg-videos", phase: "RoamGem", title: "Tom en Nina: elke dag 2 video's", detail: "31 tabbladen tegenover 1 plan; elke video toont een echt geplande trip.", owner: "systeem", status: "doing" },
  { id: "rg-first", phase: "RoamGem", title: "Eerste betaling", detail: "Advertentiebezoekers langer laten blijven en zelf een trip laten plannen; nu vertrekken de meesten binnen 10 seconden.", owner: "systeem", status: "doing" },
  { id: "rg-ads2", phase: "RoamGem", title: "Twee nieuwe advertenties", detail: "Eén bestemming per video, met de route op de kaart en de link naar precies die trip. Eerst naar jou.", owner: "systeem", status: "todo" },
  { id: "pf-live", phase: "PlotFlight", title: "Site, betaallinks en bestelpad", detail: "plotflight.com, ook in het Nederlands; perceel $99, huis $49, film door het huis $149.", owner: "systeem", status: "done", node: "biz:plotflight" },
  { id: "pf-ads", phase: "PlotFlight", title: "Google-proef", detail: "€8 per dag, hoogstens €168, tot 17 januari: grond in Texas, Florida en Montana, plus Vlaanderen en Nederland.", owner: "systeem", status: "doing" },
  { id: "pf-mails", phase: "PlotFlight", title: "Mails naar kleine grondkantoren", detail: "Elke werkdag nieuwe kantoren, elk adres en elke mail gecontroleerd.", owner: "systeem", status: "doing" },
  { id: "pf-social", phase: "PlotFlight", title: "YouTube en Instagram", detail: "Sinds 30 december: korte films met ruimte voor een bijzonder huis of stuk land.", owner: "systeem", status: "doing" },
  { id: "pf-euro", phase: "PlotFlight", title: "Prijzen in euro", detail: "Klaar gezet voor Vlaanderen en Nederland; wacht op de Stripe-sleutel in Railway.", owner: "systeem", status: "todo" },
  { id: "pf-first", phase: "PlotFlight", title: "Eerste bestelling", detail: "Van bezoek of mail naar een betaalde film.", owner: "systeem", status: "doing" },
  { id: "ce-live", phase: "Crash Explainer", title: "Site, bestelpad en levering", detail: "$390 per video, met bevestiging en levering per mail.", owner: "systeem", status: "done", node: "biz:crash-explainer" },
  { id: "ce-mail", phase: "Crash Explainer", title: "Nieuwe eerste mail", detail: "Korter en met een concreet voorbeeld (30 dec); de vorige mails kregen geen antwoord.", owner: "systeem", status: "doing" },
  { id: "ce-more", phase: "Crash Explainer", title: "Beslissen over meer mails", detail: "15 januari, met echte cijfers: bij minstens 1 antwoord per 100 mails.", owner: "systeem", status: "todo" },
  { id: "yt-whatif", phase: "YouTube", title: "What If in de nieuwe stijl", detail: "2 per dag; op 3 januari vergeleken met de oude stijl.", owner: "systeem", status: "doing", node: "biz:whatif" },
  { id: "cartoon", phase: "YouTube", title: "The Sticks: elke dag een levensles", detail: "Elke avond om 19:45, in de goedgekeurde stijl.", owner: "systeem", status: "doing", node: "biz:cartoon-content" },
  { id: "yt-bad", phase: "YouTube", title: "History's Bad Endings, deel 1", detail: "Vier heersers in één lange film; wordt afgewerkt en gaat eerst naar jou.", owner: "systeem", status: "doing", node: "biz:black-box-files" },
  { id: "yt-decide", phase: "YouTube", title: "Beslissen welke kanalen blijven", detail: "17 februari 2027, met de cijfers van twee maanden.", owner: "systeem", status: "todo" },
  { id: "pod-1", phase: "Podcast", title: "The Slow Lamplighter, aflevering 1", detail: "Staat sinds 30 december op Spotify.", owner: "systeem", status: "done", node: "biz:slow-lamplighter" },
  { id: "pod-2", phase: "Podcast", title: "Aflevering 2 (The Night Mail) op Spotify zetten", detail: "Geluid, afbeelding en teksten staan sinds 31 december in de chat; toevoegen op creators.spotify.com.", owner: "jarne", status: "todo", node: "biz:slow-lamplighter" },
  { id: "pod-3", phase: "Podcast", title: "Aflevering 3 (The Lighthouse) op Spotify zetten", detail: "Geluid, afbeelding en teksten staan sinds 31 december in de chat; toevoegen op creators.spotify.com, een paar dagen na aflevering 2. Betaalde abonnementen kunnen pas vanaf 3 afleveringen.", owner: "jarne", status: "todo", node: "biz:slow-lamplighter" },
  { id: "pod-judge", phase: "Podcast", title: "Oordeel", detail: "28 februari 2027: 100 luisteraars en 100 uur per maand, of stoppen.", owner: "systeem", status: "todo" },
  { id: "game-rally", phase: "Games", title: "Nordlight Rally bouwen", detail: "Seizoen, kwalificatie, rivalen, rem op de telefoon; door jou gespeeld en goedgekeurd (30 dec).", owner: "systeem", status: "done", node: "biz:games" },
  { id: "game-submit", phase: "Games", title: "Nordlight Rally indienen op CrazyGames", detail: "Covers, video's en antwoorden worden klaargezet; daarna dienen we samen in.", owner: "systeem", status: "doing" },
  { id: "apify-1", phase: "Datawinkel", title: "Top Sights Ranked in de Apify Store", detail: "Betaald per resultaat; kopers vinden de robot zelf.", owner: "systeem", status: "done", node: "biz:apify-store" },
  { id: "apify-2", phase: "Datawinkel", title: "Places Along a Route", detail: "Gebouwd; wacht op een lege GitHub-repository.", owner: "systeem", status: "todo" },
  { id: "inv-form", phase: "Beleggen", title: "Jouw situatie invullen", detail: "Inkomen, vaste kosten, noodpot, schulden, horizon en belasting; op de pagina Beleggen.", owner: "jarne", status: "todo", node: "biz:beleggen" },
  { id: "inv-agent", phase: "Beleggen", title: "Beleggingsagent", detail: "Volgt fondsen, bedrijven, goud en crypto, met bron bij elk cijfer.", owner: "systeem", status: "doing", node: "biz:beleggen" },
];
