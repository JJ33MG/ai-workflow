# PlotFlight: waar de volgende voorbeelden maken, en voor wie (25 dec 2026)

Aanleiding (Jarne, 25 dec): "er moet variatie komen; alles is nu vanuit Texas; we kunnen hier veel meer doelgroepen
mee bereiken, dus dan moeten we dat ook doen, en ook voorbeelden voor hen maken."

Dit is onderzoek, geen bouwwerk. Er is niets gerenderd en geen code gewijzigd.

**Hoe te lezen.** Achter elk gegeven staat **[V]** (deze sessie op de bron zelf nagelezen, link erbij) of **[M]**
(uit kennis, *niet geverifieerd*: eerst GetCapabilities of de dienstpagina opvragen zodra de host open staat). Een
hostnaam met [M] is dus een verzoek om te controleren, geen belofte. Deze machine bereikt alleen hosts op de lijst;
geblokkeerde hosts zijn niet aangeraakt.

---

## 0. Kort

1. **Vandaag te maken met de hosts die al open staan: alleen Texas en Vlaanderen.** Geen enkele andere Amerikaanse
   staat lukt vandaag, ook al zijn hoogte (3DEP), overstroming (FEMA), bodem (USDA) en wegen (Overture) landelijk.
   Reden: de luchtfoto (NAIP) komt in `fetch.py` uit de Texaanse TxGIO-bucket, en elke staat heeft zijn eigen
   perceelhost. Eén extra host (`imagery.nationalmap.gov`, NAIP voor heel de VS) plus één perceelhost per staat
   opent een staat.
2. **Beste beeld buiten Texas en Vlaanderen:** North Carolina (staatsfoto van 6 inch, gratis, heel de staat) en
   Nederland (8 cm, scherper dan Vlaanderen). Beste "nieuw feit": Frankrijk (echte verkoopprijzen per perceel, DVF)
   en Duitsland-NRW (grondwaarde per m², licentie zonder voorwaarden).
3. **Drie doelgroepen om mee te starten** (deel 2): (a) Amerikaanse grondbeleggers en landmakelaars buiten Texas,
   (b) Vlaamse notarissen en immokantoren voor bouwgrond en landbouwgrond, (c) Nederlandstalige uitbreiding naar
   Nederlandse makelaars (bouwkavels, agrarisch), met Frankrijk voor buitenlandse kopers als eerste test daarna.
4. **Tegenvallers:** Tennessee verbiedt geautomatiseerde downloads van zijn perceelkaart; Arizona en Utah hebben
   geen bruikbaar staatsbreed pakket voor ons (Arizona per county, Utah's scherpe foto alleen voor overheden);
   het VK heeft open perceelgrenzen maar geen open landelijke luchtfoto.

---

## 1. Regio's: bronnen, hosts, oordeel

### 1.1 Wat in de VS landelijk is (en al gebruikt wordt)

| Laag | Host | Staat open? | Opmerking |
|---|---|---|---|
| Hoogte 3DEP 1 m / 10 m | `prd-tnm.s3.amazonaws.com` | ja | Landelijk. `fetch.py` doorzoekt nu alleen Texaanse projectmappen: codewerk, geen host. Publiek domein. |
| Overstroming FEMA NFHL | `hazards.fema.gov` | ja | Landelijk. |
| Bodem USDA SDA | `sdmdataaccess.sc.egov.usda.gov` | ja | Landelijk. |
| Wegen, plaatsen (Overture) | `overturemaps-us-west-2.s3.amazonaws.com` | ja | Wereldwijd, dus ook Europa (ODbL: bronvermelding OSM). |
| Luchtfoto NAIP (60 cm, publiek domein) | `imagery.nationalmap.gov` | **nee** | ImageServer + WMS + WCS `USGSNAIPImagery` [V: https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer]. Nu komt NAIP uit de TxGIO-bucket (alleen Texas). Alternatief: COG-bestanden bij Microsoft Planetary Computer of AWS [V dat ze bestaan: https://geopera.com/blog/naip-imagery; hostnamen M]. |
| Belasting per staat | geen landelijke bron | – | De Texaanse Comptroller-tarieven gelden alleen voor Texas. Elders: de waarde uit de perceelattributen, tarief "niet opgenomen". |

NAIP van 60 cm is grof voor een huislot (0,25 acre = ~50 pixels breed) en goed genoeg voor 5 acres en meer; het
Brewster-voorbeeld (162 acres) toont dat. Voor kleine loten is een staatsfoto nodig.

### 1.2 Amerikaanse staten

| Staat | (a) Percelen per perceel opvraagbaar | (b) Luchtfoto | (f) Waarde / verkoopprijs | Oordeel |
|---|---|---|---|---|
| **Florida** | `services9.arcgis.com` · `Gh9awoU677aKree0/.../Florida_Statewide_Cadastral/FeatureServer/0`: 10,8 mln percelen, alle 67 counties, jaarlijks van de Department of Revenue [V: https://services9.arcgis.com/Gh9awoU677aKree0/arcgis/rest/services/Florida_Statewide_Cadastral/FeatureServer]. Portaal `geodata.floridagio.gov` [V]. | NAIP via `imagery.nationalmap.gov`. Scherpere staats- of countyfoto: *niet geverifieerd*. | Velden `SALE_PRC1`, `SALE_PRC2` (laatste verkoopprijzen) en de taxatiewaarde staan in de laag [V]. Ook `OWN_NAME`: nooit lezen. | **makkelijk** (2 hosts). Vlak land: het beeld draagt weinig reliëf, dus kies water of kust. Licentietekst van de laag zelf: *niet geverifieerd*. |
| **North Carolina** | `services.nconemap.gov` · `secure/rest/services/NC1Map_Parcels/MapServer`: alle 100 counties [V: https://www.nconemap.gov/pages/parcels, https://www.nconemap.gov/pages/announcements]. | Zelfde host: `Imagery/Orthoimagery_*` ImageServer en WMS; "Orthoimagery_latest", cyclus 2024-2027, elk jaar een kwart van de staat [V]. Resolutie 6 inch (15 cm) [M]. | Taxatiewaarde in de perceelattributen [V: trefwoorden "assessed value, building value"]. | **makkelijk** (1 host voor perceel én foto). Voorwaarden: geen schriftelijke toestemming nodig [V: https://www.nconemap.gov/pages/terms]. Ook 3 ft-hoogtemodel op dezelfde host. Beste beeld van de VS-kandidaten. |
| **Montana** | `gisservice.mt.gov` · `arcgis/rest/services/msdi_cadastral_map_v1/MapServer/1`; downloads op `ftpgeoinfo.msl.mt.gov` [V: https://msl.mt.gov/geoinfo/msdi/cadastral/]. | NAIP. | Belastingwaarden uit de Department of Revenue in de laag [V: beschrijving]; verkoopprijzen zijn in Montana niet openbaar [M]. | **makkelijk** (2 hosts). Grote percelen, veel reliëf: 60 cm volstaat. |
| **Colorado** | `gis.colorado.gov` · `public/rest/services/Address_and_Parcel/Colorado_Public_Parcels/FeatureServer/0`, jaarlijks, één schema [V]. Niet elke county doet mee [M]. | NAIP. | Velden per county verschillend [V: "does not alter attribution provided by the counties"]. | **makkelijk tot gemiddeld**: eerst nagaan of de county erin zit. |
| **Washington** | "Current Parcels" op `geo.wa.gov`: "freely available for all purposes, including commercial use" [V: https://geo.wa.gov/maps/2b603a599a0842a3b2284c04c8927f35]. Diensthost: *niet geverifieerd*. | NAIP. | *niet geverifieerd* | **makkelijk** op papier; geen pagina op de site, lage prioriteit. |
| **Wisconsin** | Statewide Parcel Map, gratis, elk jaar van de counties [V: https://maps.sco.wisc.edu/Parcels]. Diensthost: *niet geverifieerd*. | NAIP; staatsfoto *niet geverifieerd*. | Taxatie in de laag [M]. | **makkelijk** op papier; recreatiegrond in het noorden. |
| **New York** | `nysgeohub.ny.gov` · `arcgis/rest/services/Parcels/NYS_Tax_Parcels_Public/FeatureServer`, maar **slechts 38 counties** gaven toestemming (o.a. Ulster, Sullivan, Greene, Orange, Hamilton, Warren) [V: https://gis.ny.gov/parcels, https://data.gis.ny.gov/maps/8af5cef967f8474a9f262684b8908737]. | Staatsfoto 6 of 12 inch, dienst "NYS Orthoimagery Latest" ~12 inch [V: https://data.gis.ny.gov/maps/nys-orthoimagery-latest/about]; host *niet geverifieerd*. | Taxatie in de laag [M]. | **gemiddeld**: alleen de 38 counties. Catskills-grond voor kopers uit New York City is wel een echte markt. |
| **Connecticut** | Staatsbreed met CAMA-gegevens [V: https://geodata.ct.gov/pages/parcels]. | *niet geverifieerd* | in CAMA [V] | geen grondmarkt voor ons; overslaan. |
| **Tennessee** (pagina bestaat) | Comptroller: 86 counties; **"we do not offer scheduled, custom, bulk … or other automated downloads"**, elke download via een aanvraagformulier; 9 counties (o.a. Davidson, Knox, Shelby, Williamson) zitten er niet in [V: https://comptroller.tn.gov/office-functions/pa/gisredistricting/redistricting-and-land-use-maps/parcel-data.html]. Er is een openbare feature service, met de zin "for commercial purposes, we recommend that you download the data" [V: https://geodata.tn.gov/pages/property-data~06d5f39ba142402a8daaeec4cc48ae4b]; host *niet geverifieerd*. | `imagery.tn.gov` (TDOT-foto's; oudere staatsvlucht 2 ft) [V: https://imagery.tn.gov/]; resolutie van de nieuwste: *niet geverifieerd*. Anders NAIP. | Taxatie via de county-assessor. | **gemiddeld tot moeilijk**: per order één county met de hand aanvragen, of per perceel de dienst bevragen. Niet automatiseren tegen hun voorwaarden in. |
| **Arizona** (pagina bestaat) | **Geen staatsbreed pakket.** Per county op AZGeo (Navajo, Pima, Cochise …) [V: https://azgeo-data-hub-agic.hub.arcgis.com/search?tags=parcels]. Cochise County zegt uitdrukkelijk "license-free … at no cost, including to commercial users" [V: https://gis-cochise.opendata.arcgis.com/]. Diensthost per county: *niet geverifieerd*. | NAIP. | per county | **gemiddeld**: één county tegelijk. Cochise eerst (licentie duidelijk). |
| **Utah** | Percelen van alle 29 counties, gratis [V: https://gis.utah.gov/products/sgid/cadastre/parcels/]. | NAIP via "Discover" vraagt een gratis account; de 6 inch-foto is **alleen voor overheden in Utah** gelicentieerd [V: https://gis.utah.gov/documentation/discover/licensed-imagery/]. | – | **gemiddeld**; geen reden om hier te beginnen. |

Zonering (e) is in de VS lokaal (county of stad) en nergens staatsbreed open: de fiche zegt "zoning: ask the county",
zoals nu in Texas. Overstroming (d) is overal FEMA.

### 1.3 Europa

| Regio | (a) Perceel | (b) Luchtfoto | (c) Hoogte | (d) Gevaar | (e) Bestemming | (f) Prijs/waarde | Licentie · sleutel | Oordeel |
|---|---|---|---|---|---|---|---|---|
| **Vlaanderen** (staat open) | `geo.api.vlaanderen.be` capakey + GRB | 15 cm winter | 1 m (ook DSM 1 m) | VMM-kaarten; P-/G-score niet open | `www.mercator.vlaanderen.be` gewestplan, RUP | geen | gratis open data, bron noemen · geen sleutel | **makkelijk, werkt** (README) |
| **Nederland** | Kadastrale kaart (BRK) op `service.pdok.nl` (WFS) en `api.pdok.nl` (OGC API) [M voor het pad] | **8 cm** en 25 cm, `service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0` en `/wms/v1_0`, CC BY 4.0, "voor iedereen kosteloos en vrij beschikbaar voor alle toepassingen" [V: https://www.pdok.nl/-/luchtfoto-2025-nu-beschikbaar-bij-pdok] | AHN 0,5 m DTM en DSM, `service.pdok.nl/rws/ahn/wcs/v1_0` [M] | overstromingskaarten (LIWO, Klimaateffectatlas): hosts *niet geverifieerd* | ruimtelijke plannen op PDOK (`kadaster/plu`) [M]; nieuwe omgevingsplannen in het DSO vragen een API-sleutel [M] | Kadaster-koopsommen betaald; WOZ-waardeloket openbaar per adres, hergebruik *niet geverifieerd* | CC BY 4.0 / CC0 · geen sleutel | **makkelijk** (1 host). Gebouwen met hoogte: 3DBAG (`data.3dbag.nl`, `api.3dbag.nl`) [M]. |
| **Frankrijk** | `data.geopf.fr` WFS `CADASTRALPARCELS.PARCELLAIRE_EXPRESS:parcelle` [V: https://terra-lab.ai/fr/blog/ign-wms-qgis]; ook `apicarto.ign.fr/api/cadastre` [M] | BD ORTHO 20 cm, laag `HR.ORTHOIMAGERY.ORTHOPHOTOS`, `data.geopf.fr/wmts` en `/wms-r/wms` [V] | RGE ALTI 1 m (en LiDAR HD) via dezelfde host [M voor de laagnaam] | Géorisques API v1, `www.georisques.gouv.fr` [V: https://www.georisques.gouv.fr/doc-api]; zonder sleutel [M] | Géoportail de l'urbanisme: `apicarto.ign.fr/api/gpu` of `www.geoportail-urbanisme.gouv.fr` [V dat het bestaat; pad M] | **DVF: elke verkoop sinds ~2014 met prijs, per perceel**: `files.data.gouv.fr` (geo-dvf) [V dat DVF open is: https://www.data.gouv.fr/reuses/explorateur-de-donnees-de-valeur-fonciere-dvf; pad M] | Licence Ouverte 2.0 [M] · geen sleutel | **makkelijk tot gemiddeld** (3-4 hosts, alles landelijk, Franse termen). |
| **Spanje** | Catastro INSPIRE WFS `ovc.catastro.meh.es/INSPIRE/wfsCP.aspx` (http), ook gebouwen `wfsBU.aspx`; eigen licentie-pdf [V: https://www.catastro.hacienda.gob.es/webinspire/index.html] | PNOA `www.ign.es/wms-inspire/pnoa-ma` [V: https://www.ign.es/web/ide-area-nodo-ide-ign]; 25 cm, delen 15 cm, CC BY 4.0 [M] | MDT 2 m / 5 m, `servicios.idee.es` WCS [M] | overstromingszones SNCZI, `wms.mapama.gob.es` [M] | per regio; landelijk alleen "urbano/rústico" uit het kadaster [M] | "valor de referencia" van het Catastro: opvraging vraagt identificatie [M] | bron noemen · geen sleutel | **gemiddeld** (3 hosts; bestemming is het gat). |
| **Duitsland – NRW** | ALKIS `www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht`; perceelzoeker `www.gis-rest.nrw.de` [V: https://www.bezreg-koeln.nrw.de/geobasis-nrw/webdienste/geodatendienste, https://open.nrw/dataset/407373a2-422c-469c-a7e9-06a62b4d7d9a] | DOP 10 cm op `www.wms.nrw.de` [M voor laag en resolutie] | DGM1 1 m, `www.wcs.nrw.de` [M voor het pad; 1 m V] | overstromingsgevaarkaarten op `www.wms.nrw.de` [M] | Bebauungspläne per gemeente; landgebruik uit ALKIS [V] | **Bodenrichtwerte (BORIS-NRW)** als WMS, "Datenlizenz Deutschland – Zero 2.0", "Anwendungseinschränkungen: keine" [V: https://www.geoportal.de/info/4f35df5d-acb0-4702-b9ac-9587de32cc6f] | dl-de/zero-2-0: zelfs geen bronvermelding verplicht · geen sleutel | **makkelijk** (3 hosts onder nrw.de). |
| **Duitsland – rest** | Sinds 9 juni 2024 moeten alle Länder hun basisgeodata open geven; Baden-Württemberg geeft ALKIS zonder eigenaars, Beieren **geen** volledig ALKIS maar een "Parzellarkarte" en DGM1 [V: https://www.ciss.de/open-data/] | per Land | per Land | per Land | per gemeente | BORIS per Land | per Land anders | **gemiddeld**: elk Land is een eigen pijplijn. Na NRW pas op vraag. |
| **Verenigd Koninkrijk** | HM Land Registry INSPIRE Index Polygons: OGL, per local authority als GML, alleen freehold, "indicative extent", geen adres; **twee verplichte bronzinnen** (HMLR en Ordnance Survey) plus link naar de voorwaarden [V: https://use-land-property-data.service.gov.uk/datasets/inspire] | **geen open landelijke luchtfoto** voor Engeland [M] | Lidar Composite DTM 1 m heel Engeland, OGL, `environment.data.gov.uk` [V: https://environment.data.gov.uk/defra/13787b9a-26a4-4775-8523-806d13af58fc/details] | Environment Agency flood map [M] | per council | Price Paid Data per adres, OGL [M] | OGL · geen sleutel | **moeilijk**: zonder foto geen film. Niet nu. |
| **Wallonië** | federaal kadasterplan; Waalse kopie op `geoservices.wallonie.be` [M]; federale dienst (minfin) is hier niet open (README) | 25 cm, jaarlijks [V: https://data.gov.be/en/datasets/httpsgeodatawalloniebeidbaad11a6-f55b-4333-acc1-206f3c76fb22]; `geoservices.wallonie.be` [M] | lidar 1 m / 0,5 m [M] | aléa d'inondation [M] | plan de secteur [M] | geen | CC BY 4.0 [M] | **gemiddeld**: één host, alles nog te controleren; Franse pagina nodig. |
| **Brussel** | UrbIS [M] | UrbIS-orthofoto's elk jaar tot 2024 [V: https://wms.michelstuyts.be/service.php?lang=en&id=1550]; host *niet geverifieerd* | UrbIS [M] | – | PRAS/GBP via BruGIS [M] | geen | open [M] | **gemiddeld**, kleine markt; pas na Vlaanderen. |
| **België landelijk** | – | NGI voegt de gewestfoto's samen tot één landsdekkende mozaïek, open, WMS [V: https://www.geo.be/catalog/details/e59181f0-8469-44c6-8f6c-a5e1a4af15d5?l=en]; host `wms.ngi.be` [M] | – | – | – | – | open | Kan het lege verre landschap bij de gewestgrens oplossen (README, "Limits"). |
| **Tsjechië** | ČÚZK INSPIRE-percelen WFS, `services.cuzk.cz` (de hosts verhuizen naar `cuzk.gov.cz`) [V dat de dienst bestaat: geoportal.cuzk.cz; pad M] | Ortofoto ČR via WMS [V]; 12,5 cm [M] | DMR 5G als WMS en download [V: geoportal.cuzk.cz]; ImageServer op `ags.cuzk.cz` [M] | overstromingszones (DIBAVOD/ČHMÚ) [M] | per gemeente; Praag: IPR [M] | prijzen in het kadaster betaald; Praagse prijskaart [M] | CC BY 4.0 sinds 2023 [M] · geen sleutel | **gemiddeld**. Voordeel: Jarne woont er en kan een voorbeeld ter plaatse nakijken; nadeel: Tsjechische pagina, kleine markt. |
| **Zwitserland** | amtliche Vermessung per kanton via `geodienste.ch`, deels met registratie [M] | SWISSIMAGE 10 cm [M] | swissALTI3D 0,5 m [V] | kantonaal | kantonaal | geen | swisstopo: vrij, ook commercieel, bron "©swisstopo" verplicht [V: https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices] · hosts `wmts.geo.admin.ch`, `data.geo.admin.ch` [M] | **gemiddeld** (percelen per kanton). Mooiste bergbeeld van Europa: goed als pronkstuk, niet als markt. |
| **Oostenrijk** | BEV Kataster-Stichtagsdaten, CC BY 4.0, als download per Katastralgemeinde, `data.bev.gv.at` [V: https://www.technicalgis.com/data-sources/austria/] | basemap.at-orthofoto [V dat het bestaat en CC BY 4.0 is]; resolutie en host *niet geverifieerd* | ALS-DGM 1 m, heel het land, tegels van 50×50 km [V] (zware download) | HORA [M] | per Land | geen | CC BY 4.0, "Datenquelle: basemap.at" | **gemiddeld**. |
| **Denemarken** | Matrikel via Datafordeler, gratis account [M] | GeoDanmark-ortofoto, 12,5 cm [V: https://arealdata.miljoeportal.dk/datasets/urn:dmp:ds:ortofoto-foraar-2011-fyn] | 0,4 m [M] | – | Plandata.dk [M] | – | CC BY 4.0 [V: https://dataforsyningen.dk/terms] · **token na gratis registratie** [M] | **gemiddeld**: de enige kandidaat met een sleutel; vlak land, kleine markt. Niet nu. |

---

## 2. Doelgroepen: wie betaalt, wat nu, waar te vinden

Wat er vandaag betaald wordt voor dronebeeld (gepubliceerde tarieven, 2026):

| Land | Prijs | Bron |
|---|---|---|
| VS | $150-400 voor dronefoto's, $250-550 met een video van 60-90 s; drone-video alleen $200-450 | https://www.airpixels.com/drone-pricing/real-estate · https://aktionproductions.com/real-estate-video-production-cost/ |
| VS per staat | Arizona $100-200, Texas $150-250, Florida $150-200, Colorado $185-250, New York $250-450 | https://www.rubyhome.com/blog/real-estate-photography-prices/ |
| Nederland | drone foto €250, drone video €250, samen €375; elders dronefoto vanaf €225, dronevideo vanaf €395 excl. btw | https://www.woningmedia.nl/userdata/file/Woning%20Media%20Nederland%20-%20Prijslijst%202026.pdf · https://vastgoedvideoservice.nl/tarieven/ |
| België | vanaf €140-180 excl. btw; drone per pand vanaf €250 excl. btw; pakket foto + drone vanaf €195 | https://vastgoedfotos.be/tarieven/ · https://www.droneview.be/tarieven-voor-onze-drone-en-inspectiediensten/ · https://mosaecaptures.be/tarieven |
| Frankrijk | dronefoto's gemiddeld €340; dronevideo €430-780 | https://minutedrone.com/combien-coute-une-video-immobiliere-par-drone |
| Duitsland, VK | geen prijslijst gevonden: *niet geverifieerd* | – |
| VS, kaartsoftware voor landmakelaars | Land id $84-144 per jaar per gebruiker, Pro $399,99, Pro Unlimited $799,99 per jaar | https://apps.apple.com/us/app/land-id/id1173937731 · https://id.land/pricing |

Onze $99 (grond) en $49 (huis) zitten dus overal onder de drone, en de drone geeft geen fiche.

| Groep | Pijn | Voorbeeld dat overtuigt | Waar te vinden zonder koude mail | Taal |
|---|---|---|---|---|
| **A. Amerikaanse grondbeleggers ("land flippers")** | Kopen en verkopen grond die ze nooit zien, vaak in een andere staat; een piloot sturen kost $150-250 en dagen. Dat ze per perceel voor drone betalen via pilotennetwerken: *niet geverifieerd* (geen prijslijst van zo'n netwerk gevonden). | Kleine goedkope kavel van 1-10 acres in hun eigen staten: Florida, North Carolina, Arizona, Tennessee, Colorado [M voor de staatkeuze]. | Onze eigen staatspagina's (zoekverkeer); Fiverr en Upwork (staan al op de werklijst); gemeenschappen als REtipster en LandModo, alleen vanuit een PlotFlight-account en binnen hun regels (nooit Jarne persoonlijk). Zoekvolumes: *niet geverifieerd*, geen gratis bron gevonden. | Engels |
| **B. Amerikaanse landmakelaars (ranch, recreatie, bos)** | Advertenties met video vallen op; de Land.com-groep zegt 6,8 mln bezoekers per maand, 48,2 mln advertentieweergaven en 144.000+ gepromote advertenties per jaar, en verkoopt "high-quality videos, custom mapping tool" als pluspunt [V: https://network.land.com/]. LandWatch toont op de kaartjes een label VIDEO of MAP [V: https://www.landwatch.com/]: advertenties zonder dat label zijn zichtbaar de kandidaten. | Ranch of berggrond van 40-500 acres met reliëf (Montana, Colorado, Blue Ridge). | De advertenties zelf staan openbaar met de makelaar erbij; 10 gratis video's voor echte advertenties (werklijst punt 5) is hier het kanaal. Makelaarsplan $149 per maand past. | Engels |
| **C. Vlaamse notarissen en immokantoren (bouwgrond, landbouwgrond, openbare verkoop)** | Voor grond is er niets te fotograferen; de informatieplicht vraagt bestemming, voorkooprecht, overstromingsgegevens enz. in de publiciteit; drone kost €140-250 en mag niet overal vliegen. Jarne kent dit vak (vastgoed gestudeerd, Geopunt). | Bouwgrond in een verkaveling; hoeve of weiland in de polder. | Immoweb- en Biddit-advertenties (openbaar, kantoor erbij); zoekwoorden "bouwgrond te koop", "landbouwgrond te koop" + gemeente (volume *niet geverifieerd*); Nederlandstalige pagina's. | Nederlands |
| **D. Nederlandse makelaars (bouwkavels, agrarisch, recreatie)** | Zelfde als C; drone €250-395; grote delen van de Randstad hebben vliegbeperkingen [M]. Woningen verkopen daar snel, dus mik op kavels en agrarisch, niet op rijwoningen. | Polderperceel of bouwkavel; 8 cm-foto is het scherpste dat we kunnen tonen. | Funda (ook "in business" voor agrarisch) [M]; dezelfde Nederlandse pagina's als C. | Nederlands |
| **E. Makelaars die Frans (en Spaans) platteland aan buitenlanders verkopen** | De koper woont in België, Nederland of het VK en ziet het goed niet voor het bezoek: dezelfde pijn als Texas. Buitenlanders zijn een vaste groep kopers; Britten, Italianen en Belgen waren 2005-2014 samen bijna 60% van de niet-ingezeten buitenlandse kopers [V: https://www.notaires.fr/en/property-sales-non-resident-foreigners-purchasing-accommodation-mainland-france]; Belgen zijn sinds 2021 de grootste groep [V, makelaarsblog: https://immogo.com/en/selling-your-house-in-france-dutch-and-belgian-buyers-may-be-your-best-bet/]. | Huis met grond of wijngaard in Dordogne, Languedoc of Bourgogne, met de echte verkoopprijzen uit de buurt (DVF). | Portalen voor buitenlandse kopers (Green-Acres, Leggett, Kyero voor Spanje) [M]; Engelstalige en Nederlandstalige pagina "French property". | Engels + Nederlands, later Frans |
| **F. Wijngaarden, landgoederen, campings te koop** | Groot, duur, weinig kopers, veel reliëf en ligging om te tonen; budget is er (dronevideo €430-780). | Wijngaard op een helling (Frankrijk); camping aan water. | Gespecialiseerde makelaars [M: namen niet nagelopen]. | Frans / Engels |
| **G. Ontwikkelaars en verkavelaars** | Willen ligging, reliëf, overstroming en bestemming in één beeld voor investeerders of buurtoverleg. Betalen per project, niet per perceel. | Bouwgrond met de verkaveling errond. | Volgt uit C en D; geen eigen voorbeeld nodig. | NL / EN |
| **H. Zon- en windscouts** | Zoeken grond op data (helling, net, overstroming), niet op film; ze gebruiken dataplatforms. Vraag naar video: *niet geverifieerd* en onwaarschijnlijk. | – | – | **Niet nu.** |
| **I. Landbouwgrondveilingen en -makelaars (VS Midwest, VK, Duitsland)** | Veilingen tonen percelen met kaart en dronebeeld; in NRW zou de Bodenrichtwert een sterk feit zijn. Betaalbereidheid: *niet geverifieerd*. | Akker met perceelgrens en bodemkaart (Hale County bestaat al). | Later. | EN / DE |

---

## 3. De volgende voorbeeldvideo's, in volgorde

Volgorde = kans op betalen × variatie die een bezoeker in één oogopslag ziet × hoe weinig er voor nodig is.

| # | Regio · soort | Voor wie | Pagina | Hosts erbij | Beeld | Wanneer |
|---|---|---|---|---|---|---|
| 1 | **Vlaanderen · bouwgrond in een verkaveling** (bv. Kempen of Oost-Vlaanderen, > 6 km van een gewestgrens) | C, G | nieuw: `/nl/bouwgrond-video` (Nederlands); ook op `/examples` | geen | 15 cm, vlak; camera 60-70° omlaag (bebouwd) | **vandaag** |
| 2 | **Vlaanderen · hoeve of weiland in de polder** (West-Vlaanderen, midden van de kust, weg van de Franse en Nederlandse grens) | C (openbare verkoop landbouwgrond) | nieuw: `/nl/landbouwgrond-video` | geen | 15 cm; polder en sloten, weinig reliëf (1,3× mag op open vlak land) | **vandaag** |
| 3 | **Vlaanderen · wijngaard of fruitgaard op een helling** (Hageland of Haspengouw; Heuvelland ligt te dicht bij Frankrijk) | F, C | `/examples`, strip "Any kind of property" | geen | 15 cm, licht reliëf; winterfoto = kale ranken (zeg het) | **vandaag** |
| 4 | **Texas · kustkavel aan de Golf** (Galveston of Padre Island) | A, B; geeft "kust" zonder nieuwe host | `/texas`, `/examples`; tijdelijke achtergrond voor `/florida` | geen | 30-60 cm, vlak, water | **vandaag** |
| 5 | **North Carolina · berglot in de Blue Ridge** (Ashe, Watauga of Buncombe County) | A, B | `/north-carolina` (bestaat, toont nu een Texaans beeld) | `services.nconemap.gov` | 15 cm [M] + lidar 1 m: sterk reliëf, bos | na 1 host |
| 6 | **Florida · 5-10 acres aan water of een kanaalkavel** | A | `/florida` (bestaat) | `services9.arcgis.com`, `imagery.nationalmap.gov` | NAIP 60 cm: voldoende vanaf ~5 acres, te grof voor een kwart acre; vlak | proef klaar 27 dec (`fl_crescent_lake`, wacht op beoordeling) |
| 7 | **Nederland · polderperceel of bouwkavel** (Flevoland of Groene Hart) | D | nieuw: `/nl/nederland` of dezelfde `/nl/`-pagina's | `service.pdok.nl` (+ `api.pdok.nl`; voor gebouwhoogtes `data.3dbag.nl`) | 8 cm, het scherpste van alles; vlak | na 1 host + nieuwe `nl_pdok.py` naar het model van `be_flanders.py` |
| 8 | **Montana (of Colorado) · ranch of berggrond, 40-300 acres** | B | nieuw: `/montana`; ook `/land-listing-video` | `gisservice.mt.gov` (of `gis.colorado.gov`), `imagery.nationalmap.gov` | 60 cm op een groot perceel is in orde; groot reliëf, sneeuwtoppen in de verte | proef klaar 27 dec: Montana (`mt_bridger_foothills`, wacht op beoordeling) |
| 9 | **Frankrijk · huis met grond of wijngaard** (Dordogne, Languedoc) | E, F | nieuw: `/french-property-video` (EN) + `/nl/frankrijk` | `data.geopf.fr`, `apicarto.ign.fr`, `www.georisques.gouv.fr`, `files.data.gouv.fr` | 20 cm + 1 m; heuvels, wijngaardrijen; plus verkoopprijzen uit de buurt | na 4 hosts + nieuwe module |
| 10 | **Arizona · woestijnkavel in Cochise County** | A | `/arizona` (bestaat) | host van Cochise County's perceeldienst (eerst opzoeken), `imagery.nationalmap.gov` | 60 cm; lijkt op het Brewster-beeld, dus weinig nieuwe variatie, wel een echt Arizona-beeld op de Arizona-pagina | na 2 hosts |

Niet in de tien, bewust: Tennessee (voorwaarden van de Comptroller: eerst een perceel met de hand aanvragen en
bekijken of dat per order werkbaar is), Spanje en NRW (goed haalbaar, maar eerst zien of Frankrijk en Nederland iets
opleveren), Zwitserland (pronkbeeld, geen markt), VK (geen foto), Denemarken (sleutel).

Na 1-4 toont `/examples` al: beboste heuvel, hoeklot, steile heuvel, akker, meer, nieuwbouwhuis, canyon (Texas) +
weiland, huis (Vlaanderen, in de maak) + bouwgrond, polder, wijngaard, kust. Dat is de variatie die Jarne vraagt,
zonder één nieuwe host.

---

## 4. Alle hostnamen om aan te vragen

Al open: `geo.api.vlaanderen.be`, `www.mercator.vlaanderen.be`, `tnris-data-warehouse.s3.amazonaws.com`,
`prd-tnm.s3.amazonaws.com`, `overturemaps-us-west-2.s3.amazonaws.com`, `hazards.fema.gov`,
`sdmdataaccess.sc.egov.usda.gov`, `comptroller.texas.gov`, `assets.mixkit.co`, `raw.githubusercontent.com`.
Al eerder gevraagd (werklijst): `imagery.geoplatform.gov`, `tigerweb.geo.census.gov`, `waterinfo.vlaanderen.be`.

| Groep | Host | Waarvoor | Zeker? |
|---|---|---|---|
| VS, alle staten | `imagery.nationalmap.gov` | NAIP-luchtfoto buiten Texas | V |
| North Carolina | `services.nconemap.gov` | percelen, 6 inch-foto, 3 ft-hoogte | V |
| Florida | `services9.arcgis.com` | staatsbrede percelen (FDOR) | V |
| Montana | `gisservice.mt.gov` (reserve: `ftpgeoinfo.msl.mt.gov`) | percelen | V |
| Colorado | `gis.colorado.gov` | percelen | V |
| New York | `nysgeohub.ny.gov` (+ fotohost, nog op te zoeken) | percelen in 38 counties | V / M |
| Arizona | de ArcGIS-host van Cochise County (op te zoeken via `gis-cochise.opendata.arcgis.com`) | percelen | M |
| Tennessee | `imagery.tn.gov`; perceelhost op te zoeken | foto; percelen onder voorwaarden | M |
| Nederland | `service.pdok.nl`, `api.pdok.nl`; later `data.3dbag.nl`, `api.3dbag.nl` | foto 8 cm (V), percelen, AHN, BAG, plannen; gebouwhoogtes | V foto, M rest |
| Frankrijk | `data.geopf.fr`, `apicarto.ign.fr`, `www.georisques.gouv.fr`, `files.data.gouv.fr` | foto, percelen, hoogte; bestemming; risico's; verkoopprijzen | V / M per pad |
| België, rest | `wms.ngi.be`; `geoservices.wallonie.be`; UrbIS-host (op te zoeken) | landsdekkende foto; Wallonië; Brussel | M |
| Duitsland NRW | `www.wfs.nrw.de`, `www.wms.nrw.de`, `www.wcs.nrw.de`, `www.gis-rest.nrw.de` | percelen, foto + grondwaarde, hoogte, perceelzoeker | V (wfs, wms, gis-rest), M (wcs) |
| Spanje | `ovc.catastro.meh.es`, `www.ign.es`, `servicios.idee.es`, `wms.mapama.gob.es` | percelen, foto, hoogte, overstroming | V (eerste twee), M |
| Tsjechië | `services.cuzk.cz`, `geoportal.cuzk.cz`, `ags.cuzk.cz` (en de nieuwe `*.cuzk.gov.cz`-namen) | percelen, foto, hoogte | M |
| Zwitserland | `wmts.geo.admin.ch`, `data.geo.admin.ch`, `api3.geo.admin.ch`, `geodienste.ch` | foto, hoogte, zoeken, percelen | M |
| Oostenrijk | `data.bev.gv.at` + basemap-host (op te zoeken) | kadaster, hoogte; foto | V / M |
| VK | `use-land-property-data.service.gov.uk`, `environment.data.gov.uk` | perceelgrenzen, lidar (geen foto) | V |
| Denemarken | `api.dataforsyningen.dk`, `services.datafordeler.dk` | alles, met token | M |

Voorstel: nu vragen wat de tien van deel 3 nodig hebben, en niet meer: `imagery.nationalmap.gov`,
`services.nconemap.gov`, `services9.arcgis.com`, `service.pdok.nl`, `api.pdok.nl`, `gisservice.mt.gov`,
`data.geopf.fr`, `apicarto.ign.fr`, `www.georisques.gouv.fr`, `files.data.gouv.fr`, `wms.ngi.be`. De rest pas bij
een echte vraag.

---

## 5. Prijs, eenheden, taal, en juridische aandachtspunten

**Prijs, eenheden, taal**

- Europa in euro, zelfde getallen als nu (€99 grond, €49 huis, kit €29, bundels €390 / €790, plan €149): onder
  elke gevonden droneprijs. Kantoren zien prijzen excl. btw, particulieren incl. btw. De btw-regels voor digitale
  diensten aan particulieren in andere EU-landen (land van de klant, OSS) liggen nog bij de boekhouder (werklijst,
  "btw-vraag"); prijzen wijzigen is Jarnes beslissing.
- Metrisch (m², ha, m, km) buiten de VS; Vlaanderen doet dat al. Het VK: acres én hectare.
- Fiche op A4 buiten de VS (`make_sheet.py` drukt nu US Letter; staat op de werklijst).
- Taal: Vlaanderen en Nederland één set Nederlandse pagina's en één Nederlandse film- en fichetekst (de film is nu
  Engels met de officiële Nederlandse term erbij; `be_flanders.py` heeft geen taalschakelaar). Vaktermen
  verschillen: België "bouwgrond, gewestplan, RUP, kadastraal perceel, notaris"; Nederland "bouwkavel,
  omgevingsplan (vroeger bestemmingsplan), kadastraal perceel, makelaar". Frankrijk eerst Engels en Nederlands voor
  de buitenlandse koper, Frans pas wanneer Franse kantoren zelf bestellen. Wallonië en Brussel: Frans.
- De belofte "binnen 24 uur" en "we check first" blijft overal gelden; de site mag een regio pas "beschikbaar"
  noemen wanneer er een echt voorbeeld uit die regio op staat (regel "never a claim the data does not prove").

**Juridisch, per land**

- **Vlaanderen.** De fiche is geen vervulling van de informatieplicht: geen P-/G-score (alleen in het
  overstromingsrapport), geen bodemattest, geen stedenbouwkundig uittreksel, geen EPC. De huidige bewoording
  ("achtergrond, geen score", "aan te vragen bij …") moet zo blijven, ook in het Nederlands. Wij zijn geen
  vastgoedmakelaar (beschermd beroep): we verkopen beeld en een bronnenfiche, geen bemiddeling of schatting.
  Bronvermelding: Digitaal Vlaanderen, FOD Financiën (kadasterplan), VMM, Departement Omgeving. Een woning is een
  adres: capakey, straat en huisnummer nooit op de site (`--public-sample`).
- **Nederland.** CC BY 4.0: bron noemen (PDOK / Kadaster / Het Waterschapshuis voor de luchtfoto, AHN). De 8 cm-foto
  toont tuinen en auto's scherp: dezelfde privacyregel als voor huizen, strikter toepassen. WOZ-waarde en
  koopsommen niet gebruiken tot het hergebruik is nagelezen. Het omgevingsplan op de fiche is informatief, niet
  bindend.
- **Frankrijk.** Licence Ouverte: bron en datum noemen (IGN, DGFiP voor kadaster en DVF, Géorisques). DVF heeft
  eigen hergebruiksvoorwaarden (geen heridentificatie van personen): prijzen alleen als "verkopen in de buurt",
  nooit bij een herkenbare woning; voorwaarden eerst nalezen (*niet geverifieerd*). Onze risicolijst is niet de
  wettelijke "état des risques" die de verkoper moet geven. Wij zijn geen agent immobilier.
- **Duitsland.** Bodenrichtwert is geen Verkehrswert: die zin hoort bij het cijfer (staat in de dienstbeschrijving
  zelf). Perceelnummer plus adres is persoonsgebonden: geen eigenaar, geen huis herkenbaar op de site.
- **VK.** De INSPIRE-polygoon is "indicative": de fiche moet zeggen dat alleen het title plan de grens geeft.
  Twee verplichte bronzinnen plus link.
- **Spanje.** Het Catastro bewijst geen eigendom (dat doet het Registro de la Propiedad); eigen licentie nalezen.
- **VS, nieuwe staten.** Overal: "not a survey", GIS-oppervlakte naast de akte-oppervlakte, eigenaarsvelden nooit
  lezen (Florida en Colorado leveren ze mee in dezelfde laag). Florida: de fiche vervangt het wettelijke
  overstromingsformulier niet (staat al op `/florida`). Tennessee: de voorwaarden van de Comptroller volgen.
- **Overal.** Overture-wegen: "© OpenStreetMap contributors". De diensten loggen het IP-adres van de aanvrager
  (Vlaanderen 90 dagen); geen klantgegevens in aanvragen.

---

## 6. Wat opviel

1. **Buiten Texas en Vlaanderen kan vandaag niets**, door één ontbrekende fotohost, niet door de data.
2. **North Carolina is de beste Amerikaanse staat om te tonen**: perceel, 6 inch-foto en hoogte op één host, zonder
   voorwaarden. De pagina bestaat al en toont nu een Texaans beeld.
3. **Tennessee en Arizona, waar we al pagina's voor hebben, zijn de lastigste twee.** De Tennessee-pagina zegt dat
   we de kaart van de Comptroller gebruiken; diens eigen pagina verbiedt geautomatiseerd ophalen. Aan de belofte
   "we check first" verandert dat niets, maar een voorbeeld uit Tennessee is handwerk.
4. **De Florida-laag bevat verkoopprijzen** (bruikbaar als feit) **en eigenaarsnamen** (nooit).
5. **Platte huizen en bomen** (Jarne: "kunnen we geen schatting maken?"): schatten hoeft niet, het is gemeten. De
   Vlaamse hoogtedienst die al open staat heeft ook het oppervlaktemodel van 1 m (met daken en kruinen, README:
   "also DSM 1 m"); Nederland heeft AHN-DSM 0,5 m en 3DBAG; de VS alleen ruwe lidarpunten. Dat is een aparte
   bouwtaak, maar voor Vlaanderen zonder nieuwe host.
6. **Frankrijk en NRW geven een waarde-feit dat België niet heeft** (verkoopprijzen; grondwaarde per m²).
7. **LandWatch labelt zelf welke advertenties een video hebben.** De advertenties zonder label zijn de lijst voor
   de 10 gratis voorbeeldvideo's.
8. **Geen bewijs gevonden voor zoekvolumes** en geen prijslijst van een pilotennetwerk voor grondbeleggers: de
   keuze voor groep A steunt op de droneprijzen en de omvang van Land.com, niet op gemeten vraag naar ons product.
   De echte toets blijft: bestelt iemand.
