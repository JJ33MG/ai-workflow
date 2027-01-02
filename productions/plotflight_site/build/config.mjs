// PlotFlight site config: the ONE place for prices, contact, the examples and their video URLs.
// Change a value here, then run `node build/build.mjs` to regenerate site/.
//
// HOW TO ADD AN EXAMPLE (the site shows every kind of property from EXAMPLES below; nothing else to edit):
//  1. Make the order in productions/land_flyover (make_order.py) and check its qa.json says pass: true.
//  2. Master image: copy the photographic still (out/<slug>/hero_3200.jpg from make_order.py: natural colours, thin light
//     outline, no glow; 3200 wide, never under 1920) to build/masters/<slug>.jpg. A master only ever shows its own
//     parcel. The HERO's master must be 3200 wide (a 1440x900 screen at 2x shows it at 3200 px); images.mjs refuses less.
//     It must look like an aerial photo, not a game map (CLAUDE.md, "Must look like a photo, not a game").
//  3. Videos: upload flyover_16x9_send.mp4 and flyover_9x16_send.mp4 to the Brain
//     (curl -s -X POST https://ai-workflow-production-4c95.up.railway.app/api/videos/upload -H 'Content-Type: video/mp4'
//     --data-binary @file -> {url}); put the two URLs in `wide` and `tall`.
//  4. Poster: a full frame of the 16:9 video with its size on screen (1920x1080, not in a fade) as
//     build/masters/<slug>-poster.jpg; images.mjs makes the file the page uses.
//  5. Sheet: copy property_sheet.pdf to build/sheets/<slug>.pdf (build.mjs puts it on the site under the name in `sheet`).
//     First read its text (pdftotext): no owner name or owner note ("M/H", "owner", "c/o"), no internal wording.
//     A HOME is someone's address: no sheet on the site (sheet: null, the page says "on request"), and never its street
//     name, house number or property id in any text, caption, alt or poster (test/plotflight.test.ts lists the words
//     in PRIVATE and fails on them). Its market value is not printed on a page either.
//  6. Add the entry below: slug, live, order (its folder in land_flyover/out), type ('land' | 'home'), kind (2-4 words,
//     what sort of property), where + region (a key of REGIONS), acres (or `size`), title, terrain, seconds, made, focus ([x, y] 0..1 of the parcel in the master, for the phone crop), and four facts, each copied
//     from that parcel's facts.json with the field named in the line's comment. Never an owner's name.
//  7. node build/facts.mjs (the figures the test compares the pages with), then node build/images.mjs && node build/build.mjs, then run the tests (test/plotflight.test.ts) and look at the pages.
// The first entry with type 'home' is shown wherever the site sells the home video (pricing, /real-estate-flyover-video).
// HERO (below) names the example on the home page's first screen; FEATURED the one whose film plays on the home page.
//
// HOW TO SWITCH THE HOUSE FILM ON (page, form, prices, photo upload, mails; Jarne has to approve the film first):
//  1. Upload the 16:9 and the 9:16 film (step 3 above); poster = a sharp full frame, 1920x1080, under 350 KB, in site/img/house/.
//  2. Fill HOUSE_FILM below (wide, tall, poster, seconds, made, credit); one still with the roof off and one of a room are optional.
//  3. src/data/plotflightHouse.json: live true (the price is there too). node build/build.mjs refuses while HOUSE_FILM is incomplete.
//  4. test/plotflight-house-site.test.ts has one block for "while the house film is off": change it on purpose, run all tests.

import { readFileSync } from 'node:fs';

export const SITE = {
  name: 'PlotFlight',
  base: 'https://plotflight.com', // canonical host (served by the Brain on this host)
  email: 'hello@plotflight.com',
  operator: 'Mignon',
  city: 'Prague, Czech Republic',
  orderApi: '/api/plotflight/orders', // same origin, relative
};

const FILM = (name) => `https://ai-workflow-production-4c95.up.railway.app/files/videos/${name}.mp4`;
// The same three parcels with every word in Dutch (land_flyover --lang nl), only for /nl; the English pages keep EXAMPLES.
// wide and tall: the library's file names after the upload, as in FILM(). While one is empty the site does not build.
// Their posters: build/masters/<slug>-poster-nl.jpg; their sheets: build/sheets/<slug>-nl.pdf. A home has no sheet here either.
export const EXAMPLES_NL = {
  zwalm: { order: 'be_zwalm_meadow_nl', wide: FILM('d3c18b75fab260e2'), tall: FILM('eb58f9a911e8a5b9'), seconds: 61, made: '2026-12-29', sheet: '/sample-sheet-zwalm-nl.pdf' },
  tieltwinge: { order: 'be_home_tieltwinge_nl', wide: FILM('20661b7a2e3b3c01'), tall: FILM('26bf10bf6ab102a5'), seconds: 53, made: '2026-12-29', sheet: null },
  beemster: { order: 'nl_beemster_polder_nl', wide: FILM('23b42f47e1604f38'), tall: FILM('45d5f5a440c397a1'), seconds: 60, made: '2026-12-29', sheet: '/sample-sheet-beemster-nl.pdf' },
};
export const HERO = 'blanco';     // slug of the example on the first screen of the home page; its master is 3200 px wide
export const HERO_NL = 'zwalm';   // the first picture of /nl: also gets the 3200 px and the phone sizes (images.mjs)
export const FEATURED = 'blanco'; // slug of the example whose film and fact sheet the home page walks through

// Per region: how it reads in a list ("in Texas and North Carolina") and whose outline the boundary is.
export const REGIONS = {
  Texas: { name: 'Texas', outline: "the appraisal district's in Texas" },
  'North Carolina': { name: 'North Carolina', outline: "the county's in North Carolina" },
  Florida: { name: 'Florida', outline: "the county property appraiser's in Florida" },
  Montana: { name: 'Montana', outline: "the state cadastral map's in Montana" },
  'Noord-Holland, Netherlands': { name: 'the Netherlands', outline: "the Kadaster's in the Netherlands" },
  'East Flanders, Belgium': { name: 'Flanders', outline: 'the cadastral plan in Flanders' },
  'Flemish Brabant, Belgium': { name: 'Flanders', outline: 'the cadastral plan in Flanders' },
};

// The examples (gallery on /examples, and every landscape image on the site): real properties, our own demos, each made
// by the same automated process as a customer order (productions/land_flyover). Every fact below is copied from that
// parcel's facts.json (the field is named per line); nothing else may be claimed. Never an owner's name. Videos live on
// the Brain (POST /api/videos/upload). `order` = its folder in productions/land_flyover/out.
//
// `live: false` keeps an example off the whole site: no page, picture, sheet, sitemap or JSON-LD names it. To put it on,
// change that one word to `live: true` and run `node build/images.mjs && node build/build.mjs` (counts, strip, headings
// and region names follow by themselves). A new country goes on only after the owner's yes.
const SRC = {
  size: (cad) => `${cad} CAD via TxGIO StratMap 2026 parcels`,
  lidar: 'USGS 3DEP 1 m lidar',
  roads: 'Overture Maps roads (© OpenStreetMap contributors)',
  fema: 'FEMA NFHL',
};
export const ALL_EXAMPLES = [
  // Mixed on purpose: a visitor sees more than one country at once. Europe: live since 26 Dec (Jarne: "zeker ook de Belgische, zodat klanten zien dat we niet alleen in Texas bestellingen aannemen"). `size` replaces the acres where land is measured in m² or hectares.
  {
    slug: 'blanco', live: true, order: 'blanco', type: 'land', kind: 'Wooded hillside', focus: [0.52, 0.57], where: 'Blanco County', region: 'Texas', acres: 15.0, title: '15 acres of <i>Hill Country</i>',
    terrain: 'A vacant wooded hillside north of Blanco, with gentle ground along the road.',
    wide: FILM('78f043800f0ad3ee'), tall: FILM('3f59ce19793a3e09'), seconds: 46, made: '2026-12-26',
    sheet: '/sample-fact-sheet.pdf', more: '/example',
    facts: [
      ['Size', '15.0 acres', 'GIS outline; 16.71 acres deeded · Blanco CAD via TxGIO StratMap'],               // gis_acres 15.04, legal_acres 16.71
      ['Gentle ground', '≈ 2.4 acres', `Under 15% slope, along the road · ${SRC.lidar}`],                      // slope.acres_lt15 2.43
      ['Road frontage', '≈ 730 ft', `Along Brushy Ridge Trail · ${SRC.roads}`],                                // frontage_m 222.3, access_road
      ['Flood zone', 'No FEMA map here', 'Not mapped is not the same as no risk · FEMA NFHL'],                 // flood.status unmapped
    ],
  },
  {
    slug: 'zwalm', live: true, order: 'be_zwalm_meadow', type: 'land', kind: 'Farmland by a brook', focus: [0.49, 0.5], where: 'Zwalm', region: 'East Flanders, Belgium', acres: 6.8, size: '2.73 ha', title: '2.73 hectares <i>beside the Zwalmbeek</i>',
    terrain: 'Level farmland 7 m from the Zwalmbeek, with roads on two sides. About a quarter of it is nature area, and part of it floods by nature: the film shows where.', // slope, water 7.1 m, access_roads, zoning 0.23, flood.nog
    wide: FILM('b1e0ad16181150d0'), tall: FILM('4c833dcb06526a19'), seconds: 64, made: '2026-12-26',
    sheet: '/sample-sheet-zwalm.pdf',
    facts: [
      ['Size', '2.73 ha', '27,342 m² by the cadastral plan outline · GRB, Digitaal Vlaanderen'],               // area_m2 27342.2
      ['Road frontage', '≈ 315 m', 'Along Gavelink and Zijpgrachtstraat · GRB road map, Digitaal Vlaanderen'],  // frontage_m 314.5, access_roads
      ['Flood maps', '61% flood-prone', 'By the open VMM maps; not the official P-score or G-score, which a seller must state · VMM'], // flood.prone 0.607
      ['Zoning', '76% farmland, 23% nature', 'Gewestplan: agricultural area of landscape value and nature area · Departement Omgeving'], // zoning.gewestplan 0.765, 0.23
    ],
  },
  {
    slug: 'crescent', live: true, order: 'fl_crescent_lake', type: 'land', kind: 'Lakefront acreage', focus: [0.45, 0.45], where: 'Putnam County', region: 'Florida', acres: 15.8, title: '15.8 acres on <i>Crescent Lake</i>',
    terrain: 'Vacant, mostly level land on Crescent Lake in Crescent City, about 0.6 miles by road from its center, with a highway on one side and the water on the other. The aerial photo is from January 2023.', // buildings_on_lot 0, slope, near.town.drive_mi 0.6, imagery.date
    wide: FILM('84e248297c26e47b'), tall: FILM('9e7097a52ecef9ae'), seconds: 64, made: '2026-12-27',
    sheet: '/sample-sheet-crescent.pdf',
    facts: [
      ['Size', '15.8 acres', 'By the mapped outline; 14.60 acres on the tax roll · Putnam County Property Appraiser via Florida Department of Revenue'], // gis_acres 15.85, legal_acres 14.6
      ['Shoreline', '≈ 830 ft', 'On Crescent Lake; the water line moves and a survey sets the boundary · Overture Maps (© OpenStreetMap contributors)'], // shore.length_m 253.3
      ['Road frontage', '≈ 970 ft', `Along US Highway 17 and South Prospect Street · ${SRC.roads}`],           // frontage_m 295.6, access_roads
      ['Flood zone', '6% in Zone AE', `Special flood hazard area on about 6% of the parcel, the rest Zone X · ${SRC.fema}, panel 12107C0442C`], // flood.zones AE 0.06, X 0.94
    ],
  },
  {
    slug: 'watauga', live: false, order: 'nc_watauga_mountain', type: 'land', kind: 'Mountain woodland', focus: [0.5, 0.47], where: 'Watauga County', region: 'North Carolina', acres: 20.2, title: '20.2 acres of <i>mountainside</i>',
    terrain: 'A vacant, steep and wooded mountainside between 4,200 and 4,750 ft, about 14 miles by road from Boone, with two mapped streams. The aerial photo is from October 2022.', // use_desc, elev_ft, near.town.drive_mi 14.1, streams.count 2, imagery.date
    wide: FILM('078c33b5b086696c'), tall: FILM('5b367cb0a82a9a5f'), seconds: 66, made: '2026-12-26',
    sheet: '/sample-sheet-watauga.pdf',
    facts: [
      ['Size', '20.2 acres', '20.22 acres by the county\'s mapped outline and on record · Watauga County via NC OneMap parcels'], // gis_acres 20.22, legal_acres 20.22
      ['Slope', '41% typical', `Steep: only about 0.2 acres under 15% slope, 14.5 acres steeper than 30% · ${SRC.lidar}`], // slope.median_pct 41.0, acres_lt15 0.21, acres_ge30 14.5
      ['Road frontage', '≈ 630 ft', 'Along Meat Camp Road · State road centerlines via NC OneMap'],             // frontage_m 191.2, access_road
      ['Flood zone', 'Zone X', `Outside the mapped 1%-a-year flood zone · ${SRC.fema}, panel 3710290400J`],     // flood.zones X 1.0, sfha_share 0
    ],
  },
  {
    slug: 'beemster', live: true, order: 'nl_beemster_polder', type: 'land', kind: 'Polder farmland', focus: [0.5, 0.52], where: 'Purmerend', region: 'Noord-Holland, Netherlands', acres: 10.5, size: '4.25 ha', title: '4.25 hectares of <i>polder farmland</i>',
    terrain: 'Level arable land in the Beemster polder, 4.0 m below sea level, with a ditch along about 830 m of its boundary. The whole lot lies inside the Beemster UNESCO World Heritage site.', // nap.median -3.99, crop, water.ditch_m 830.2, heritage share 1.0
    wide: FILM('7df0f1f7dd26069f'), tall: FILM('2a6fc8741f7c6748'), seconds: 61, made: '2026-12-26',
    sheet: '/sample-sheet-beemster.pdf',
    facts: [
      ['Size', '4.25 ha', '42,460 m² registered by the Kadaster · BRK cadastral map, via PDOK'],               // kad_area_m2 42460
      ['Elevation', '4.0 m below sea level', 'Between −4.1 and −3.8 m NAP, the Dutch datum · AHN, 0.5 m lidar'], // nap
      ['Road frontage', '≈ 235 m', 'Along Hobrederweg · NWB road register, Rijkswaterstaat'],                  // frontage_m 233.4, access_road
      ['Zoning', 'Agricultural', 'Bestemming Agrarisch on 99% of the lot · Ruimtelijke plannen, Kadaster'],     // zoning.zones
    ],
  },
  {
    slug: 'bridger', live: true, order: 'mt_bridger_foothills', type: 'land', kind: 'Mountain ranch land', focus: [0.5, 0.49], where: 'Gallatin County', region: 'Montana', acres: 233.4, title: '233.4 acres under the <i>Bridger Range</i>',
    terrain: 'Vacant grazing and forest land between 5,550 and 6,660 ft, about 18 miles by road from Belgrade, with three mapped streams that run part of the year. The aerial photo is from September 2021.', // land_classes, elev_ft, near.town.drive_mi 18, streams, imagery.date
    wide: FILM('fbca041b27690085'), tall: FILM('4a40536153f026fd'), seconds: 66, made: '2026-12-27',
    sheet: '/sample-sheet-bridger.pdf',
    facts: [
      ['Size', '233.4 acres', 'By the mapped outline; 231.14 acres on the tax roll · Montana Department of Revenue via Montana State Library'], // gis_acres 233.4, legal_acres 231.14
      ['Slope', '38% typical', `Steep: about 19.9 acres under 15% slope, 151.0 acres steeper than 30% · ${SRC.lidar}`], // slope.median_pct 37.9, acres_lt15 19.88, acres_ge30 151.0
      ['Road frontage', '≈ 2,470 ft', 'Along Flathead Pass Road · State road centerlines, Montana State Library'], // frontage_m 752.8, access_road
      ['Flood zone', 'Zone D', `FEMA has not studied the flood risk here: possible, not determined · ${SRC.fema}, panel 30031C0400D`], // flood.zones D 1.0
    ],
  },
  {
    // A HOME: no street name, house number, property id, sheet or market value on the site (see the head note, step 5).
    // Its videos are made with make_order.py --public-sample: no street name and no value in the film either.
    slug: 'gregg', live: true, order: 'gregg_1572532', type: 'home', kind: 'New-build home', focus: [0.5, 0.53], where: 'Gregg County', region: 'Texas', acres: 0.24, title: 'A home in <i>Longview, Gregg County</i>',
    terrain: 'A house built in 2022 on a 0.24-acre lot in a new subdivision in Longview, East Texas, with a high school 0.2 miles away in a straight line.', // year_built, gis_acres 0.2355, city, near.schools[0]
    wide: FILM('e0b7a15b2690773f'), tall: FILM('8cbc35c1cd32109f'), seconds: 46, made: '2026-12-26',
    sheet: null, // a home's sheet names its address: sent on request, never linked here
    facts: [
      ['Lot size', '0.24 acres', `10,260 sq ft by GIS outline; deeded acreage not published · ${SRC.size('Gregg')}`], // gis_acres 0.2355 x 43,560, legal_acres 0
      ['Home built', '2022', 'Year built on the tax roll · Gregg CAD'],                                        // year_built
      ['Street frontage', '≈ 55 ft', `On its own street; we leave the street name off this page · ${SRC.roads}`], // frontage_m 16.9
      ['Flood zone', 'Zone X', `Outside the mapped 1%-a-year flood zone · ${SRC.fema}`],                       // flood.zones X 1.0, sfha_share 0
    ],
  },
  {
    slug: 'llano', live: true, order: 'llano_10931', type: 'land', kind: 'Lake waterfront', focus: [0.49, 0.38], where: 'Llano County', region: 'Texas', acres: 2.2, title: '2.2 acres on <i>Lake LBJ</i>',
    terrain: 'A vacant waterfront peninsula on Lake Lyndon B. Johnson, about 1.5 miles by road from Sunrise Beach Village City Hall. Mostly gentle ground, and nearly two thirds of it in a FEMA flood zone.', // imp_value 0, near.water.named, city, near.town.drive_mi 1.5, measured to spot
    wide: FILM('825c4377ed9a978e'), tall: FILM('d4051d9ceaad72f3'), seconds: 46, made: '2026-12-26',
    sheet: '/sample-sheet-llano.pdf',
    facts: [
      ['Size', '2.2 acres', `GIS outline; deeded acreage not published · ${SRC.size('Llano')}`],                // gis_acres 2.22, legal_acres 0
      ['Gentle ground', '≈ 1.9 acres', `Under 15% slope, median 4% · ${SRC.lidar}`],                           // slope.acres_lt15 1.88, median_pct 4.1
      ['Road frontage', '≈ 15 ft', `At the end of Thunderbird Lane, which stops at the lot · ${SRC.roads}`],   // frontage_m 4.3, frontage_end
      ['Flood zone', '64% in Zone AE', `Special flood hazard area on about 64% of the parcel, the rest Zone X · ${SRC.fema}, panels 48053C0560F and 48299C0510C`], // flood.zones AE 0.639, X 0.361
    ],
  },
  {
    // A HOME: municipality only. No village, street, house number, parcel number, school or watercourse name, and no sheet.
    slug: 'tieltwinge', live: true, order: 'be_home_tieltwinge', type: 'home', kind: 'Village home', focus: [0.5, 0.5], where: 'Tielt-Winge', region: 'Flemish Brabant, Belgium', acres: 0.29, size: '1,186 m²', title: 'A home in <i>Tielt-Winge, Flanders</i>',
    terrain: 'A detached house on a level lot of 1,186 m² among houses and fields. In this film the houses stand up: their heights come from the public laser survey of 2013–2015, and newer buildings stay flat.', // area_m2, slope, credits of the film
    wide: FILM('fcffafcb8d1f2da1'), tall: FILM('e4e03be932f99586'), seconds: 57, made: '2026-12-26', raised: true, // raised: its houses have measured heights (relief3d.py)
    sheet: null,
    facts: [
      ['Lot size', '1,186 m²', 'The house stands on about 143 m² of it · GRB cadastral plan, Digitaal Vlaanderen'], // area_m2 1186.3, buildings.footprint_m2
      ['Street frontage', '≈ 25 m', 'On its own street; we leave the street name off this page · GRB road map, Digitaal Vlaanderen'], // frontage_m 26.6
      ['Zoning', 'Rural residential', 'Gewestplan: woongebied met landelijk karakter · Departement Omgeving'], // zoning.gewestplan
      ['Flood maps', 'Not on them', 'By the open VMM maps; not the official P-score or G-score, which a seller must state · VMM'], // flood.prone 0
    ],
  },
  {
    slug: 'gillespie', live: true, order: 'gillespie_32988', type: 'land', kind: 'Steep hill land', focus: [0.45, 0.72], where: 'Gillespie County', region: 'Texas', acres: 19.2, title: '19.2 acres of <i>steep Hill Country</i>',
    terrain: 'A hillside between 1,740 and 1,950 ft, about 15 miles by road from Fredericksburg: under half of it is gentle ground.', // elev_ft, near.town.drive_mi 14.9
    // buildings_on_lot 1 (a red roof in the photo) while the tax roll has improvements at $0: never call this one vacant or empty.
    wide: FILM('7b9bb2e2363bda8d'), tall: FILM('a2c92fe55aa5c698'), seconds: 46, made: '2026-12-26',
    sheet: '/sample-sheet-gillespie.pdf',
    facts: [
      ['Size', '19.2 acres', `GIS outline; 18.80 acres deeded · ${SRC.size('Gillespie')}`],                    // gis_acres 19.23, legal_acres 18.8
      ['Gentle ground', '≈ 8.5 acres', `Under 15% slope; median slope 17%, 6.5 acres steeper than 30% · ${SRC.lidar}`], // slope.acres_lt15 8.52, median_pct 17.4, acres_ge30 6.47
      ['Road frontage', 'None found', `No mapped road touches the boundary. Check legal access and easements · ${SRC.roads}`], // frontage_m 0, access_road null
      ['Flood zone', 'No FEMA map', `No FEMA flood zone covers this parcel. Not mapped is not the same as no risk · ${SRC.fema}`], // flood.status unmapped
    ],
  },
  {
    slug: 'hale', live: true, order: 'hale_13816', type: 'land', kind: 'Flat farmland', focus: [0.51, 0.52], where: 'Hale County', region: 'Texas', acres: 76.8, title: '76.8 acres of <i>flat farmland</i>',
    terrain: 'Level farmland at about 3,360 ft on the High Plains, about 7 miles by road from Plainview.', // elev_ft, slope, near.town.drive_mi 6.5 (7 in the film and on the sheet)
    wide: FILM('72cbd396f3b16fdc'), tall: FILM('ab2a01a756bcb303'), seconds: 46, made: '2026-12-26',
    sheet: '/sample-sheet-hale.pdf',
    facts: [
      ['Size', '76.8 acres', `GIS outline; 80.00 acres deeded · ${SRC.size('Hale')}`],                         // gis_acres 76.77, legal_acres 80
      ['Terrain', 'Level', `All of it under 15% slope, median under 1% · ${SRC.lidar}`],                       // slope.acres_lt15 76.79, median_pct 0.25
      ['Road frontage', '≈ 1,290 ft', `Along County Road 60 · ${SRC.roads}`],                                  // frontage_m 393.6, access_road
      ['Flood zone', '6% in Zone A', `Special flood hazard area on about 6% of the parcel, the rest Zone X · ${SRC.fema}, panel 48189C0210D`], // flood.zones A 0.055, X 0.945
    ],
  },
  {
    slug: 'brewster', live: true, order: 'brewster_26394', type: 'land', kind: 'Dry canyon country', focus: [0.5, 0.53], where: 'Brewster County', region: 'Texas', acres: 161.9, title: '161.9 acres of <i>canyon country</i>',
    terrain: 'Dry, steep canyon land in the Trans-Pecos between 3,630 and 4,300 ft, about 15 miles by road from Terlingua.', // elev_ft, near.town.drive_mi 15.2
    wide: FILM('57de6d3e492901b8'), tall: FILM('2633417f9f0bad24'), seconds: 46, made: '2026-12-26',
    sheet: '/sample-sheet-brewster.pdf',
    facts: [
      ['Size', '161.9 acres', `GIS outline; 160.00 acres deeded · ${SRC.size('Brewster')}`],                   // gis_acres 161.93, legal_acres 160
      ['Gentle ground', '≈ 25.2 acres', `Under 15% slope; median slope 37%, about 102 acres steeper than 30% · ${SRC.lidar}`], // slope.acres_lt15 25.2, median_pct 37.3, acres_ge30 101.7
      ['Road frontage', 'None found', `No mapped road touches the boundary. Check legal access and easements · ${SRC.roads}`], // frontage_m 0, access_road null
      ['Flood zone', 'No FEMA map', `No effective digital FEMA flood map covers this parcel. Not mapped is not the same as no risk · ${SRC.fema}`], // flood.status unmapped
    ],
  },
];
// PF_ALL_EXAMPLES=1 builds with every example on, to look at it before it goes live (with PF_SITE, never into site/).
export const EXAMPLES = ALL_EXAMPLES.filter((e) => e.live || process.env.PF_ALL_EXAMPLES === '1');

// ---------- THE HOUSE FILM (outside, the land and its facts, the house in 3D, the rooms inside) ----------
// The switch and the price are in src/data/plotflightHouse.json, because the server reads the same file.
// Live since 30 Dec 2026 (Jarne: "de huisfilm mag online op de website"). TO TAKE IT OFF: live to false in that file and
// node build/build.mjs; then nothing of it is on the site: no page, no price, no option on the form. The build stops with
// an error when it is live and one of the first six values here is empty. Never point it at a customer's film without their yes.
export const HOUSE_FILM = {
  wide: FILM('9d42c65c03761d6a'),   // 1920x1080; the server's library
  tall: FILM('778a3201032ada37'),   // 1080x1920
  poster: '/img/house/poster.jpg',  // a sharp full frame of the wide film (0:44) under site/: at least 1600 px wide, at most 350 KB
  seconds: 89,
  made: '2026-12-30',               // the day it was uploaded (search engines ask for it)
  // The credits exactly as on the film.
  credit: 'House: measured drawings and photos HABS FL-612-A, Library of Congress (photos Robert Lawson, 2020, tinted). Aerial photo: USGS / USDA NAIP, February 2023. Land: Collier County Property Appraiser via Florida Department of Revenue, USGS lidar, FEMA NFHL, Overture Maps, © OpenStreetMap contributors. The outline is the mapped tax parcel, not a survey. House built from the drawings; furniture and grounds simplified, colors approximate.',
  // Frames of the same film: the open house (0:42) and a room (0:49).
  stills: [
    { src: '/img/house/plan.jpg', what: 'plan', alt: 'The example house with its roof off: every room with its name and its area', altNl: 'Het voorbeeldhuis zonder dak: bij elke kamer de naam en de oppervlakte' },
    { src: '/img/house/room.jpg', what: 'room', alt: 'The living room of the example house in 3D, with its fireplace and green sofa', altNl: 'De woonkamer van het voorbeeldhuis in 3D, met de open haard en de groene zetel' },
  ],
  // What the example is. Checked against the film's own first card (Roberts Ranch, main house, 1926, Immokalee, Collier County, Florida).
  about: {
    en: 'The main house of Roberts Ranch in Immokalee, Florida: a family home from 1926, today a museum house. We chose it because its drawings and photos are public. It is our own example, not a customer\'s listing.',
    nl: 'Het hoofdhuis van Roberts Ranch in Immokalee, Florida: een gezinswoning uit 1926, vandaag een museumhuis. We kozen het omdat de tekeningen en foto\'s openbaar zijn. Het is ons eigen voorbeeld, geen pand van een klant. De tekst in deze film is in het Engels.',
  },
};
// Only for tests and a look beforehand, and only into another folder than site/ (PF_SITE): PF_HOUSE_LIVE=1 switches it
// on there, with the film from PF_HOUSE_FILM (JSON); PF_HOUSE_LIVE=0 switches it off there.
const TRY = Boolean(process.env.PF_SITE) && process.env.PF_HOUSE_LIVE === '1';
if (TRY && process.env.PF_HOUSE_FILM) Object.assign(HOUSE_FILM, JSON.parse(process.env.PF_HOUSE_FILM));
export const HOUSE = JSON.parse(readFileSync(new URL('../../../src/data/plotflightHouse.json', import.meta.url), 'utf8'));
/** Where the house film lives on the site; the server mails the two send pages (sendLink in src/lib/plotHouse.ts). */
export const HOUSE_PAGES = { en: '/real-estate-flyover-video', nl: '/nl/woningvideo', send: '/send-photos', sendNl: '/nl/fotos-sturen' };
// The legal pages change on the day the house film goes online, so they show that day.
export const legalDate = (before, lang = 'en-US') => houseLive ? new Date(`${HOUSE_FILM.made}T12:00:00Z`).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^(\w+) (\d+), /, '$2 $1 ') : before;
const TRY_OFF = Boolean(process.env.PF_SITE) && process.env.PF_HOUSE_LIVE === '0';
export const houseLive = (HOUSE.live === true && !TRY_OFF) || TRY;
if (houseLive) {
  const empty = ['wide', 'tall', 'poster', 'seconds', 'made', 'credit'].filter((k) => !HOUSE_FILM[k]);
  if (empty.length) throw new Error(`The house film is live, but HOUSE_FILM in config.mjs has no ${empty.join(', ')}. Fill it in, or set live to false in src/data/plotflightHouse.json.`);
}

export const PRICING = {
  currency: 'USD',
  symbol: '$',
  launch: 'Launch prices for our first 20 customers.',
  // Land first: the land parcel video is the lead product.
  private: [
    { id: 'land', name: 'Land parcel video', price: 99, detail: 'Official boundary on lidar terrain, access road, with the full fact sheet' },
    { id: 'home', name: 'Home neighborhood video', price: 49, detail: 'Your home in its street and surroundings from the aerial photo, with the fact sheet' },
    ...(houseLive ? [{ id: 'home_inside', name: 'House film, outside and inside', price: HOUSE.price, detail: `The land and its facts from above, the house in 3D, then up to ${HOUSE.maxRooms} rooms from your own photos. Within ${HOUSE.hours} hours of payment, once all photos are in` }] : []),
  ],
  // Add-on for single orders only (home, land).
  kit: { name: 'Listing kit', price: 29, for: ['home', 'land'], detail: '5 clean stills, a 15-second teaser and a square version, from the same flight' },
  plan: { id: 'plan5', name: 'Agency plan', price: 149, count: 5, per: 'month', detail: '5 videos every month · fact sheet and your logo on each · each within 24 h of sending the address · cancel any time, the paid month stays yours' },
  bundles: [
    { id: 'agency10', name: '10 videos', price: 390, count: 10 },
    { id: 'agency25', name: '25 videos', price: 790, count: 25 },
  ],
  custom: { id: 'custom', name: 'More than 25 videos', detail: 'Custom price for agencies and portfolios' },
  preview: { id: 'preview', name: 'Free preview clip', price: 0, perDay: 10, detail: 'A 6-second watermarked clip of your property from above, plus a still, by email within 24 hours. Free, no payment.' },
};

// Honest coverage (Texas first). Use these strings wherever coverage is described.
// 31 Dec: the order pages showed no picture of what somebody pays for. One parcel, its film and its fact sheet, above the form; both open in a new tab so a
// half-filled form is never lost.
export const ORDER_SAMPLE = (t) => `<div class="osample" role="group" aria-label="${t.label}"><p class="hint">${t.label}:</p><div class="pics"><a href="${t.filmUrl}" target="_blank" rel="noopener"><img src="${t.film}" alt="${t.filmAlt}" loading="lazy" width="640" height="360"><span>${t.filmCap}</span></a><a href="${t.sheetUrl}" target="_blank" rel="noopener"><img src="${t.sheet}" alt="${t.sheetAlt}" loading="lazy" width="${t.sheetSize[0]}" height="${t.sheetSize[1]}"><span>${t.sheetCap}</span></a></div><p class="hint">${t.free}</p></div>`;
export const COVERAGE = {
  texas: 'Texas, Flanders and the Netherlands today: made from official parcel data, the sharpest public aerial photo and lidar terrain.',
  rest: 'Other US states and European countries on request. We check every parcel first and you only pay if we can make it.',
  // 31 Dec: a visitor elsewhere could not tell whether sending it makes sense; said above the order form and on the home page.
  anyway: 'Texas, Flanders and the Netherlands today; in Florida and Montana we have made films too. Somewhere else? Send it anyway: within a few hours you hear whether we can make it, and you pay nothing before that. (Not North Carolina at the moment.)',
};
COVERAGE.full = COVERAGE.texas + ' ' + COVERAGE.rest;

export const money = (n) => PRICING.symbol + (Number.isInteger(n) ? String(n) : n.toFixed(2));
export const perVideo = (b) => money(Math.round((b.price / b.count) * 100) / 100);
export const byId = (id) => [...PRICING.private, PRICING.plan, ...PRICING.bundles, PRICING.custom, PRICING.preview].find((p) => p.id === id);

// Phone versions (31 Dec: the films are 24-28 MB and stall on a slow phone): 720 wide, at most 6 MB, faststart, only for
// narrow screens. In the site itself (site/film), for the films a visitor meets first; the others keep one version.
// Made with: ffmpeg -i <full film> -vf scale=720:-2:flags=lanczos -c:v libx264 -preset slow -pix_fmt yuv420p (two passes,
// -b:v 900k for 46 s, 460k for 89 s) -c:a aac -movflags +faststart. A new full film needs a new phone version.
const first = EXAMPLES.find((e) => e.slug === HERO);
const PHONE = { [HOUSE_FILM.wide]: '/film/house-wide.mp4', [first.wide]: '/film/blanco-wide.mp4', [first.tall]: '/film/blanco-tall.mp4' };
/** The sources of a <video>: the phone version first (a browser takes the first that fits), then the full film. */
export const filmSources = (url) => `${PHONE[url] ? `<source src="${PHONE[url]}" type="video/mp4" media="(max-width: 700px)">` : ''}<source src="${url}" type="video/mp4">`;
/** The packages on the order form in two groups (1 Jan: eight in one list): one property first, the free still with it, then the offices' packages. */
export const packageGroups = (options, one, offices) => {
  const single = new Set([...PRICING.private.map((p) => p.id), PRICING.preview.id]);
  const html = (list) => list.map(([v, t, pr, u]) => `<option value="${v}" data-price="${pr}" data-unit="${u}">${t}</option>`).join('');
  return `<optgroup label="${one}">${html(options.filter(([v]) => single.has(v)))}</optgroup><optgroup label="${offices}">${html(options.filter(([v]) => !single.has(v)))}</optgroup>`;
};
