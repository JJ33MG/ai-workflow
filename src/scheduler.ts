import cron, { type ScheduledTask } from "node-cron";
import { agents } from "./agents/index.js";
import { config } from "./config.js";
import { db } from "./db.js";
import { blockedReason } from "./lib/businessGate.js";
import { businessById } from "./businesses.js";
import { marketingSchedule } from "./lib/siteMarketing.js";
import { enqueueOnce, type Lane, longLaneTicker, runPendingTasks, STEADY_LANE } from "./lib/tasks.js";

export interface ScheduleEntry {
  cron: string;
  agentId: string;
  type: string;
  label: string;
  /** If the last successful run is older than this, the job counts as stale. */
  staleAfterMin: number;
}

// The fixed jobs, in two parts around the derived marketing strategists (their place in the list is kept).
const BEFORE_MARKETING: ScheduleEntry[] = [
  { cron: "0 7 * * *", agentId: "ceo", type: "briefing", label: "Dagelijks om 07:00 (focus voor het ochtendoverzicht)", staleAfterMin: 26 * 60 },
  // Jarne's Telegram (12 Dec, lib/notify.ts): approvals and ideas out in batches, the digests at 08:45 and 21:05 Prague.
  { cron: "*/5 * * * *", agentId: "ceo", type: "telegram_tick", label: "Elke 5 minuten (Telegram: bundelen, stille uren, overzichten 08:45 en 21:05)", staleAfterMin: 20 },
  // Brain always current (Jarne, 15 Dec): the dashboard's derived status against reality, lines in the 08:45 digest.
  { cron: "31 8 * * *", agentId: "ceo", type: "live_check", label: "Dagelijks om 08:31: controle of het dashboard nog klopt (regels in het ochtendoverzicht)", staleAfterMin: 26 * 60 },
  // Backlog (12 Dec): costs vs. revenue per business; stop candidates as lines in the 08:45 morning digest. Never stops anything.
  // Overleg (16 Dec): after the learning agents' night steps, the agents discuss and the CEO agent decides (capped per day).
  { cron: "19-59/20 * * * *", agentId: "ceo", type: "overleg_tick", label: "Elke 20 minuten, dag en nacht: om de 6 uur roept één bedrijf het hele team op voor zijn kapotte stap naar de eerste euro; de agents beantwoorden elkaars vragen en pitches, één nieuwe vraag als er ruimte is", staleAfterMin: 12 * 60 },
  { cron: "29 5 * * *", agentId: "ceo", type: "overleg", label: "Elke nacht om 05:29: overleg tussen de agents, de CEO-agent beslist of legt het aan Jarne voor", staleAfterMin: 26 * 60 },
  { cron: "40 8 * * 1", agentId: "ceo", type: "economics_weekly", label: "Elke maandag om 08:40: kosten vs. opbrengst per bedrijf (stopkandidaten in het ochtendoverzicht)", staleAfterMin: 8 * 24 * 60 },
  { cron: "*/30 * * * *", agentId: "debug", type: "check", label: "Elke 30 minuten", staleAfterMin: 70 },
  // Review (16 Dec): retention, so the task and log tables do not grow forever (lib/tasks.ts pruneOld).
  // Every agent learns (Jarne, 15 Dec; ROLLOUT.md step 5): CEO and Debug, mostly a post-mortem on their own incidents.
  { cron: "38 3 * * *", agentId: "ceo", type: "learn_daily", label: "Elke nacht om 03:38: CEO-KPI's (Telegram tegen de limiet, goedkeuringen), tests bijwerken, post-mortem", staleAfterMin: 26 * 60 },
  { cron: "44 3 * * 1,4", agentId: "ceo", type: "learn_propose", label: "Maandag en donderdag om 03:44: hoogstens één interne CEO-test voorstellen (max 2 per week)", staleAfterMin: 5 * 24 * 60 },
  { cron: "48 3 * * 0", agentId: "ceo", type: "learn_retro", label: "Elke zondag om 03:48: retro van de CEO-agent", staleAfterMin: 8 * 24 * 60 },
  { cron: "53 3 * * *", agentId: "debug", type: "learn_daily", label: "Elke nacht om 03:53: Debug-KPI's uit de takentabel, tests bijwerken, post-mortem per herhaalde fout", staleAfterMin: 26 * 60 },
  { cron: "58 3 * * 1,4", agentId: "debug", type: "learn_propose", label: "Maandag en donderdag om 03:58: hoogstens één interne Debug-test voorstellen (max 2 per week)", staleAfterMin: 5 * 24 * 60 },
  { cron: "18 4 * * 0", agentId: "debug", type: "learn_retro", label: "Elke zondag om 04:18: retro van de Debug-agent", staleAfterMin: 8 * 24 * 60 },
  { cron: "29 3 * * *", agentId: "debug", type: "retention", label: "Elke nacht om 03:29: oude afgewerkte taken (30 d) en info-logs (60 d) wissen", staleAfterMin: 26 * 60 },
  // Jarne, 15 Dec: Etsy stopped (businesses.ts); only the order handling still runs, for an order that comes in through
  // the listings that stay online (keepRunning). The shop's other jobs (maintenance 12:30, sync_listings :45) are archived
  // with their code (16 Dec, archive/README.md).
  { cron: "15 * * * *", agentId: "etsy-pod", type: "sync_sales", label: "Elk uur om :15", staleAfterMin: 130 },
  { cron: "30 * * * *", agentId: "etsy-pod", type: "sync_shipments", label: "Elk uur om :30", staleAfterMin: 130 },
  // The idea lab (Jarne, 15 Dec: "zichzelf constant verbeteren", replaces the 08:00 daily_ideas): evidence at night,
  // candidates + critic + debate before breakfast (pitches go out after the quiet hours), a retro every Sunday.
  { cron: "17 4 * * *", agentId: "scout", type: "idea_research", label: "Elke nacht om 04:17: bewijsbank (web + X) aanvullen", staleAfterMin: 26 * 60 },
  { cron: "37 6 * * *", agentId: "scout", type: "idea_lab", label: "Dagelijks om 06:37: ideeënlab (kandidaten, criticus, debat, hoogstens 2 pitches)", staleAfterMin: 26 * 60 },
  { cron: "23 5 * * 0", agentId: "scout", type: "idea_retro", label: "Elke zondag om 05:23: retro van het ideeënlab (lessen, scorebord)", staleAfterMin: 8 * 24 * 60 },
  { cron: "53 5 * * 0", agentId: "scout", type: "idea_calibrate", label: "Elke zondag om 05:53: ijking van de criticus (goedgekeurde ideeën moeten slagen, afgewezen falen)", staleAfterMin: 8 * 24 * 60 },
  // App-verkenner (Jarne, 29 Dec: "ik wil ook een agent die hierover nadenkt 24/7"): free reading day and night, one capped thought a day.
  { cron: "16,46 * * * *", agentId: "app-scout", type: "read_charts", label: "Elk half uur om :16 en :46: App Store-lijsten en klachten lezen (gratis)", staleAfterMin: 130 },
  { cron: "36 5 * * *", agentId: "app-scout", type: "think", label: "Dagelijks om 05:36: hoogstens 3 app-ideeën tegen de vijf stappen (max €0,15)", staleAfterMin: 26 * 60 },
  { cron: "22 6 * * 0", agentId: "app-scout", type: "learn", label: "Elke zondag om 06:22: leren van jouw stemmen, de criticus en wat de apps echt deden", staleAfterMin: 8 * 24 * 60 },
  // Always at work (Jarne, 31 Dec: "die twee moeten constant bezig zijn met geld verdienen"): a tick every 20 minutes starts the
  // next round once their own budget of the day has room (lib/steady.ts).
  { cron: "9,29,49 * * * *", agentId: "researcher", type: "improve_round", label: "Dag en nacht, elke 20 minuten kijken of de volgende ronde kan: uitzoeken hoe een bedrijf of het Brain beter kan (max €1 per dag)", staleAfterMin: 90 },
  { cron: "3,24,44 * * * *", agentId: "barrier", type: "barrier_round", label: "Dag en nacht, elke 20 minuten: werken de verkooppagina's, en wat houdt een betaling tegen (max €0,50 per dag)", staleAfterMin: 90 },
  // European Real Estate Intelligence (Jarne, 1 Jan): always learning, for the day he decides; the official tables are free.
  { cron: "13,33,53 * * * *", agentId: "vastgoed", type: "learn_round", label: "Dag en nacht, elke 20 minuten kijken of de volgende ronde kan: het zwakste cijfer over een land opzoeken en dubbel nakijken (max €0,30 per dag)", staleAfterMin: 90 },
  { cron: "27 5 * * 6", agentId: "vastgoed", type: "official_refresh", label: "Elke zaterdag om 05:27: alle officiële cijfers van 40 landen opnieuw lezen, rangschikken en zeggen wat verschoof (gratis)", staleAfterMin: 8 * 24 * 60 },
  // Datawinkel (Jarne, 15 Dec): the whole Apify Store read every Monday night (read only), proposals after it, a Sunday retro.
  { cron: "37 4 * * 1", agentId: "datawinkel", type: "store_snapshot", label: "Elke maandag om 04:37: de hele Apify Store lezen, marktkaart, onze Actors tegen de leiders", staleAfterMin: 8 * 24 * 60 },
  { cron: "47 6 * * 1", agentId: "datawinkel", type: "datawinkel_lab", label: "Elke maandag om 06:47: kandidaat-Actors, poorten en criticus, hoogstens 2 voorstellen", staleAfterMin: 8 * 24 * 60 },
  // GET-USERS.md action 8 (17 Dec): are our Actors in the Store's default search (the one AI agents use too)? Read only.
  // Fresh numbers (Jarne, 21 Dec: "minstens 2-3 keer per dag"): three times a day; a change is a line in the next digest, never a message of its own.
  { cron: "43 7,13,19 * * *", agentId: "datawinkel", type: "store_visibility", label: "Dagelijks om 07:43, 13:43 en 19:43: staan onze Actors in de zoekfunctie van de Apify Store (en op welke plaats)", staleAfterMin: 13 * 60 },
  { cron: "53 5 * * 0", agentId: "datawinkel", type: "datawinkel_retro", label: "Elke zondag om 05:53: retro van de Datawinkel (lessen uit stemmen en cijfers)", staleAfterMin: 8 * 24 * 60 },
  // Crash Explainer (Jarne, 15 Dec): case files are deleted 30 days after delivery; runs even if the business is paused.
  { cron: "43 3 * * *", agentId: "crash-explainer", type: "purge_files", label: "Elke nacht om 03:43: dossierbestanden wissen 30 dagen na levering", staleAfterMin: 26 * 60 },
  // Crash Explainer outreach (15 Dec, sending live): every weekday night new firms and new drafts, so the warm-up queue
  // never runs dry; after Jarne's first review, drafts that pass every check are approved by themselves.
  { cron: "17 2 * * 1-5", agentId: "crash-explainer", type: "gather_leads", label: "Werkdagen 02:17: nieuwe letselschadekantoren zoeken", staleAfterMin: 74 * 60 },
  // Product failure leads (22 Dec, werklijst): a free, steady source: the same OpenStreetMap offices, defense firms only,
  // when outreach is on and fewer than 10 PF leads wait (up to 15). The serial worker runs it after the injury search.
  { cron: "32 2 * * 1-5", agentId: "crash-explainer", type: "pf_gather_osm", label: "Werkdagen 02:32: product failure-leads uit OpenStreetMap (verdedigers; alleen als outreach aan staat en minder dan 10 wachten)", staleAfterMin: 74 * 60 },
  { cron: "47 2 * * 1-5", agentId: "crash-explainer", type: "draft_emails", label: "Werkdagen 02:47: conceptmails schrijven (goede vanzelf goedgekeurd)", staleAfterMin: 74 * 60 },
  { cron: "52 2 * * 1-5", agentId: "crash-explainer", type: "pf_draft_emails", label: "Werkdagen 02:52: product failure-conceptmails aan verdedigers (max 2x de daglimiet; eerste reeks naar Jarne)", staleAfterMin: 74 * 60 },
  // Every agent learns (15 Dec, ROLLOUT step 3): Crash Explainer on the shared loop, after the night's drafting; proposes only.
  { cron: "3 3 * * *", agentId: "crash-explainer", type: "learn_daily", label: "Elke nacht om 03:03: Crash Explainer-KPI's uit de eigen mails, tests bijwerken, onderzoek, papierstudie", staleAfterMin: 26 * 60 },
  { cron: "8 3 * * 2,5", agentId: "crash-explainer", type: "learn_propose", label: "Dinsdag en vrijdag om 03:08: hoogstens één Crash Explainer-test voorstellen (max 2 per week)", staleAfterMin: 5 * 24 * 60 },
  { cron: "13 3 * * 0", agentId: "crash-explainer", type: "learn_retro", label: "Elke zondag om 03:13: retro van Crash Explainer (lessen uit de papierstudie)", staleAfterMin: 8 * 24 * 60 },
  // Crash Explainer outreach (Jarne, 15 Dec): the warm-up pacer; sends nothing while DRY_RUN or the gate is closed.
  // 15 Dec review: the auto-pause on bounces and complaints is blind unless the inboxes are read by themselves.
  { cron: "7-59/20 * * * *", agentId: "crash-explainer", type: "process_inbox", label: "Elke 20 minuten: bounces, klachten en antwoorden van de Crash Explainer-mailboxen lezen", staleAfterMin: 90 },
  { cron: "1-59/5 * * * *", agentId: "crash-explainer", type: "send_tick", label: "Elke 5 minuten: Crash Explainer-mails volgens de opwarmcurve (werkdagen, werkuren van de ontvanger)", staleAfterMin: 30 },
  // PlotFlight (25 Dec): its own outreach stream; does nothing while its gate (lib/plotSending.ts) is closed. On minutes
  // other ticks already use, so the site strategists keep their free night minutes.
  { cron: "10-59/20 * * * *", agentId: "plotflight", type: "read_inbox", label: "Elke 20 minuten: mailbox hello@plotflight.com testen, bounces, afmeldingen en antwoorden lezen", staleAfterMin: 90 },
  { cron: "1-59/5 * * * *", agentId: "plotflight", type: "send_tick", label: "Elke 5 minuten: PlotFlight-mails volgens de eigen opwarmcurve (werkdagen, werkuren van de ontvanger)", staleAfterMin: 30 },
  // 29 Dec, the house film: confirms an order whose page was closed too early, deletes customer photos on time.
  { cron: "26,56 * * * *", agentId: "plotflight", type: "house_photos", label: "Elk half uur: foto's van klanten voor de woningfilm bevestigen, en wissen wanneer hun tijd om is", staleAfterMin: 150 },
  // Jarne, 29 Dec: always the most mails a day that are allowed. An hour before Crash Explainer's search, never at the same time.
  { cron: "23 1 * * 1-5", agentId: "plotflight", type: "find_prospects", label: "Werkdagen om 01:23: PlotFlight zoekt grondmakelaars met een kavel zonder video en zet concepten klaar (Claude leest elk concept)", staleAfterMin: 4 * 24 * 60 },
  // Every agent learns (Jarne, 15 Dec): the RoamGem growth strategist on the shared learning loop; proposes, never spends or posts.
  { cron: "23 5 * * *", agentId: "roamgem-growth", type: "growth_daily", label: "Elke dag om 05:23: RoamGem-KPI's, tests bijwerken, onderzoek met bronnen, strategie bijwerken", staleAfterMin: 26 * 60 },
  { cron: "13 6 * * 1,4", agentId: "roamgem-growth", type: "growth_propose", label: "Maandag en donderdag om 06:13: hoogstens één groeitest voorstellen (max 2 per week)", staleAfterMin: 5 * 24 * 60 },
  { cron: "33 6 * * 0", agentId: "roamgem-growth", type: "growth_retro", label: "Elke zondag om 06:33: retro van de groeistrateeg, STRATEGY.md exporteren", staleAfterMin: 8 * 24 * 60 },
  // Every agent learns (15 Dec, ROLLOUT step 1): a coach per YouTube channel on the shared loop, at night after the 00:41
  // youtube_stats; proposals Tue+Fri, retro Sunday. Never uploads or posts; tests go through the video check like any video.
  // 16 Dec: outliers at other channels (views ÷ their channel's median) per niche, read through the official YouTube API
  // before the coaches wake, so their prompts and evidence have last night's outliers. Read only, a few quota units.
  // 29 Dec: first the young channels that take off now become the reference channels (they stood empty since 16 Dec).
  { cron: "44 2 * * *", agentId: "marketing", type: "youtube_learn", label: "Elke nacht om 02:44: jonge kanalen zoeken die nu doorbreken en als voorbeeld aan de YouTube-agents geven", staleAfterMin: 26 * 60 },
  { cron: "24 9 * * *", agentId: "marketing", type: "youtube_odds", label: "Dagelijks om 09:24: studie voor het nieuwe onderwerp van Black Box: jonge kanalen volgen, ook de mislukte, en ze na 30 dagen nalezen", staleAfterMin: 26 * 60 },
  { cron: "33 3 * * *", agentId: "marketing", type: "youtube_outliers", label: "Elke nacht om 03:33: uitschieters bij andere kanalen per niche (views ÷ kanaalmediaan) voor de YouTube-coaches", staleAfterMin: 26 * 60 },
  { cron: "3 4 * * *", agentId: "yt-whatif", type: "coach_daily", label: "Elke nacht om 04:03: What If-KPI's, tests bijwerken, onderzoek met bronnen, papierstudie", staleAfterMin: 26 * 60 },
  { cron: "8 4 * * 2,5", agentId: "yt-whatif", type: "coach_propose", label: "Dinsdag en vrijdag om 04:08: hoogstens één test voor de volgende What If-video's (max 2 per week)", staleAfterMin: 5 * 24 * 60 },
  { cron: "13 4 * * 0", agentId: "yt-whatif", type: "coach_retro", label: "Elke zondag om 04:13: retro van de What If-coach (lessen uit de papierstudie)", staleAfterMin: 8 * 24 * 60 },
  { cron: "28 4 * * *", agentId: "yt-sticks", type: "coach_daily", label: "Elke nacht om 04:28: The Sticks-KPI's, tests bijwerken, onderzoek met bronnen, papierstudie", staleAfterMin: 26 * 60 },
  { cron: "33 4 * * 2,5", agentId: "yt-sticks", type: "coach_propose", label: "Dinsdag en vrijdag om 04:33: hoogstens één test voor de volgende afleveringen van The Sticks (max 2 per week)", staleAfterMin: 5 * 24 * 60 },
  { cron: "48 4 * * 0", agentId: "yt-sticks", type: "coach_retro", label: "Elke zondag om 04:48: retro van de The Sticks-coach (lessen uit de papierstudie)", staleAfterMin: 8 * 24 * 60 },
  { cron: "53 4 * * *", agentId: "yt-roamgem", type: "coach_daily", label: "Elke nacht om 04:53: KPI's van RoamGem op YouTube, tests bijwerken, onderzoek met bronnen, papierstudie", staleAfterMin: 26 * 60 },
  { cron: "58 4 * * 2,5", agentId: "yt-roamgem", type: "coach_propose", label: "Dinsdag en vrijdag om 04:58: hoogstens één test voor de volgende RoamGem-Shorts (max 2 per week)", staleAfterMin: 5 * 24 * 60 },
  { cron: "3 5 * * 0", agentId: "yt-roamgem", type: "coach_retro", label: "Elke zondag om 05:03: retro van de RoamGem YouTube-coach (lessen uit de papierstudie)", staleAfterMin: 8 * 24 * 60 },
  // Marketing & SEO per business (Jarne, 15 Dec): one strategist per business with a site (lib/siteMarketing.ts), derived,
  // so a new business with a site gets its night slot without edits here (see SCHEDULE below).
];
const AFTER_MARKETING: ScheduleEntry[] = [
  // Improve yourself, don't ask (Jarne, 17 Dec): the Verbeterlijst after the night's audits and the Overleg, and again before
  // the evening digest (its line goes into the 21:05 overview). Fixes what it can start itself; asks Jarne only what is his.
  { cron: "43 5 * * *", agentId: "self-improve", type: "improve_scan", label: "Elke dag om 05:43: Verbeterlijst bijwerken (bevindingen, vanzelf opgelost, vanzelf gestart)", staleAfterMin: 26 * 60 },
  // Fresh numbers (Jarne, 21 Dec): a third pass at midday that only refreshes the list (asks Jarne nothing, no digest line).
  { cron: "43 12 * * *", agentId: "self-improve", type: "improve_midday", label: "Elke dag om 12:43: Verbeterlijst bijwerken (zonder vragen aan Jarne, zonder regel in het overzicht)", staleAfterMin: 26 * 60 },
  { cron: "43 20 * * *", agentId: "self-improve", type: "improve_evening", label: "Elke dag om 20:43: Verbeterlijst opnieuw, één regel in het avondoverzicht", staleAfterMin: 26 * 60 },
  // Fresh on every refresh (Jarne, 23 Dec): RoamGem's own API every 10 minutes (free), and when Jarne looks (lib/freshPolicy.ts).
  { cron: "*/10 * * * *", agentId: "routify", type: "sync_stats", label: "Elke 10 minuten (en als je kijkt, hoogstens om de 5 minuten)", staleAfterMin: 30 },
  // 24 Dec (Jarne, after the Anthropic credit ran out and the planner failed ~13 h unnoticed): the planner/credit watch.
  { cron: "*/5 * * * *", agentId: "routify", type: "planner_watch", label: "Elke 5 minuten: planner en Anthropic-tegoed bewaken", staleAfterMin: 20 },
  // 22 Dec: the RoamGem ads test (€8/day, 21 days): Meta's numbers next to RoamGem's, stop rules; 3 times a day.
  { cron: "17 8,14,20 * * *", agentId: "routify", type: "ads_watch", label: "Om 08:17, 14:17 en 20:17", staleAfterMin: 13 * 60 },
  // 23 Dec: the same Meta numbers read-only every 30 minutes (and when Jarne looks); no pause, message or digest line.
  { cron: "2,32 * * * *", agentId: "routify", type: "ads_read", label: "Elk half uur om :02 en :32: reclamecijfers bij Meta lezen (alleen lezen)", staleAfterMin: 90 },
  { cron: "40 7 * * 1", agentId: "routify", type: "viral_research", label: "Maandag om 07:40", staleAfterMin: 8 * 24 * 60 },
  { cron: "20 9 * * 1,3,5", agentId: "routify", type: "video_plans", label: "Ma, wo, vr om 09:20", staleAfterMin: 3 * 24 * 60 },
  { cron: "5 9 1 * *", agentId: "routify", type: "community_prize", label: "De 1e van de maand om 09:05", staleAfterMin: 32 * 24 * 60 },
  { cron: "10 7 * * *", agentId: "copytrade", type: "board", label: "Dagelijks om 07:10", staleAfterMin: 26 * 60 },
  { cron: "*/30 * * * *", agentId: "copytrade", type: "mark", label: "Elk half uur", staleAfterMin: 70 },
  // 30 Nov: more sources. History, quality and backtest every morning; the good ones followed every 5 minutes.
  { cron: "25 7 * * *", agentId: "copytrade", type: "sources_refresh", label: "Dagelijks om 07:25", staleAfterMin: 26 * 60 },
  { cron: "*/5 * * * *", agentId: "copytrade", type: "wallet_poll", label: "Elke 5 minuten", staleAfterMin: 30 },
  { cron: "2-59/5 * * * *", agentId: "copytrade", type: "hl_poll", label: "Elke 5 minuten", staleAfterMin: 30 },
  // After the morning refresh and before the evening report: look for patterns in every closed trade (30 Nov).
  { cron: "50 * * * *", agentId: "copytrade", type: "context", label: "Elk uur om :50", staleAfterMin: 130 },
  // Jarne, 12 Dec: stocks every day like crypto (no more weekly radar), each call journaled for the learning trader.
  { cron: "7 18 * * 1-5", agentId: "invest", type: "radar_scan", label: "Elke werkdag om 18:07", staleAfterMin: 4 * 24 * 60 },
  { cron: "13 8 * * 1-5", agentId: "invest", type: "radar_alerts", label: "Elke werkdag om 08:13", staleAfterMin: 4 * 24 * 60 },
  // Crypto (Jarne, 9 Dec): every morning the coins compared on Telegram; on Sunday the rules tested on the history.
  { cron: "13 8 * * *", agentId: "invest", type: "crypto_daily", label: "Dagelijks om 08:13 (in het ochtendoverzicht)", staleAfterMin: 26 * 60 },
  // Fresh numbers (Jarne, 21 Dec): the same data twice more a day (Coinbase value, coins, scores), without a digest line.
  { cron: "18 13,19 * * *", agentId: "invest", type: "crypto_refresh", label: "Dagelijks om 13:18 en 19:18: cryptocijfers en je Coinbase-waarde opnieuw ophalen (geen bericht; het overzicht blijft om 08:13)", staleAfterMin: 20 * 60 },
  // Jarne, 22 Dec: the calm robo-investor (paper, then the Trading 212 demo). Weekdays while Xetra is open and away
  // from the first and last quarter hour; the first run of a month also re-checks the trend filter.
  { cron: "47 16 * * 1-5", agentId: "robo", type: "robo_daily", label: "Elke werkdag om 16:47 (Xetra open): rustige belegger nakijken, niets doen of herbalanceren, met reden", staleAfterMin: 4 * 24 * 60 },
  // Slimme punten (Jarne, 22 Dec: "dat hij zichzelf constant slimmer maakt"): Saturday research, Sunday report (digest 21:05).
  { cron: "23 7 * * 6", agentId: "robo", type: "robo_levers_weekly", label: "Elke zaterdag om 07:23: slimme punten van de rustige belegger nakijken (twee bronnen voor elke wijziging; handelt nooit)", staleAfterMin: 8 * 24 * 60 },
  { cron: "41 18 * * 0", agentId: "robo", type: "robo_weekly_report", label: "Elke zondag om 18:41: weekverslag rustige belegger op het dashboard + één regel in het avondoverzicht", staleAfterMin: 8 * 24 * 60 },
  { cron: "37 8 * * 0", agentId: "invest", type: "crypto_backtest", label: "Elke zondag om 08:37", staleAfterMin: 8 * 24 * 60 },
  // Every agent learns (15 Dec): the crypto radar on the shared learning loop, on paper only (never trades).
  { cron: "8 5 * * *", agentId: "invest", type: "learn_daily", label: "Elke nacht om 05:08: crypto-top 5 tegen BTC na 7/30 dagen, papierstudie, gewichten op papier, onderzoek", staleAfterMin: 26 * 60 },
  { cron: "13 5 * * 3,6", agentId: "invest", type: "learn_propose", label: "Woensdag en zaterdag om 05:13: hoogstens één test met score-gewichten op papier voorstellen (max 2 per week)", staleAfterMin: 5 * 24 * 60 },
  { cron: "18 5 * * 0", agentId: "invest", type: "learn_retro", label: "Elke zondag om 05:18: retro van de beleggingsradar (lessen uit de papierstudie)", staleAfterMin: 8 * 24 * 60 },
  { cron: "45 7 * * *", agentId: "copytrade", type: "exits", label: "Dagelijks om 07:45", staleAfterMin: 26 * 60 },
  { cron: "55 7 * * *", agentId: "copytrade", type: "patterns", label: "Dagelijks om 07:55", staleAfterMin: 26 * 60 },
  { cron: "45 19 * * *", agentId: "copytrade", type: "patterns", label: "Dagelijks om 19:45", staleAfterMin: 26 * 60 },
  { cron: "0 20 * * *", agentId: "copytrade", type: "report", label: "Dagelijks om 20:00", staleAfterMin: 26 * 60 },
  // The learning trader (Jarne, 12 Dec): a post-mortem every night and a lighter one in the afternoon (one cheap call each).
  { cron: "31 3 * * *", agentId: "learner", type: "postmortem", label: "Elke nacht om 03:31", staleAfterMin: 26 * 60 },
  { cron: "31 15 * * *", agentId: "learner", type: "postmortem_light", label: "Dagelijks om 15:31", staleAfterMin: 26 * 60 },
  { cron: "17 */4 * * *", agentId: "learner", type: "retrain", label: "Om de 4 uur (00:17, 04:17, …)", staleAfterMin: 5 * 60 },
  { cron: "21 0 * * *", agentId: "learner", type: "scoreboard", label: "Elke nacht om 00:21 (weekscorebord en klaar-regel)", staleAfterMin: 26 * 60 },
  { cron: "41 9 * * *", agentId: "learner", type: "advice_review", label: "Dagelijks om 09:41 (adviezen van 1 en 4 weken geleden nakijken)", staleAfterMin: 26 * 60 },
  // Outside information (Jarne, 12 Dec): free public sources, well within their rate limits.
  // 16 Dec (Jarne: free sources as often as useful): every 5 and every 15 minutes, within each source's published limits.
  { cron: "2-59/5 * * * *", agentId: "learner", type: "sources_fast", label: "Elke 5 minuten (CoinGecko trending, DexScreener boosts; onveranderd niet opnieuw bewaard)", staleAfterMin: 20 },
  { cron: "9-59/15 * * * *", agentId: "learner", type: "sources_news", label: "Elk kwartier (cryptonieuws)", staleAfterMin: 45 },
  // 16 Dec (Jarne approved €1 a day): the trader's own web research, cross-checked by two sources, and its mini-brain.
  { cron: "27 7-23 * * *", agentId: "learner", type: "research_web", label: "Elk uur van 07:27 tot 23:27 (eigen webonderzoek, 2 bronnen, max €1/dag)", staleAfterMin: 10 * 60 },
  { cron: "37 8 * * *", agentId: "learner", type: "methods", label: "Dagelijks om 08:37 (mini-brein: één nieuwe methode 7 dagen op papier testen)", staleAfterMin: 26 * 60 },
  { cron: "39 * * * *", agentId: "learner", type: "sources_social", label: "Elk uur om :39 (Reddit, Telegram-kanalen)", staleAfterMin: 130 },
  // Grok (X + the whole web): the jobs run every hour and skip unless due under the setting learner.grok (by default 3
  // market questions at 02:14, 10:14, 18:14 and 1 research question at 12:31 Prague, max €0.35 a day together).
  { cron: "14 * * * *", agentId: "learner", type: "sources_x", label: "Elk uur, vraagt alleen als het aan de beurt is: standaard 3× per dag (Grok: X + hele web, alleen met xAI-sleutel, max €0,35/dag)", staleAfterMin: 130 },
  { cron: "31 * * * *", agentId: "learner", type: "sources_research", label: "Elk uur, vraagt alleen als het aan de beurt is: standaard 1× per dag om 12:31 (Grok-onderzoeksvraag, max €0,35/dag samen)", staleAfterMin: 130 },
  { cron: "51 2 * * *", agentId: "learner", type: "retro", label: "Elke nacht om 02:51 (retro-studie gemiste winnaars)", staleAfterMin: 26 * 60 },
  // The paper portfolio of €100 (Jarne, 12 Dec): marked every quarter hour, its line in the evening digest (21:05), exits tested every morning.
  { cron: "4,19,34,49 * * * *", agentId: "learner", type: "paper_mark", label: "Elk kwartier (papieren portefeuille)", staleAfterMin: 60 },
  { cron: "58 20 * * *", agentId: "learner", type: "paper_daily", label: "Dagelijks om 20:58 (papieren portefeuille, in het avondoverzicht)", staleAfterMin: 26 * 60 },
  { cron: "47 6 * * *", agentId: "learner", type: "paper_exits", label: "Dagelijks om 06:47 (verkoopmanieren testen)", staleAfterMin: 26 * 60 },
  // 14 Dec: the self-improvement loop over every lever of the paper trading (no Claude or Grok calls).
  // 16 Dec: the time machine (observe only, paper): odds next to each new paper entry, and the weekly study.
  { cron: "12,42 * * * *", agentId: "learner", type: "timemachine", label: "Elk half uur (tijdmachine: kansen bij nieuwe papieren trades)", staleAfterMin: 90 },
  { cron: "23 4 * * 0", agentId: "learner", type: "timemachine_study", label: "Elke zondag om 04:23 (tijdmachine-studie: deden hoge kansen het beter?)", staleAfterMin: 8 * 24 * 60 },
  { cron: "51 3 * * *", agentId: "learner", type: "levers", label: "Elke nacht om 03:51 (zelfverbetering: alle hefbomen testen, papier)", staleAfterMin: 26 * 60 },
  // 15 Dec: the swing test on paper, next to the learner: one decision pass a day after the UTC close, its own weekly levers and retro.
  { cron: "21 3 * * *", agentId: "swing", type: "swing_daily", label: "Elke nacht om 03:21 (swing-test op papier: dagkaarsen, beslissen, ochtendregel)", staleAfterMin: 26 * 60 },
  { cron: "21 4 * * 0", agentId: "swing", type: "swing_levers", label: "Elke zondag om 04:21 (swing-test: hefbomen testen, papier)", staleAfterMin: 8 * 24 * 60 },
  { cron: "41 4 * * 0", agentId: "swing", type: "swing_retro", label: "Elke zondag om 04:41 (swing-test: post-mortem en lessen)", staleAfterMin: 8 * 24 * 60 },
  // AI visibility (2 Dec): before the Monday review, so the review can use it.
  { cron: "37 6 * * 1", agentId: "marketing", type: "ai_visibility", label: "Elke maandag om 06:37", staleAfterMin: 8 * 24 * 60 },
  { cron: "23 */6 * * *", agentId: "marketing", type: "youtube_sync", label: "Om de 6 uur", staleAfterMin: 13 * 60 },
  // Clipping (6 Dec): one clip every 2 hours in US daytime (15:00-03:00 Prague), capped by CLIP_POSTS_PER_DAY; the digest at 09:00.
  // Jarne, 7 Dec: clips wait private and he publishes them all at once in the morning, so they are made at night.
  { cron: "11 1,2,3,4,5,6 * * *", agentId: "clipping", type: "clip_make", label: "Elke nacht, 01:00-06:00", staleAfterMin: 26 * 60 },
  // Instagram (9 Dec): its own clips, made at night and posted when Jarne taps Publish.
  // Jarne, 10 Dec: build a stock now (10-15 a day within two weeks): three tries an hour, capped by IG_CLIPS_PER_DAY.
  { cron: "26,41,56 1,2,3,4,5,6 * * *", agentId: "clipping", type: "clip_make_ig", label: "Elke nacht, 01:26-06:56 (voorraad Instagram)", staleAfterMin: 26 * 60 },
  { cron: "5 8-22/2 * * *", agentId: "clipping", type: "clip_prefetch", label: "Overdag om de twee uur: ontbrekend clipmateriaal ophalen", staleAfterMin: 26 * 60 },
  { cron: "45 8 * * *", agentId: "clipping", type: "clip_scout", label: "Dagelijks om 08:45", staleAfterMin: 26 * 60 },
  // 8 Dec: campaigns pay only for viewers in the US, Canada, UK and north-west Europe; publish in the US afternoon.
  { cron: "52 20 * * *", agentId: "clipping", type: "clip_digest", label: "Dagelijks om 20:52 (in het avondoverzicht, middag in de VS)", staleAfterMin: 26 * 60 },
  // Every agent learns (15 Dec): clipping on the shared learning loop, after the 00:41/00:47 YouTube and Instagram numbers.
  { cron: "18 2 * * *", agentId: "clipping", type: "learn_daily", label: "Elke nacht om 02:18: clipzss-KPI's uit de eigen clips, tests bijwerken, onderzoek, papierstudie", staleAfterMin: 26 * 60 },
  { cron: "23 2 * * 2,5", agentId: "clipping", type: "learn_propose", label: "Dinsdag en vrijdag om 02:23: hoogstens één test voor de volgende clips voorstellen (max 2 per week)", staleAfterMin: 5 * 24 * 60 },
  { cron: "28 2 * * 0", agentId: "clipping", type: "learn_retro", label: "Elke zondag om 02:28: retro van clipzss (lessen uit de papierstudie)", staleAfterMin: 8 * 24 * 60 },
  // Jarne, 21 Dec ("everything with the newest numbers of this hour"): YouTube statistics every hour (about 5 units per
  // channel per run of the 10,000 a day), Instagram/Facebook every 2 hours (Meta rate limits), RoamGem every hour.
  { cron: "41 * * * *", agentId: "marketing", type: "youtube_stats", label: "Elk uur om :41", staleAfterMin: 150 },
  { cron: "23 7,19 * * *", agentId: "marketing", type: "youtube_link_shorts", label: "Dagelijks om 07:23 en 19:23", staleAfterMin: 13 * 60 },
  { cron: "47 */2 * * *", agentId: "marketing", type: "social_stats", label: "Om de 2 uur om :47", staleAfterMin: 5 * 60 },
  // Zelf plaatsen (Jarne, 12 Dec): checked videos of the channels in lib/autonomy.ts go without his Approve; never at night.
  { cron: "50 0,6-23 * * *", agentId: "marketing", type: "video_autopost", label: "Elk uur om :50 (niet 01:00-06:30): controleren en zelf plaatsen", staleAfterMin: 8 * 60 },
  { cron: "55 20 * * *", agentId: "marketing", type: "video_overview", label: "Dagelijks om 20:55: wat zelf online ging (in het avondoverzicht)", staleAfterMin: 26 * 60 },
  { cron: "0 9 * * 1", agentId: "marketing", type: "marketing_review", label: "Elke maandag om 09:00", staleAfterMin: 8 * 24 * 60 },
  // The Etsy shop's seo_rewrite_all (15:00) and meta_posts (19:00) are archived with the shop (16 Dec, archive/README.md).
];

// Marketing & SEO per business (Jarne, 15 Dec): one strategist per business with a site (lib/siteMarketing.ts). Each reads
// its own site and proposes, never edits. Its minutes are chosen against every other job here, so none starts together.
export const SCHEDULE: ScheduleEntry[] = [
  ...BEFORE_MARKETING,
  ...marketingSchedule(undefined, [...BEFORE_MARKETING, ...AFTER_MARKETING].filter((s) => !STEADY_LANE.has(`${s.agentId}:${s.type}`))),
  ...AFTER_MARKETING,
];

/** The jobs that may run: those of stopped or parked businesses are left out (Jarne, 15 Dec; lib/businessGate.ts). */
export function activeSchedule(): ScheduleEntry[] {
  return SCHEDULE.filter((s) => !blockedReason(agents.get(s.agentId), s.agentId, s.type));
}

/**
 * A job that keeps running for a stopped business (its keepRunning list, e.g. an Etsy order still coming in) runs
 * although its agent is paused; every other job only while its agent is enabled.
 */
function keptWhileStopped(s: ScheduleEntry): boolean {
  const b = businessById(agents.get(s.agentId)?.businessId);
  return Boolean(b?.status && b.status !== "active" && b.keepRunning?.includes(`${s.agentId}:${s.type}`));
}

/** Live state of this process, read by the dashboard. */
export const schedulerState = {
  startedAt: null as Date | null,
  lastWorkerTickAt: null as Date | null,
  jobs: new Map<string, ScheduledTask>(),
};

export function nextRunOf(agentId: string, type: string): Date | null {
  return schedulerState.jobs.get(`${agentId}:${type}`)?.getNextRun() ?? null;
}

export function startScheduler(): () => void {
  schedulerState.startedAt = new Date();
  for (const s of activeSchedule()) {
    const job = cron.schedule(
      s.cron,
      async () => {
        const agent = await db.agent.findUnique({ where: { id: s.agentId } });
        // The agent's own retry limit (e.g. 1 for work that costs money each try), as chat already does.
        if (agent?.enabled || (agent && keptWhileStopped(s))) await enqueueOnce(s.agentId, s.type, {}, { maxAttempts: agents.get(s.agentId)?.maxAttempts?.[s.type] });
      },
      { timezone: config.timezone, name: `${s.agentId}:${s.type}` },
    );
    schedulerState.jobs.set(`${s.agentId}:${s.type}`, job);
  }

  // Worker: drain the task queue every 15 seconds, one batch at a time, in two lanes (review, 16 Dec): short ticks
  // (lib/tasks.ts FAST_LANE) never wait behind a long job; every task has its own timeout.
  const lane = (which: Lane) => {
    let busy = false;
    return setInterval(async () => {
      if (busy) return;
      busy = true;
      try {
        await runPendingTasks(agents, 10, which);
        if (which === "slow") schedulerState.lastWorkerTickAt = new Date();
      } catch (err) {
        console.error(`[worker:${which}] error:`, err);
      } finally {
        busy = false;
      }
    }, 15_000);
  };
  // Long lane (23 Dec): up to 3 long tasks side by side, one new one per tick, so an idea run never waits behind a crawl.
  const longTick = longLaneTicker(() => runPendingTasks(agents, 1, "long"));
  // Steady lane (31 Dec): the Onderzoeker and the Drempelzoeker never wait behind other work, nor other work behind them.
  const steadyTick = longLaneTicker(() => runPendingTasks(agents, 1, "steady"));
  const workers = [lane("slow"), lane("fast"), setInterval(longTick, 15_000), setInterval(steadyTick, 15_000)];
  // Praat met de CEO (22 Dec): handed-out plan items report back in their thread when they finish or fail (no model call).
  workers.push(setInterval(() => { import("./ceoTalk.js").then((m) => m.followUp()).catch((err) => console.error("[ceo-talk] follow-up:", err)); }, 5 * 60_000));

  return () => {
    schedulerState.jobs.forEach((j) => j.stop());
    schedulerState.jobs.clear();
    workers.forEach(clearInterval);
  };
}
