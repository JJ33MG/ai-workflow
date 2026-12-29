// RoamGem's road to launch: every step for the soft and the hard launch, who does it (Jarne or
// Claude), and ideas for later. Steps that RoamGem can report on tick themselves off from its
// daily numbers; the rest Jarne ticks on the dashboard (kept in the setting below).
import { businessById, isActiveBusiness, statusLine } from "./businesses.js";
import type { RoutifyStats } from "./integrations/routify.js";
import type { TodoLive, TodoLiveKey } from "./lib/todoLive.js";
import { rankTodos, type TodoPriority } from "./dashboard/js/todoPriority.js";

/** waiting: Jarne applied and waits for a partner or service to approve. */
export type LaunchStatus = "todo" | "doing" | "waiting" | "done";
export type LaunchStage = "soft" | "hard";
export type LaunchOwner = "jarne" | "claude";

/** What RoamGem reports about its own setup (since 22 Nov 2026; older numbers lack it). */
export type RoamGemSetup = {
  setup?: { mapsStatic?: string; stripe?: boolean; partners?: string[]; adminEmails?: boolean; metaCapi?: boolean };
  /** Not from RoamGem: the Brain's ads watcher can read the RoamGem ad account (agents/roamgemAds.ts), added by the dashboard. */
  adsAccount?: boolean;
  /** Not from RoamGem: the Brain built and started the paid test (agents/roamgemAdsManager.ts), added by the dashboard. */
  adsStarted?: boolean;
  gems?: { library: number; seedSearches: number; seedBudget: number };
};

export interface LaunchItem {
  id: string;
  stage: LaunchStage;
  owner: LaunchOwner;
  title: string;
  detail: string;
  status: LaunchStatus;
  /** Where to go (sign-up page, settings). */
  link?: string;
  /** Short how-to, in order. */
  steps?: string[];
  /** A document on the dashboard's Docs page with the same steps (src/lib/docsPage.ts). */
  doc?: string;
  /** Done as soon as RoamGem's numbers say so. */
  doneWhen?: (s: RoamGemSetup) => boolean;
  /**
   * Done only when this live check (lib/todoLive.ts) proves it; a manual tick does not count (Jarne, 22 Dec). With a
   * doneWhen as well, both must hold.
   */
  liveCheck?: TodoLiveKey;
}

export const LAUNCH_KEY = "routify.launch";

const partner = (...ids: string[]) => (s: RoamGemSetup) => ids.some((id) => s.setup?.partners?.includes(id));

export const LAUNCH: LaunchItem[] = [
  // This week (Jarne, 21 Dec: "roadgem wil ik deze week live krijgen en echt marketing beginnen pushen"; "zet het in mijn
  // to-do-lijst, met de correcte links"): what only he can do, first on "Mijn to-do", in the order that brings money
  // soonest. Same list with sources: docs/jarne-todo-21dec.md (doc "jarne-week").
  { id: "j-trippass", stage: "soft", owner: "jarne", status: "todo", doc: "jarne-week", title: "Zelf één Trip pass kopen als test van de kassa, daarna terugbetalen (10 min)",
    detail: "Vóór we bezoekers sturen: bewijs dat betalen echt werkt. Terugbetalen: https://dashboard.stripe.com/payments → de betaling → Refund. Stripe staat live sinds 27 nov (Managed Payments, Trip pass €4,99), maar er is nog geen echte betaling van een klant.",
    link: "https://roamgem.com/plan",
    steps: ["Open https://roamgem.com/plan in een privévenster, plan een trip (bv. München → Venetië) en klik op de Trip pass van €4,99.", "Betaal met je eigen kaart. Na de betaling moet de trip volledig opengaan (alle gems, geen slot).", "Kijk in Stripe of de betaling er staat: https://dashboard.stripe.com/payments (bovenaan het RoamGem-account).", "Werkt iets niet: screenshot naar Claude. Werkt alles: betaling terugstorten via de knop Refund op die betaling, en hier Klaar."] },
  // j-w-share (WhatsApp to friends, a Facebook camper group, r/SideProject) and j-testers (testers via Facebook groups)
  // retired 23 Dec: they needed Jarne's personal accounts (rule "No personal accounts", Jarne, 22 Dec: "ik ga dat ook
  // niet met mijn eigen account doen"). RoamGem reaches people through its own pages, SEO and the paid test instead;
  // test/personal-accounts.test.ts fails when an open step of Jarne asks for his own accounts again.
  { id: "j-w-gsc", stage: "soft", owner: "jarne", status: "todo", doc: "jarne-week", title: "RoamGem in Google Search Console zetten (roamgem.com, 10 min, gratis)",
    detail: "Google is de grootste bron voor de kostenpagina's (60+ routes in 6 talen). Bing staat al sinds 5 dec; Google nog niet. Een domeineigendom (alle pagina's, ook www) kan alleen met een DNS-record, en roamgem.com staat bij Cloudflare, dus Google zet dat zelf met één login.",
    link: "https://search.google.com/search-console/welcome",
    steps: ["Open https://search.google.com/search-console/welcome en log in met je Google-account.", "Kies links 'Domain' (Domein), typ roamgem.com (zonder https://) → Continue.", "Google toont 'Verify domain ownership via DNS record'. Staat Cloudflare in de lijst: kies Cloudflare → Start verification → log in bij Cloudflare → Authorize. Zo niet: kopieer de TXT-waarde (google-site-verification=…), open https://dash.cloudflare.com → roamgem.com → DNS → Records → Add record: Type TXT, Name @, Content = die waarde → Save, en klik in Google op Verify (kan tot een dag duren).", "Daarna links Sitemaps → typ sitemap.xml (dus https://roamgem.com/sitemap.xml) → Submit.", "Laat het DNS-record staan, anders vervalt de verificatie. Gegevens verschijnen na een paar dagen."] },
  { id: "j-w-indexnow", stage: "soft", owner: "jarne", status: "todo", doc: "jarne-week", liveCheck: "indexNow", title: "INDEXNOW_KEY op Railway zetten (2 min)",
    detail: "Dan meldt RoamGem bij elke deploy zelf alle nieuwe pagina's aan Bing en de andere IndexNow-zoekmachines (Bing voedt ook ChatGPT-zoeken). De code staat er al; alleen de sleutel ontbreekt. De sleutel is geen geheim: hij staat straks publiek op roamgem.com.",
    link: "https://railway.com/project/b1ed4444-48a6-4e40-ad44-f4142df4f6b2/service/180b3298-1101-43ef-82a7-75e605097d50/variables",
    steps: ["Open Railway: project RoamGem (renewed-growth) → service roamgem → Variables (de link hierboven).", "New Variable: naam INDEXNOW_KEY, waarde 1b14c814ddd288512dff0b75892c0899 (door Claude gemaakt: 32 tekens, alleen letters en cijfers, zoals IndexNow vraagt) → Add.", "Klik bovenaan Deploy in de balk met de wijzigingen.", "Controle na de deploy: https://roamgem.com/1b14c814ddd288512dff0b75892c0899.txt toont dezelfde 32 tekens. Een minuut na de start stuurt RoamGem de nieuwe adressen; in Bing Webmaster Tools (https://www.bing.com/webmasters) → IndexNow zie je ze binnenkomen."] },
  { id: "j-w-resend", stage: "soft", owner: "jarne", status: "todo", doc: "jarne-week", liveCheck: "resendDns", title: "Resend-domein herstellen: elke RoamGem-mail faalt nu (10 min)",
    detail: "Check 22 dec: send.roamgem.com heeft geen MX- en geen TXT-record, dus elke mail van RoamGem faalt: wachtwoord vergeten, de aankoopbevestiging met de triplink en 'mail me deze trip'. Records zetten in Cloudflare: https://dash.cloudflare.com. Verdwijnt vanzelf zodra de DNS het MX- en het SPF-record toont (controle: https://dns.google/resolve?name=send.roamgem.com&type=MX). Resend kan de records zelf in Cloudflare zetten. Je mailbox hello@roamgem.com blijft werken: Resend gebruikt alleen het subdomein send.roamgem.com en resend._domainkey.",
    link: "https://resend.com/domains",
    steps: ["Open https://resend.com/domains en klik op roamgem.com.", "Klik 'Sign in to Cloudflare', log in en Authorize: Resend zet de records zelf (Domain Connect). Lukt dat niet, zet ze met de hand in https://dash.cloudflare.com → roamgem.com → DNS → Records, met de waarden die Resend toont: MX, Name send, Mail server feedback-smtp.….amazonses.com, Priority 10; TXT, Name send, Content v=spf1 include:amazonses.com ~all; TXT, Name resend._domainkey, Content p=… (Proxy uit). Typ bij Name alleen send of resend._domainkey, niet '.roamgem.com' erachter: dat is de meest voorkomende fout.", "Staat er al een oud record met dezelfde naam (send of resend._domainkey) met een andere waarde: verwijder het oude.", "Terug in Resend: Verify DNS records / Restart verification. Na een paar minuten moet er Verified staan.", "Nog geen RESEND_API_KEY op Railway (service roamgem → Variables)? Maak er een op https://resend.com/api-keys (Sending access, domein roamgem.com) en plak hem daar direct, nooit in een chat; daarna Deploy."] },
  // Soft launch: real people can use it and pay, with a small group of testers (target mid-December).
  { id: "j-travelpayouts", stage: "soft", owner: "jarne", status: "done", title: "Aanmelden bij Travelpayouts", detail: "Klaar (26 nov). Goedgekeurd: Tiqets, Klook, Localrent, GetRentacar, Airalo en meer. Op RoamGem staan nu: Tiqets (tickets per stad), Localrent (huurauto) en Airalo (eSIM buiten de EU). Je project wordt nog nagekeken; nieuwe merken komen vanzelf bij Programs.",
    link: "https://app.travelpayouts.com/programs" },
  { id: "j-tp-check", stage: "soft", owner: "jarne", status: "todo", title: "Travelpayouts: kijk of de testkliks binnenkomen", detail: "Ga naar https://app.travelpayouts.com en open Statistics (links). Zie je op 26 nov kliks voor Tiqets en Klook? Dan telt alles goed. Zo niet: stuur Claude een screenshot.",
    link: "https://app.travelpayouts.com/" },
  { id: "j-stay22", stage: "soft", owner: "jarne", status: "done", title: "Stay22 (slaapplekken)", detail: "Klaar (29 nov): affiliate-ID roamgem staat in RoamGem; elke klik op een slaapplek (hotel, camping, vakantiehuis) loopt via Stay22 en levert commissie op. De API-sleutel staat in Railway (STAY22_API_TOKEN) voor de cijfers later.",
    link: "https://www.stay22.com/",
    steps: ["Klik Sign up / Get started, kies 'Creator' of 'Publisher'.", "Vul de website in: https://routify-preview-production.up.railway.app.", "Zoek in het dashboard je 'Allez'-link of affiliate-ID en zet die in Railway (routify-preview, Variables) als STAY22_DEEPLINK; vraag Claude welk formaat met {url}."] },
  { id: "j-booking", stage: "soft", owner: "jarne", status: "waiting", title: "Booking.com (via CJ): wacht op goedkeuring", detail: "Niets te doen: wacht op de mail van Booking.com via CJ (aanvraag 26 nov). Bij een ja: log in op https://members.cj.com, kopieer je PID (Account > Websites) en stuur het aan Claude.",
    link: "https://members.cj.com/",
    steps: ["Rond in CJ de onboarding-checklist af (betaalgegevens, W-8BEN, website), anders blokkeert CJ elke aanvraag.", "Wacht op de mail van Booking.com BENELUX (status 'Pending Application').", "Na goedkeuring: Links → 'Evergreen Link for Booking.com BENELUX' → groene + → kopieer de link en stuur hem naar Claude."],
    doneWhen: partner("booking") },
  { id: "j-cj-more", stage: "soft", owner: "jarne", status: "waiting", title: "CJ: Vrbo, Rentalcars.com, Roadsurfer, Indie Campers, Pitchup (wacht op goedkeuring)", detail: "Log in op https://members.cj.com, ga naar Advertisers > Search en zoek een voor een: Vrbo, Rentalcars.com, Roadsurfer, Indie Campers, Pitchup. Klik bij elk Apply to program. Goedkeuring duurt dagen tot weken; je krijgt een mail. Stuur Claude daarna welke goedgekeurd zijn.",
    link: "https://members.cj.com/" },
  { id: "j-discovercars", stage: "soft", owner: "jarne", status: "done", title: "Aanmelden bij DiscoverCars (autoverhuur)", detail: "Klaar (26 nov): partner-ID routify33 staat in Railway. 'Compare cars' op elke trip gaat nu naar DiscoverCars met jouw ID.",
    link: "https://www.discovercars.com/affiliate",
    doneWhen: partner("discovercars") },
  { id: "j-gyg", stage: "soft", owner: "jarne", status: "done", title: "GetYourGuide Partner", detail: "Klaar (29 nov): partner_id QYLALAR staat in RoamGem (live en preview); elke activiteit via GetYourGuide levert commissie op. Zet nog de twee-stapsverificatie aan in het GetYourGuide-portaal, anders kun je straks niet meer inloggen.",
    link: "https://partner.getyourguide.com/en-us/signup",
    steps: ["Maak een partneraccount met de RoamGem-preview als website.", "Zet je partner-ID in Railway als GETYOURGUIDE_AFFILIATE_ID."],
    doneWhen: partner("getyourguide") },
  { id: "j-vrbo", stage: "soft", owner: "jarne", status: "done", title: "Partnerize (Expedia/Vrbo): afgewezen", detail: "Afgesloten (2 dec): Jarne keek de 79 mails na, alle aanvragen zijn afgewezen. Doorsturen heeft geen zin. Vrbo loopt nog via CJ.",
    link: "https://creator.expediagroup.com/affiliates",
    steps: ["Meld je aan voor het Travel Creator Program.", "Na goedkeuring: maak een deep link en zet hem in Railway als VRBO_DEEPLINK (met {url})."],
    doneWhen: partner("vrbo") },
  { id: "j-maps", stage: "soft", owner: "jarne", status: "done", title: "Google-sleutel met de nieuwe diensten", detail: "Klaar (27 nov): sleutel uit My First Project (met facturering) met Places API (New), Routes API en Maps Static API. De oude sleutel in My Maps Project mag weg." },
  { id: "j-admin", stage: "soft", owner: "jarne", status: "todo", title: "ADMIN_EMAILS zetten (2 min)", detail: "Open https://railway.com/project/b1ed4444-48a6-4e40-ad44-f4142df4f6b2, klik de service roamgem > Variables > New Variable. Name: ADMIN_EMAILS, Value: het e-mailadres waarmee jij op roamgem.com inlogt. Klik Deploy als Railway erom vraagt (bovenaan). Klaar.", link: "https://railway.com/project/b1ed4444-48a6-4e40-ad44-f4142df4f6b2/service/180b3298-1101-43ef-82a7-75e605097d50/variables", steps: ["Open de link (service roamgem → Variables) → + New Variable.", "Naam ADMIN_EMAILS, waarde het e-mailadres van je RoamGem-account.", "Deploy, en log daarna in op roamgem.com met dat account."], doneWhen: (s) => s.setup?.adminEmails === true },
  { id: "j-legal", stage: "soft", owner: "jarne", status: "todo", liveCheck: "legalFilled", title: "Bedrijfsgegevens op /terms en /privacy: er staat nog [Company name] (5 min)", detail: "Stuur Claude: je naam zoals in het register, een adres dat openbaar mag, het land en het contactadres hello@roamgem.com (IČO volgt zodra je živnost er is). Verdwijnt vanzelf zodra https://roamgem.com/terms geen plaatshouder meer toont. Alles staat al klaar (30 nov): cookie-melding, Meta Pixel alleen met toestemming, lettertypes van eigen server, gegevens downloaden en account verwijderen, abonnement echt stopzetten, vinkje voor het herroepingsrecht, foto's melden, AI- en partnerlabels, privacy en voorwaarden in 6 talen. Alleen de naam en het adres van de uitbater staan er nog als [plaatshouder]. Het adres wordt openbaar (het staat ook in het handelsregister): wil je je woonadres niet tonen, neem dan een zetel- of virtueel kantooradres in Praag (ongeveer 150 tot 400 CZK per maand, bijvoorbeeld bij een sídlo-dienst). Dat adres gebruik je dan ook voor je živnost.",
    link: "https://roamgem.com/terms" },
  // 25 Dec: j-legal's live proof only says "no placeholder left". The pages still give "Prague, Czech Republic" and no IČO
  // (roadgem frontend/src/pages/legal/LegalLayout.tsx), so the rest is its own step, proven by an IČO on the live pages.
  { id: "j-legal-address", stage: "soft", owner: "jarne", status: "todo", liveCheck: "legalIco", title: "Stuur Claude het straatadres van je virtueel kantoor in Praag en je IČO voor roamgem.com/terms en /privacy (2 min, zodra je živnost er is)", detail: "Op de juridische pagina's van RoamGem staat nu je naam met alleen 'Prague, Czech Republic'. Een uitbater moet zijn volledige adres en zijn registratienummer tonen. Het adres wordt openbaar: wil je je woonadres niet tonen, neem dan een virtueel kantooradres (sídlo) in Praag, dat je ook voor je živnost gebruikt. Stuur beide in de chat; Claude zet ze op de pagina's in de 6 talen en ook op die van PlotFlight. Verdwijnt vanzelf zodra roamgem.com/terms een IČO toont.", link: "https://roamgem.com/terms" },
  { id: "j-tax", stage: "soft", owner: "jarne", status: "todo", title: "Vraag je handelsvergunning (živnost) online aan op rzp.gov.cz met Bank iD (ongeveer 30 min, ongeveer 800 Kč): de reclame loopt al sinds 23 dec", detail: "Dit stond op 'zodra je reclame maakt': de betaalde reclame voor RoamGem loopt sinds 23 dec en Stripe neemt sinds 27 nov geld aan, dus het is nu aan de orde. Online op https://rzp.gov.cz (Ohlášení živnosti), inloggen met Bank iD van je Tsjechische bank; volná živnost; ongeveer 800 Kč online (1.000 Kč aan het loket). Daarna: aanmelden bij de sociale verzekering (ČSSZ) en je ziekteverzekering, en kijk of het vaste-belastingsysteem (paušální daň) voor jou voordelig is. Twijfel je (adres, Belgische verzekering): één gesprek met een boekhouder ('účetní pro OSVČ Praha'). Daarna heb je een IČO voor de privacy- en voorwaardenpagina's (RoamGem en PlotFlight), voor Stripe en voor de tolpartner Autopay. De schermen van rzp.gov.cz zelf zijn niet door Claude nagekeken: wijkt iets af, stuur een schermafbeelding.", link: "https://rzp.gov.cz" },
  { id: "j-domain", stage: "soft", owner: "jarne", status: "done", title: "Domeinnaam kopen", detail: "Klaar (27 nov): roamgem.com bij Cloudflare, auto-verlengen aan. \"RoamGem\" werd al gebruikt door andere routeplanners; de app heet nu RoamGem." },
  { id: "j-stripe", stage: "soft", owner: "jarne", status: "done", title: "Stripe live", detail: "Klaar (27 nov): Stripe geverifieerd met Managed Payments (Stripe regelt de btw), live sleutels en webhook op roamgem.com. RoamGem Plus (€9/maand, €59/jaar) maakt de app zelf aan; Trip pass €4,99.", link: "https://dashboard.stripe.com/" },
  { id: "j-seed", stage: "soft", owner: "jarne", status: "done", title: "Gem-bibliotheek vullen (gratis)", detail: "Loopt vanzelf sinds 30 nov: elke dag een stukje, binnen Google's gratis 1.000 zoekopdrachten per maand (hoogstens 600 voor het vullen, de rest blijft voor echte trips). Kost niets.", doneWhen: (s) => (s.gems?.seedBudget ?? 0) > 0 },
  { id: "j-oldservice", stage: "soft", owner: "jarne", status: "done", title: "Oude roadgem-deployment verwijderen in Railway", detail: "Klaar (26 nov). RoamGem leende nog zeven instellingen van die service; die staan nu in routify-preview zelf (jij zette de vier sleutels opnieuw). Wie eerder ingelogd was, moet één keer opnieuw inloggen."},

  { id: "c-map", stage: "soft", owner: "claude", status: "done", title: "Echte Google-kaart van de trip", detail: "De dag in donker bovenop de route; de globe als reserve. Wacht alleen op de Maps Static API." },
  { id: "c-tolls", stage: "soft", owner: "claude", status: "done", title: "Goedkoopste route (tolvrij) met besparing", detail: "Plus wisselt met één tik." },
  { id: "c-prices", stage: "soft", owner: "claude", status: "done", title: "Slaapplekken met prijs per nacht op elke dag", detail: "" },
  { id: "c-library", stage: "soft", owner: "claude", status: "done", title: "Gem-bibliotheek en dichtere gems (elke 50 km)", detail: "" },
  { id: "c-partners", stage: "soft", owner: "claude", status: "done", title: "Alle boekingslinks via de server (affiliate-ID, geteld)", detail: "Pitchup, Vrbo, Roadsurfer, Indie Campers, GetYourGuide; sinds 26 nov ook DiscoverCars (routify33), Tiqets per stad, Localrent en Airalo via Travelpayouts. Booking.com volgt na goedkeuring." },
  { id: "c-pricing", stage: "soft", owner: "claude", status: "done", title: "Homepagina met één knop, prijspagina met Free, Trip pass en Plus", detail: "" },
  { id: "c-prod", stage: "soft", owner: "claude", status: "done", title: "Live site roamgem.com", detail: "Klaar (27 nov): eigen service en database (Amsterdam), dagelijkse back-ups, https, live Stripe. De preview blijft voor testen (iedereen Plus, geen betalingen)." },
  { id: "c-speed", stage: "soft", owner: "claude", status: "done", title: "Sneller plannen", detail: "Klaar (26 nov): de trippagina opent na ~15 s met route, kaart en kosten; de dagen verschijnen één voor één (alles na ~25 s). Mislukt een dag, dan staat er een knop 'Try again'." },
  { id: "c-pay", stage: "soft", owner: "claude", status: "done", title: "Betalen klaar: Plus per maand of jaar, Trip pass", detail: "Werkt zodra jouw Stripe-sleutels in Railway staan. Plus stopt vanzelf na de betaalde periode." },
  { id: "c-legal", stage: "soft", owner: "claude", status: "done", title: "Privacybeleid en voorwaarden", detail: "Op /privacy en /terms. Geen cookiebanner nodig: RoamGem gebruikt geen tracking-cookies." },
  { id: "c-security", stage: "soft", owner: "claude", status: "done", title: "Geldlekken dicht", detail: "Limieten op alles wat geld kost (3 trips per uur zonder account), Plus niet meer gratis te krijgen, de oude open agents-route weg." },
  { id: "c-cleanup", stage: "soft", owner: "claude", status: "done", title: "Oude RoadGem-pagina's weg", detail: "Templates, agents, oude dag- en hotelpagina's; een eigen titel per pagina en een nieuwe 404." },
  // Extra inkomsten die nu al kunnen (26 nov), deze week te starten.
  { id: "c-gift", stage: "soft", owner: "claude", status: "done", title: "RoamGem cadeau geven (kerst)", detail: "Klaar (30 nov): roamgem.com/gift. Een jaar Plus (€59) of een Trip pass (€4,99) kopen via Stripe, een bon met code om af te drukken of door te sturen, en inwisselen na het inloggen (een cadeau-Trip pass gebruik je op een trip naar keuze). In de 6 talen. Werkt zodra Stripe live staat; test het met één echte aankoop." },
  { id: "c-poster", stage: "soft", owner: "claude", status: "todo", title: "Je route als poster", detail: "Een kaart van je eigen route met stops en gems als poster (€29–39), gedrukt en verstuurd via Printify (dezelfde koppeling als de Etsy-agent). Knop op elke trip." },
  { id: "c-routes", stage: "soft", owner: "claude", status: "done", title: "Kant-en-klare routes + kostenpagina's", detail: "Klaar (30 nov): roamgem.com/road-trips met 3 routes (kerstmarkten Keulen–Straatsburg, Noorse fjorden met de camper, Toscane met kinderen), open voor iedereen, met de stops, de gems, de rijkosten en een knop die de planner invult. Plus roamgem.com/costs: 10 kostenpagina's vanuit Brussel, Amsterdam en Keulen (tol, vignet, brandstof per voertuig). Alles in de sitemap. De routetekst is Engels; de knoppen en labels in de 6 talen." },
  { id: "c-buy-costs", stage: "soft", owner: "claude", status: "todo", title: "Knoppen: vignet kopen en reisverzekering", detail: "In het kostenblok van elke dag een knop 'Koop vignet/tolbadge' naar een officiële verkoper, en één keer per trip een reis- en pechverzekering. Wacht op jouw aanmelding bij die partners." },
  { id: "c-videos", stage: "soft", owner: "claude", status: "doing", title: "RoamGem-video's (TikTok, Reels, Shorts)", detail: "Video 1 t/m 4 gemaakt (27 nov). Elke maandag onderzoek naar wat viraal gaat en ma/wo/vr 3 videoplannen ter goedkeuring. Sinds 30 nov: elke gemaakte video komt zelf naar jou op Telegram, met geluid, caption en platforms (een video zonder geluid wordt geweigerd); na Goedkeuren wordt hij bewaard tot YouTube en TikTok gekoppeld zijn. Volgende stap: de goedgekeurde plannen echt laten maken." },
  { id: "j-email", stage: "soft", owner: "jarne", status: "done", title: "E-mailadres hello@roamgem.com", detail: "Klaar (29 nov): hello@roamgem.com stuurt door naar je Gmail via Cloudflare Email Routing. Gebruik dit adres voor je account op roamgem.com (ADMIN_EMAILS) en voor alle social accounts.", link: "https://dash.cloudflare.com/", steps: ["Cloudflare → roamgem.com → Email → Email Routing → Enable (klik 'Add records').", "Maak hello@roamgem.com aan en laat het doorsturen naar je Gmail.", "Bevestig de mail die Cloudflare naar je Gmail stuurt."] },
  { id: "j-tiktok", stage: "soft", owner: "jarne", status: "todo", title: "Maak het TikTok-account @roamgem met een prepaid simkaart (ongeveer €4 bij Albert, Tesco of een trafika; 15 min): TikTok wil een eigen telefoonnummer", detail: "5 dec: TikTok wil een telefoonnummer en het jouwe zit al aan je eigen account (één account per nummer, geen knop om over te slaan). Koop een prepaid simkaart (předplacená SIM, ongeveer €4) bij Albert, Tesco, Billa of een trafika en gebruik dat nummer eenmalig. Daarna: Op je gsm: TikTok-app > Sign up met hello@roamgem.com, gebruikersnaam roamgem. Daarna Profiel > ☰ > Settings > Account > Switch to Business Account, categorie Travel. Profielfoto en banner maakt Claude later.", link: "https://www.tiktok.com/signup", steps: ["Maak een account met hello@roamgem.com, gebruikersnaam @roamgem (bezet? @roamgem.app).", "Instellingen → Account → Overschakelen naar zakelijk account → categorie Reizen.", "Bio: Road trips through Europe. Real gems on your route, checked. Costs per day, before you drive. Launching December. Link: https://roamgem.com", "Zet tweestapsverificatie aan."] },
  { id: "j-instagram", stage: "soft", owner: "jarne", status: "done", title: "Instagram-account @roam_gem (klaar en gekoppeld aan de Facebook-pagina)", detail: "Gedaan op 5 dec: @roam_gem (met underscore), professioneel account, gekoppeld aan de Facebook-pagina RoamGem. Was: Instagram-app > Create new account met hello@roamgem.com, gebruikersnaam roamgem. Daarna Settings > Account type and tools > Switch to professional account > Business, categorie Travel.", link: "https://www.instagram.com/accounts/emailsignup/", steps: ["Maak een account met hello@roamgem.com, gebruikersnaam @roamgem.", "Instellingen → Accounttype → Professioneel account → Bedrijf, categorie Travel Company.", "Zelfde bio en link als TikTok; tweestapsverificatie aan."] },
  { id: "j-clip-cr", stage: "soft", owner: "jarne", status: "done", title: "Clipping: account op Content Rewards en kanaal clipzss koppelen (5 min)", detail: "Klaar: je dient de clips sinds 7 dec in op Content Rewards. Ga naar https://contentrewards.com, log in met je Whop-account, en koppel bij je profiel (Connected accounts) het YouTube-kanaal clipzss. Join daarna 1 à 2 campagnes die YouTube toelaten en hun eigen materiaal geven. Kopieer de regels en de link naar het materiaal (zichtbaar na joinen) en stuur ze naar Claude.", link: "https://contentrewards.com/c/discover" },
  { id: "j-clip-yt", stage: "soft", owner: "jarne", status: "done", title: "Clipping: YouTube-kanaal clipzss koppelen aan de Brain (1 klik)", detail: "Klaar: clipzss plaatst zijn YouTube-clips sinds 6 dec zelf (privé, jij zet ze openbaar in Clips indienen). Dashboard → Video's → YouTube koppelen, kies het kanaal clipzss. Daarna kan de Brain de goedgekeurde clips zelf posten." },
  { id: "j-meta-roamgem", stage: "soft", owner: "jarne", status: "done", title: "Brain laten posten op Facebook en Instagram van RoamGem (1 klik)", detail: "Klaar: RoamGem-video's gaan sinds 12 dec zelf op Facebook en Instagram (zie RoamGem-video's posten). Gebouwd op 5 dec: na jouw Approve op Telegram zet de Brain elke video zelf als Reel op de Facebook-pagina RoamGem en op @roam_gem, om 12:15 of 19:45. Het posten gebeurt pas na jouw Approve. Wat jij doet: open de link die Claude je stuurt, log in bij Facebook, vink de pagina RoamGem en @roam_gem aan en klik Opslaan. De Etsy-pagina blijft apart." },
  { id: "j-yt-roamgem", stage: "soft", owner: "jarne", status: "done", title: "YouTube-kanaal RoamGem koppelen aan de Brain (1 klik)", detail: "Klaar: RoamGem-video's gaan sinds 12 dec zelf op YouTube (zie RoamGem-video's posten). Zelfde als bij The Sticks en The Black Box Files: dashboard → Video's → YouTube koppelen, kies het kanaal RoamGem. Daarna gaat elke goedgekeurde RoamGem-video ook als Short online (eerst privé tot Google de app gecontroleerd heeft)." },
  { id: "j-facebook", stage: "soft", owner: "jarne", status: "done", title: "Facebook-pagina RoamGem", detail: "Ga naar https://www.facebook.com/pages/create (met je eigen Facebook-account, de pagina toont je naam niet). Naam: RoamGem, categorie: Travel company. Koppel daarna in Instagram: Settings > Accounts Center > Accounts toevoegen.", link: "https://www.facebook.com/pages/create", steps: ["Maak een pagina 'RoamGem', categorie Travel Company.", "Koppel Instagram: pagina-instellingen → Gekoppelde accounts → Instagram."] },
  { id: "j-youtube", stage: "soft", owner: "jarne", status: "done", title: "YouTube-kanaal @roamgem (Shorts)", detail: "Ga naar https://www.youtube.com/channel_switcher en kies 'Create a channel' (zo maak je een merkkanaal, los van je naam). Naam: RoamGem, handle @roamgem.", link: "https://www.youtube.com/channel_switcher", steps: ["Log in met een Google-account (bij voorkeur nieuw, met hello@roamgem.com).", "Kanaal maken → 'Een kanaal met een zakelijke of andere naam' → RoamGem → handle @roamgem.", "Bio en link zoals bij TikTok."] },
  { id: "j-pinterest", stage: "soft", owner: "jarne", status: "done", title: "Pinterest-bedrijfsaccount @roamgem", detail: "Ga naar https://www.pinterest.com/business/create/ en maak een gratis bedrijfsaccount met hello@roamgem.com, naam RoamGem, website https://roamgem.com.", link: "https://www.pinterest.com/business/create/", steps: ["Maak een bedrijfsaccount met hello@roamgem.com, naam RoamGem, @roamgem.", "Claim je website: Instellingen → Geclaimde accounts → roamgem.com (Claude zet de code op de site als je hem stuurt)."] },
  { id: "j-x", stage: "soft", owner: "jarne", status: "todo", title: "Claim de naam @roamgem op X met hello@roamgem.com (5 min; vraagt X een telefoonnummer, gebruik dan de prepaid simkaart van TikTok)", detail: "Ga naar https://x.com/i/flow/signup, maak een account met hello@roamgem.com en kies de naam @roamgem (of @roamgemapp als die bezet is). Verder niets mee doen.", link: "https://x.com/i/flow/signup" },
  { id: "j-grok-video", stage: "soft", owner: "jarne", status: "done", title: "Grok-video's toestaan (AI-beelden voor de video's)", detail: "Klaar (27 nov): xAI-sleutel staat veilig in de cloudomgeving. Eerste testclip gemaakt: 8 s staand, $1,12. Vergelijking met Pexels gestuurd." },
  { id: "j-pexels", stage: "soft", owner: "jarne", status: "done", title: "Pexels (gratis drone- en wegbeelden)", detail: "Niet nodig (27 nov): Pexels geeft geen nieuwe API-sleutels uit, maar Claude downloadt de gratis clips gewoon zelf." },
  { id: "j-fomo", stage: "soft", owner: "jarne", status: "done", title: "Gratis FOMO-sleutel voor de copy-trade-test", detail: "Klaar (28 nov): sleutel staat in Railway; de papieren test van 21 dagen loopt, rapport elke avond om 20:00." },
  { id: "j-printify", stage: "soft", owner: "jarne", status: "done", title: "Etsy: 4 Printify-producten goedkeuren", detail: "Afgehandeld: deze goedkeuring staat niet meer open." },
  { id: "j-yt-channels", stage: "soft", owner: "jarne", status: "done", title: "YouTube: de 2 kanalen aanmaken", detail: "Klaar (1 dec): The Sticks en The Black Box Files bestaan, met profielfoto. Eerste uploads: The Sticks aflevering 1, Gimli Glider (lange video en Short). Volgende uploads: The Sticks elke 3 à 4 dagen een aflevering, The Black Box Files één lange video per week met de Short een dag later. Alles staat klaar in het dashboard (Video's → Downloaden).", link: "https://studio.youtube.com" },
  { id: "j-yt-api", stage: "soft", owner: "jarne", status: "done", title: "YouTube automatisch plaatsen: beide kanalen gekoppeld", detail: "Klaar (2 dec): The Sticks en The Black Box Files zijn gekoppeld. In Video's staat bij elke video 'Naar YouTube sturen'; eerst komt de video op Telegram, pas na jouw Approve gaat hij online.", link: "https://ai-workflow-production-4c95.up.railway.app/dashboard/" },
  { id: "j-yt-audit", stage: "soft", owner: "jarne", status: "todo", title: "YouTube: controle van de koppeling aanvragen (zodat uploads meteen openbaar zijn)", detail: "Zolang Google de app niet gecontroleerd heeft, komen uploads via de Brain als privé binnen en zet jij ze met één klik op Openbaar in YouTube Studio. De controle is gratis en duurt een paar weken. Open het formulier, kies 'YouTube API Services - Audit and Quota Extension' en vraag Claude om de antwoorden: die zet ze klaar om over te nemen.", link: "https://support.google.com/youtube/contact/yt_api_form" },
  { id: "j-anthropic-reload", stage: "soft", owner: "jarne", status: "todo", title: "Anthropic: automatisch bijvullen aanzetten (zodat de planner nooit meer stilvalt)", detail: "Op 23-24 dec viel het tegoed op nul en plande roamgem.com 13 uur geen trips. Open console.anthropic.com/settings/billing (met het account dat de Brain en RoamGem betaalt; alleen een Admin- of Billing-rol mag dit) → 'Set up auto-reload' → kies een drempel (bv. €10) en het bedrag om naar bij te vullen (bv. €30) → 'Turn on'. Zeg daarna het saldo tegen Claude, dan zet hij de waarschuwing vooraf op het juiste bedrag.", link: "https://console.anthropic.com/settings/billing" },
  // 29 Dec (Jarne to the CEO: "voor stay 22 etc voeg toe hoe ik dit vandaag nog kan regelen op mijn to do"): steps from each partner's own help pages.
  { id: "j-payouts", stage: "soft", owner: "jarne", status: "todo", title: "Vul je uitbetaalgegevens in bij Travelpayouts, Stay22, DiscoverCars en SafetyWing (20 min): zonder krijg je de commissie van boekingen niet", detail: "Houd je IBAN en je PayPal-adres klaar. 1) GetYourGuide: ingevuld op 29 dec (uitbetaling vanaf €50). Alle partnerlinks op RoamGem zijn op 29 dec getest en dragen je code: GetYourGuide QYLALAR, Travelpayouts 649342, Stay22 roamgem, DiscoverCars routify33, SafetyWing 26651002; vergelijk ze één keer met je accounts. 2) Travelpayouts (5 min), https://app.travelpayouts.com: bevestig eerst je e-mailadres, dan Finance → Payout methods → land van je woonplaats → PayPal (vanaf $50) of bank in euro (vanaf €400) → Add → invullen → bewaren. PayPal is de snelste keuze, want de drempel is lager. Doe het vóór de 9e van de maand; uitbetaald wordt tussen de 11e en de 20e. 3) Stay22 (5 min): wie buiten de VS woont, moet dit eerst via hun hulpdienst laten openzetten. Mail vanaf het adres van je Stay22-account naar support@stay22.com: 'Hi, I live in the Czech Republic and my EUR bank account is a Belgian Revolut account. I want to receive my payouts by bank transfer in EUR. Please enable this for my account.' Na hun antwoord: Stay22 Hub → Payments → 'update your payment information' (minimum $100). 4) DiscoverCars en 5) SafetyWing (elk 3 min): log in op je partneraccount en zoek de uitbetaalgegevens (Payout of Payment). Hun eigen uitleg vonden we niet; andere sites noemen bij DiscoverCars een minimum van $100 tot $200 en bij SafetyWing geen minimum (niet bevestigd). Vind je het scherm niet, stuur Claude een schermafdruk zonder je IBAN. Je IČO: geen van de hulppagina's die we vonden vraagt erom, maar Stay22 en Travelpayouts zeggen niets over een belastingformulier. Vraagt een scherm om een bedrijfsnummer, stop dan en stuur Claude een schermafdruk. Er staat nu nog geen geld klaar: sinds 25 dec telden we 0 boekingskliks van echte bezoekers.", link: "https://partner.getyourguide.com" },
  { id: "j-ai-keys", stage: "soft", owner: "jarne", status: "todo", title: "Maak API-sleutels voor ChatGPT en Perplexity en zet ze in Railway (10 min, $5 + $5 tegoed), zodat de Brain meet of AI-zoekmachines RoamGem noemen", detail: "Zonder deze sleutels meet de Brain alleen met Claude. Met je account mignonjarne9 (niet je naam in de app). 1) ChatGPT: https://platform.openai.com/settings/organization/billing → Add credit → $5 (minimum). Zet onder Limits een maandlimiet van $5. Dan https://platform.openai.com/api-keys → Create new secret key, naam 'Brain'. 2) Perplexity: https://www.perplexity.ai/account/api → API-groep maken → $5 tegoed → Generate API key. Zet automatisch bijladen UIT. 3) Plak de sleutels NIET in de chat, maar in Railway (service ai-workflow → Variables): OPENAI_API_KEY en PERPLEXITY_API_KEY → Deploy. De Brain houdt het samen onder €3 per maand; $5 tegoed volstaat dus voor maanden.", link: "https://platform.openai.com/settings/organization/billing" },
  { id: "j-claude-key", stage: "soft", owner: "jarne", status: "done", title: "Nieuwe Claude-sleutel in Railway (brein en RoamGem)", detail: "Gedaan op 5 dec: de oude sleutel werd sinds 4 dec 19:00 geweigerd. Nieuwe sleutel staat in ai-workflow (ANTHROPIC_API_KEY) en RoamGem; het brein antwoordt weer en de mislukte taken zijn opnieuw gedraaid.", link: "https://console.anthropic.com/settings/keys" },
  { id: "j-xai-credits", stage: "soft", owner: "jarne", status: "todo", title: "Grok (X-trends voor de scout): tegoed op, opladen of laten", detail: "Sinds 5 dec zegt xAI dat het tegoed of de maandlimiet op is. De scout werkt verder zonder X-trends (hij zoekt dan alleen op het web). Wil je de X-trends terug: https://console.x.ai → Billing → tegoed bijladen (de scout kost ongeveer €1 per 3 dagen). Wil je besparen: laat het zo, er gaat niets stuk.", link: "https://console.x.ai" },
  { id: "j-report-hosts", stage: "soft", owner: "jarne", status: "todo", title: "Black Box: officiële rapportsites toelaten (1 klik op 'ja')", detail: "De nachtproductie leest de onderzoeksrapporten via Firecrawl; als dat tegoed op is, valt een nacht uit (5 dec). Zeg tegen Claude 'ja, toelaten', dan vraagt Claude om ntsb.gov, faa.gov, gov.uk en havkom.se toe te laten in de werkomgeving; jij krijgt een goedkeuringsscherm. Daarna leest Claude de rapporten rechtstreeks." },
  { id: "j-bing", stage: "soft", owner: "jarne", status: "done", title: "RoamGem bij Bing aanmelden (5 min, gratis): ChatGPT zoekt via Bing", detail: "1) Ga naar https://www.bing.com/webmasters en log in met je Microsoft- of Google-account. 2) Kies 'Importeren uit Google Search Console' als roamgem.com daar al staat; anders 'Site toevoegen' → https://roamgem.com → kies verificatie met een HTML-metatag en stuur Claude die code (geen geheim), dan zet Claude hem op de site. 3) Sitemap toevoegen: https://roamgem.com/sitemap.xml. Daarna komen nieuwe pagina's sneller in Bing, en dus in de antwoorden van ChatGPT.", link: "https://www.bing.com/webmasters" },
  { id: "j-copytrade", stage: "soft", owner: "jarne", status: "todo", title: "Copy-trade op papier: af en toe het avondrapport lezen", detail: "Om 20:00 komt het rapport op Telegram (geen geld in het spel). De agent zoekt twee keer per dag patronen; echt geld gaat pas mee als de patronen-strategie 100 gesloten papieren trades met winst haalt. Op het dashboard (Copy-trade, stap 4) zie je de patronen. Staat er onder Problemen iets wat niet vanzelf oplost: stuur het door.", link: "https://ai-workflow-production-4c95.up.railway.app/dashboard/" },
  { id: "j-pinterest-app", stage: "soft", owner: "jarne", status: "waiting", title: "Pinterest: nieuwe aanvraag voor automatisch pinnen (wacht op goedkeuring)", detail: "Je aanvraag werd geweigerd (Pinterest zegt zelden waarom). Meestal ligt het aan: een account zonder eigen pins, een website die niet geclaimd is, of een vage beschrijving. Doe zo: 1) maak eerst het bedrijfsaccount (punt Pinterest hierboven) en zet er met de hand 5 tot 10 pins op; 2) claim je website: in Pinterest > Instellingen > Geclaimde accounts > Websites, voeg roamgem.com toe (Claude zet de code erin als je die doorstuurt); 3) vraag daarna opnieuw aan op https://developers.pinterest.com/apps/ met als uitleg: 'We publish pins for our own products and road-trip routes; every pin is approved by a person before posting.' Geen haast: Pinterest levert pas na 4 tot 8 weken verkeer op." },
  { id: "j-etsy-ads-focus", stage: "soft", owner: "jarne", status: "done", title: "Etsy Ads op 5 kerstproducten (geschrapt)", detail: "Geschrapt (2 dec): te kort voor kerst, en de advertenties brachten in november 0 verkopen op. Zie het punt 'Etsy Ads pauzeren'.", link: "https://www.etsy.com/your/shops/me/advertising" },
  { id: "j-etsy-offers", stage: "soft", owner: "jarne", status: "todo", title: "Etsy: automatische aanbiedingen voor favorieten en winkelwagens (3 min)", detail: "Shop Manager → Marketing → Sales en kortingen → Gerichte aanbiedingen (Targeted offers). Zet aan: 1) 'Favoriete items': 15% korting (Etsy stuurt het zelf naar wie iets als favoriet aanduidt; nu 4 mensen). 2) 'Verlaten winkelwagens': 10% korting (nu 1 persoon). Geen minimumbedrag. Je verliest niets als niemand koopt; het kost alleen marge bij een verkoop.", link: "https://www.etsy.com/your/shops/me/sales-discounts" },
  { id: "j-etsy-about", stage: "soft", owner: "jarne", status: "todo", title: "Etsy: 'Over de shop' en een aankondiging (5 min, teksten staan klaar)", detail: "Shop Manager → je winkel bewerken (potloodje) → Over → Verhaal. Kop: 'Gifts with a small wink'. Verhaal: 'All You Can Wish makes cheerful designs for the people and pets you love: dog moms, cat people, hikers and beach lovers. Our designs are created with the help of AI design tools and checked by a person before they go online. Every piece is printed on demand by trusted print partners in Europe and the US, so nothing is made that nobody wants, and your item is made just for you. Questions about sizes, colours or delivery? Send us a message any time.' Daarna bovenaan de winkel → Aankondiging: 'Christmas gifts: order by 11 December for delivery before Christmas in the EU. Every item is printed just for you.' Opslaan. Een profielfoto of logo (ook in 'Over') helpt vertrouwen: Claude maakt er een als je wilt.", link: "https://www.etsy.com/your/shops/me/edit" },
  { id: "j-etsyads", stage: "soft", owner: "jarne", status: "todo", title: "Etsy Ads pauzeren (advies: nu, niet pas op 11 december)", detail: "De advertenties brachten in november 0 verkopen op en kerst is te dichtbij om nog iets op te bouwen. Etsy > Shop Manager > Marketing > Etsy Ads > Pause. Het geld (ongeveer €2 per dag) kan later naar iets dat wel werkt. Na kerst bekijkt Claude met jou of en waar ads terugkomen.", link: "https://www.etsy.com/your/shops/me/advertising" },
  { id: "j-ct-helius", stage: "soft", owner: "jarne", status: "done", title: "Copy-trade: Helius-verbinding met Solana", detail: "Klaar (29 nov): staat in Railway en werkt; de Brain leest de wallet via Helius." },
  { id: "j-ct-gmgn", stage: "soft", owner: "jarne", status: "done", title: "Copy-trade: GMGN (niet nodig)", detail: "Overgeslagen (29 nov): GMGN vraagt $100 op je account, ook voor het gratis plan. In de plaats: RugCheck (gratis) voor de veiligheidscheck en de trades per trader uit FOMO." },
  { id: "j-ct-birdeye", stage: "soft", owner: "jarne", status: "done", title: "Copy-trade: Birdeye (niet nodig)", detail: "Overgeslagen (29 nov): de nuttige delen zijn betaald (vanaf ongeveer $39 per maand). Pas overwegen als de formule bewezen werkt." },
  { id: "j-ct-wallets", stage: "soft", owner: "jarne", status: "done", title: "Copy-trade: walletadressen van de toptraders (niet nodig)", detail: "Niet nodig (30 nov): de FOMO-ranglijst die de Brain al ophaalt, geeft bij elke trader zelf zijn Solana- en EVM-walletadres. De Brain volgt die wallets rechtstreeks (Solana via Helius, Hyperliquid via de gratis openbare API)." },
  { id: "j-ct-dune", stage: "soft", owner: "jarne", status: "done", title: "Copy-trade: Dune (niet nodig)", detail: "Overgeslagen (30 nov): een API-sleutel kost geld bij Dune. In de plaats haalt de Brain de geschiedenis van de wallets gratis op via Helius (Solana, sleutel staat al in Railway) en de openbare Hyperliquid-API." },
  { id: "j-ct-kolscan", stage: "soft", owner: "jarne", status: "done", title: "Copy-trade: walletadressen van Kolscan", detail: "Klaar (30 nov): Claude haalde de volledige adressen van 50 Kolscan-traders zelf op (src/data/kolscanWallets.ts); de Brain volgt ze via Helius." },
  { id: "j-ct-coingecko", stage: "soft", owner: "jarne", status: "done", title: "Copy-trade: CoinGecko (niet nodig)", detail: "Overgeslagen (30 nov): de API vraagt een betaald plan. De Brain haalt de koersen uit de swaps zelf (Helius) en uit DexScreener, beide gratis." },
  { id: "j-ct-secret", stage: "soft", owner: "jarne", status: "done", title: "Copy-trade: walletsleutel versleutelen (2 min, vóór je geld stort)", detail: "Klaar (30 nov): de sleutel staat in Railway en de walletsleutel is versleuteld." },
  { id: "j-ct-hyperliquid", stage: "soft", owner: "jarne", status: "todo", title: "Copy-trade: Hyperliquid afwerken (Rabby en inloggen zijn klaar)", detail: "Al gedaan: Rabby-wallet gemaakt (herstelzin op papier) en ingelogd op app.hyperliquid.xyz. Je account: 0x7ff44b576512c7ae8e2b1b5dc06597f2dec5f9b0. Nog te doen: 1) Railway → project jubilant-courtesy → service ai-workflow → Variables → New Variable: HL_ACCOUNT_ADDRESS = 0x7ff44b576512c7ae8e2b1b5dc06597f2dec5f9b0 → Deploy. 2) Bitvavo: koop USDC (eerst €10–15 om te testen, of meteen €100) en een beetje ETH (ongeveer €2, voor netwerkkosten). 3) Bitvavo → USDC → Opnemen naar je Rabby-adres (0x7ff4…f9b0). Kies netwerk Arbitrum (One). Staat Arbitrum er niet bij: stuur NIETS en vraag de Brain welk netwerk wel kan. Doe hetzelfde met de ETH. 4) app.hyperliquid.xyz → Deposit → USDC → bedrag → bevestigen in Rabby (minstens 5 USDC). 5) app.hyperliquid.xyz/API → Generate (een NIEUWE sleutel: die van 30 november stond op een screenshot) → Days Valid: MAX → Authorize → bevestigen in Rabby. Kopieer de private key meteen, zonder screenshot. 6) Railway → Variables → New Variable: HL_API_PRIVATE_KEY = die private key → Deploy. Daarna toont het dashboard (Copy-trade, stap 8) 'Hyperliquid: gekoppeld'. De Brain handelt pas met echt geld als de patronen-strategie zich op papier bewezen heeft en jij één keer op Goedkeuren tikte in Telegram. Over 180 dagen verloopt de API-sleutel: dan herhaal je stap 5 en 6.", link: "https://app.hyperliquid.xyz/API" },
  // 22 Dec (Jarne: "€8 per dag", 21 days, €168; and "dit 1 keer instellen en daarna doet de Brain het"): ONE checked list
  // for the one-time Meta setup (plan docs/roamgem-reset-en-ads-dec-2026.md §6). The campaign, ad set, ads, the €168
  // limit and the EU payer fields are no longer Jarne's: "Start de test" lets the Brain build and run them
  // (agents/roamgemAdsManager.ts). Done only on live proof: the pixel id in the live bundle, RoamGem reporting the
  // server token (setup.metaCapi), the Brain reading the ad account and the test started (adsStarted).
  { id: "j-meta-pixel", stage: "soft", owner: "jarne", status: "todo", liveCheck: "metaPixel", doneWhen: (s) => s.setup?.metaCapi === true && s.adsAccount === true && s.adsStarted === true,
    title: "Reclame op Instagram en Facebook: Meta één keer instellen, daarna draait de Brain de test zelf (25 min)",
    detail: "Eén keer instellen voor de betaalde test van 21 dagen (€8 per dag, samen €168). Daarna maakt de Brain de campagne, de 5 advertenties (RoamGem 39-43) en de harde limiet van €168 zelf, zet een verliezende advertentie zelf uit en verhoogt nooit het budget. Je portfolio roamgem en de pixel (dataset 919801391193736) bestaan al. Houd je telefoon en betaalkaart bij de hand (stap 4). De servertoken (stap 2) is geheim: plak hem alleen in Railway, nooit in een chat of op een screenshot. Deze stap vinkt zichzelf af zodra roamgem.com het pixel-ID toont, RoamGem de servertoken meldt, de Brain het advertentieaccount leest en de test loopt.",
    link: "https://business.facebook.com/settings/?business_id=1515301598327692",
    steps: [
      "Pixel-ID in Railway: open https://railway.com/project/b1ed4444-48a6-4e40-ad44-f4142df4f6b2/service/180b3298-1101-43ef-82a7-75e605097d50/variables (project RoamGem, service roamgem → Variables). Staan ze er al, ga naar stap 2. Anders: New Variable, naam VITE_META_PIXEL_ID, waarde 919801391193736 → Add. Nog een New Variable: naam META_PIXEL_ID, dezelfde waarde → Add. Nog niet op Deploy klikken.",
      "Servertoken (geheim): open https://business.facebook.com/events_manager2/ → kies de dataset 919801391193736 → Settings → Conversions API → Generate access token (onder Set up manually). Kopieer de token en plak hem meteen in Railway op dezelfde pagina als New Variable META_CAPI_TOKEN → Add. Klik nu bovenaan Deploy. Na een paar minuten verschijnt de cookie-melding op roamgem.com.",
      "Advertentieaccount: open https://business.facebook.com/settings/ad-accounts?business_id=1515301598327692 (portfolio roamgem) → Add → Create a new ad account. Naam: RoamGem ads. Tijdzone: (GMT+01:00) Europe/Prague. Valuta: EUR (later niet meer te wijzigen) → Next → For my business → Create → geef jezelf Full control (Manage ad account).",
      "Betaalkaart: open https://business.facebook.com/latest/billing_hub, kies bovenaan het advertentieaccount RoamGem ads → Payment settings → Add payment method → je kaart. Bevestig met de sms-code of je bankapp.",
      "Domein verifiëren: open https://business.facebook.com/settings/owned-domains?business_id=1515301598327692 → Add → Create a domain → roamgem.com → kies DNS TXT record en kopieer de waarde (begint met facebook-domain-verification=). Open https://dash.cloudflare.com → roamgem.com → DNS → Records → Add record: Type TXT, Name @, Content die waarde → Save. Terug in Meta: Verify domain (meestal binnen minuten, soms tot 72 uur).",
      "De app van de Brain reclamerechten geven: open https://developers.facebook.com/apps/ en klik de app waarmee de Brain op Instagram en Facebook post (dezelfde als bij het koppelen). Links: Use cases → Add use case → kies Create & manage ads with Marketing API (bij een filter: Ads and monetization) → Add. Klik bij die use case op Customize en controleer dat ads_management en ads_read erbij staan (Ready for testing is genoeg). Geen App Review nodig: jij bent beheerder van de app én van het advertentieaccount, en de Brain beheert alleen je eigen account.",
      "De Brain koppelen: open https://ai-workflow-production-4c95.up.railway.app/dashboard/#videos → blok Instagram en Facebook koppelen → RoamGem opnieuw koppelen → Open Facebook. Facebook vraagt nu ook om je advertenties te beheren: laat alle vinkjes aan, kies de pagina RoamGem, @roam_gem en het advertentieaccount RoamGem ads → Opslaan. De koppeling geldt 60 dagen, ruim genoeg voor de test van 21 dagen.",
      "Start: open https://ai-workflow-production-4c95.up.railway.app/dashboard/#routify → blok Reclametest Instagram + Facebook → Start de test → Ja. De Brain maakt de campagne roamgem-test-jan (€8 per dag, limiet €168, NL BE DE AT VK, 25-65 jaar, Reels en Stories), zet de 5 video's erin, vult de EU-gegevens in (begunstigde RoamGem, betaler Mignon) en zet alles aan. Pauzeren kan met de knop Pauzeer in hetzelfde blok.",
    ] },
  { id: "j-stripe-portal", stage: "soft", owner: "jarne", status: "done", title: "Stripe: klantportaal aanzetten (3 min)", detail: "Klaar (2 dec): het klantportaal staat aan in live-modus (opzeggen, betaalmethode, facturen). Upgrades en downgrades blijven uit tot RoamGem Plus als product bestaat (na de eerste aankoop).", link: "https://dashboard.stripe.com/settings/billing/portal" },
  { id: "j-google-billing", stage: "soft", owner: "jarne", status: "todo", title: "Google Cloud: facturering aanzetten (BELANGRIJK: verblijven, gems en de kaart)", detail: "Gevonden op 6 dec: zonder facturering geeft Google maar een heel klein gratis dagquotum, en dat is elke dag op ('Quota exceeded … per day'). Daardoor toont een trip geen echte hotels en campings met foto (alleen de zoekknoppen), vinden minder gems hun Google-score, en blijft de kaart bovenaan leeg. 1) Ga naar https://console.cloud.google.com/project/_/billing/enable, kies het project van RoamGem en koppel een betaalkaart. 2) Billing → Budgets & alerts: budget €10 per maand met een mail bij 50% en 100%. Google geeft per dienst gratis gebruik per maand; bij het aantal bezoekers van nu blijf je daaronder. Stuur Claude daarna 'facturering staat aan', dan controleert hij of de verblijven met foto verschijnen.", link: "https://console.cloud.google.com/project/_/billing/enable" },
  { id: "j-videos", stage: "soft", owner: "jarne", status: "done", title: "RoamGem-video's posten", detail: "Klaar (21 dec): RoamGem-video's gaan sinds 12 dec zelf online op YouTube, Instagram en Facebook zodra de tweede controle ze goedkeurt (Video's → Zelf plaatsen staat aan). Alleen een video die de controle niet haalt komt op Telegram; die keur je daar of op de pagina Video's goed of af. Op 21 dec wachtte er geen enkele.", link: "https://ai-workflow-production-4c95.up.railway.app/dashboard/#videos" },
  // Retired 25 Dec (the full check of Jarne's list): j-old-scripts (three Telegram script cards of 2 Dec; no approval is
  // open any more), j-marketing-plan (a plan of 29 Nov for Etsy, eBay, RoamGem and The Sticks; Etsy and eBay are stopped
  // and RoamGem's paid test replaced it), j-marketing ("launch plan February": what he decides is the ads budget after
  // the test, now a dated step in lib/brainTodo.ts) and j-feedback (no concrete action; he steers every day).
  { id: "j-tolls", stage: "soft", owner: "jarne", status: "waiting", title: "Vignetten en tol (Autopay): pas na je živnost", detail: "Het formulier van Autopay vraagt een btw-nummer (VAT). Dat heb je pas met een handelsvergunning (živnost, met IČO); onder 2 miljoen CZK omzet ben je geen btw-plichtige, maar je IČO volstaat meestal. Wacht dus tot je živnost er is (zie Algemeen). Tot dan toont RoamGem de kosten van vignetten gewoon zonder koopknop.", link: "https://mobility.autopay.eu/en/affiliate-program/" },
  { id: "j-insurance", stage: "soft", owner: "jarne", status: "done", title: "Reisverzekering (SafetyWing): goedgekeurd en live", detail: "Nog niet aangevraagd? Aanmelden duurt 5 minuten via de link. Goedgekeurd: stuur Claude je ambassador-link.", link: "https://safetywing.com/ambassador" },
  { id: "c-testers", stage: "soft", owner: "claude", status: "done", title: "Klaar voor testers", detail: "Klaar (27 nov): feedbackknop op elke pagina (naar jouw Telegram), foutmeldingen op Telegram, dagelijkse back-ups, updates breken geen trips meer af." },
  { id: "c-google", stage: "soft", owner: "claude", status: "done", title: "Naar Google's nieuwe diensten", detail: "Klaar (27 nov): Places API (New) en Routes API voor gems, slaapplekken, foto's, route en kosten; Google's reden staat in de logs als het misgaat." },
  { id: "c-gems", stage: "soft", owner: "claude", status: "done", title: "Gems elke dag, altijd met foto, met filters", detail: "Klaar (27 nov): gems per dag (ook op stadsdagen), foto die echt de plek toont (Wikimedia/Wikipedia), belevenissen voor gezin, koppels en vrienden, filters voor Plus, nieuwe indeling per dag." },
  { id: "c-social-post", stage: "soft", owner: "claude", status: "todo", title: "Automatisch posten (na jouw akkoord)", detail: "Koppelknoppen in de Brain voor Instagram, Facebook, YouTube en Pinterest; elke dag een video naar jouw Telegram met Goedkeuren, pas dan online. TikTok post je zelf tot de audit rond is." },
  { id: "c-brand", stage: "soft", owner: "claude", status: "todo", title: "Logo, profielfoto en banners", detail: "Rond logo voor de profielen en banners voor YouTube en Facebook, zodra je accounts bestaan." },
  { id: "c-feedback", stage: "soft", owner: "claude", status: "todo", title: "Testronde verwerken", detail: "Alles wat testers tegenkomen oplossen." },

  // Hard launch: everything a traveller expects, with marketing (target end of January / February).
  { id: "c-road", stage: "hard", owner: "claude", status: "todo", title: "Onderweg-modus", detail: "Start trip, je live positie, gems en campings in de buurt, route naar Google Maps of Waze in twee tikken." },
  { id: "c-lang", stage: "hard", owner: "claude", status: "done", title: "Zes talen (EN, NL, FR, DE, ES, IT)", detail: "Klaar (27 nov): taalknop bovenaan, hele site vertaald, trips in de gekozen taal. Live op roamgem.com." },
  { id: "c-seo", stage: "hard", owner: "claude", status: "todo", title: "Een pagina per populaire route", detail: "\"Amsterdam naar het Gardameer met de camper\": gratis verkeer uit Google, gevuld uit de gem-bibliotheek." },
  { id: "c-yearly", stage: "hard", owner: "claude", status: "todo", title: "Jaarpas en vroegboek-actie", detail: "Plus per jaar; een actie van januari tot maart tegen het seizoensdal." },
  { id: "c-feedback2", stage: "hard", owner: "claude", status: "todo", title: "Tweede verbeterronde", detail: "Op basis van de eerste echte gebruikers." },
  { id: "c-marketing", stage: "hard", owner: "claude", status: "todo", title: "RoamGem-video's op volle kracht", detail: "Makers (5.000–50.000 volgers) laten posten, met jouw akkoord per uitgave; meten welke video trips en boekingen oplevert." },
];

/** Ideas from earlier talks and new ones: not planned yet. */
export const IDEAS: { title: string; detail: string }[] = [
  { title: "Wandelroutes bij je stops (idee van Jarne, 27 nov)", detail: "Veel roadtrippers stoppen een nacht of een paar uur en gaan wandelen (bv. Brussel–Luxemburg–Zwitserland). In de trip: wandelroutes rond je overnachting of een gem, met lengte, hoogtemeters en de gems onderweg. Nog uit te werken met Jarne (bron van routes, gratis of Plus)." },
  { title: "Elektrische auto: bereik en laadpalen", detail: "Laadstops op de route op basis van het bereik van je auto; daarna de camper met elektrische aandrijving." },
  { title: "Live verkeer (TomTom)", detail: "Files en wegwerkzaamheden op de dag van vertrek." },
  { title: "Beperkingen voor campers", detail: "Hoogte, gewicht en breedte: tunnels, smalle bergwegen en ZTL-zones vermijden." },
  { title: "Samen plannen", detail: "De trip delen met reisgenoten en samen stemmen over gems en slaapplekken." },
  { title: "Offline onderweg", detail: "De hele trip op de telefoon bewaren voor plekken zonder bereik." },
  { title: "Reisverslag na afloop", detail: "Een fotoboek of kaart van de echte route met je foto's van de gems (te koop)." },
  { title: "Prijsalarm voor campings", detail: "Een melding als een camping op je route goedkoper wordt of plek vrijkomt." },
  { title: "Nieuwsbrief: route van de week", detail: "Een mooie route met gems en kosten, met links die commissie opleveren." },
  { title: "Samenwerking met camperverhuurders", detail: "RoamGem als routeplanner bij een verhuurder (white label), met een vaste vergoeding." },
  { title: "Weer onderweg", detail: "Het weer per dag op de plek waar je die dag rijdt, met een seintje bij slecht weer." },
  { title: "Eventtrips (Tour de France en meer)", detail: "Kant-en-klare trips rond evenementen: met de camper de etappes van de Tour de France volgen, met campings en mooie kijkpunten langs het parcours; daarna andere evenementen (festivals, kerstmarkten, F1, skiwedstrijden)." },
  { title: "App in de stores", detail: "Later een iOS- en Android-app; tot dan werkt RoamGem als app vanaf het beginscherm." },
];

/** Which business a to-do belongs to (the list began as RoamGem's; other businesses' items carry a prefix). */
export type TodoBusiness = "roamgem" | "etsy" | "ebay" | "copytrade" | "sticks" | "general";
export function businessOf(id: string): TodoBusiness {
  if (/^j-(printify|etsy)/.test(id)) return "etsy";
  if (/^j-yt-/.test(id)) return "sticks";
  if (id === "j-ebay") return "ebay";
  if (/^j-(copytrade|ct-|fomo)/.test(id)) return "copytrade";
  if (id.startsWith("j-sticks")) return "sticks";
  if (/^j-(pinterest-app|tax|ai-keys|claude-key|xai-credits|report-hosts)$/.test(id)) return "general";
  return "roamgem";
}

/** The to-do groups that are a business in src/businesses.ts (stopped or parked ones drop out of Jarne's list, 15 Dec). */
const TODO_BUSINESS_ID: Partial<Record<TodoBusiness, string>> = { roamgem: "roadgem", etsy: "etsy-pod", ebay: "ebay", copytrade: "copy-trade", sticks: "cartoon-content" };

/**
 * Priority of every step for Jarne (Jarne, 22 Dec: "altijd de prioriteit van hoogst naar laag"), from the full check of
 * 22 Dec. dringend = blocks revenue or is broken now; deze-week = brings visitors or money this week; later = can wait.
 * impact 0-3 = revenue impact, the tie-break within a level. test/todo-priority.test.ts fails when an open step of Jarne
 * has no entry here.
 */
export const JARNE_PRIORITY: Record<string, { priority: TodoPriority; impact: number }> = {
  // Dringend: every RoamGem mail fails, the legal pages show placeholders, the checkout was never tested by a real payment.
  "j-w-resend": { priority: "dringend", impact: 3 },
  "j-legal": { priority: "dringend", impact: 3 },
  "j-trippass": { priority: "dringend", impact: 2 },
  // Deze week: visitors.
  "j-w-gsc": { priority: "dringend", impact: 3 },
  "j-w-indexnow": { priority: "deze-week", impact: 1 },
  // Later.
  // 25 Dec: the ads run since 23 Dec and Stripe takes money, so the trade licence is due now.
  "j-tax": { priority: "dringend", impact: 2 },
  "j-legal-address": { priority: "later", impact: 1 },
  "j-booking": { priority: "later", impact: 2 },
  "j-cj-more": { priority: "later", impact: 1 },
  "j-meta-pixel": { priority: "dringend", impact: 3 },
  "j-tolls": { priority: "later", impact: 1 },
  "j-google-billing": { priority: "later", impact: 1 },
  "j-yt-audit": { priority: "later", impact: 1 },
  "j-admin": { priority: "later", impact: 0 },
  "j-tp-check": { priority: "later", impact: 0 },
  "j-tiktok": { priority: "later", impact: 0 },
  "j-x": { priority: "later", impact: 0 },
  "j-ai-keys": { priority: "later", impact: 0 },
  "j-anthropic-reload": { priority: "dringend", impact: 3 },
  "j-payouts": { priority: "deze-week", impact: 2 },
  "j-xai-credits": { priority: "later", impact: 0 },
  "j-report-hosts": { priority: "later", impact: 0 },
  "j-copytrade": { priority: "later", impact: 0 },
  "j-ct-hyperliquid": { priority: "later", impact: 0 },
  "j-pinterest-app": { priority: "later", impact: 0 },
  // Etsy is stopped (15 Dec): these steps are not shown, but keep a level for when it restarts.
  "j-etsy-offers": { priority: "later", impact: 0 },
  "j-etsy-about": { priority: "later", impact: 0 },
  "j-etsyads": { priority: "later", impact: 0 },
};

/** What a live check says in words, for the line under the step. */
const LIVE_WHAT: Record<TodoLiveKey, string> = {
  resendDns: "de DNS van send.roamgem.com het MX- en SPF-record toont",
  legalFilled: "roamgem.com/terms geen plaatshouder meer toont",
  legalIco: "roamgem.com/terms een IČO toont",
  indexNow: "roamgem.com de IndexNow-sleutel toont",
  metaPixel: "roamgem.com het Meta-pixel-ID toont, RoamGem de servertoken (META_CAPI_TOKEN) meldt, de Brain het advertentieaccount leest en de test loopt",
};

export function launchView(stats: (RoutifyStats & RoamGemSetup) | RoamGemSetup | null, ticks: Record<string, LaunchStatus>, live: TodoLive | null = null) {
  const items = rankTodos(LAUNCH.map(({ doneWhen, liveCheck, ...item }) => {
    const business = businessOf(item.id);
    const biz = businessById(TODO_BUSINESS_ID[business]);
    const stopped = biz && !isActiveBusiness(biz.id) ? statusLine(biz) : null;
    const prio = item.owner === "jarne" ? JARNE_PRIORITY[item.id] : undefined;
    // A live-checked step is done only on live proof; a failed check reopens a ticked step; an unknown check keeps the tick.
    const proof = liveCheck ? live?.[liveCheck] ?? null : null;
    // Both a live check and a doneWhen: both must hold (the Meta step: pixel live AND token AND ad account).
    const byStats = Boolean(doneWhen && stats && doneWhen(stats));
    const auto = liveCheck && doneWhen ? proof === true && byStats : byStats || proof === true;
    const status = auto ? ("done" as const) : proof === false ? (item.status === "waiting" ? "waiting" : "todo") : (ticks[item.id] ?? item.status);
    const liveNote = liveCheck
      ? auto
        ? `Live nagekeken${live?.checkedAt ? ` (${live.checkedAt.slice(0, 16).replace("T", " ")} UTC)` : ""}: klaar`
        : `Verdwijnt vanzelf zodra ${LIVE_WHAT[liveCheck]}${live?.checkedAt ? ` (laatst nagekeken ${live.checkedAt.slice(0, 16).replace("T", " ")} UTC)` : ""}`
      : null;
    return { ...item, ...(prio ?? {}), liveCheck: liveCheck ?? null, liveNote, business, stopped, auto, status };
  }));
  const progress = (stage: LaunchStage) => {
    const list = items.filter((i) => i.stage === stage && !i.stopped);
    return {
      done: list.filter((i) => i.status === "done").length,
      total: list.length,
      jarneOpen: list.filter((i) => i.owner === "jarne" && i.status !== "done").length,
      claudeOpen: list.filter((i) => i.owner === "claude" && i.status !== "done").length,
    };
  };
  return { items, ideas: IDEAS, progress: { soft: progress("soft"), hard: progress("hard") } };
}
