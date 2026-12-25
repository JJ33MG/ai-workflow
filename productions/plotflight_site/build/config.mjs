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
//  4. Poster: a frame of the 16:9 video with its fact cards (max 1600 wide, under 260 KB) as
//     site/img/examples/<slug>-poster.jpg; give its path and size in `poster` and `posterSize`. (Or put a 1920 frame in
//     build/masters/<slug>-poster.jpg and leave both fields out: images.mjs then makes the poster, as for Blanco.)
//  5. Sheet: copy property_sheet.pdf to site/sample-sheet-<slug>.pdf. First read its text (pdftotext) and make sure
//     no owner name or owner note ("M/H", "owner", "c/o") is in it.
//     A HOME is someone's address: no sheet on the site (sheet: null, the page says "on request"), and never its street
//     name, house number or property id in any text, caption, alt or poster (test/plotflight.test.ts lists the words
//     in PRIVATE and fails on them). Its market value is not printed on a page either.
//  6. Add the entry below: slug, type ('land' | 'home'), kind (2-4 words, what sort of property), county, acres,
//     title, terrain, focus ([x, y] 0..1 of the parcel in the master, for the phone crop), and four facts, each copied
//     from that parcel's facts.json with the field named in the line's comment. Never an owner's name.
//  7. node build/images.mjs && node build/build.mjs, then run the tests (test/plotflight.test.ts) and look at the pages.
// The first entry with type 'home' is shown wherever the site sells the home video (pricing, /real-estate-flyover-video).
// HERO (below) names the example on the home page's first screen; FEATURED the one whose film plays on the home page.

export const SITE = {
  name: 'PlotFlight',
  base: 'https://plotflight.com', // canonical host (served by the Brain on this host)
  email: 'hello@plotflight.com',
  operator: 'Mignon',
  city: 'Prague, Czech Republic',
  orderApi: '/api/plotflight/orders', // same origin, relative
};

export const VIDEO = {
  wide: 'https://ai-workflow-production-4c95.up.railway.app/files/videos/cf45c5db246c6786.mp4',
  tall: 'https://ai-workflow-production-4c95.up.railway.app/files/videos/f8769fd7422d0728.mp4',
};
export const HERO = 'blanco';     // slug of the example on the first screen of the home page; its master is 3200 px wide
export const FEATURED = 'blanco'; // slug of the example whose film and fact sheet the home page walks through

// The examples (gallery on /examples, and every landscape image on the site): real Texas parcels, our own demos, each made by the same automated process as a
// customer order (productions/land_flyover/make_order.py). Every fact below is copied from that parcel's facts.json
// (the field is named per line); nothing else may be claimed. Never an owner's name. Videos live on the Brain
// (POST /api/videos/upload), images in site/img/examples, sheets in site/.
const SRC = {
  size: (cad) => `${cad} CAD via TxGIO StratMap 2026 parcels`,
  lidar: 'USGS 3DEP 1 m lidar',
  roads: 'Overture Maps roads (© OpenStreetMap contributors)',
  fema: 'FEMA NFHL',
};
export const EXAMPLES = [
  {
    slug: 'blanco', type: 'land', kind: 'Wooded hillside', focus: [0.52, 0.57], county: 'Blanco', acres: 15.0, title: '15 acres of <i>Hill Country</i>',
    terrain: 'A vacant wooded hillside north of Blanco, with gentle ground along the road.',
    wide: VIDEO.wide, tall: VIDEO.tall, // poster and still: build/masters/blanco-poster*.jpg and blanco.jpg, via images.mjs
    sheet: '/sample-fact-sheet.pdf', more: '/example',
    facts: [
      ['Size', '15.0 acres', 'GIS outline; 16.71 acres deeded · Blanco CAD via TxGIO StratMap'],
      ['Gentle ground', '≈ 2.5 acres', 'Under 15% slope, along the road · USGS 3DEP 1 m lidar'],
      ['Road frontage', '≈ 830 ft', 'On Brushy Ridge Trail · USGS The National Map'],
      ['Flood zone', 'No FEMA map here', 'Not mapped is not the same as no risk · FEMA NFHL'],
    ],
  },
  {
    slug: 'bastrop', type: 'land', kind: 'Wooded corner lot', focus: [0.53, 0.75], county: 'Bastrop', acres: 5.1, title: '5.1 acres, a <i>wooded corner lot</i>',
    terrain: 'Mostly level and tree-covered, on the corner of two roads about 8 miles by road from Bastrop.', // near.town.drive_mi 7.5
    wide: `https://ai-workflow-production-4c95.up.railway.app/files/videos/abd45dab82466320.mp4`, tall: `https://ai-workflow-production-4c95.up.railway.app/files/videos/05ccc828fd9a62c8.mp4`,
    poster: '/img/examples/bastrop-poster.jpg', posterSize: [1280, 720],
    sheet: '/sample-sheet-bastrop.pdf',
    facts: [
      ['Size', '5.1 acres', `GIS outline; 5.05 acres deeded · ${SRC.size('Bastrop')}`],                       // gis_acres 5.058, legal_acres 5.05
      ['Terrain', 'Mostly level', `97% under 15% slope, median 3% · ${SRC.lidar}`],                            // slope.acres_lt15 4.92 of 5.06, median_pct 2.8
      ['Road frontage', '≈ 1,130 ft', `On Timber Court and Woodlands Drive · ${SRC.roads}`],                   // frontage_m 343.5, access_roads
      ['Flood zone', 'Zone X', `Outside the mapped 1%-a-year flood zone · ${SRC.fema}, panel 48021C0335F`],    // flood.zones X 1.0, sfha_share 0
    ],
  },
  {
    slug: 'gillespie', type: 'land', kind: 'Steep hill land', focus: [0.5, 0.5], county: 'Gillespie', acres: 19.2, title: '19.2 acres of <i>steep Hill Country</i>',
    terrain: 'A hillside between 1,740 and 1,950 ft, about 15 miles by road from Fredericksburg: under half of it is gentle ground.', // elev_ft, near.town.drive_mi 14.9
    wide: `https://ai-workflow-production-4c95.up.railway.app/files/videos/81e0de197a393d29.mp4`, tall: `https://ai-workflow-production-4c95.up.railway.app/files/videos/b2478d84e2bf9d0a.mp4`,
    poster: '/img/examples/gillespie-poster.jpg', posterSize: [1600, 900],
    sheet: '/sample-sheet-gillespie.pdf',
    facts: [
      ['Size', '19.2 acres', `GIS outline; 18.80 acres deeded · ${SRC.size('Gillespie')}`],                    // gis_acres 19.23, legal_acres 18.8
      ['Gentle ground', '≈ 8.5 acres', `Under 15% slope; median slope 17%, 6.5 acres steeper than 30% · ${SRC.lidar}`], // slope.acres_lt15 8.52, median_pct 17.4, acres_ge30 6.47
      ['Road frontage', 'None found', `The sheet says: no road frontage found in open data. Check legal access and easements · ${SRC.roads}`], // frontage_m 0, access_road null
      ['Flood zone', 'No FEMA map', `No FEMA flood zone covers this parcel. Not mapped is not the same as no risk · ${SRC.fema}`], // flood.status unmapped
    ],
  },
  {
    slug: 'hale', type: 'land', kind: 'Flat farmland', focus: [0.5, 0.75], county: 'Hale', acres: 76.8, title: '76.8 acres of <i>flat farmland</i>',
    terrain: 'Level High Plains cropland at about 3,360 ft, about 6.5 miles by road from Plainview.',          // elev_ft, near.town.drive_mi 6.5
    wide: `https://ai-workflow-production-4c95.up.railway.app/files/videos/f3430df9804047e5.mp4`, tall: `https://ai-workflow-production-4c95.up.railway.app/files/videos/99341c2af06dbd98.mp4`,
    poster: '/img/examples/hale-poster.jpg', posterSize: [1600, 900],
    sheet: '/sample-sheet-hale.pdf',
    facts: [
      ['Size', '76.8 acres', `GIS outline; 80.00 acres deeded · ${SRC.size('Hale')}`],                         // gis_acres 76.77, legal_acres 80
      ['Terrain', 'Level', `All of it under 15% slope, median under 1% · ${SRC.lidar}`],                       // slope.acres_lt15 76.79, median_pct 0.25
      ['Road frontage', '≈ 1,420 ft', `On County Road 60 · ${SRC.roads}`],                                     // frontage_m 433.4, access_road
      ['Flood zone', '≈ 6% in Zone A', `Special flood hazard area on about 5.5% of the parcel, the rest Zone X · ${SRC.fema}, panel 48189C0210D`], // flood.zones A 0.055, X 0.945
    ],
  },
  {
    slug: 'llano', type: 'land', kind: 'Lake waterfront', focus: [0.49, 0.38], county: 'Llano', acres: 2.2, title: '2.2 acres on <i>Lake LBJ</i>',
    terrain: 'A vacant waterfront peninsula on Lake Lyndon B. Johnson at Sunrise Beach, about 1.4 miles by road from the village centre. Mostly gentle ground, and nearly two thirds of it in a FEMA flood zone.', // imp_value 0, near.water.named, city, near.town.drive_mi 1.4
    wide: `https://ai-workflow-production-4c95.up.railway.app/files/videos/5d270128452ab0e1.mp4`, tall: `https://ai-workflow-production-4c95.up.railway.app/files/videos/72b8d34fd32667f5.mp4`,
    poster: '/img/examples/llano-poster.jpg', posterSize: [1600, 900],
    sheet: '/sample-sheet-llano.pdf',
    facts: [
      ['Size', '2.2 acres', `GIS outline; deeded acreage not published · ${SRC.size('Llano')}`],                // gis_acres 2.22, legal_acres 0
      ['Gentle ground', '≈ 1.9 acres', `Under 15% slope, median 4% · ${SRC.lidar}`],                           // slope.acres_lt15 1.88, median_pct 4.1
      ['Road frontage', '≈ 110 ft', `On Thunderbird Lane · ${SRC.roads}`],                                     // frontage_m 33.9, access_road
      ['Flood zone', '64% in Zone AE', `Special flood hazard area on about 64% of the parcel, the rest Zone X · ${SRC.fema}, panels 48053C0560F and 48299C0510C`], // flood.zones AE 0.639, X 0.361
    ],
  },
  {
    // A HOME: no street name, house number, property id, sheet or market value on the site (see the head note, step 5).
    // Its videos are made with make_order.py --public-sample: no street name and no value in the film either.
    slug: 'gregg', type: 'home', kind: 'New-build home', focus: [0.5, 0.53], county: 'Gregg', acres: 0.24, title: 'A home in <i>Longview, Gregg County</i>',
    terrain: 'A house built in 2022 on a 0.24-acre lot in a new subdivision in Longview, East Texas, with a high school 0.2 miles away in a straight line.', // year_built, gis_acres 0.2355, city, near.schools[0]
    wide: `https://ai-workflow-production-4c95.up.railway.app/files/videos/991d1cd366f52d69.mp4`, tall: `https://ai-workflow-production-4c95.up.railway.app/files/videos/038b2699e633a026.mp4`,
    poster: '/img/examples/gregg-poster.jpg', posterSize: [1600, 900],
    sheet: null, // a home's sheet names its address: sent on request, never linked here
    facts: [
      ['Lot size', '0.24 acres', `10,260 sq ft by GIS outline; deeded acreage not published · ${SRC.size('Gregg')}`], // gis_acres 0.2355 x 43,560, legal_acres 0
      ['Home built', '2022', 'Year built on the tax roll · Gregg CAD'],                                        // year_built
      ['Street frontage', '≈ 100 ft', `On its own street; we leave the street name off this page · ${SRC.roads}`], // frontage_m 30.8
      ['Flood zone', 'Zone X', `Outside the mapped 1%-a-year flood zone · ${SRC.fema}`],                       // flood.zones X 1.0, sfha_share 0
    ],
  },
  {
    slug: 'brewster', type: 'land', kind: 'Dry canyon country', focus: [0.5, 0.53], county: 'Brewster', acres: 161.9, title: '161.9 acres of <i>canyon country</i>',
    terrain: 'Dry, steep canyon land in the Trans-Pecos between 3,630 and 4,300 ft, about 15 miles by road from Terlingua.', // elev_ft, near.town.drive_mi 15.2
    wide: `https://ai-workflow-production-4c95.up.railway.app/files/videos/eb429e5779df22a6.mp4`, tall: `https://ai-workflow-production-4c95.up.railway.app/files/videos/05ad86b63f40f836.mp4`,
    poster: '/img/examples/brewster-poster.jpg', posterSize: [1600, 900],
    sheet: '/sample-sheet-brewster.pdf',
    facts: [
      ['Size', '161.9 acres', `GIS outline; 160.00 acres deeded · ${SRC.size('Brewster')}`],                   // gis_acres 161.93, legal_acres 160
      ['Gentle ground', '≈ 25 acres', `Under 15% slope; median slope 37%, about 102 acres steeper than 30% · ${SRC.lidar}`], // slope.acres_lt15 25.2, median_pct 37.3, acres_ge30 101.7
      ['Road frontage', 'None found', `The sheet says: no road found along the boundary in open road data. Check legal access and easements · ${SRC.roads}`], // frontage_m 0, access_road null
      ['Flood zone', 'No FEMA map', `No effective digital FEMA flood map covers this parcel. Not mapped is not the same as no risk · ${SRC.fema}`], // flood.status unmapped
    ],
  },
];

export const PRICING = {
  currency: 'USD',
  symbol: '$',
  launch: 'Launch prices for our first 20 customers.',
  // Land first: the land parcel video is the lead product.
  private: [
    { id: 'land', name: 'Land parcel video', price: 99, detail: 'Official boundary on lidar terrain, access road, with the full fact sheet' },
    { id: 'home', name: 'Home neighbourhood video', price: 49, detail: 'Your home in its street and surroundings from the aerial photo, with the fact sheet' },
  ],
  // Add-on for single orders only (home, land).
  kit: { name: 'Listing kit', price: 29, for: ['home', 'land'], detail: '5 clean stills, a 15-second teaser and a square version, from the same flight' },
  plan: { id: 'plan5', name: 'Agency plan', price: 149, count: 5, per: 'month', detail: '5 videos every month · fact sheet and your logo on each · each within 24 h of sending the address · cancel any time, the paid month stays yours' },
  bundles: [
    { id: 'agency10', name: '10 videos', price: 390, count: 10 },
    { id: 'agency25', name: '25 videos', price: 790, count: 25 },
  ],
  custom: { id: 'custom', name: 'More than 25 videos', detail: 'Custom price for agencies and portfolios' },
  preview: { id: 'preview', name: 'Free preview still', price: 0, perDay: 10, detail: 'One watermarked still of your parcel by email within 24 hours. Free, no payment.' },
};

// Honest coverage (Texas first). Use these strings wherever coverage is described.
export const COVERAGE = {
  texas: 'Texas today: counties with public parcel data, using the sharpest public aerial photo (30 cm where the state has flown it) and lidar terrain where it exists.',
  rest: 'Other US states and Europe on request: we check your parcel first and you only pay if we can make it.',
};
COVERAGE.full = COVERAGE.texas + ' ' + COVERAGE.rest;

export const money = (n) => PRICING.symbol + (Number.isInteger(n) ? String(n) : n.toFixed(2));
export const perVideo = (b) => money(Math.round((b.price / b.count) * 100) / 100);
export const byId = (id) => [...PRICING.private, PRICING.plan, ...PRICING.bundles, PRICING.custom, PRICING.preview].find((p) => p.id === id);
