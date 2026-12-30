// The English guides (/guides) and the Europe pages (/land-video/europe, /netherlands, /belgium), 30 Dec 2026.
// Jarne, 30 Dec: "onze SEO moet echt nog goed verbeterd worden … ook moeten er mensen van Europa dit vinden".
// Rules for the text: a fact from outside carries its link in the sentence and again under "Sources"; prices of ours only
// from config.mjs; what a parcel measures only from EXAMPLES (config.mjs) and its sheet; never legal advice, never "we make
// this country" for a country we have not made. The Dutch guides are in guides-nl.mjs.
import { PRICING as P, byId, money } from './config.mjs';

export const DATE = '2026-12-30';
const LAND = byId('land'), HOME = byId('home'), KIT = P.kit, PLAN = P.plan;
const out = (href, text) => `<a href="${href}" rel="noopener">${text}</a>`;
const NOTE = 'General information, not legal, tax or survey advice.';

const SRC = {
  msc: ['https://msc.fema.gov/portal/resources/productsandtools', 'FEMA Flood Map Service Center'],
  fema: ['https://www.fema.gov/flood-maps', 'FEMA: flood maps'],
  soil: ['https://www.nrcs.usda.gov/sites/default/files/2022-09/SSM-ch8.pdf', 'USDA NRCS, Soil Survey Manual, chapter 8'],
  clark: ['https://gis.clark.wa.gov/portal_resources/info/disclaimer.html', 'Clark County, Washington: GIS disclaimer'],
  buren: ['https://vanburencountymi.gov/?p=15037', 'Van Buren County, Michigan: parcel map notes'],
  snoho: ['https://snohomishcountywa.gov/FAQ.aspx?QID=273', 'Snohomish County, Washington: assessor questions'],
  landcom: ['https://network.land.com/advertise-listing-plans/', 'Land.com Network: listing plans'],
  landown: ['https://network.land.com/selling/how-to-sell-land-by-owner', 'Land.com Network: how to sell land by owner'],
  redfin: ['https://www.redfin.com/blog/selling-land-without-realtor/', 'Redfin: selling land without a realtor'],
  faa: ['https://www.faa.gov/newsroom/small-unmanned-aircraft-systems-uas-regulations-part-107', 'FAA: Part 107 in short'],
  faaRec: ['https://www.faa.gov/uas/recreational_flyers', 'FAA: what counts as recreational'],
  ecfr: ['https://www.ecfr.gov/current/title-14/chapter-I/subchapter-F/part-107', '14 CFR Part 107'],
  laanc: ['https://www.faa.gov/uas/commercial_operators/part_107_airspace_authorizations', 'FAA: airspace authorizations'],
  airpix: ['https://www.airpixels.com/drone-pricing/real-estate', 'Air Pixels: real estate drone prices, 2026'],
  dronexl: ['https://dronexl.co/guides/real-estate-drone-photography/', 'DroneXL: real estate drone photography, prices'],
  ca4: ['https://law.justia.com/cases/federal/appellate-courts/ca4/23-1472/23-1472-2024-05-20.html', '360 Virtual Drone Services v. Ritter, 4th Cir. 2024'],
  ij: ['https://ij.org/case/north-carolina-drones/', 'Institute for Justice: the same case'],
  easa: ['https://www.easa.europa.eu/sites/default/files/dfu/EU_UAS_Regulation_introduction_and_open-category.pdf', 'EASA: the open category'],
  kadMap: ['https://www.kadaster.nl/zakelijk/producten/eigendom/kadastrale-kaart', 'Kadaster: the cadastral map'],
  kadRec: ['https://www.kadaster.nl/producten/grenzen/grensreconstructie', 'Kadaster: boundary reconstruction'],
  kadSplit: ['https://www.kadaster.nl/situaties/grenzen/grond-kopen-of-verkopen/splitsen-perceel-in-5-stappen', 'Kadaster: splitting a parcel'],
  pdok: ['https://www.pdok.nl/-/hoge-resolutie-luchtfoto-2026-nu-beschikbaar-bij-pdok', 'PDOK: aerial photos 2026'],
  iplo: ['https://iplo.nl/regelgeving/instrumenten/omgevingsplan/omgevingsplan-rechtswege/', 'IPLO: zoning plans inside the omgevingsplan'],
  rvo: ['https://www.rvo.nl/onderwerpen/pachten-en-pachtovereenkomsten/voorkeursrecht-taxatie', 'RVO: the farm tenant\'s right of first refusal'],
  grb: ['https://www.vlaanderen.be/digitaal-vlaanderen/onze-diensten-en-platformen/basiskaart-vlaanderen-grb/actualisatie-grb/percelen-en-kadastrale-informatie', 'Digitaal Vlaanderen: parcels in the GRB'],
  ortho: ['https://www.vlaanderen.be/digitaal-vlaanderen/nieuws/release-orthofotomozaiek-middenschalig-2025', 'Digitaal Vlaanderen: winter aerial photos'],
  flood: ['https://www.vlaanderen.be/informatieplicht-over-de-overstromingsgevoeligheid-van-vastgoed', 'Flemish government: flood information duty'],
  ovam: ['https://ovam.vlaanderen.be/het-bodemattest', 'OVAM: the soil certificate'],
  gent: ['https://stad.gent/nl/wonen-bouwen/vastgoedinformatie-opzoeken/stedenbouwkundig-uittreksel', 'City of Ghent: planning extract'],
  wal: ['https://www.wallonie.be/fr/demarches/obtenir-un-extrait-conforme-de-la-banque-de-donnees-de-letat-des-sols-bdes', 'Wallonia: soil database extract'],
  bru: ['https://environnement.brussels/thematiques/sols/lattestation-du-sol', 'Brussels Environment: soil attestation'],
  fr: ['https://www.service-public.gouv.fr/particuliers/vosdroits/F14226?lang=en', 'Service-Public (France): the cadastre'],
  es: ['https://www.catastro.hacienda.gob.es/webinspire/index.html', 'Spanish Catastro: open map services'],
  uk: ['https://www.gov.uk/government/publications/land-registry-plans-title-plan/land-registry-plans-title-plan-practice-guide-40-supplement-5', 'HM Land Registry: title plans'],
};
const a = (k, text) => out(SRC[k][0], text);
const sources = (...keys) => `<h2>Sources</h2><ul>${keys.map((k) => `<li>${out(...SRC[k])}</li>`).join('')}</ul><p style="font-size:14px">Sources collected on 30 December 2026. Rules and prices change, so check the page itself. ${NOTE}</p>`;
// Three columns or more: on a phone every row becomes a small block, with the column's name in front of each answer (.stack).
const table = (head, rows) => `<div class="scroll"><table class="tbl${head.length > 2 ? ' stack' : ''}"><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c, i) => `<td${i && head.length > 2 ? ` data-col="${head[i]}"` : ''}>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;

// slug, title (<= 60 with the name), what someone types to find it (query), and the page.
export const GUIDES = [
  {
    slug: 'how-to-sell-land-by-owner', nav: 'Sell land by owner', query: 'how to sell land by owner',
    title: 'How to sell land by owner, step by step — PlotFlight',
    desc: 'Selling land without an agent: the papers to gather, the questions buyers ask, the boundary, the price, where to list and how the closing works.',
    card: 'The papers, the questions buyers ask, the price, the listing and the closing, in the order you need them.',
    eyebrow: 'Guide · United States', h1: 'How to sell land <i>by owner</i>.',
    lede: 'You can sell a piece of land without an agent. The work is mostly this: know your own parcel better than the buyer does, show it clearly, and let a title company or an attorney handle the closing.',
    art: 'blanco', film: 'hale', final: 'bridger',
    body: () => `<h2>1. Gather what you <i>already have</i></h2>
<p>Look for the deed, the last property tax bill, any survey, and any papers about easements, a road agreement, a well or a homeowners association. The tax bill carries the parcel number (often called APN, parcel ID or property ID). With that number and the county, anyone can find your land on the county's map, so it belongs in every listing.</p>
<p>If the land came to you through an estate, or if more than one name is on the deed, ask a title company or an attorney early who has to sign. That question is quick to ask now and slow to solve in the week of the closing.</p>
<h2>2. Answer the buyer's questions <i>before they ask</i></h2>
<p>Almost every land buyer wants to know the same things. Most answers are public and free:</p>
${table(['Question', 'Where to look'], [
    ['How do I get there?', 'The county road map. Note whether a public road touches the land or whether you cross a neighbor\'s ground, and which paper gives you that right'],
    ['Is it in a flood zone?', `Type the address into the ${a('msc', 'FEMA Flood Map Service Center')}. No map for the area is not the same as no risk`],
    ['Can I put in a septic system?', `The USDA's Web Soil Survey rates the soil. "Very limited" does not mean impossible: the ${a('soil', 'USDA manual')} says it points to a high cost to overcome the limits. A site evaluation decides`],
    ['What may I build?', 'The county or city planning office. Ask about zoning, minimum lot size and deed restrictions'],
    ['Water, power, internet?', 'The local utility companies. Write down the distance to the nearest line, not just "nearby"'],
  ])}
<p style="margin-top:18px">Write the answers on one page, with the source next to each. If you do not know something, say so. A buyer who finds a gap you did not mention starts to doubt the rest.</p>
<h2>3. Be careful with <i>the boundary</i></h2>
<p>The outline on a county map is a drawing for tax and reference purposes. ${a('clark', 'Clark County, Washington')} says it plainly: its maps are no substitute for a field survey, and a licensed surveyor has to establish the boundary on the ground. Acreage can differ too. The farmland in the film below measures 76.8 acres on the map and 80.00 acres in the deed.</p>
<p>So give the deeded acres, say where any other figure comes from, and have a surveyor mark the corners if a fence, a driveway or a building sits close to the line. More on this in <a href="/guides/show-property-lines-on-land-video">how to show property lines</a>.</p>
<h2>4. Set a price you <i>can explain</i></h2>
<p>Look for land that actually sold, not land that is still for sale: similar size, same county, similar road access. In some states sale prices are public at the county; in others they are not, and an appraiser or a local land broker can help. The tax value is a starting point for tax, not a price. Then adjust for the things from step 2. Land with a road, power at the line and a dry building spot is a different product from the same acres without them.</p>
<h2>5. Show <i>the land</i></h2>
<p>A photo from the gate shows grass. Take more than that: the entrance from both directions, the view from the best spot, the corners if they are marked, and the parts that are less pretty. Add a map with the outline. For rural land a view from above explains more than twenty photos from the ground, whether it is filmed by a drone or built from map data. We compare the two, with prices, in <a href="/guides/drone-photography-for-land">drone photography for land</a>.</p>
<h2>6. Put it where <i>land buyers look</i></h2>
<p>General home sites are fine, but land has its own marketplaces. The ${a('landcom', 'Land.com Network')} places a listing on Land.com, LandWatch and Land And Farm together; read which plan is open to private sellers before you pay. A sign at the road still works, and the neighbors are worth a letter: they know the land and may want more of it. Our guide on <a href="/guides/how-to-market-vacant-land">marketing vacant land</a> goes through the listing text and the first week.</p>
<h2>7. Close it <i>properly</i></h2>
<p>When you agree on a price, put it in writing and take it to a title company or a real estate attorney. They look for liens and other claims, hold the money, prepare the deed and have it recorded with the county. ${a('redfin', 'Redfin')} and the ${a('landown', 'Land.com Network')} both have a longer checklist of the paperwork. Rules on contracts and on what a seller must disclose differ per state, so ask before you sign. Never hand over a signed deed for a promise to pay later.</p>`,
    faq: [
      ['Do I need a survey to sell land?', 'It depends on the state, the buyer and the lender. It is worth asking for a quote when corners are unmarked, when a neighbor uses part of the land, or when you sell only a part of it.'],
      ['Can I sell land that is not in a flood map?', 'Yes. Say that FEMA has not mapped it and who the buyer can ask, usually the county floodplain administrator. Do not write "no flood risk".'],
      ['What can PlotFlight do for an owner?', `We make one video of your parcel from above with its official outline and a one-page fact sheet that names each source, for ${money(LAND.price)}. We do not sell the land, set the price or handle the contract.`],
    ],
    src: ['msc', 'soil', 'clark', 'landcom', 'landown', 'redfin'],
  },
  {
    slug: 'how-to-market-vacant-land', nav: 'Market vacant land', query: 'how to market vacant land',
    title: 'How to market vacant land for sale — PlotFlight',
    desc: 'What to write, show and check when you market vacant land: a listing that answers questions, pictures that make sense of an empty lot, and a plan for week one.',
    card: 'What to write, what to show and how to follow up, for a lot with nothing on it to photograph.',
    eyebrow: 'Guide · agents, investors, owners', h1: 'How to market <i>vacant land</i>.',
    lede: 'A house sells itself in ten photos. An empty lot does not. Good land marketing gives the buyer a picture of the place and the facts to trust it, before anyone drives out.',
    art: 'bridger', film: 'crescent', final: 'gillespie',
    body: () => `<h2>Decide who would <i>want this land</i></h2>
<p>Forty acres with a creek can be a hunting place, a family's weekend spot, grazing for the neighbor or a site for one house. Pick the one or two buyers who fit best and write for them. The hunter wants to know about cover, water and access in the wet season. The person who wants to build asks about slope, septic and power. The neighbor asks only where the line is and what it costs.</p>
<h2>Write a title that <i>says something</i></h2>
<p>"Beautiful land, must see" could be anywhere. A useful title holds the size, the place, and the one thing that sets the parcel apart:</p>
<ul>
<li>"15.8 acres on Crescent Lake, 830 ft of shoreline, Putnam County FL"</li>
<li>"76.8 acres of level farmland on a county road, 7 miles from Plainview TX"</li>
</ul>
<p>These are two parcels we filmed ourselves as examples; they are not for sale through us. Notice that every word can be checked.</p>
<h2>Put the facts in <i>the same order</i> every time</h2>
<p>If you sell more than one lot, use a fixed list. Buyers learn to read it, and you see at once what is missing:</p>
<ol>
<li>Size, with the source (deed, survey or county map)</li>
<li>County and parcel number</li>
<li>Road access and frontage: which road, public or private</li>
<li>Slope: how much of it is gentle ground</li>
<li>Flood zone, from the ${a('msc', 'FEMA map service')}</li>
<li>Soil and septic, zoning, power and water</li>
<li>Yearly property tax</li>
<li>What you do not know</li>
</ol>
<p>That last line does more work than it seems to. "We found no recorded easement for the road, please ask your title company" costs you nothing with a serious buyer. Finding it out later costs you the sale.</p>
<h2>Give an empty lot <i>a shape</i></h2>
<p>On the ground, a boundary is invisible. So the picture has to draw it. In order of effort:</p>
<ul>
<li><strong>A map with the outline.</strong> Free on most county map sites. Add the nearest town so people know where they are.</li>
<li><strong>Ground photos with a purpose.</strong> The entrance, the road surface, the view, the building spot, the creek. Say in the caption where you stood and which way you looked.</li>
<li><strong>A view from above.</strong> A drone if a pilot is near and the land looks good today; a flyover from map data if the lot is far away or the boundary is the story. See <a href="/guides/drone-photography-for-land">what each costs</a>.</li>
</ul>
<p>Keep the outline honest: say that it comes from the county map and is not a survey. <a href="/guides/show-property-lines-on-land-video">This guide</a> has a sentence you can copy.</p>
<h2>Choose places where land is <i>the subject</i></h2>
<p>The ${a('landcom', 'Land.com Network')} shows one listing on three land sites and accepts video. ${out('https://www.landwatch.com/', 'LandWatch')} marks listings that have a video or a map on the results page, so a buyer sees the difference before the click. Next to that: your own website, the local multiple listing service through an agent, local Facebook groups where the group rules allow it, and a sign with a phone number. The same film cut upright works on Reels, Shorts and TikTok.</p>
<h2>Plan <i>the first week</i></h2>
<ul>
<li><strong>Before you publish:</strong> open the listing on your phone. Is the size, the place and the price visible without scrolling?</li>
<li><strong>Day one:</strong> send it to the neighbors and to buyers who asked about other lots.</li>
<li><strong>Every question you get twice</strong> goes into the listing text that same day.</li>
<li><strong>After a week:</strong> many views and no questions often points at the price or the first picture. Questions but no offers points at a fact that worries people. Change one thing at a time.</li>
</ul>
<h2>For a <i>whole list</i> of lots</h2>
<p>With ten lots in four counties, the hard part is doing this the same way each time. A fixed fact list, one picture style and one follow-up message keep it manageable. For the picture and the facts you can hand us the list: see <a href="/vacant-land-marketing-video">videos for land investors and agents</a>, with bundles of ${P.bundles.map((b) => b.count).join(' and ')} and your logo on each.</p>`,
    faq: [
      ['Does a video help to sell land?', 'We are new and have no sales figures to show, so we will not claim a percentage. What a video does is answer where the lot is, how it lies and where its lines run, without a site visit.'],
      ['How long should a land video be?', `Long enough for the facts and no longer. Our examples run ${'${SECS}'} seconds and give one fact at a time.`],
      ['Should I show the price?', 'We would. Without a price the first question is always the same one, and people who cannot afford the land still take up your time.'],
    ],
    src: ['msc', 'landcom'],
  },
  {
    slug: 'drone-photography-for-land', nav: 'Drone photography for land', query: 'drone photography for land',
    title: 'Drone photography for land: cost and options — PlotFlight',
    desc: 'What drone photos and video of land cost, the rules a pilot follows, when a drone is the better choice, and when a flyover from map data does the job.',
    card: 'What it costs, which rules a pilot follows, and when a drone is the better choice than what we make.',
    eyebrow: 'Guide · cost and choice', h1: 'Drone photography <i>for land</i>.',
    lede: 'We make videos of land without a drone, so read this knowing that. For some properties a drone is the better buy, and this page says which.',
    art: 'gillespie', film: 'bridger', final: 'hale',
    body: () => `<h2>What it <i>costs</i></h2>
<p>There is no fixed price list for land. Published prices for real estate give an idea. ${a('airpix', 'Air Pixels')} puts drone photos of an ordinary listing at $150 to $375 in 2026, and $250 to $550 with a video. ${a('dronexl', 'DroneXL')} cites a count of published rates with a median of $150 for aerial video added to another shoot and $230 for aerial video on its own.</p>
<p>Those are prices for a home in reach of a town. For land, ask what is added for travel, for a large tract and for a second trip if the weather turns. Compare what you get, too: raw clips and an edited film are different things, and an outline of the parcel is often extra or not offered.</p>
<h2>What a pilot <i>has to follow</i></h2>
<p>In the United States a paid flight falls under ${a('ecfr', 'Part 107')}. In short, the pilot holds an ${a('faa', 'FAA remote pilot certificate')}, keeps the drone in sight, stays under 400 feet above the ground (or near a tall structure) and needs ${a('laanc', 'an authorization')} in controlled airspace, for example near an airport. In Europe the ${a('easa', 'EASA rules')} ask for similar things: in the open category the drone stays in sight and below 120 meters, and each country publishes zones where flying is banned or needs permission first.</p>
<p>None of this should put you off. It does explain why a good pilot asks for the exact location before giving a date. Ask to see the certificate and the insurance.</p>
<h2>Drone or map data: <i>side by side</i></h2>
${table(['', 'Drone', 'Flyover from map data'], [
    ['Picture', 'Real, sharp and from today', 'The latest public aerial photo, often one to four years old'],
    ['Trees and buildings', 'Stand up, look real', 'Part of the photo, so they are flat in the US'],
    ['The boundary', 'Only if someone draws it on afterwards', 'The official outline is drawn on the ground'],
    ['Slope', 'Hard to judge from the air', 'Measured, from public elevation data'],
    ['Season', 'You choose: green, snow, harvest', 'You take what the photo shows'],
    ['Getting it', 'A pilot, a free day and good weather', 'An address or parcel number; nobody visits'],
    ['Price', 'See above, plus travel', `${money(LAND.price)} per parcel with us, fact sheet included`],
  ])}
<h2>When a drone is <i>the better choice</i></h2>
<ul>
<li><strong>There is a building worth seeing.</strong> A barn, a cabin or a farmhouse looks flat in our film. A drone can go round it.</li>
<li><strong>The land changed recently.</strong> A new road, a cleared lot or a pond dug last year is not on an older aerial photo.</li>
<li><strong>The trees are the point.</strong> Autumn color and tall timber need a real camera.</li>
<li><strong>Something moves.</strong> Water, cattle, a view at sunset.</li>
<li><strong>A good pilot lives nearby</strong> and has time this week.</li>
</ul>
<h2>When map data does <i>the job</i></h2>
<ul>
<li>The buyer's main question is where the lines run or how steep it is.</li>
<li>The lot is far from any pilot, or you have several lots in several counties.</li>
<li>The price of the land does not carry a day of filming.</li>
<li>Flying is restricted there.</li>
</ul>
<p>The film below shows what we mean. It is 233.4 acres in Montana, with most of the ground steep. The relief, about 2,470 ft of road frontage and the gentle part all come from public data. What you do not get is how the grass looked last week.</p>
<h2>Using <i>both</i></h2>
<p>For a farm or a ranch with a house it can make sense to use both: a flyover for the land and its lines, a drone or a photographer for the buildings. If you must choose one, ask which question your buyers ask first. If it is "what does it look like", take the drone. If it is "where is it and what exactly am I buying", start with the map.</p>
<h2>Questions to ask <i>a drone pilot</i></h2>
<ol>
<li>Are you certified and insured for paid work here?</li>
<li>What is the full price, with travel and a second visit if it rains?</li>
<li>Do I get an edited film, or loose clips?</li>
<li>Can you draw the outline, and which map do you take it from?</li>
<li>May I use the footage in ads and on listing sites, without a time limit?</li>
</ol>`,
    faq: [
      ['Is your video drone footage?', 'No. It is a 3D flight rendered from public aerial photos and elevation data. Please do not present it as drone footage.'],
      ['Can I fly my own drone over my land to sell it?', 'In the US, taking photos to help sell a property is one of the examples the ' + out(...['https://www.faa.gov/uas/recreational_flyers', 'FAA']) + ' gives of a flight that is not recreational. So Part 107 applies, also on your own land.'],
      ['Can a drone measure my land?', 'A drone can help a licensed surveyor to measure. A pretty photo from a drone is not a survey, even with lines on it.'],
    ],
    src: ['airpix', 'dronexl', 'ecfr', 'faa', 'faaRec', 'laanc', 'easa'],
  },
  {
    slug: 'show-property-lines-on-land-video', nav: 'Show property lines', query: 'show property lines on land video',
    title: 'How to show property lines on a land video — PlotFlight',
    desc: 'Three ways to show a boundary in photos and video of land, how exact each one is, and the sentence to put under it so nobody takes it for a survey.',
    card: 'Three ways to show where the land starts and stops, how exact each is, and what to write under it.',
    eyebrow: 'Guide · boundaries', h1: 'How to show <i>property lines</i>.',
    lede: 'The first thing a land buyer looks for is the edge. You can show it well in a picture, as long as you say what kind of line it is.',
    art: 'brewster', film: 'blanco', final: 'gillespie',
    body: () => `<h2>First, know <i>which line</i> you have</h2>
<p>There are two kinds, and they get mixed up all the time.</p>
<ul>
<li><strong>The surveyed line.</strong> A licensed surveyor measured it, set or found the corner markers and signed a plat.</li>
<li><strong>The mapped line.</strong> The county or the national cadastre drew it on a map from deeds and plats, mostly for tax. It is official in the sense that a public office publishes it. It is not a measurement on the ground.</li>
</ul>
<p>How far apart can they be? It depends on the county and on the age of the papers. ${a('buren', 'Van Buren County, Michigan')} warns that some lines on its map may be off by 20 feet or more. ${a('snoho', 'Snohomish County, Washington')} says its assessor's maps are not surveys and should not be used to settle who owns what. Many counties carry a note like that; look for the one on yours.</p>
<h2>Three ways to <i>show it</i></h2>
<h3>1. Mark the corners and film from the ground</h3>
<p>If the corners have been surveyed, put a tall stake with a bright flag at each one and film from corner to corner. This is the most exact and the most convincing on a small lot. On eighty wooded acres nobody will see the flags.</p>
<h3>2. Draw the line on a drone photo</h3>
<p>An editor lays the county outline over the picture. It looks clear, but it is easy to get wrong: a drone photo is taken at an angle, the ground is not flat, and a line that is nudged until it "looks right" is a guess. Ask which map the outline comes from and which fixed points were used to place it.</p>
<h3>3. Lay the photo and the outline on measured ground</h3>
<p>This is what we do. The aerial photo and the parcel outline both carry map coordinates, so they fall in the right place over the elevation data without anyone moving them by hand. The line follows the hills. It is as good as the county's outline, and no better.</p>
<h2>An example where <i>the numbers differ</i></h2>
<p>The film below shows a hillside in Blanco County, Texas. The appraisal district's outline measures 15.0 acres. The deed says 16.71 acres. Neither the film nor the sheet hides that: both figures are on the <a href="/sample-fact-sheet.pdf">fact sheet</a>, with the source of each, and the film draws the first. A buyer who sees this can ask the right person, a surveyor or the title company, before paying for 1.7 acres that may only exist on paper.</p>
<p>We see it more often. The farmland in Hale County measures 76.8 acres on the map and 80.00 in the deed. On <a href="/examples#crescent">Crescent Lake in Florida</a> it is the other way round: 15.8 mapped, 14.60 on the tax roll, with a shoreline that moves.</p>
<h2>The sentence to <i>put under it</i></h2>
<p>Copy this under any picture with a line on it, and change the name of the source:</p>
<p class="cov">Outline from the Blanco County appraisal district map. Approximate, for illustration only. This is not a survey. A licensed surveyor can mark the exact boundary.</p>
<p>Put it in the listing text as well, because pictures get copied without their caption. And avoid words that promise more than a map can: "exact boundary", "surveyed" (unless it was) or a distance to the inch.</p>
<h2>When you should <i>not rely</i> on a drawn line</h2>
<ul>
<li>A fence, driveway, well or shed is close to the edge</li>
<li>You sell part of a parcel, so the new line does not exist yet</li>
<li>The edge is a river or a lake</li>
<li>A neighbor sees it differently</li>
</ul>
<p>In those cases a surveyor comes first and the video second.</p>
<h2>Measured maps can need <i>a license</i></h2>
<p>Some states limit who may sell maps with measurements. In 2024 a federal appeals court sided with North Carolina's surveying board against a drone company that wanted to offer aerial maps and 3D models with measurable data without a surveyor's license (${a('ca4', 'the ruling')}, ${a('ij', 'the company\'s side')}). If you hire someone for a map that people will measure from, ask whether they need a license in that state. For a boundary that has to hold up, hire a surveyor.</p>
<h2>In <i>Europe</i></h2>
<p>The same difference exists there. The ${a('kadMap', 'Dutch Kadaster')} says the lines on its map are for reference and that no sizes can be taken from them. The ${a('grb', 'Flemish parcel map')} does not replace a surveyor's plan either. In France the cadastral map ${a('fr', 'has a tax value')} and does not fix the limits of a property. See <a href="/land-video/europe">land video in Europe</a>.</p>`,
    faq: [
      ['Can I use Google Earth to show property lines?', 'You can draw a shape by hand there, but then it is your own drawing. If you do, trace it from the county map, say so, and check Google\'s rules for using the picture in a listing.'],
      ['Where do I find my parcel outline?', 'Search for the name of your county plus "GIS" or "parcel viewer", then search by address or parcel number. The assessor or appraisal district can tell you if there is none online.'],
      ['Will you move the line if I say it is wrong?', 'No. We draw the official outline as published and name its source. If you have a signed survey, tell us in the order notes and we will say what is possible before you pay.'],
    ],
    src: ['buren', 'snoho', 'ca4', 'ij', 'kadMap', 'grb', 'fr'],
  },
];

export const EUROPE = [
  {
    slug: 'europe', nav: 'Land video in Europe', name: 'Europe', query: 'land video Europe',
    title: 'Land video in Europe: what we can make — PlotFlight',
    desc: 'A 3D flyover video of land in Flanders or the Netherlands, in English or Dutch, from the official maps. Other European countries are checked per parcel first.',
    eyebrow: 'Europe · land parcel video', h1: 'Land in Europe, <i>from above</i>.',
    lede: 'Selling land in Europe to someone who lives in another country? A flyover shows where the parcel is, how it lies and where its lines run, with a fact sheet from that country\'s own registers.',
    art: 'zwalm', blocks: ['beemster', 'tieltwinge'], final: 'zwalm', areas: [['AdministrativeArea', 'Flanders'], ['Country', 'Netherlands']],
    body: () => `<h2>What we make <i>today</i></h2>
<p>Two regions, because there we have worked with the official data ourselves and know what is in it:</p>
<ul>
<li><strong><a href="/land-video/belgium">Flanders</a></strong>, the Dutch-speaking north of Belgium</li>
<li><strong><a href="/land-video/netherlands">The Netherlands</a></strong>, the whole country</li>
</ul>
<p>The film and the sheet come in English or in Dutch. That matters when the seller is local and the buyer is not: the zoning term stays in the official language, with the English next to it. Dutch-speaking sellers can order on <a href="/nl" hreflang="nl" lang="nl">onze Nederlandse pagina's</a>.</p>
<h2>Other countries: <i>checked first</i></h2>
<p>For any other European country we look at your parcel before we say yes. We have not made a film there yet, so we will not pretend it is routine. We check four things: is there an open parcel map, is there an open aerial photo that is sharp enough, is there elevation data, and may we use all three for a commercial film. If one is missing, we tell you and you pay nothing.</p>
<p>We have looked at France, Spain, Denmark and Austria so far, because each has an open cadastre. A large rural parcel has a better chance than a small town lot, since a coarser photo is enough for it.</p>
<h2>What <i>differs</i> from country to country</h2>
<p>A buyer from abroad often expects the rules of home. These are the differences that cause the most confusion:</p>
${table(['', 'Flanders', 'Netherlands', 'Elsewhere'], [
    ['Parcel map', `Cadastral plan in the GRB. It ${a('grb', 'does not replace a surveyor\'s plan')}`, `Kadaster map. Its lines are ${a('kadMap', 'for reference')}; a registered area comes with it`, `France: the map has ${a('fr', 'a tax value')} and does not fix limits. England and Wales: title plans show ${a('uk', 'general boundaries')}. Spain: the ${a('es', 'Catastro')} publishes open map services`],
    ['Aerial photo', `Every winter, ${a('ortho', '15 cm per pixel')}`, `Every year, ${a('pdok', '8 cm, in parts 5 cm')}`, 'Varies a lot in age and sharpness; the first thing we check'],
    ['Heights', 'Lidar, in meters TAW', 'Lidar, in meters NAP. Below zero is normal', 'Another zero level per country, so figures do not compare one to one'],
    ['Flood', `Open maps, plus an official score a seller ${a('flood', 'must state in adverts')}`, 'Registers of dikes and flood areas, and separate maps of possible water depth', 'Each country has its own maps and its own words for the classes'],
    ['Zoning', 'Regional plan (gewestplan) and newer local plans', `Zoning plan, now ${a('iplo', 'part of the omgevingsplan')}`, 'Mostly per municipality'],
    ['Size', 'Hectares and m²', 'Hectares and m²', 'Hectares and m². One hectare is about 2.47 acres'],
  ])}
<h2>What a film <i>cannot</i> tell a foreign buyer</h2>
<p>Whether a farmer rents the land, whether someone has a right to buy it first, what may be built, and what taxes follow. Those are questions for a local notary and the municipality. In Belgium and the Netherlands the transfer goes through a notary. We put on the sheet what the public registers say and name what is not in them.</p>
<h2>Why not simply <i>send a drone</i>?</h2>
<p>If a pilot is close, do consider it: a drone shows the land as it is now. European rules ask the pilot to ${a('easa', 'keep the drone in sight and below 120 meters')}, and each country has zones where flying needs permission or is not allowed. A film from map data has no such limit, but its photo is from the last official flight. Our <a href="/guides/drone-photography-for-land">comparison</a> says when to pick which.</p>
<h2>How it <i>works</i></h2>
<ol>
<li>Send the address or the cadastral number, the municipality and the country.</li>
<li>We check the data, usually within a few hours, and tell you yes or no.</li>
<li>After a yes you pay ${money(LAND.price)} through a Stripe link. Prices are in US dollars; in the euro area you pay the same number in euros.</li>
<li>Within 24 hours of payment you get the film in two formats and the fact sheet.</li>
</ol>
<p>Want to look before you decide? Ask for a <a href="/free-preview">free still of your own parcel</a>.</p>`,
    faq: [
      ['Can you make a video of land in France, Spain or Portugal?', 'Perhaps. We have not made one there yet. Send the parcel and we check the public data first. You pay only if we can make it.'],
      ['Which language is the video in?', 'English or Dutch. Tell us in the notes which one you need.'],
      ['Do you need the owner\'s permission to use the maps?', 'The maps we use are published for public use, and we name each source. We do ask that you have the right to market the land. Names of owners never appear in our films.'],
    ],
    src: ['grb', 'ortho', 'flood', 'kadMap', 'pdok', 'iplo', 'fr', 'uk', 'es', 'easa'],
  },
  {
    slug: 'netherlands', nav: 'Netherlands', name: 'the Netherlands', query: 'land video Netherlands',
    title: 'Netherlands land video: 3D flyover, no drone — PlotFlight',
    desc: 'A 3D flyover video of farmland or a building plot in the Netherlands from Kadaster, AHN and PDOK data. With a real 4.25-hectare example in the Beemster.',
    eyebrow: 'Netherlands · land parcel video', h1: 'Dutch land, <i>dikes and all</i>.',
    lede: 'A polder field looks like any other field from the road. From above you see the ditches, the straight lines, the road and how far it lies below the sea. We make that film in English or Dutch.',
    art: 'beemster', blocks: ['beemster'], final: 'zwalm', areas: [['Country', 'Netherlands']],
    body: () => `<h2>Our <i>Dutch example</i></h2>
<p>We filmed 4.25 hectares of arable land in the Beemster, north of Amsterdam. It is level, 4.0 meters below sea level, with a ditch along about 830 meters of its boundary and about 235 meters along a public road. The whole lot lies inside a UNESCO World Heritage site, which a buyer will want to know before planning anything there. It is our own example, not land for sale. The <a href="/sample-sheet-beemster.pdf">fact sheet</a> is public too.</p>
<h2>The public data we use in <i>the Netherlands</i></h2>
${table(['Fact', 'Dutch source'], [
    ['Outline and registered area', 'Kadaster, cadastral map (BRK), via PDOK'],
    ['Aerial photo', `Beeldmateriaal Nederland, via PDOK. The ${a('pdok', '2026 photos')} are 8 cm per pixel for most of the country and 5 cm in parts`],
    ['Height', 'AHN, measured by laser from the air, in meters NAP (the Dutch zero level)'],
    ['Zoning', 'Bestemmingsplan, on the national plan service of the Kadaster'],
    ['Water', 'Ditches, the water board and the protection zones around dikes'],
    ['Nature and heritage', 'Natura 2000 areas; the national heritage agency'],
    ['Farm use and soil', 'Registered crop per field (RVO); national soil map'],
    ['Roads', 'National road register (NWB)'],
  ])}
<h2>Three things foreign buyers <i>ask about</i></h2>
<h3>"It is below sea level. Is that bad?"</h3>
<p>Not by itself. Large parts of the country are, and water boards keep the level. The sheet gives the height, the nearest dike in the register and whether the lot is in a European flood-risk area. It does not give a flood rating, because that would be our opinion. Maps of possible water depth are published separately, and the sheet says where.</p>
<h3>"What may I build?"</h3>
<p>Since 1 January 2024 the old zoning plans are ${a('iplo', 'part of the municipality\'s omgevingsplan')}. Until the municipality has rewritten them, both have to be read together. We show the zoning as published on the national service. The municipality and the Omgevingsloket have the last word, so ask there before you count on a house.</p>
<h3>"Is the land free of a tenant?"</h3>
<p>Farmland can be leased. Under a regular farm lease the owner who wants to sell has to ${a('rvo', 'offer the land to the tenant first')}, with exceptions. Leases are not in open data, so our film cannot show one. Put it in your advert, or tell us and we mention it in the notes of the sheet.</p>
<h2>About <i>the boundary</i></h2>
<p>The Kadaster is clear on this: ${a('kadMap', 'the lines on the cadastral map are for reference')}, and you cannot take sizes from them. If a ditch or a fence is in dispute, a Kadaster surveyor can ${a('kadRec', 'make the registered boundary visible on the ground')}. Selling a part of a field? Then the parcel has to be ${a('kadSplit', 'split at the Kadaster')}, and seller and buyer point out the new line together. In the film the line is the map's line, and the sheet says so.</p>
<h2>Which land <i>suits this</i></h2>
<ul>
<li><strong>Farmland and pasture:</strong> the shape, the ditches and the access are easy to see</li>
<li><strong>Building plots (bouwkavels):</strong> the size, the street side and the neighbors. We do not draw a house that is not there</li>
<li><strong>Woodland and leisure land:</strong> trees are a flat part of the photo, but the ground under them is measured</li>
<li><strong>Homes:</strong> possible for ${money(HOME.price)}, from above only, in the street and its surroundings</li>
</ul>
<h2>What to <i>send us</i></h2>
<p>The address or the cadastral number is enough to start. If you sell two fields as one, list both numbers. We check the data within a few hours. After a yes you pay by a Stripe link, in euros in the euro area and in US dollars elsewhere, and the film and the sheet follow within 24 hours of payment.</p>
<p>Selling in Dutch? See the pages in Dutch about <a href="/nl/landbouwgrond-video" hreflang="nl">farmland</a> and <a href="/nl/bouwgrond-video" hreflang="nl">building plots</a>.</p>`,
    faq: [
      ['Which number do I send you?', 'The address, or the cadastral number: the cadastral municipality, the section letter and the parcel number. The Kadaster shows it for any address.'],
      ['Can the film be in English for a Dutch parcel?', 'Yes. Our Beemster example exists in both languages. On the English sheet the Dutch zoning term stands next to the translation.'],
      ['Do you show who owns the land?', 'No. Ownership, mortgages and easements are in a paid extract from the Kadaster, and we never put a name in a film.'],
    ],
    src: ['pdok', 'kadMap', 'kadRec', 'kadSplit', 'iplo', 'rvo'],
  },
  {
    slug: 'belgium', nav: 'Belgium (Flanders)', name: 'Flanders', query: 'land video Belgium',
    title: 'Belgium land video: plots in Flanders — PlotFlight',
    desc: 'A 3D flyover video of land in Flanders from the official parcel map, height model and flood maps, in English or Dutch. Wallonia and Brussels are checked first.',
    eyebrow: 'Belgium · land parcel video', h1: 'Land in Flanders, <i>field by field</i>.',
    lede: 'Flanders publishes its parcel map, its heights, its zoning and its flood maps. We turn them into one short film and one page a buyer can check, in English or Dutch.',
    art: 'zwalm', blocks: ['zwalm', 'tieltwinge'], final: 'beemster', areas: [['AdministrativeArea', 'Flanders']],
    body: () => `<h2>Flanders today, <i>the rest checked first</i></h2>
<p>Belgium has no single place for land data. Each region keeps its own maps and has its own rules. We know the Flemish data and make films there now. In Wallonia and Brussels we have not made a parcel yet. You can send one, but we cannot promise it: we check the data first and you pay nothing if it does not work.</p>
<p>The rules differ as well. Take the soil certificate for a sale: in Flanders it is the ${a('ovam', 'bodemattest from OVAM')}, in Wallonia an ${a('wal', 'extract from the regional soil database')}, in Brussels a ${a('bru', 'soil attestation')}. An advert that is complete in Ghent is not automatically complete in Namur.</p>
<h2>Our <i>Flemish examples</i></h2>
<p>The first is 2.73 hectares of farmland in Zwalm, East Flanders, 7 meters from a brook. It has roads on two sides, about 315 meters in total. The film also shows what a seller might rather skip: 61% of the lot is on at least one of the open flood maps, and 23% is zoned as nature. The <a href="/sample-sheet-zwalm.pdf">sheet</a> gives the source of each.</p>
<p>The second is a home in the municipality of Tielt-Winge, on a lot of 1,186 m². We name only the municipality, because a home is somebody's address. Here the houses stand up in 3D: their heights come from the public laser survey. Both are our own examples, not property for sale.</p>
<h2>The public data we use in <i>Flanders</i></h2>
${table(['Fact', 'Flemish source'], [
    ['Outline and size', 'Cadastral plan in the GRB, Digitaal Vlaanderen'],
    ['Aerial photo', `Winter photos of Digitaal Vlaanderen, ${a('ortho', '15 cm per pixel')}, flown every year`],
    ['Height and slope', 'DHM Vlaanderen II, measured by laser, in meters TAW'],
    ['Zoning', 'Gewestplan and newer implementation plans (RUP), Departement Omgeving'],
    ['Flood maps', 'Open maps of the Flemish Environment Agency (VMM)'],
    ['Nature, heritage', 'Flemish nature and heritage layers'],
    ['Right of first refusal', 'The public layer of Flemish pre-emption rights'],
    ['Roads and brooks', 'GRB, Digitaal Vlaanderen'],
  ])}
<h2>What a Flemish seller <i>still has to arrange</i></h2>
<p>Our sheet is a good start, but it does not fulfil the seller's duty to inform. Three things have to come from elsewhere:</p>
<ul>
<li><strong>The P-score and G-score.</strong> These official flood scores, for the parcel and for a building, ${a('flood', 'must be in the advert')}. They are not in open data. The free flood report on waterinfo.vlaanderen.be gives them.</li>
<li><strong>The planning extract.</strong> Zoning, permits, subdivision rules and pre-emption rights, from the municipality. ${a('gent', 'The city of Ghent')} explains that these belong in adverts too, also for private sellers.</li>
<li><strong>The soil certificate.</strong> Every transfer of land needs one, built on or not. Request it before you sign anything.</li>
</ul>
<p>A notary handles the deed and can tell you what else applies to your parcel.</p>
<h2>About <i>the boundary</i></h2>
<p>The outline in the film is the one from the cadastral plan. Digitaal Vlaanderen notes that it ${a('grb', 'does not replace the plans of a land surveyor')}. The area in the deed can differ. If you sell part of a plot, or if the line runs close to a building, a sworn surveyor comes first.</p>
<h2>Selling to a buyer <i>from abroad</i></h2>
<p>Dutch, French, German and British buyers may never have heard of a gewestplan. In the English version we keep the official word and put the English next to it, so the buyer can still find it back at the municipality. If you need both languages, say so in the notes and we tell you what is possible.</p>
<p>Selling in Dutch? See our pages in Dutch about <a href="/nl/bouwgrond-video" hreflang="nl">building land</a> and <a href="/nl/landbouwgrond-video" hreflang="nl">farmland</a>.</p>`,
    faq: [
      ['Can you film a plot in Wallonia or Brussels?', 'We have not made one there yet, so we check first. Send the cadastral number and the municipality. If the data is not good enough, we tell you and you pay nothing.'],
      ['Which number do I send?', 'The address or the cadastral parcel number (capakey). You find it on Geopunt and on the cadastral extract.'],
      ['Does the film show the flood score?', 'No. It can show the open flood maps as background. The official P-score and G-score are in the free flood report, and you have to add them to the advert yourself.'],
    ],
    src: ['grb', 'ortho', 'flood', 'ovam', 'gent', 'wal', 'bru'],
  },
];

/** The nearest guides and pages, for the foot of an article. */
const NEXT = {
  'how-to-sell-land-by-owner': ['how-to-market-vacant-land', 'show-property-lines-on-land-video'],
  'how-to-market-vacant-land': ['drone-photography-for-land', 'show-property-lines-on-land-video'],
  'drone-photography-for-land': ['show-property-lines-on-land-video', 'how-to-sell-land-by-owner'],
  'show-property-lines-on-land-video': ['how-to-sell-land-by-owner', 'drone-photography-for-land'],
};
export const guideLinks = () => GUIDES.map((g) => `<a href="/guides/${g.slug}">${g.nav}</a>`).join(' · ');

export const breadcrumbLd = (base, items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([path, name], i) => ({ '@type': 'ListItem', position: i + 1, name, item: base + path })) });
export const articleLd = ({ base, path, headline, desc, image, org, lang = 'en' }) => ({ '@context': 'https://schema.org', '@type': 'Article', headline, description: desc, image: base + image, datePublished: DATE, dateModified: DATE, inLanguage: lang, author: org, publisher: org, mainEntityOfPage: base + path });

export function buildGuides({ page, phead, finalCta, exampleBlock, kinds, faqLd, serviceLd, SITE, ORG, IMAGES, EX, secs }) {
  const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\.$/, '');
  const fill = (faq) => faq.map(([q, x]) => [q, x.replace('${SECS}', secs)]);
  const questions = (faq) => `<h2>Questions</h2>${faq.map(([q, x]) => `<h3>${q}</h3><p>${x}</p>`).join('')}`;
  const aside = (title, top, bottom) => `<aside class="aside">
      <h3>${title}</h3>
      <ul>
        ${top}
        <li><b>${LAND.name}</b> · ${money(LAND.price)}, with a one-page fact sheet</li>
        <li><b>Within 24 hours</b> · by email, after our check and your payment</li>
        <li><b>Not right?</b> · we redo it, or you get your money back</li>
      </ul>
      <div class="btns"><a class="btn" href="/free-preview">Get one free still</a><a class="btn ghost" href="/order?package=land">Order a land video</a></div>
      ${bottom}
    </aside>`;

  for (const g of GUIDES) {
    const path = `/guides/${g.slug}`, faq = fill(g.faq), next = NEXT[g.slug].map((s) => GUIDES.find((x) => x.slug === s));
    page(path, {
      title: g.title, desc: g.desc, priority: 0.7, date: DATE, image: IMAGES[g.art].og,
      ld: [articleLd({ base: SITE.base, path, headline: plain(g.h1), desc: g.desc, image: IMAGES[g.art].og, org: ORG }), breadcrumbLd(SITE.base, [['/', 'Home'], ['/guides', 'Guides'], [path, g.nav]]), faqLd(faq)],
    }, `${phead({ crumbs: [['/guides', 'Guides'], [null, g.nav]], eyebrow: g.eyebrow, h1: g.h1, lede: g.lede, art: g.art })}
<section style="padding-top:30px">
  <div class="wrap two">
    <div class="prose">${g.body()}
${questions(faq)}
${sources(...g.src)}</div>
    ${aside('What we make', '<li><b>A 3D flyover</b> · your parcel from above, with its official outline</li>', `<p>Read next: ${next.map((n) => `<a href="/guides/${n.slug}">${n.nav}</a>`).join(' · ')}</p>
      <p>Land in Europe? <a href="/land-video/europe">What we can make there</a></p>`)}
  </div>
</section>
${exampleBlock(EX[g.film], 'film')}
${finalCta(g.final)}`);
  }

  page('/guides', {
    title: 'Guides for people who sell land — PlotFlight',
    desc: 'Plain guides on selling land: by owner, marketing a vacant lot, drone photos and what they cost, and how to show property lines honestly.',
    priority: 0.6, date: DATE, image: IMAGES.hale.og,
    ld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Guides for people who sell land', url: `${SITE.base}/guides`, inLanguage: 'en', publisher: ORG, hasPart: GUIDES.map((g) => ({ '@type': 'Article', headline: plain(g.h1), url: `${SITE.base}/guides/${g.slug}` })) }, breadcrumbLd(SITE.base, [['/', 'Home'], ['/guides', 'Guides']])],
  }, `${phead({ crumbs: [[null, 'Guides']], eyebrow: 'Guides', h1: 'Selling land, <i>in plain words</i>.', lede: 'What we learned from working with parcel maps, flood maps and height data every day, written for people who sell land once and for people who do it for a living.', art: 'hale' })}
<section style="padding-top:30px">
  <div class="wrap">
    <div class="cards">
      ${GUIDES.map((g) => `<a class="card" href="/guides/${g.slug}"><h3>${plain(g.h1)}</h3><p>${g.card}</p><span class="more">Read the guide →</span></a>`).join('\n      ')}
    </div>
  </div>
</section>
<section class="alt">
  <div class="wrap two">
    <div class="prose">
      <h2>Where to <i>start</i></h2>
      <p><strong>You own one parcel and want to sell it yourself.</strong> Begin with <a href="/guides/how-to-sell-land-by-owner">selling by owner</a>. It runs from the papers in your drawer to the closing, and it tells you which questions a buyer will ask so you can look them up first.</p>
      <p><strong>You have a listing that gets views but no calls.</strong> Read <a href="/guides/how-to-market-vacant-land">how to market vacant land</a>. The first picture, the title and a fixed list of facts are the usual places to look.</p>
      <p><strong>You are about to book a drone.</strong> <a href="/guides/drone-photography-for-land">Drone photography for land</a> has the prices we found, the rules a pilot follows and the cases where a drone beats what we make.</p>
      <p><strong>You want to draw the boundary on a picture.</strong> Do it, but read <a href="/guides/show-property-lines-on-land-video">how to show property lines</a> first. A county map and a survey are two different things.</p>
      <h2>Land <i>outside the US</i></h2>
      <p>Much of the advice holds in Europe, but the papers and the registers are different. See <a href="/land-video/europe">land video in Europe</a>, <a href="/land-video/netherlands">the Netherlands</a> and <a href="/land-video/belgium">Belgium</a>. In Dutch there is a guide on <a href="/nl/gids/bouwgrond-verkopen" hreflang="nl">selling building land</a> and one on <a href="/nl/gids/landbouwgrond-verkopen" hreflang="nl">selling farmland</a>.</p>
      <h2>How we <i>write these</i></h2>
      <p>A number or a rule from outside comes with a link to where we read it. If we could not check something, it is not here. We sell land videos, so we say so where it matters, and we name the cases where you need someone else: a surveyor, a notary, an attorney or a drone pilot. ${NOTE}</p>
    </div>
    ${aside('Want to see your land?', '<li><b>Free still</b> · your own parcel from above, watermarked, no payment</li>', '<p><a href="/examples">Watch the examples</a></p>')}
  </div>
</section>
${finalCta('gillespie')}`);

  for (const e of EUROPE) {
    const path = `/land-video/${e.slug}`, faq = fill(e.faq), top = e.slug === 'europe';
    const crumbs = top ? [[null, 'Europe']] : [['/land-video/europe', 'Europe'], [null, e.nav]];
    const service = { ...serviceLd(top ? 'Land parcel flyover video in Europe' : `Land parcel flyover video in ${e.name}`, e.desc, path), areaServed: e.areas.map(([type, name]) => ({ '@type': type, name })) };
    const others = [...EUROPE.filter((x) => x !== e).map((x) => `<a href="/land-video/${x.slug}">${x.nav}</a>`)].join(' · ');
    page(path, {
      title: e.title, desc: e.desc, priority: 0.8, date: DATE, image: IMAGES[e.art].og,
      ld: [service, breadcrumbLd(SITE.base, [['/', 'Home'], ...(top ? [] : [['/land-video/europe', 'Europe']]), [path, top ? 'Europe' : e.nav]]), faqLd(faq)],
    }, `${phead({ crumbs, eyebrow: e.eyebrow, h1: e.h1, lede: e.lede, art: e.art })}
<section style="padding-top:30px">
  <div class="wrap two">
    <div class="prose">${e.body()}
${questions(faq)}
${sources(...e.src)}</div>
    ${aside(top ? 'Land video in Europe' : `Land video, ${e.slug === 'belgium' ? 'Flanders' : 'Netherlands'}`, `<li><b>Language</b> · English or Dutch, film and sheet</li>
        <li><b>${KIT.name}</b> · +${money(KIT.price)}: ${KIT.detail}</li>
        <li><b>Agencies</b> · ${PLAN.name} ${money(PLAN.price)}/${PLAN.per} for ${PLAN.count}; ${P.bundles.map((b) => `${b.count} for ${money(b.price)}`).join(', ')}</li>`, `<p>${others}</p>
      <p>Guides: ${guideLinks()}</p>`)}
  </div>
</section>
${e.blocks[0] === e.art ? kinds({ after: e.art, skip: e.art, eyebrow: 'Other kinds of property', text: 'Land and homes elsewhere, filmed the same way from public data.' }) : ''}
${e.blocks.map((s, i) => exampleBlock(EX[s], i ? `example-${s}` : 'example')).join('\n')}
${finalCta(e.final, top ? 'Your land in Europe,<br><i>from above</i>.' : `Your land in ${e.name},<br><i>from above</i>.`, 'Send the address or the cadastral number. We check it within a few hours, and you only pay once we confirm we can make it. In the euro area you pay the same number in euros.')}`);
  }
}
