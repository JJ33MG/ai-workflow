# PlotFlight: wat vragen anderen voor een woningfilm, en onze prijs (29 dec 2026)

**Voorstel: $149 per woning, tot 8 kamers, binnen 48 uur na betaling en nadat alle foto's binnen zijn.** Jij beslist.
De film van alleen de buitenkant blijft $49, grond blijft $99.

Alle prijzen hieronder zijn op 29 december 2026 gelezen. "Twee bronnen" = de prijs staat op de eigen site van de aanbieder
én op een andere site. "Eén bron" = alleen op de eigen site, dus niet dubbel bevestigd.

## Wat anderen vragen

| Wat | Prijs per woning | Moet er iemand langskomen? | Zekerheid |
|---|---|---|---|
| 3D-rondgang door een fotograaf (Matterport), [Alcove Media](https://alcovemedia.com/matterport) | $205 tot 2.000 sq ft, $280 tot 4.000, $355 tot 6.000, $455 daarboven | Ja | Twee bronnen |
| Hetzelfde, [Firefly Media](https://fireflymediainc.com/matterport-pricing) | $250 tot 2.999 sq ft, $300 tot $400 voor grotere huizen | Ja | Twee bronnen |
| 3D-plattegrond plus 3D-video, [CubiCasa](https://cubi.casa/pricing) | $65 + $85 = **$150** | Ja, de makelaar loopt zelf met de telefoon rond | Twee bronnen |
| 3D-poppenhuis als stilstaand beeld, [Reality Forge](https://www.realityforge3d.com/3d-floor-plan-dollhouse-renderings) | $150 tot $240 per plan | Nee, wel een plattegrond nodig | Eén bron |
| Dronevideo, [RealtoGen](https://www.realtogen.ai/real-estate-drone-photography-cost) (500 prijzen vergeleken) | $150 tot $299, midden $230 | Ja | Eén vergelijking; [Air Pixels](https://www.airpixels.com/drone-pricing/real-estate) noemt een vergelijkbaar bedrag |
| Filmpje uit foto's, zelf gemaakt, [Amplifiles](https://www.amplifiles.ai/pricing) | $1,50 per foto: $18 voor 12 foto's | Nee | Twee bronnen |
| Filmpje uit foto's, voor je gemaakt | [Amplifiles](https://www.amplifiles.ai/pricing) $39 tot $59, [Topmoon](https://www.topmoon.ai/real-estate-video-cost) $69 | Nee | Amplifiles vanaf $39: twee bronnen; $59 en Topmoon: één bron |

De tweede bron voor de fotografen is [dit overzicht](https://www.realestatecamera.app/guides/real-estate-3d-tour-cost), voor CubiCasa
[deze](https://agentaicompare.com/tools/cubicasa) en [deze vergelijking](https://floorplanto3d.ai/compare/cubicasa-alternative), voor Amplifiles
[deze vergelijking](https://sekin.in/make-listing-videos-from-text-or-photos).

## Twee cijfers uit ons eigen advertentieonderzoek nagekeken

- **"CubiCasa 3D-video $85 tot $129".** De $85 klopt, maar is een extra bovenop het 3D-plan van $65. Samen dus $150. De $129 vonden wij
  nergens terug: niet bevestigd.
- **"Video uit foto's $17,50 tot $39".** Klopt ongeveer: $18 voor 12 foto's als je het zelf doet, $39 of meer als iemand het voor je doet.

## Wat dat voor ons betekent

- **$149 is te verdedigen.** Het is evenveel als CubiCasa voor plan plus video, en minder dan een fotograaf voor een 3D-rondgang.
- **Wat bij geen van deze aanbieders in één film stond:** het perceel met zijn grens en feiten van boven, dan het huis, dan de kamers,
  zonder dat er iemand langskomt. Wij hebben er maar een tiental bekeken, dus we zeggen nergens dat we de enige zijn.
- **De druk komt van onderen.** Wie alleen bewegende foto's wil, betaalt $18 tot $69, en de 3D-app van Zillow is gratis. Voor een gewoon
  huis in een wijk zijn wij dus duur. Voor een huis mét grond hebben wij iets extra's: de grens en de feiten van het perceel.
- **Een film is geen rondgang.** Bij Matterport loopt de koper zelf rond. Dat kan bij ons niet, en dat schrijven we ook niet.

## Advies

1. Start met **$149**, één prijs met of zonder plattegrond. Een plattegrond maakt de film beter en ons werk zekerder, dus we straffen niemand die hem meestuurt.
2. Meet bij de eerste 5 bestellingen hoeveel uur een film kost. Het doel is minder dan 1 uur. Dat is **nog niet bewezen**. Duurt het langer dan
   3 uur, dan moet de prijs omhoog of het werk korter.
3. Kijk na 5 bestellingen, of na 30 dagen zonder bestelling, opnieuw naar de prijs.
4. Nog geen bundels en geen korting: eerst weten wat een film kost.

## Prijs veranderen

De prijs staat op één plek: `src/data/plotflightHouse.json`. De site, de mails en de bestelling lezen hem daar. Daarna moet de site opnieuw
gebouwd worden, en heeft Stripe een nieuwe betaallink met het nieuwe bedrag nodig. Dat laatste doe jij, de rest doet Claude.
