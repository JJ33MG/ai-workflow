// SEO page content: use-case landing pages and US state pages. Facts checked 24 Dec 2026.
// Prices only from config.mjs.
import { PRICING, COVERAGE, EXAMPLES, money, perVideo, byId } from './config.mjs';
const LAND = byId('land'), HOME = byId('home'), PLAN = PRICING.plan;
const lowPer = perVideo(PRICING.bundles[PRICING.bundles.length - 1]);
const highPer = perVideo(PRICING.bundles[0]);
// The US states we have a live example from ('Texas, Florida, North Carolina and Montana'); a European region has a comma.
const usMade = [...new Set(EXAMPLES.filter((e) => !e.region.includes(',')).map((e) => e.region))].join(', ').replace(/, ([^,]*)$/, ' and $1');

const commonUS = [
  ['Terrain and elevation', 'USGS 3D Elevation Program (3DEP): 1 m lidar where flown, otherwise the 1/3 arc-second (~10 m) model'],
  ['Flood zone', 'FEMA National Flood Hazard Layer (the flood insurance rate map zones)'],
  ['Soil and septic suitability', 'USDA NRCS Web Soil Survey (soil type, drainage, septic absorption ratings)'],
  ['Roads and distances', 'Overture Maps roads (© OpenStreetMap contributors); distance to town along public roads'],
];

export const STATES = [
  {
    slug: 'texas', name: 'Texas',
    desc: 'Drone-free 3D flyover video of Texas land from official parcel maps, sharp public aerial photos and USGS lidar, with a sourced fact sheet. Within 24 hours.',
    h1: 'Texas land, <i>from above</i>, in&nbsp;24&nbsp;hours.',
    lede: 'Ranch land, Hill Country acreage, lots outside the metros: a 3D flyover with the official boundary and the facts a buyer asks about, made from Texas public data without a drone.',
    // `art` = the example whose picture opens the page, `final` = the closing one (a landscape that could be that state,
    // never e.g. a desert canyon under "Your Florida land"), `example` = an example from that state, shown with its film
    art: 'blanco', final: 'brewster',
    intro: `<p>Texas is where we made our own <a href="/example">example video</a>: 15 acres of wooded hillside north of Blanco, in the Hill Country. It is also one of the best-covered states for public land data. The Texas Geographic Information Office (TxGIO) publishes the parcel map of every county in one statewide collection, compiled from the county appraisal districts, and sharp state aerial photography for large parts of the state.</p>
<p>That matters because Texas land often sells to buyers who live hours away. A video that shows where the land sits, how the ground lies and which road reaches it answers the first questions before anyone makes the drive.</p>`,
    sources: [
      ['Parcel boundary and ID', 'TxGIO StratMap Land Parcels, per county, compiled from the county appraisal district (CAD)'],
      ['Appraised value, improvements', 'The county appraisal district roll (for example, improvement value $0 means no buildings on record)'],
      ['Aerial photo', 'TxGIO StratMap orthoimagery (30 cm in our Blanco County example) or USDA NAIP'],
      ...commonUS,
    ],
    shows: ['The region and the nearest town, so out-of-state buyers can place the land', 'The appraisal district boundary drawn onto lidar terrain', 'Acreage, elevation range and the access road on screen', 'Our Blanco County example: 15.0 acres, 1,520–1,750 ft, about 730 ft of frontage along Brushy Ridge Trail, about 7 miles by road to Blanco'],
    extra: `<h2>One Texas detail we always mention</h2><p>The appraisal district's GIS acreage can differ from the deed. In our example the GIS outline measures 15.0 acres and the legal description says 16.71 acres. The sheet shows both figures when both are public, and says which one the video draws.</p>`,
  },
  {
    slug: 'arizona', art: 'brewster', final: 'gillespie', name: 'Arizona', // backdrop: dry canyon country (a Texas example: the strip's captions say so)
    desc: 'Drone-free 3D flyover video of Arizona land with USGS lidar and ADWR water facts. No statewide parcel map: we check your county first, before you pay.',
    h1: 'Arizona land, <i>and its water</i>, from above.',
    lede: 'Desert acreage sells to buyers who have never seen it. A 3D flyover shows the lot, the washes and the road in, and the fact sheet answers the first question every Arizona land buyer asks: what about water?',
    intro: `<p>Arizona has a large market in vacant land, from small desert lots to ranch parcels, much of it bought by people from out of state. Arizona has no statewide parcel map we can build on: parcel data is kept county by county, and each county sets its own terms. So tell us the county when you order. We check first whether that county\'s own data is public and allows this use, and you only pay once we confirm. If it does not, we tell you and you pay nothing.</p>
<p>The question that decides most Arizona land deals is water. The Arizona Department of Water Resources (ADWR) publishes a public registry of wells and a map of assured and adequate water supply. We put what those sources show about the parcel's surroundings on the fact sheet, with the link, so a buyer can check it.</p>`,
    sources: [
      ['Parcel boundary and APN', 'The county\'s own parcel data, once we have checked that it is public and its terms allow this use'],
      ['Assessed value', 'The county assessor\'s public record, where published'],
      ['Wells nearby', 'ADWR Well Registry (Wells 55)'],
      ['Water-supply area', 'ADWR Assured and Adequate Water Supply map, including Active Management Areas'],
      ['Aerial photo', 'USDA NAIP or county imagery where public'],
      ...commonUS,
    ],
    shows: ['The parcel in its basin, with the mountains and the nearest town for scale', 'The county\'s parcel boundary on the terrain, including washes that cross the lot', 'Acreage, elevation, the access road and its surface where the road data says', 'Water and flood facts on the sheet, with their sources'],
    extra: `<h2>Flood zones in the desert</h2><p>Dry washes can flood fast. The FEMA flood zone for the parcel is on the sheet when FEMA has mapped the area; where it has not, the sheet says "not mapped" rather than leaving it out.</p>`,
  },
  {
    slug: 'tennessee', art: 'watauga', final: 'blanco', name: 'Tennessee', // backdrop: mountain woodland (the North Carolina example)
    desc: 'Drone-free 3D flyover video of Tennessee land on USGS lidar terrain, with flood zone and soil. We check your county\'s parcel data first, before you pay.',
    h1: 'Tennessee land, <i>every ridge and hollow</i>.',
    lede: 'Rolling Middle Tennessee pasture or a steep East Tennessee mountainside: the shape of the ground decides what you can build. A 3D flyover shows it before a buyer drives out.',
    intro: `<p>Tennessee land is rarely flat, and that is exactly what photos from the road fail to show. A flyover on lidar terrain makes the slope, the creek bottom and the level building spot visible in seconds.</p>
<p>In Tennessee the parcel map decides whether we can make the video. The Tennessee Comptroller of the Treasury maps most counties but does not offer automated downloads of that data, so we do not build on it. We work from the county\'s own parcel data instead. Nine counties keep their own maps: Chester, Davidson, Hamilton, Hickman, Knox, Montgomery, Rutherford, Shelby and Williamson. For every county, those nine included, we check first whether its own data is public and allows this use. You only pay once we confirm; if it does not, we tell you and you pay nothing.</p>`,
    sources: [
      ['Parcel boundary and ID', 'The county\'s own parcel data, once we have checked that it is public and its terms allow this use'],
      ['Appraised value', 'The county assessor of property, where published'],
      ['Aerial photo', 'USDA NAIP or state imagery where public'],
      ...commonUS,
    ],
    shows: ['The valley or ridge the parcel sits on, with the nearest town', 'The boundary on lidar terrain, so slope and creek bottoms are visible', 'Acreage, elevation range, road frontage and distance to town', 'Flood zone and septic suitability on the sheet, which matter on rural lots without sewer'],
  },
  {
    slug: 'north-carolina', art: 'watauga', example: 'watauga', final: 'blanco', name: 'North Carolina', // its own example, film and sheet
    desc: 'Drone-free 3D flyover video of North Carolina land: statewide parcels, lidar terrain and FEMA flood zones. With a real 20.2-acre example in Watauga County.',
    h1: 'North Carolina land, <i>mountains to coast</i>.',
    lede: 'A mountain lot with a view, Piedmont acreage near a growing town, or land near the sounds: a 3D flyover with the official boundary and the facts, from North Carolina public data.',
    intro: `<p>North Carolina has one of the most complete public parcel datasets in the country. NC OneMap combines the parcel maps of all 100 counties and the Eastern Band of Cherokee Indians into one statewide layer with standardized attributes. The counties remain the authoritative source, and the sheet names the county behind each figure.</p>
<p>Our own <a href="#state-example">North Carolina example</a> is a steep, wooded mountainside of 20.2 acres in Watauga County, between 4,200 and 4,750 ft. The film shows about 630 ft of frontage along Meat Camp Road, two mapped streams, and that only about 0.2 acres slope less than 15%.</p>
<p>The state is three landscapes in one. In the mountains the video shows elevation and slope; in the Piedmont the road access and the distance to town; near the coast the flood zone. The state also runs its own Flood Risk Information System (fris.nc.gov), worth a second look near water.</p>`,
    sources: [
      ['Parcel boundary and ID', 'NC OneMap parcels (all 100 counties), compiled from the county records'],
      ['Tax value', 'The county\'s assessed value, via NC OneMap parcels'],
      ['Streams', 'NC Stream Mapping Program via NC OneMap, for the western counties it covers'],
      ['Aerial photo', 'USDA NAIP (60 cm, October 2022 in our Watauga County example) or NC OneMap orthoimagery'],
      ...commonUS.filter(([k]) => k !== 'Roads and distances'),
      ['Roads and distances', 'State road centerlines (NC 911 Board) via NC OneMap; distance to town on Overture Maps roads'],
    ],
    shows: ['The region, from the ridgelines to the nearest town', 'The boundary on the terrain, with the slope and any mapped streams visible', 'Acreage, elevation, road access and distance to town on screen', 'Flood, soil and tax facts on the sheet, each with its source'],
    cov: 'we have made one North Carolina parcel so far, the Watauga County example on this page. Orders here are checked first: we look up the county\'s public parcel data for your lot, and you only pay if we can make it.',
  },
  {
    slug: 'florida', art: 'crescent', example: 'crescent', final: 'llano', name: 'Florida', // its own example, film and sheet
    desc: 'Drone-free 3D flyover video of Florida land from the statewide parcel map, FEMA flood zones and lidar. With a real 15.8-acre example on Crescent Lake.',
    h1: 'Florida land, <i>and its flood picture</i>.',
    lede: 'In Florida the first question about any lot is water: flood zone, shoreline, elevation. A 3D flyover shows the parcel in its surroundings, and the fact sheet puts those answers in one place, with sources.',
    intro: `<p>Florida publishes a statewide parcel map. The Florida Department of Revenue brings together the maps and tax rolls of the county property appraisers of all 67 counties. That gives us the boundary, the parcel number and the just value, and the sheet names the county behind each figure.</p>
<p>Our own <a href="#state-example">Florida example</a> is 15.8 acres of vacant land on Crescent Lake in Putnam County. The film shows about 830 ft of shoreline, about 970 ft of road frontage, and the 6% of the lot that lies in flood zone AE.</p>
<p>Florida is flat, so the flyover puts less weight on relief and more on context: water, roads, neighbouring development and the distance to town. The elevation is still on the sheet, because a few feet matter here.</p>`,
    sources: [
      ['Parcel boundary and ID', 'Statewide parcels of the Florida Department of Revenue, from the county property appraisers'],
      ['Just value, land use code', 'The county property appraiser\'s roll, via the Florida Department of Revenue'],
      ['Shoreline', 'Overture Maps (© OpenStreetMap contributors), measured along the mapped water line'],
      ['Aerial photo', 'USDA NAIP (60 cm, January 2023 in our Putnam County example)'],
      ...commonUS,
    ],
    shows: ['The parcel in its surroundings: water, roads, neighbouring development', 'The boundary drawn on the aerial photo, with the shoreline where the lot touches water', 'Acreage, elevation, flood zone and distance to town on screen', 'The flood zone, soil and septic facts on the sheet, each with its source'],
    extra: `<h2>Florida's flood disclosure</h2><p>Florida law (section 689.302, Florida Statutes) requires a seller of residential property to give the buyer a flood disclosure at or before the contract. Our fact sheet does not replace that form, but it gathers the public flood facts for the parcel with their sources, which is a useful start.</p><h2>What the sheet leaves open</h2><p>Wetlands and their buffers, dock rights and zoning are not in the statewide data. The sheet lists them as still to check and names the office to ask.</p>`,
    cov: 'we have made one Florida parcel so far, the Putnam County example on this page. Orders here are checked first: we look up the public parcel data for your lot, and you only pay if we can make it.',
  },
  {
    slug: 'montana', art: 'bridger', example: 'bridger', final: 'watauga', name: 'Montana', // its own example, film and sheet
    desc: 'Drone-free 3D flyover video of Montana ranch and mountain land from the state cadastral map and USGS lidar. With a real 233.4-acre example in Gallatin County.',
    h1: 'Montana land, <i>ridge to road</i>.',
    lede: 'Ranch ground, foothills or a mountain tract many buyers will first see on a screen: a 3D flyover shows the whole property at once, with the official boundary and the facts, from Montana public data.',
    intro: `<p>Montana keeps one cadastral map for the whole state. The Montana State Library publishes it with the Department of Revenue's figures: the outline, the acres, how the land is classed and the state appraisal.</p>
<p>Our own <a href="#state-example">Montana example</a> is 233.4 acres of grazing and forest land under the Bridger Range in Gallatin County, between 5,550 and 6,660 ft. The film shows about 2,470 ft of frontage along Flathead Pass Road, three streams that run part of the year, and about 4,620 ft of boundary shared with public land.</p>
<p>Big land is hard to photograph from the ground. From above, a buyer sees the open slopes, the timber and the road in one view, and the lidar shows how little or how much of it is gentle ground.</p>`,
    sources: [
      ['Parcel boundary and ID', 'Montana cadastral map, Montana State Library and Department of Revenue'],
      ['State appraisal, land classes', 'Montana Department of Revenue. Farm, grazing and forest land is appraised by what it can produce, not by what it would sell for'],
      ['Streams', 'National Hydrography Dataset, via the Montana State Library'],
      ['Public land next door', 'Montana public lands map, Montana State Library'],
      ['Aerial photo', 'USDA NAIP (60 cm, September 2021 in our Gallatin County example)'],
      ...commonUS.filter(([k]) => k !== 'Roads and distances'),
      ['Roads and distances', 'State road centerlines, Montana State Library; distance to town on Overture Maps roads'],
    ],
    shows: ['The range or valley the land sits in, with the nearest town', 'The boundary on lidar terrain, with slopes, timber and mapped streams visible', 'Acreage, elevation range, road frontage and any boundary shared with public land', 'Flood, soil and septic facts on the sheet, each with its source'],
    extra: `<h2>Water, access and public land</h2><p>Water rights and mineral rights are separate from the land in Montana, and a boundary with public land is not a right of way. The sheet says so and lists what is still to check, with the office to ask.</p>`,
    cov: 'we have made one Montana parcel so far, the Gallatin County example on this page. Orders here are checked first: we look up the public parcel data for your lot, and you only pay if we can make it.',
  },
];

export const LANDINGS = [
  {
    slug: 'land-listing-video', nav: 'Land listing video', pkg: 'land',
    title: 'Land listing video in 24 hours, no drone needed — PlotFlight',
    desc: 'A 3D flyover video for your land listing: official boundary, terrain, access road and a sourced fact sheet. By email within 24 hours, ' + money(LAND.price) + ' per parcel.',
    serviceName: 'Land listing video',
    eyebrow: 'Land listing video', h1: 'A land listing that <i>shows the land</i>.',
    lede: 'Photos of vacant land all look the same: grass, a fence, some trees. A flyover shows what a buyer actually wants to know: where the lot is, where its lines run and how the ground lies.',
    art: 'blanco',
    body: `<h2>Why vacant land is hard to list</h2>
<p>A house has rooms to photograph. A parcel has a boundary nobody can see on the ground, a slope that flattens in photos and a location that only makes sense from above. That is why a land listing with only ground photos leaves questions open, and why a buyer may ask for a drone video before making the drive.</p>
<p>A drone shoot usually takes days or weeks to schedule: weather, pilot travel and in some places airspace permission. We make the aerial view from official map data instead, so you can have it in your listing within 24 hours.</p>
<h2>What goes in the video</h2>
<ul>
<li><strong>The region first</strong>: the nearest town and main roads, so the buyer knows where they are</li>
<li><strong>The boundary</strong>: the official parcel outline from the county or cadastre, drawn onto the terrain</li>
<li><strong>The ground</strong>: lidar or national elevation data, so hills, valleys and level building spots are visible</li>
<li><strong>The facts</strong>: one at a time on screen, such as size, road frontage, elevation and flood zone, each with its source</li>
</ul>
<h2>The fact sheet answers the next questions</h2>
<p>With every video you get a one-page sheet with everything public about the parcel: flood zone, soil and septic suitability, zoning or land use, value and tax where public, and the source of each fact. Attach it to the listing or send it to serious buyers. If a fact is not public, the sheet says so instead of guessing.</p>
<h2>Where to use it</h2>
<p>The widescreen version (1920×1080) fits listing sites that accept video, your website and YouTube. The vertical version (1080×1920) is made for Reels, Shorts and TikTok, for buyers who browse on their phone.</p>`,
    faq: [
      ['Is a land listing video worth it for a cheap lot?', `At ${money(LAND.price)} it answers the questions that otherwise cost you calls and wasted showings, and it is ready within 24 hours. For agents with many lots, bundles bring it to ${lowPer}–${highPer} per property.`],
      ['Can I put the video on any listing site?', 'Yes, wherever the site accepts a video file or a link. You own the right to use it for marketing that property.'],
    ],
  },
  {
    slug: 'drone-video-alternative', nav: 'Drone video alternative', pkg: 'land',
    title: 'Drone video alternative for land and homes — PlotFlight',
    desc: 'No drone pilot free? PlotFlight makes a 3D flyover of your property from official map data and emails it within 24 hours. With an honest comparison.',
    serviceName: 'Drone-free aerial property video',
    eyebrow: 'Drone video alternative', h1: 'The aerial view, <i>without the wait</i>.',
    lede: 'A drone shoot usually takes days or weeks to schedule. If you need the aerial view of a property for a listing this week, a flyover from official map data arrives within 24 hours.',
    art: 'watauga',
    body: `<h2>Why drone shoots take time</h2>
<p>A drone video needs a pilot on site, so it depends on the pilot's calendar and travel time, especially for rural land. It needs suitable weather: wind and rain move the date. And in some places it needs permission: in the US commercial drone pilots need an FAA Part 107 certificate and some airspace (near airports, for example) needs authorization; in Europe the EASA drone rules and local restrictions apply. None of that is unreasonable, but together it usually means days or weeks before you have footage.</p>
<h2>How a flyover is different</h2>
<p>We do not fly anything. The video is rendered in 3D from public data: the official parcel boundary, lidar or national elevation models and official aerial photos. That is why it can be ready within 24 hours, works in any weather and needs nobody on site.</p>
<h2>When a drone is still the better choice</h2>
<p>Honestly: when the building itself is the selling point. A drone shows current, real footage with three-dimensional trees and houses, and can fly close to a facade. Our aerial photo is the newest public one (often one to four years old) and trees and buildings are part of that photo, so it looks like a smooth Google Earth style flight. For land, where the boundary, the slope and the location matter most, a flyover often shows more than drone footage, because it can draw the official lines and put the facts on screen.</p>
<h2>Or use both</h2>
<p>Many sellers will want a drone for the house and a flyover for the land and its location. The flyover can go online today while the drone shoot waits for good weather.</p>`,
    faq: [
      ['Is it legal to use public map data like this?', 'Yes. We use data that governments publish for public use (for example USGS elevation data, which is in the public domain) and name each source on the sheet.'],
      ['Will buyers think it is drone footage?', 'We do not present it as drone footage, and neither should you. It is clearly a rendered flyover with the official boundary drawn in.'],
    ],
  },
  {
    slug: 'vacant-land-marketing-video', nav: 'Vacant land marketing',
    title: 'Vacant land marketing video for investors and agents — PlotFlight',
    desc: 'Market vacant land to out-of-state buyers: a 3D flyover video and a sourced fact sheet for every lot. Bundles of 10 and 25 with your logo. Within 24 hours.',
    serviceName: 'Vacant land marketing video',
    eyebrow: 'Vacant land marketing', h1: 'Sell land to buyers who <i>never visit</i>.',
    lede: 'Many land buyers purchase from another state, sometimes without ever walking the lot. What they need is a clear view of the parcel and facts they can trust. That is exactly what a flyover and its fact sheet give them.',
    art: 'hale', // vacant land: never gillespie here, its photo shows a roof inside the outline
    film: 'blanco', // plays right under the title: the Google ads for a land video open this page (28 Dec)
    body: `<h2>The problem with remote land buyers</h2>
<p>Land investors and their buyers often work at a distance. Every lot raises the same questions: where exactly is it, can I reach it, is it in a flood zone, will a septic system work, how steep is it? Answering them one by one by phone or email slows every sale.</p>
<h2>A video and a sheet for every lot</h2>
<p>A flyover video shows the lot in its surroundings with the official boundary, so the buyer understands the location in seconds. The fact sheet collects every public fact about the parcel with its source, so the buyer can check it themselves. Facts we cannot find are marked as missing, never guessed: that honesty is what makes a remote buyer comfortable.</p>
<h2>Built for social media and ads</h2>
<p>Every order includes a vertical 1080×1920 version for Reels, Shorts and TikTok and a widescreen version for listing sites and YouTube, with music already licensed for marketing use. Bundles put your logo on every video.</p>
<h2>Fast enough for a portfolio</h2>
<p>A drone shoot usually takes days or weeks to schedule, and for a portfolio of lots spread across counties that quickly becomes the bottleneck. We deliver each video within 24 hours of payment, with no travel and no weather delays. The ${PLAN.name} (${money(PLAN.price)} a ${PLAN.per} for ${PLAN.count} videos) or bundles of ${PRICING.bundles.map((b) => b.count).join(' and ')} bring the price per property to ${lowPer}–${highPer}.</p>`,
    faq: [
      ['Can you do lots in different states?', `${COVERAGE.texas} ${COVERAGE.rest} In the US we have made examples in ${usMade}. Tell us the county for each lot.`],
      ['Can the video carry our brand?', 'Yes, agency and investor bundles carry your logo.'],
    ],
  },
  {
    slug: 'real-estate-flyover-video', nav: 'Real estate flyover', pkg: 'home',
    title: 'Real estate flyover video for home listings — PlotFlight',
    desc: 'A 3D neighbourhood flyover for a home listing: the house in its street and the key facts, from official map data. ' + money(HOME.price) + ' per home, by email within 24 hours.',
    serviceName: 'Real estate neighbourhood flyover video',
    eyebrow: 'Real estate flyover video', h1: 'Show the home <i>in its place</i>.',
    lede: 'Interior photos sell the house. The location sells the address: the street, the green space, the distance to town. A flyover shows that in under a minute.',
    art: 'llano', // a lot beside homes on a lake; the home example (type 'home' in config.mjs) gets its own block on this page
    body: `<h2>What a neighbourhood flyover shows</h2>
<p>The video opens over the area, moves in on the home and shows it from several sides, with the key facts one at a time: lot size, street frontage, terrain, flood zone and the nearest school. The fact sheet adds what the public registers say about the plot, such as flood zone and zoning, each with its source.</p>
<h2>For agents: a flyover for every listing</h2>
<p>Booking a drone for every listing is slow and expensive: a drone shoot usually takes days or weeks to schedule. With a flyover from official map data, the video can be ready before the listing goes live. The ${PLAN.name} (${money(PLAN.price)} a ${PLAN.per} for ${PLAN.count} videos) and bundles of ${PRICING.bundles.map((b) => b.count).join(' and ')} carry your logo; bundles bring the price to ${lowPer}–${highPer} per property.</p>
<h2>Honest about what it is</h2>
<p>The flyover shows your home in its street and surroundings from the aerial photo. In the US roofs and trees are flat, because they are part of that photo. It shows the home from above on its land: the plot, the street and what is around it. It does not go inside; that is what your photos are for.</p>
<p>Want to see your own listing first? The <a href="/free-preview">free still</a> shows the property from above with its outline.</p>
<h2>Where it works</h2>
<p>${COVERAGE.full}</p>
<p>For land, the flyover shows the most: the boundary, the slope and the road. See the <a href="/land-listing-video">land listing video</a>.</p>`,
    faq: [
      ['Does it work for apartments?', 'It shows the building in its neighbourhood. Because buildings are part of the aerial photo, it does not single out one flat inside a block; tell us in the notes and we will say what is possible.'],
      ['How do I send many listings?', `Take the ${PLAN.name} and send an address whenever a listing comes in (${PLAN.count} a ${PLAN.per}), or order a bundle and list the addresses in the notes.`],
    ],
  },
];
