// The "Werklijst" page (Jarne, 10 Dec: everything built shows in the dashboard): Claude's backlog and the RoamGem
// launch kit, read from the repository's docs folder. Only these files, never a path from the request.
import path from "node:path";

export const DOCS = [
  { id: "werklijst", title: "Werklijst van Claude", file: "docs/werklijst.md" },
  { id: "testers", title: "RoamGem: testers uitnodigen", file: "docs/roamgem-launch/testers.md" },
  { id: "launch-posts", title: "RoamGem: posts voor de lancering", file: "docs/roamgem-launch/launch-posts.md" },
  { id: "where-to-share", title: "RoamGem: waar delen", file: "docs/roamgem-launch/where-to-share.md" },
  { id: "pixels", title: "RoamGem: TikTok- en Meta-pixel", file: "docs/roamgem-launch/pixels.md" },
  { id: "partners", title: "Partnerprogramma's RoamGem", file: "docs/roamgem-launch/partners.md" },
  { id: "crash-steps", title: "Crash Explainer: jouw stappen", file: "docs/crash-explainer/STEPS-JARNE.md" },
  { id: "apify-steps", title: "Datawinkel: jouw stappen", file: "docs/apify-store/STEPS-JARNE.md" },
  { id: "apify-index", title: "Datawinkel: eigen kaartindex", file: "docs/apify-store/STEPS-INDEX.md" },
  { id: "jarne-week", title: "Jouw to-do deze week (21 dec): Stripe Crash Explainer + RoamGem live", file: "docs/jarne-todo-21dec.md" },
  { id: "vastgoed-eindrapport", title: "Vastgoed in Europa: het eindrapport (jan 2027)", file: "docs/vastgoed/eindrapport.md" },
  { id: "vastgoed-fase-2", title: "Vastgoed in Europa: rapport van fase 2, de steden (jan 2027)", file: "docs/vastgoed/fase-2-rapport.md" },
  { id: "vastgoed-fase-1", title: "Vastgoed in Europa: rapport van fase 1, de landen (jan 2027)", file: "docs/vastgoed/fase-1-rapport.md" },
  { id: "vastgoed-cabins", title: "Onderzoek: €100.000 in grond + cabins voor verhuur (dec 2026)", file: "docs/vastgoed-cabins-onderzoek-2026-12.md" },
  { id: "rank-and-rent", title: "Onderzoek: rank and rent (lokale leadsites) in Europa (dec 2026)", file: "docs/rank-and-rent-europa-2026-12.md" },
  { id: "amazon-automatiseren", title: "Onderzoek: verkopen op Amazon automatiseren (dec 2026)", file: "docs/amazon-automatiseren-onderzoek-2026-12.md" },
  { id: "youtube-groeiers", title: "Onderzoek: snelgroeiende YouTube-kanalen en een nieuw format voor Black Box (dec 2026)", file: "docs/youtube-groeiers-dec-2026.md" },
  { id: "youtube-niches", title: "Onderzoek deel 2: welke soorten YouTube-kanalen nu ontploffen + nieuw thema voor Black Box (dec 2026)", file: "docs/youtube-niches-dec-2026.md" },
  { id: "roamgem-reset-ads", title: "RoamGem: oude video's weg, nieuwe mix + betaalde reclame (dec 2026)", file: "docs/roamgem-reset-en-ads-dec-2026.md" },
  { id: "youtube-waarom-whatif", title: "Onderzoek: waarom What If aanslaat en Black Box niet (dec 2026)", file: "docs/youtube-waarom-whatif-dec-2026.md" },
  { id: "crash-bounces", title: "Onderzoek: waarom de Crash Explainer-mails stilvielen (bounces, dec 2026)", file: "docs/crash-bounces-onderzoek-dec-2026.md" },
  { id: "beleggen-strategie", title: "Beleggen: de eerste wereldwijde strategie (jan 2027)", file: "docs/beleggen/strategie.md" },
  { id: "plotflight-mailbox", title: "PlotFlight: mailbox hello@plotflight.com aanmaken (jouw 7 stappen)", file: "docs/plotflight-mailbox-stappen.md" },
  { id: "plotflight-ads", title: "PlotFlight: plan en teksten voor de proef met Google-advertenties (nog niet gestart)", file: "docs/plotflight-google-ads-dec-2026.md" },
  { id: "plotflight-ads-nl", title: "PlotFlight: voorstel voor Google-advertenties in Vlaanderen en Nederland (teksten om na te lezen)", file: "docs/plotflight-google-ads-nl-dec-2026.md" },
  { id: "plotflight-huisfilm-prijs", title: "PlotFlight: wat vragen anderen voor een woningfilm, en onze prijs (voorstel)", file: "docs/plotflight-huisfilm-prijs-dec-2026.md" },
  { id: "plotflight-fiverr", title: "PlotFlight: tekst van de gig op Fiverr (live sinds 29 dec)", file: "docs/plotflight-fiverr-dec-2026.md" },
  { id: "dropshipping", title: "AI-dropshipping: kan het en levert het omzet op? (dec 2026)", file: "docs/dropshipping-onderzoek-dec-2026.md" },
] as const;

export function docPath(root: string, id: string): string | null {
  const d = DOCS.find((x) => x.id === id);
  return d ? path.join(root, d.file) : null;
}
