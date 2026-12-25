// Generates the static PlotFlight site into ../site (clean URLs: /pricing -> site/pricing/index.html).
// Run: node build/build.mjs   (no dependencies). Prices etc. live in config.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, VIDEO, EXAMPLES, PRICING, COVERAGE, money, perVideo, byId } from './config.mjs';
import { STATES, LANDINGS } from './content.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'site');
const pages = []; // for the sitemap
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const P = PRICING;
const fromPrice = money(Math.min(...P.private.map((p) => p.price)));
const LAND = byId('land');
const HOME = byId('home');
const KIT = P.kit;
const PLAN = P.plan;
const PREV = P.preview;
const minPer = perVideo(P.bundles[P.bundles.length - 1]);
const previewHref = `/order?package=${PREV.id}`;
const previewBtn = `<a class="btn ghost" href="${previewHref}">Get one free still of your parcel</a>`;
const plainLine = 'Plain map flyovers exist elsewhere, but they come without the sourced fact sheet a buyer asks for.';

const NAV = [
  ['/how-it-works', 'How it works'],
  ['/examples', 'Examples'],
  ['/pricing', 'Pricing'],
  ['/faq', 'FAQ'],
];

const ORG = { '@type': 'Organization', name: SITE.name, url: SITE.base + '/', email: SITE.email };

function head({ title, desc, path, ld = [], image = '/img/og.jpg', noindex = false }) {
  const url = SITE.base + (path === '/' ? '/' : path);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE.base}${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0d0f0c">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Archivo:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/site.css">
${ld.map(jsonld).join('\n')}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>`;
}

function header(path) {
  const links = NAV.map(([h, t]) => `<a class="nl" href="${h}"${path === h ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  const drop = [['/', 'Home'], ...NAV, ['/order', 'Order']].map(([h, t]) => `<a href="${h}">${t}</a>`).join('');
  return `<header class="site-head"><div class="wrap">
  <a class="logo" href="/" aria-label="${SITE.name} home"><i></i><span>${SITE.name}</span></a>
  <nav aria-label="Main">${links}<a class="order" href="/order"${path === '/order' ? ' aria-current="page"' : ''}>Order</a>
  <details class="menu"><summary>Menu</summary><div class="drop">${drop}</div></details></nav>
</div></header>`;
}

function footer() {
  const st = STATES.map((s) => `<li><a href="/land-video/${s.slug}">${s.name}</a></li>`).join('');
  const ld = LANDINGS.map((l) => `<li><a href="/${l.slug}">${l.nav}</a></li>`).join('');
  return `<footer><div class="wrap">
  <div class="fgrid">
    <div><a class="logo" href="/"><i></i><span>${SITE.name}</span></a>
      <p style="margin-top:14px;max-width:320px">Drone-free 3D flyover videos of land and homes, made from official public map data. Delivered by email within 24 hours.</p>
      <p style="margin-top:14px"><a href="mailto:${SITE.email}">${SITE.email}</a></p></div>
    <div><h4>Product</h4><ul><li><a href="/how-it-works">How it works</a></li><li><a href="/examples">Examples</a></li><li><a href="/pricing">Pricing</a></li><li><a href="/order">Order</a></li><li><a href="/faq">FAQ</a></li></ul></div>
    <div><h4>Uses</h4><ul>${ld}</ul></div>
    <div><h4>US land</h4><ul>${st}</ul></div>
  </div>
  <div class="legal"><span>© 2026 ${SITE.name} · operated by ${SITE.operator}, ${SITE.city}</span><span><a href="/terms">Terms</a> · <a href="/privacy">Privacy</a></span></div>
</div></footer>`;
}

function page(path, meta, body, { scripts = '' } = {}) {
  const html = `${head({ ...meta, path })}
${header(path)}
<main id="main">
${body}
</main>
${footer()}
${scripts}
</body>
</html>
`;
  const file = path === '/' ? join(ROOT, 'index.html') : path.endsWith('.html') ? join(ROOT, path) : join(ROOT, path, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  if (!meta.noindex) pages.push({ path, priority: meta.priority ?? 0.7 });
}

const phead = ({ crumbs = [], eyebrow, h1, lede, img = '/img/16x9_t35s.jpg' }) => `<div class="phead">
  <img class="bg" src="${img}" alt="" width="1280" height="720">
  <div class="wrap">
    ${crumbs.length ? `<div class="crumbs"><a href="/">Home</a>${crumbs.map(([h, t]) => ` / ${h ? `<a href="${h}">${t}</a>` : t}`).join('')}</div>` : ''}
    ${eyebrow ? `<div class="eyebrow" style="margin-top:14px">${eyebrow}</div>` : ''}
    <h1>${h1}</h1>
    ${lede ? `<p class="lede">${lede}</p>` : ''}
  </div>
</div>`;

const finalCta = (h = 'Your parcel,<br><i>from above</i>.', p = 'Send the address or parcel number. We check it within a few hours, and you only pay once we confirm we can make it.') => `<div class="final">
  <img src="/img/16x9_t35s.jpg" alt="" loading="lazy" width="1280" height="720">
  <div class="wrap"><h2>${h}</h2><p>${p}</p><div class="btns"><a class="btn" href="/order?package=land">Order a land video · ${money(LAND.price)}</a>${previewBtn}</div></div>
</div>`;

// ---------- shared blocks ----------
const versus = (title = 'Days or weeks.<br><i>Or one day.</i>') => `<section class="tight" id="speed">
  <div class="wrap">
    <div class="head2"><div><div class="eyebrow">Why it is fast</div><h2 class="mt">${title}</h2></div>
      <p>A drone shoot usually takes days or weeks to schedule: the weather has to cooperate, a pilot has to travel out, and some places need airspace permission. We need none of that, because the flyover is built from official map data.</p></div>
    <div class="vs">
      <div><div class="eyebrow">Drone shoot</div><h3 class="mt">Book a pilot</h3><div class="big">Days–weeks</div><p style="color:var(--sand-2)">usually, before you have footage</p>
        <ul><li><b>Weather</b> · wind and rain move the date</li><li><b>Travel</b> · a pilot has to drive out to the land</li><li><b>Permits</b> · some airspace needs permission first</li><li><b>Strength</b> · real, current footage with 3D trees and buildings</li></ul></div>
      <div class="us"><div class="eyebrow">${SITE.name}</div><h3 class="mt">Send an address</h3><div class="big">Within 24 hours</div><p style="color:var(--sand-2)">by email, once we confirm your parcel</p>
        <ul><li><b>No weather</b> · nothing has to fly</li><li><b>No site visit</b> · we work from the public record</li><li><b>Official boundary</b> · drawn on screen, with the source named</li><li><b>Honest limit</b> · the aerial photo is the latest public one, and trees are part of the photo</li></ul></div>
    </div>
    <p class="note" style="margin-top:16px;color:var(--sand-2);font-size:13px">Drone timings vary by area and season; "usually" is the honest word. Many sellers use both: a drone for the house, a flyover for the land and the location.</p>
  </div>
</section>`;

const exampleFacts = `<div class="facts">
  <div class="fact"><div class="k">Size</div><div class="v">15.0 acres</div><div class="s">GIS outline; 16.71 acres deeded · Blanco CAD via TxGIO StratMap</div></div>
  <div class="fact"><div class="k">Gentle ground</div><div class="v">≈ 2.5 acres</div><div class="s">Under 15% slope, along the road · USGS 3DEP 1 m lidar</div></div>
  <div class="fact"><div class="k">Road frontage</div><div class="v">≈ 830 ft</div><div class="s">On Brushy Ridge Trail · USGS The National Map</div></div>
  <div class="fact"><div class="k">Flood zone</div><div class="v">No FEMA map here</div><div class="s">Not mapped is not the same as no risk · FEMA NFHL, queried 24 Dec 2026</div></div>
  <div class="fact"><div class="k">Septic</div><div class="v">Very limited</div><div class="s">Limestone at 11–15 in; engineered system likely · USDA NRCS soil survey</div></div>
  <div class="fact"><div class="k">Market value 2026</div><div class="v">$465,650</div><div class="s">Est. tax ≈ $6,300/yr before exemptions · Blanco CAD, Texas Comptroller</div></div>
</div>`;

const sampleSheet = `<section id="sample-sheet">
  <div class="wrap split">
    <div class="intro"><div class="eyebrow">Sample fact sheet · real parcel</div><h2 class="mt">The page a buyer<br>actually <i>asks for</i>.</h2><p>This is the sheet that came with the example video: 16 facts on one page, each with its public source, and plain notes where the data stops (no FEMA map, GIS outline is not a survey). You get one like it with every order.</p><div class="btns" style="margin-top:22px"><a class="btn" href="/sample-fact-sheet.pdf">Open the sample sheet (PDF)</a></div></div>
    <a href="/sample-fact-sheet.pdf" aria-label="Open the sample fact sheet as a PDF" style="display:block;background:#fff;padding:10px;border-radius:6px;box-shadow:0 18px 50px rgba(0,0,0,.45);max-width:460px;justify-self:end"><img src="/img/sample-sheet.jpg" alt="Sample one-page fact sheet for a 15-acre parcel in Blanco County, Texas, with a slope map and the source of every fact" loading="lazy" width="935" height="1210" style="display:block;width:100%;height:auto"></a>
  </div>
</section>`;

const priceCols = (withLinks = true) => `<div class="cols">
  <div class="pc dense"><img src="/img/16x9_t1s.jpg" alt="">
    <h3>Private sellers</h3><div class="who">Selling your own land or home · one property, one price</div>
    ${P.private.map((p) => `<div class="pr"><span>${p.name}<small>${p.detail}</small></span><span class="p"><b>${money(p.price)}</b>${withLinks ? `<a class="go" href="/order?package=${p.id}">Order</a>` : ''}</span></div>`).join('')}
    <div class="pr addon"><span>+ ${KIT.name}<small>${KIT.detail} · add it to a single order</small></span><span class="p"><b>+${money(KIT.price)}</b></span></div>
  </div>
  <div class="pc dense"><img src="/img/16x9_t1s.jpg" alt="" style="object-position:right center">
    <h3>Agencies &amp; investors</h3><div class="who">Estate agencies, land brokers, investors · your logo on every video</div>
    <div class="pr plan"><span><em class="tagline">Recurring</em>${PLAN.name}: ${PLAN.count} videos a ${PLAN.per}<small>${PLAN.detail}</small></span><span class="p"><b>${money(PLAN.price)}<small>/${PLAN.per === 'month' ? 'mo' : PLAN.per}</small></b>${withLinks ? `<a class="go" href="/order?package=${PLAN.id}">Start</a>` : ''}</span></div>
    ${P.bundles.map((b) => `<div class="pr"><span>${b.name}<small>${perVideo(b)} per property · homes or land</small></span><span class="p"><b>${money(b.price)}</b>${withLinks ? `<a class="go" href="/order?package=${b.id}">Order</a>` : ''}</span></div>`).join('')}
    <div class="pr custom"><span>${P.custom.name}<small>${P.custom.detail}</small></span><span class="p"><b>Ask us</b>${withLinks ? `<a class="go" href="/order?package=${P.custom.id}">Ask</a>` : ''}</span></div>
  </div>
</div>
<div class="notes3"><div><b>Within 24 hours</b>A drone shoot usually takes days or weeks to schedule. Your video and sheet arrive by email within 24 hours of confirmation.</div><div><b>Launch price</b>${P.launch} Prices in ${P.currency}. ${COVERAGE.texas}</div><div><b>Money back</b>Video not right? We redo it, or you get your money back. Not sure yet? <a href="${previewHref}" style="color:var(--gold)">Get one free still of your parcel</a>.</div></div>`;

const sourcesTrust = `<section class="trust">
  <div class="wrap">
    <div class="eyebrow">Why trust it</div><h2 class="mt">Built on the <i>public record</i>.</h2>
    <div class="grid">
      <ul>
        <li><span>Boundaries</span>County parcel layers in the US; national cadastres in Europe (Geopunt, Kadaster, cadastre.gouv.fr, Catastro, Matriklen, BEV)</li>
        <li><span>Terrain</span>USGS 3DEP lidar; national elevation models</li>
        <li><span>Imagery</span>State orthophotos and USDA NAIP; national orthophotos</li>
        <li><span>Hazards</span>FEMA flood maps; national flood and hazard maps</li>
        <li><span>Soil</span>USDA NRCS Web Soil Survey; national soil data</li>
      </ul>
      <div class="promise"><p>We are new, so we show our work instead of testimonials.</p><small>The film on this site is our own example on a real parcel. It is not a drone video and not a survey: the boundary is the official GIS outline, and every fact on the sheet names its source. If something is not public, the sheet says so. If your video is not right, you get your money back.</small></div>
    </div>
  </div>
</section>`;

// ---------- FAQ ----------
const FAQ = [
  ['How fast do I get the video?', `Within 24 hours of confirming your order, by email, often sooner. A drone shoot usually takes days or weeks to schedule because of weather, pilot travel and permits. We need none of that: the flyover is built from official map data.`],
  ['Is it filmed with a drone?', `No. It is rendered in 3D from lidar or national elevation data and official aerial photos. Trees and houses are part of the photo, so it looks like a smooth Google Earth style flight rather than drone footage. We never sell it as drone footage.`],
  ['What exactly do I get?', `A video of about 46 seconds in two formats, widescreen 1920×1080 for listings and websites and vertical 1080×1920 for Reels, Shorts and TikTok, with licensed music, plus a one-page fact sheet (PDF) with the source of every fact. ${plainLine} Add the ${KIT.name} (+${money(KIT.price)}) for stills, a teaser and a square version.`],
  ['What is on the fact sheet?', `Everything we can find in that country's public registers: size, boundary, elevation and slope, road access and frontage, nearest towns, flood zone, soil (septic suitability in the US), zoning or land-use designation, heritage or protected areas, and value or tax data where it is public. The video shows about six key facts so it stays readable.`],
  ['What if a fact is not public?', `Then the sheet says it is missing. We never guess or invent a number. Each fact carries its source and date so a buyer can check it.`],
  ['How exact is the boundary?', `It is the official GIS outline from the county or the national cadastre. That is close, but it is not a legal survey. In our Texas example the GIS outline measures 15.0 acres while the deed says 16.71 acres; we show the official figure and say where it comes from.`],
  ['How old is the aerial photo?', `We use the newest public orthophoto for that place. Depending on the area it can be one to four years old; the imagery date is on the sheet. In our Texas example it is January 2021.`],
  ['Which countries do you cover?', `${COVERAGE.texas} ${COVERAGE.rest} In Europe we look at countries with an open cadastre, such as Belgium (Flanders), the Netherlands, France, Spain, Denmark and Austria.`],
  ['When do I pay?', `After we have checked that we can make your video. You send the order, we reply within a few hours, and you only pay once we confirm.`],
  ['What if the video is not right?', `Tell us what is wrong. We redo it, or you get your money back.`],
  ['Can I use the video in ads and listings?', `Yes: on listing sites, your own website, social media and in ads for that property. Agency videos carry your logo.`],
  ['Do you need access to the property?', `No. Nobody visits the land and nothing flies over it. We only need the address or the parcel number (APN, cadastral number) and the county or region.`],
  ['Does it work for a home, not just land?', `Yes, but be clear on what it is: your home in its street and surroundings from the aerial photo, with the route to town and the key facts. In the US roofs and trees are flat, because they are part of the photo. For the house itself (architecture, interior) a photographer or drone still adds something. Land is where the flyover shows the most.`],
  ['What is the ${KIT.name}?', `An add-on for single orders (${P.private.map((p) => p.name.toLowerCase()).join(' or ')}) for +${money(KIT.price)}: ${KIT.detail}. Handy for listing photos, ads and feeds that want a square video.`],
  ['How does the ${PLAN.name} work?', `${money(PLAN.price)} per ${PLAN.per} for ${PLAN.count} videos every ${PLAN.per}, each with its fact sheet and your logo, each delivered within 24 hours of sending the address. Cancel any time; the ${PLAN.per} you paid for stays yours.`],
  ['Can I see my own parcel before I pay?', `Yes: ask for a free preview still. You get one watermarked still of your parcel by email within 24 hours, free and with no payment. We make up to ${PREV.perDay} a day, so requests are handled in order. <a href="${previewHref}">Get one free still</a>.`],
  ['Is the fact sheet legal or survey advice?', `No. It collects public information with its sources. It does not replace a survey, a title search or the disclosure forms your state or country requires.`],
];
const faqHtml = (items) => items.map(([q, a]) => `<div class="qa"><h3>${q}</h3><p>${a}</p></div>`).join('\n');
const faqLd = (items) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

const serviceLd = (name, desc, url) => ({
  '@context': 'https://schema.org', '@type': 'Service', name, description: desc, url: SITE.base + url,
  serviceType: '3D aerial flyover video of land parcels and homes', provider: ORG,
  areaServed: ['United States', 'Belgium', 'Netherlands', 'France', 'Spain', 'Denmark', 'Austria'].map((n) => ({ '@type': 'Country', name: n })),
  offers: { '@type': 'AggregateOffer', priceCurrency: P.currency, lowPrice: Math.min(...P.private.map((p) => p.price)), highPrice: Math.max(...P.bundles.map((b) => b.price)) },
});

// ---------- HOME ----------
page('/', {
  title: `${SITE.name} — 3D flyover videos of land and homes, by email within 24 hours`,
  desc: `Drone-free 3D flyover videos of land parcels and homes, made from official map data, with a fact sheet that names every source. A drone shoot usually takes days or weeks to schedule; ${SITE.name} emails yours within 24 hours. From ${fromPrice}.`,
  priority: 1.0,
  ld: [serviceLd(`${SITE.name} parcel flyover video`, '3D flyover video of a land parcel or home from official public map data, with a one-page fact sheet that lists the source of every fact. Delivered by email within 24 hours.', '/'), { '@context': 'https://schema.org', ...ORG }],
}, `<div class="hero">
  <picture>
    <source media="(max-width:700px)" srcset="/img/9x16_t22s.jpg">
    <source media="(max-width:1100px)" srcset="/img/16x9_t10s-960.jpg">
    <img src="/img/16x9_t10s.jpg" alt="Aerial 3D view of a 15-acre parcel outlined in gold, Texas Hill Country" width="1600" height="900" fetchpriority="high">
  </picture>
  <div class="tag"><b>Example flyover</b>Blanco County, Texas<br>15.0 acres</div>
  <div class="copy"><div class="wrap">
    <h1>Your land from above.<br><i>In your inbox within&nbsp;24&nbsp;hours.</i></h1>
    <div class="side"><span class="fast">No drone · no site visit</span>A drone shoot usually takes days or weeks to schedule: weather, pilot travel, permits. We make a cinematic 3D flyover of your land from official map data and email it within 24 hours, with the fact sheet a buyer asks for: every fact with its source.
      <div class="btns"><a class="btn" href="/order?package=land">Order a land video · ${money(LAND.price)}</a>${previewBtn}</div>
      <p class="sub"><a href="/example">Watch the example</a> · ${COVERAGE.texas.replace(/:.*/, '')}; elsewhere on request</p></div>
  </div></div>
</div>

<div class="strip">
  <figure><img src="/img/16x9_t1s.jpg" alt="Opening shot over the region" loading="lazy" width="1280" height="720"><figcaption>00:01 · Region</figcaption></figure>
  <figure><img src="/img/16x9_t10s-960.jpg" alt="Approach to the parcel" loading="lazy" width="960" height="540"><figcaption>00:10 · Approach</figcaption></figure>
  <figure><img src="/img/16x9_t22s.jpg" alt="Orbit around the outlined parcel with fact cards" loading="lazy" width="1600" height="900"><figcaption>00:22 · Orbit</figcaption></figure>
  <figure><img src="/img/16x9_t35s.jpg" alt="Pull back over the hills" loading="lazy" width="1280" height="720"><figcaption>00:35 · Pull back</figcaption></figure>
</div>

${versus()}

<section class="alt" id="how">
  <div class="wrap">
    <div class="head2"><div><div class="eyebrow">How it works</div><h2 class="mt">An address in.<br>A <i>film</i> out.</h2></div><p>We turn the public record of a property into something a buyer can actually see: where it is, how the ground falls, which road reaches it. <a href="/how-it-works" style="color:var(--gold)">The full process →</a></p></div>
    <div class="steps">
      <div class="step"><div class="n">1</div><h3>Send the address or parcel number</h3><p>Texas today; other US states and Europe on request. We check within a few hours that the public data is there, and you only pay once we confirm.</p></div>
      <div class="step"><div class="n">2</div><h3>We build the dossier and fly it</h3><p>That country's own registers: boundary, terrain, aerial photo, flood, soil, zoning. Then a smooth 3D flight with the key facts on screen.</p></div>
      <div class="step"><div class="n">3</div><h3>Within 24 hours in your inbox</h3><p>Widescreen for listings, vertical for Reels and Shorts, plus the one-page fact sheet as a PDF.</p></div>
    </div>
  </div>
</section>

<section id="example" style="padding-top:clamp(64px,9vw,140px)">
  <div class="cinema">
    <video controls preload="none" playsinline poster="${VIDEO.widePoster}" aria-label="Example flyover video, 16:9"><source src="${VIDEO.wide}" type="video/mp4"></video>
    <span class="lbl">Example · real parcel, our own demo</span>
  </div>
  <div class="wrap">
    <div class="below">
      <div>
        <div class="eyebrow">The example</div>
        <h2 class="mt">15 acres of<br><i>Hill Country</i>.</h2>
        <p>A vacant wooded hillside north of Blanco, Texas. The 46-second film opens on the region, finds the lot, draws its boundary and circles it while the facts appear. Made entirely from free public data: no drone, no visit.</p>
        <div class="meta"><div><b>46 s</b>video length</div><div><b>2</b>formats</div><div><b>8</b>public sources</div></div>
        <div class="btns"><a class="btn ghost" href="/example">Sources and details</a><a class="btn ghost" href="/examples">See more examples</a></div>
      </div>
      <div class="phone"><video controls preload="none" playsinline poster="${VIDEO.tallPoster}" aria-label="Example flyover video, vertical 9:16"><source src="${VIDEO.tall}" type="video/mp4"></video></div>
    </div>
  </div>
</section>

<section class="alt" id="sheet">
  <div class="wrap split">
    <div class="intro"><div class="eyebrow">The fact sheet</div><h2 class="mt">Every fact,<br>with its <i>source</i>.</h2><p>One page with each video, built from the registers of the country the property is in. Flood zone, slope, road frontage, soil and septic, zoning, value and tax, nearby towns. If something is not public, we say so instead of guessing.</p><p>${plainLine}</p></div>
    ${exampleFacts}
  </div>
</section>

${sampleSheet}

<section id="pricing">
  <div class="wrap">
    <div class="eyebrow">Pricing</div><h2 class="mt">One property, or <i>the whole list</i>.</h2>
    ${priceCols()}
  </div>
</section>

${sourcesTrust}

<section id="who">
  <div class="wrap">
    <div class="head2"><div><div class="eyebrow">Who it is for</div><h2 class="mt">Made for <i>selling land</i>.</h2></div><p>Anyone who needs a buyer to understand a property before they drive out to it.</p></div>
    <div class="cards">
      <a class="card" href="/land-listing-video"><h3>Land sellers</h3><p>A listing video that shows the boundary, the slope and the road, not just grass from the gate.</p><span class="more">Land listing video →</span></a>
      <a class="card" href="/real-estate-flyover-video"><h3>Estate agents</h3><p>A flyover for every listing in a day, with your logo: ${PLAN.count} a ${PLAN.per} on the ${PLAN.name}, or a bundle.</p><span class="more">Real estate flyover →</span></a>
      <a class="card" href="/vacant-land-marketing-video"><h3>Land investors</h3><p>Out-of-state buyers see the lot and its facts before they make an offer.</p><span class="more">Vacant land marketing →</span></a>
      <a class="card" href="/drone-video-alternative"><h3>Anyone on a deadline</h3><p>Listing goes live tomorrow and no drone pilot is free this week.</p><span class="more">Drone video alternative →</span></a>
    </div>
  </div>
</section>

<section class="alt" id="faq">
  <div class="wrap faqgrid">
    <div><div class="eyebrow">FAQ</div><h2 class="mt">Before<br>you <i>order</i>.</h2><p style="color:var(--sand-2);margin-top:20px"><a href="/faq" style="color:var(--gold)">All questions →</a></p></div>
    <div>${faqHtml([FAQ[0], FAQ[1], FAQ[5], FAQ[7]])}</div>
  </div>
</section>

${finalCta()}`);

// ---------- PRICING ----------
const offerCatalog = {
  '@context': 'https://schema.org', '@type': 'Service', name: `${SITE.name} parcel and home flyover videos`, url: SITE.base + '/pricing', provider: ORG,
  description: '3D flyover video from official map data plus a one-page fact sheet with sources, delivered by email within 24 hours.',
  hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Packages', itemListElement: [
    ...P.private.map((p) => ({ '@type': 'Offer', name: p.name, description: p.detail, price: p.price, priceCurrency: P.currency, url: `${SITE.base}/order?package=${p.id}`, availability: 'https://schema.org/InStock' })),
    { '@type': 'Offer', name: `${KIT.name} (add-on for single orders)`, description: KIT.detail, price: KIT.price, priceCurrency: P.currency, url: `${SITE.base}/order?package=land`, availability: 'https://schema.org/InStock' },
    { '@type': 'Offer', name: `${PLAN.name} (agencies)`, description: PLAN.detail, price: PLAN.price, priceCurrency: P.currency, url: `${SITE.base}/order?package=${PLAN.id}`, availability: 'https://schema.org/InStock',
      priceSpecification: { '@type': 'UnitPriceSpecification', price: PLAN.price, priceCurrency: P.currency, unitText: PLAN.per, referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON' } } },
    ...P.bundles.map((b) => ({ '@type': 'Offer', name: `${b.name} (agencies and investors)`, description: `${b.count} flyover videos with fact sheets and your logo`, price: b.price, priceCurrency: P.currency, url: `${SITE.base}/order?package=${b.id}`, availability: 'https://schema.org/InStock' })),
  ] },
};
page('/pricing', {
  title: `Pricing — ${SITE.name} parcel and home flyover videos`,
  desc: `Land parcel video ${money(LAND.price)}, home video ${money(HOME.price)}, ${KIT.name} +${money(KIT.price)}, ${PLAN.name} ${money(PLAN.price)}/${PLAN.per} for ${PLAN.count} videos, bundles of 10 (${money(P.bundles[0].price)}) and 25 (${money(P.bundles[1].price)}). Within 24 hours; pay only after we confirm your parcel.`,
  priority: 0.9, ld: [offerCatalog],
}, `${phead({ crumbs: [[null, 'Pricing']], eyebrow: 'Pricing', h1: 'One property, or <i>the whole list</i>.', lede: `A drone shoot usually takes days or weeks to schedule. With ${SITE.name} you get the video by email within 24 hours, at a fixed price per property. ${P.launch}`, img: '/img/16x9_t1s.jpg' })}
<section style="padding-top:20px">
  <div class="wrap">${priceCols()}</div>
</section>
<section class="alt">
  <div class="wrap split">
    <div class="intro"><div class="eyebrow">Included in every video</div><h2 class="mt">What you <i>get</i>.</h2><p>Every package, private or agency, gets the same production. The agency plan and bundles add your logo and a lower price per property.</p><p>${plainLine}</p></div>
    <div class="prose">
      <ul>
        <li><strong>Widescreen video</strong>, 1920×1080, about 46 seconds, for listing sites and your website</li>
        <li><strong>Vertical video</strong>, 1080×1920, for Instagram Reels, YouTube Shorts and TikTok</li>
        <li><strong>Licensed music</strong>, mixed to social-media loudness</li>
        <li><strong>The official boundary</strong> drawn on the terrain (land videos) or the home marked in its street</li>
        <li><strong>About six fact cards</strong> on screen: size, elevation, access road, nearest town and more</li>
        <li><strong>A one-page fact sheet (PDF)</strong> with every fact we found and the source of each</li>
        <li><strong>Delivery by email within 24 hours</strong> of confirmation</li>
        <li><strong>A redo or your money back</strong> if the video is not right</li>
        <li><strong>Optional ${KIT.name}</strong> (+${money(KIT.price)}, single orders): ${KIT.detail}</li>
      </ul>
    </div>
  </div>
</section>
${versus('Why pay a drone <i>and wait</i>?')}
<section class="alt">
  <div class="wrap faqgrid">
    <div><div class="eyebrow">Pricing questions</div><h2 class="mt">Good to <i>know</i>.</h2></div>
    <div>
      <div class="qa"><h3>When do I pay?</h3><p>Only after we confirm we can make your video. Send the order; we check the public data for your parcel within a few hours and reply by email with a payment link.</p></div>
      <div class="qa"><h3>How fast is it, really?</h3><p>Within 24 hours of confirmation, by email. A drone shoot usually takes days or weeks to schedule because of weather, pilot travel and permits.</p></div>
      <div class="qa"><h3>What is the launch price?</h3><p>The prices on this page are for our first 20 customers. If they change later, we will say so here; an order you already placed keeps its price.</p></div>
      <div class="qa"><h3>What if it is not right?</h3><p>Tell us what is wrong. We redo the video, or you get your money back.</p></div>
      <div class="qa"><h3>What is the ${KIT.name}?</h3><p>+${money(KIT.price)} on a single ${LAND.name.toLowerCase()} or ${HOME.name.toLowerCase()}: ${KIT.detail}.</p></div>
      <div class="qa"><h3>How does the ${PLAN.name} work?</h3><p>${money(PLAN.price)} a ${PLAN.per} for ${PLAN.count} videos, each with its fact sheet and your logo, each within 24 hours of sending the address. Cancel any time; the ${PLAN.per} you paid for stays yours.</p></div>
      <div class="qa"><h3>Can I try it first?</h3><p>Yes. <a href="${previewHref}">Ask for a free preview still</a> of your parcel: one watermarked still by email within 24 hours, free, no payment.</p></div>
      <div class="qa"><h3>More than 25 properties?</h3><p>Ask us for a custom price with the number of properties and the countries. <a href="/order?package=custom">Send a request</a>.</p></div>
    </div>
  </div>
</section>
${finalCta('Ready when <i>you</i> are.')}`);

// ---------- ORDER ----------
// [value, label, data-price (number or ''), data-unit]
const pkgOptions = [
  ...P.private.map((p) => [p.id, `${p.name} — ${money(p.price)}`, p.price, '']),
  [PLAN.id, `${PLAN.name}: ${PLAN.count} videos a ${PLAN.per} — ${money(PLAN.price)}/${PLAN.per}`, PLAN.price, PLAN.per],
  ...P.bundles.map((b) => [b.id, `Agency bundle: ${b.name} — ${money(b.price)}`, b.price, '']),
  [P.custom.id, `${P.custom.name} — custom price`, '', ''],
  [PREV.id, `${PREV.name} — ${money(PREV.price)}`, PREV.price, ''],
];
const countries = ['United States', 'Belgium', 'Netherlands', 'France', 'Spain', 'Denmark', 'Austria', 'Other (tell us in the notes)'];
page('/order', {
  title: `Order a flyover video — ${SITE.name}`,
  desc: `Order a drone-free 3D flyover video of your land or home. We check your parcel within a few hours; you only pay once we confirm. Video by email within 24 hours.`,
  priority: 0.9,
}, `${phead({ crumbs: [[null, 'Order']], eyebrow: 'Order', h1: 'Tell us which <i>property</i>.', lede: `We check the public data for your parcel and email you within a few hours. You only pay once we confirm we can make it; then the video arrives within 24 hours.`, img: '/img/16x9_t22s.jpg' })}
<section style="padding-top:30px">
  <div class="wrap two">
    <div>
      <div id="order-status" class="status" role="status" aria-live="polite" hidden></div>
      <form id="order-form" class="form" novalidate data-api="${SITE.orderApi}" data-email="${SITE.email}">
        <div><label for="f-name">Name</label><input id="f-name" name="name" autocomplete="name" required maxlength="120"></div>
        <div><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" required maxlength="200"></div>
        <div><label for="f-role">You are</label><select id="f-role" name="role" required><option value="">Choose…</option><option value="private_seller">Private seller</option><option value="agent">Estate agent / broker</option><option value="investor">Land investor</option><option value="other">Other</option></select></div>
        <div><label for="f-country">Country</label><select id="f-country" name="country" required><option value="">Choose…</option>${countries.map((c) => `<option>${c}</option>`).join('')}</select></div>
        <div class="full"><label for="f-address">Address or parcel number <small>(APN, cadastral number)</small></label><input id="f-address" name="address" required maxlength="300" placeholder="e.g. 123 Ranch Rd, or APN 12-345-678"></div>
        <div><label for="f-county">County / region</label><input id="f-county" name="county" maxlength="120" placeholder="e.g. Blanco County, TX"><div class="hint">In the US the county tells us where the parcel map is.</div></div>
        <div><label for="f-listing">Listing link <small>(optional)</small></label><input id="f-listing" name="listingUrl" type="url" maxlength="500" placeholder="https://"></div>
        <div class="full"><label for="f-package">Package</label><select id="f-package" name="package" required>${pkgOptions.map(([v, t, pr, u]) => `<option value="${v}" data-price="${pr}" data-unit="${u}">${t}</option>`).join('')}</select>
          <div class="hint" id="f-preview-note" hidden>${PREV.detail} Limited to ${PREV.perDay} a day.</div></div>
        <div class="full" id="f-kit-row"><label class="check" for="f-kit"><input id="f-kit" name="kit" type="checkbox" value="1" data-price="${KIT.price}" data-for="${KIT.for.join(' ')}"><span><strong style="color:var(--sand)">Add the ${KIT.name}, +${money(KIT.price)}</strong>: ${KIT.detail}.</span></label></div>
        <div class="full"><label for="f-notes">Notes <small>(optional)</small></label><textarea id="f-notes" name="notes" maxlength="2000" placeholder="Anything we should know: the selling points, the access road, your logo for agency videos, more addresses…"></textarea></div>
        <div class="hp" aria-hidden="true"><label for="f-web">Leave empty</label><input id="f-web" name="website" tabindex="-1" autocomplete="off"></div>
        <div class="full"><label class="check" for="f-consent"><input id="f-consent" name="consent" type="checkbox" required><span>You may contact me by email about this order. (We use your details only for this order; see the <a href="/privacy" style="color:var(--gold)">privacy notice</a>.)</span></label></div>
        <div class="full submitrow"><button class="btn" type="submit" id="f-submit">Send my order</button><span class="total" id="f-total" aria-live="polite" data-symbol="${P.symbol}"></span></div>
        <div class="full"><p class="hint" id="f-paynote">Nothing is charged now: you only pay once we confirm we can make it.</p><p class="hint">Problems with the form? Email <span style="user-select:all;color:var(--sand)">${SITE.email}</span>.</p></div>
      </form>
    </div>
    <aside class="aside">
      <h3>What happens next</h3>
      <ul>
        <li><b>Within a few hours</b> · we check that your parcel's public data exists and email you</li>
        <li><b>You pay</b> · only once we confirm we can make it</li>
        <li><b>Within 24 hours</b> · the video in two formats and the fact sheet in your inbox</li>
        <li><b>Not right?</b> · we redo it, or you get your money back</li>
      </ul>
      <p>A drone shoot usually takes days or weeks to schedule. This takes a day.</p>
      <p>${COVERAGE.full}</p>
      <p>Not sure yet? Choose the free preview: one watermarked still of your parcel within 24 hours.</p>
    </aside>
  </div>
</section>`, { scripts: '<script src="/js/order.js" defer></script>' });

// ---------- EXAMPLE ----------
page('/example', {
  title: `Example flyover: 15 acres in Blanco County, Texas — ${SITE.name}`,
  desc: 'Watch a real example: a 46-second drone-free 3D flyover of a 15-acre vacant parcel in the Texas Hill Country, made only from free public data (TxGIO, USGS 3DEP lidar). Sources listed.',
  priority: 0.8, image: '/img/og.jpg',
  ld: [{ '@context': 'https://schema.org', '@type': 'VideoObject', name: 'Example parcel flyover: 15 acres, Blanco County, Texas', description: 'Drone-free 3D flyover of a 15-acre vacant parcel made from public map data (TxGIO parcels and orthoimagery, USGS 3DEP lidar).', thumbnailUrl: SITE.base + VIDEO.widePoster, contentUrl: VIDEO.wide, uploadDate: '2026-12-24', duration: 'PT46S' }],
}, `${phead({ crumbs: [[null, 'Example']], eyebrow: 'Example · real parcel, our own demo', h1: '15 acres of <i>Hill Country</i>.', lede: 'A vacant wooded hillside about 4.6 miles north of Blanco, Texas. We made this flyover ourselves, only from free public data, to show what you get. It is an example, not a customer order.', img: '/img/16x9_t10s.jpg' })}
<section style="padding-top:20px">
  <div class="cinema">
    <video controls preload="metadata" playsinline poster="${VIDEO.widePoster}" aria-label="Example flyover video, widescreen 16:9"><source src="${VIDEO.wide}" type="video/mp4"></video>
    <span class="lbl">Example · 16:9 for listings</span>
  </div>
  <div class="wrap">
    <div class="below">
      <div>
        <div class="eyebrow">Two formats</div>
        <h2 class="mt">Widescreen and <i>vertical</i>.</h2>
        <p>The same flight, framed twice: 1920×1080 for listing sites and websites, 1080×1920 for Reels, Shorts and TikTok, with the fact cards laid out for each. Both are 46 seconds at 30 frames per second, with licensed music.</p>
        <div class="meta"><div><b>46 s</b>length</div><div><b>15.0 ac</b>GIS area</div><div><b>30 cm</b>aerial photo</div><div><b>1 m</b>lidar terrain</div></div>
      </div>
      <div class="phone"><video controls preload="none" playsinline poster="${VIDEO.tallPoster}" aria-label="Example flyover video, vertical 9:16"><source src="${VIDEO.tall}" type="video/mp4"></video></div>
    </div>
  </div>
</section>
<section class="alt">
  <div class="wrap split">
    <div class="intro"><div class="eyebrow">On the cards</div><h2 class="mt">What the <i>film</i> says.</h2><p>Every number in the video comes from a public source. The six cards carry what a buyer asks first; the fact sheet below has all 16 facts.</p></div>
    ${exampleFacts}
  </div>
</section>
${sampleSheet}
<section>
  <div class="wrap">
    <div class="eyebrow">Sources</div><h2 class="mt">The <i>public data</i> behind it.</h2>
    <div class="scroll"><table class="tbl" style="margin-top:30px">
      <tr><th>What</th><th>Source</th><th>Detail</th></tr>
      <tr><td>Parcel outline and attributes</td><td>Texas Geographic Information Office (TxGIO), StratMap 2026 land parcels, compiled from Blanco County Appraisal District</td><td>Property ID 22548, "Ranches of Brushy Top, Lot 31-A"; improvement value $0 (vacant)</td></tr>
      <tr><td>Aerial photo</td><td>TxGIO StratMap 2021 orthoimagery, 12-inch (30 cm)</td><td>Flown January 2021 (winter: brown grass)</td></tr>
      <tr><td>Terrain near the parcel</td><td>USGS 3D Elevation Program (3DEP), 1 m lidar</td><td>463–533 m, about 1,520–1,750 ft</td></tr>
      <tr><td>Terrain further out</td><td>USGS 3DEP 1/3 arc-second elevation model</td><td>About 10 m resolution</td></tr>
      <tr><td>Roads and distance</td><td>USGS The National Map, transportation</td><td>Frontage on Brushy Ridge Trail; ~6 mi to Blanco by road</td></tr>
    </table></div>
  </div>
</section>
<section class="alt">
  <div class="wrap prose">
    <h2>What it is, and what it is <i>not</i>.</h2>
    <p><strong>It is</strong> an accurate picture of where the land is, how the ground rises and falls, where the official boundary runs and which road reaches it, made in a day instead of waiting for a drone pilot.</p>
    <p><strong>It is not</strong> drone footage. The terrain is bare-earth lidar with the aerial photo laid on top, so trees and buildings are flat parts of the photo. It is not a survey: the outline is the appraisal district's GIS outline, which here measures 15.0 acres while the deed says 16.71 acres. The photo is the newest public one for this area, from January 2021. We put these facts on the sheet so nobody is misled.</p>
    <p>Owner names appear in some public parcel data. We never put them in a video.</p>
    <div class="btns"><a class="btn" href="/order?package=land">Order one for your land · ${money(LAND.price)}</a>${previewBtn}<a class="btn ghost" href="/examples">See more examples</a></div>
  </div>
</section>`);

// ---------- EXAMPLES (gallery) ----------
// Four real parcels. Facts, media and sheets come from EXAMPLES in config.mjs (copied from each parcel's facts.json).
const exLimit = 'Every example on this page was made from public data only, without a site visit. The boundary is the appraisal district\'s GIS outline, not a survey.';
const exCard = (e, i) => `<section class="ex${i % 2 ? ' alt' : ''}" id="${e.slug}">
  <div class="wrap">
    <div class="head2"><div><div class="eyebrow">${e.county} County, Texas · example ${i + 1} of ${EXAMPLES.length}</div><h2 class="mt">${e.title}.</h2></div><p>${e.terrain}</p></div>
    <div class="exgrid">
      <div>
        <div class="cinema"><video controls preload="none" playsinline poster="${e.poster}" width="${e.posterSize[0]}" height="${e.posterSize[1]}" aria-label="Flyover video of the ${e.acres}-acre example parcel in ${e.county} County, Texas, widescreen 16:9"><source src="${e.wide}" type="video/mp4"></video>
          <span class="lbl">${e.county} County · ${e.acres} ac</span></div>
        <div class="btns"><a class="btn" href="${e.sheet}">Open its fact sheet (PDF)</a><a class="btn ghost" href="${e.tall}">Vertical 9:16 version</a>${e.more ? `<a class="btn ghost" href="${e.more}">Sources and details</a>` : ''}</div>
      </div>
      <div>
        <div class="facts">${e.facts.map(([k, v, s]) => `<div class="fact"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join('')}</div>
        <figure class="exstill"><img src="${e.still}" alt="Still from the flyover: the ${e.acres}-acre parcel in ${e.county} County outlined in gold on the aerial photo" loading="lazy" width="${e.stillSize[0]}" height="${e.stillSize[1]}"><figcaption>Still from the flight</figcaption></figure>
      </div>
    </div>
  </div>
</section>`;
page('/examples', {
  title: `Examples: ${EXAMPLES.length} real Texas parcels, filmed without a drone — ${SITE.name}`,
  desc: `Watch ${EXAMPLES.length} example flyovers of real Texas land: a wooded corner lot, steep Hill Country and flat farmland, each with its sourced fact sheet. Made from public data only, without a site visit.`,
  priority: 0.8, image: '/img/og.jpg',
  ld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: `${SITE.name} example flyovers`, itemListElement: EXAMPLES.map((e, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'VideoObject', name: `Example parcel flyover: ${e.acres} acres, ${e.county} County, Texas`, description: `Drone-free 3D flyover of a ${e.acres}-acre parcel in ${e.county} County, Texas, made from public map data. ${e.terrain}`, thumbnailUrl: SITE.base + e.poster, contentUrl: e.wide, uploadDate: e.slug === 'blanco' ? '2026-12-24' : '2026-12-25', duration: 'PT46S' } })) }],
}, `${phead({ crumbs: [[null, 'Examples']], eyebrow: 'Examples · real parcels, our own demos', h1: `${EXAMPLES.length === 4 ? 'Four' : EXAMPLES.length} parcels,<br><i>four kinds of land</i>.`, lede: `A wooded corner lot, two Hill Country hillsides and a flat field on the High Plains. We made these ourselves to show what you get: each one came out of the same automated process as a customer order. They are examples, not customer orders.`, img: '/img/examples/hale-still.jpg' })}
<section class="tight exintro">
  <div class="wrap">
    <p class="limit">${exLimit}</p>
    <nav class="exnav" aria-label="Examples on this page">${EXAMPLES.map((e) => `<a href="#${e.slug}"><b>${e.acres} ac</b>${e.county} County</a>`).join('')}</nav>
  </div>
</section>
${EXAMPLES.map(exCard).join('\n')}
<section>
  <div class="wrap prose">
    <h2>What these films are, and what they are <i>not</i>.</h2>
    <p><strong>They are</strong> an accurate picture of where each parcel is, how the ground rises and falls, where the official boundary runs and which road reaches it. Each video is 46 seconds, in widescreen and vertical, with a one-page fact sheet that names the source of every fact.</p>
    <p><strong>They are not</strong> drone footage: trees and buildings are flat parts of the aerial photo. They are not surveys either. Where the data stops, the film and the sheet say so: one parcel here has no road in open data along its boundary and no FEMA flood map, and both are printed as they are.</p>
    <p>Owner names appear in some public parcel data. We never put them in a video, and we left them out of the sample sheets here.</p>
  </div>
</section>
${finalCta()}`);

// ---------- HOW IT WORKS ----------
page('/how-it-works', {
  title: `How it works — ${SITE.name} drone-free parcel videos`,
  desc: 'From address to finished 3D flyover in 24 hours: we check your parcel, build a dossier from that country\'s own public registers, render the flight and email the video and fact sheet.',
  priority: 0.8,
  ld: [{ '@context': 'https://schema.org', '@type': 'HowTo', name: `How a ${SITE.name} flyover is made`, totalTime: 'PT24H', step: [
    { '@type': 'HowToStep', name: 'Send the address or parcel number', text: 'Order online with the address or parcel number and the county or region.' },
    { '@type': 'HowToStep', name: 'Parcel check', text: 'Within a few hours we confirm the public data exists and send a payment link.' },
    { '@type': 'HowToStep', name: 'Dossier', text: 'We collect boundary, terrain, aerial photo, hazards, soil, zoning and value from that country\'s public registers.' },
    { '@type': 'HowToStep', name: 'Flight', text: 'We render a 3D flyover with the official boundary and about six fact cards, in widescreen and vertical.' },
    { '@type': 'HowToStep', name: 'Delivery', text: 'Within 24 hours you receive both videos and the one-page fact sheet by email.' },
  ] }],
}, `${phead({ crumbs: [[null, 'How it works']], eyebrow: 'How it works', h1: 'From address to <i>film</i> in a day.', lede: 'A drone shoot usually takes days or weeks to schedule: weather, pilot travel, permits. We work from the public record instead, so nothing has to fly and nobody has to visit.', img: '/img/16x9_t22s.jpg' })}
<section style="padding-top:30px">
  <div class="wrap">
    <div class="steps four">
      <div class="step"><div class="n">1</div><h3>You send the property</h3><p>Address or parcel number (APN in the US, cadastral number in Europe), the county or region, and optionally your listing link.</p></div>
      <div class="step"><div class="n">2</div><h3>We check it, you pay</h3><p>Within a few hours we confirm the public data for that parcel exists and email you. You only pay once we confirm.</p></div>
      <div class="step"><div class="n">3</div><h3>Dossier and flight</h3><p>We collect everything public about the parcel in that country, then render a smooth 3D flight with the boundary and the key facts.</p></div>
      <div class="step"><div class="n">4</div><h3>In your inbox</h3><p>Within 24 hours: the widescreen and vertical videos and the one-page fact sheet with the source of every fact.</p></div>
    </div>
  </div>
</section>
<section class="alt">
  <div class="wrap two">
    <div class="prose">
      <h2>Each country's own <i>registers</i>.</h2>
      <p>${COVERAGE.full}</p>
      <p>Land is described differently in every country. A buyer in Flanders asks about the flood score and the zoning plan; a buyer in Texas asks about the appraisal district value and the access road. So we build each dossier from the official sources of the country the property is in, and follow its own rules about what a seller should disclose.</p>
      <div class="scroll"><table class="tbl">
        <tr><th>Country</th><th>Where the facts come from</th></tr>
        <tr><td>United States</td><td>County parcel maps and appraisal or assessor records (statewide layers where they exist, such as TxGIO in Texas or NC OneMap in North Carolina), USGS 3DEP lidar, state orthophotos and USDA NAIP, FEMA flood maps, USDA NRCS soils</td></tr>
        <tr><td>Belgium (Flanders)</td><td>Geopunt and the Flemish cadastral parcel map, Flemish orthophotos and elevation model, flood scores (P- and G-score), the zoning (bestemming), soil and heritage registers</td></tr>
        <tr><td>Netherlands</td><td>Kadaster (BRK) parcels via PDOK, the AHN elevation model, national aerial photos, zoning plans</td></tr>
        <tr><td>France</td><td>The open cadastral plan (cadastre.gouv.fr), IGN aerial photos and elevation, natural-risk information (Géorisques), public sale prices (DVF)</td></tr>
        <tr><td>Spain</td><td>Sede Electrónica del Catastro, PNOA aerial photos and elevation (IGN)</td></tr>
        <tr><td>Denmark</td><td>Matriklen (cadastre) via Dataforsyningen, Danish elevation model and orthophotos</td></tr>
        <tr><td>Austria</td><td>BEV cadastral map, basemap.at orthophotos, regional elevation and hazard maps</td></tr>
      </table></div>
      <p style="margin-top:18px">Plus a web search on the address for anything public that the registers miss. A fact we cannot find is listed as missing; we never fill a gap with a guess.</p>
      <h2>What the video <i>shows</i>.</h2>
      <ul>
        <li>An opening over the region, so a buyer sees where the property sits</li>
        <li>The approach and the official boundary drawn onto the terrain</li>
        <li>An orbit around the parcel with about six fact cards: size, elevation, access road, nearest town, and the most important local facts</li>
        <li>A pull-back to finish, with the sources in the credit line</li>
      </ul>
      <h2>What it is <i>not</i>.</h2>
      <p>It is not drone footage and not a survey. Trees and buildings are part of the aerial photo, the boundary is the official GIS outline, and the photo date is on the sheet. It does not replace the disclosure forms your state or country requires.</p>
    </div>
    <aside class="aside">
      <h3>Coverage</h3>
      <p>${COVERAGE.full}</p>
      <ul>
        <li><b>Texas</b> · today, every county with public parcel data</li>
        <li><b>Other US states</b> · on request; tell us the county</li>
        <li><b>Europe</b> · on request, where an open cadastre exists (Flanders, Netherlands, France, Spain, Denmark, Austria)</li>
      </ul>
      <div class="btns"><a class="btn" href="/order?package=land">Check my parcel</a>${previewBtn}</div>
    </aside>
  </div>
</section>
${finalCta()}`);

// ---------- FAQ ----------
page('/faq', {
  title: `FAQ — ${SITE.name} drone-free flyover videos`,
  desc: 'How fast, how exact, which countries, what the fact sheet contains, and what happens if the video is not right. Answers about PlotFlight parcel flyover videos.',
  priority: 0.7, ld: [faqLd(FAQ)],
}, `${phead({ crumbs: [[null, 'FAQ']], eyebrow: 'FAQ', h1: 'Before you <i>order</i>.', lede: `Straight answers, including the limits. Missing something? Email <span style="user-select:all">${SITE.email}</span>.`, img: '/img/16x9_t1s.jpg' })}
<section style="padding-top:20px">
  <div class="wrap faqgrid">
    <div><div class="eyebrow">Questions</div><p style="color:var(--sand-2);margin-top:14px;max-width:320px">The short version: within 24 hours, from official data, every fact with its source, pay only after we confirm, and a redo or your money back.</p><div class="btns"><a class="btn" href="/order?package=land">Order a land video</a>${previewBtn}</div></div>
    <div>${faqHtml(FAQ)}</div>
  </div>
</section>
${finalCta()}`);

// ---------- LEGAL ----------
page('/privacy', {
  title: `Privacy notice — ${SITE.name}`, desc: `How ${SITE.name} handles the personal data you send with an order.`, priority: 0.3,
}, `${phead({ crumbs: [[null, 'Privacy']], eyebrow: 'Legal', h1: 'Privacy <i>notice</i>.', lede: 'Short and plain. Last updated 24 December 2026.' })}
<!-- TODO: add the operator's street address (virtual office, Prague) and company ID (IČO) once registered. -->
<section style="padding-top:20px"><div class="wrap prose">
  <h2>Who is responsible</h2>
  <p>${SITE.name} is operated by ${SITE.operator}, ${SITE.city}. Contact: <span style="user-select:all">${SITE.email}</span>. ${SITE.operator} is the controller of the personal data described here.</p>
  <h2>What we collect</h2>
  <p>Only what you type into the order form or send us by email: your name, email address, your role (seller, agent, investor), the country, the property address or parcel number, the county or region, an optional listing link, the package and your notes. When you pay, the payment provider processes your payment details; we do not see or store card numbers.</p>
  <p>We also use public data about the property (parcel maps, aerial photos, registers). Some public parcel records contain owner names; we do not copy them into videos or fact sheets.</p>
  <h2>Why, and on what legal basis</h2>
  <ul>
    <li><strong>To check, make and deliver your order</strong> and to reply to you (performance of a contract, GDPR Art. 6(1)(b)). Your consent tick on the form confirms you want us to contact you about this order.</li>
    <li><strong>To keep invoices and accounting records</strong> as the law requires (legal obligation, Art. 6(1)(c)).</li>
  </ul>
  <p>We do not send newsletters or marketing mail to customers without asking separately, and we do not sell personal data.</p>
  <h2>Who else processes it</h2>
  <p>Our hosting provider (the servers this site and the order system run on), our email provider (to send and receive mail) and our payment provider (to take payments). Each processes the data only for us. Some of them are based in the United States; where data leaves the EU, it is covered by the EU–US Data Privacy Framework or standard contractual clauses.</p>
  <h2>How long we keep it</h2>
  <p>Order details are kept while we work on the order and answer follow-up questions, and invoices for as long as Czech accounting and tax law requires. Order requests that never became an order are deleted within 12 months.</p>
  <h2>Cookies and tracking</h2>
  <p>This site sets no cookies and uses no analytics or advertising trackers. Fonts are loaded from Google Fonts, which means your browser connects to Google's servers and shares your IP address with them when a page loads.</p>
  <h2>Your rights</h2>
  <p>You can ask for a copy of your data, a correction, deletion, restriction, or to take your data elsewhere, and you can object to processing. Email <span style="user-select:all">${SITE.email}</span>. You may also complain to the Czech data protection authority (Úřad pro ochranu osobních údajů, uoou.gov.cz) or the authority in your own EU country.</p>
</div></section>`);

page('/terms', {
  title: `Terms — ${SITE.name}`, desc: `The terms for ordering a ${SITE.name} flyover video.`, priority: 0.3,
}, `${phead({ crumbs: [[null, 'Terms']], eyebrow: 'Legal', h1: 'Terms of <i>service</i>.', lede: 'Plain terms for a simple service. Last updated 24 December 2026.' })}
<!-- TODO: add the operator's street address (virtual office, Prague) and company ID (IČO) once registered. -->
<section style="padding-top:20px"><div class="wrap prose">
  <h2>1. Who we are</h2>
  <p>${SITE.name} is operated by ${SITE.operator}, ${SITE.city} ("we"). Contact: <span style="user-select:all">${SITE.email}</span>.</p>
  <h2>2. The service</h2>
  <p>We make a computer-rendered 3D flyover video of a land parcel or home and a one-page fact sheet, using public map data and public registers. The video is not drone footage. The boundary shown is the official GIS outline published by the county or national cadastre; it is not a legal survey. The fact sheet collects public information with its sources; it is not legal, survey, valuation, tax or environmental advice, and it does not replace any disclosure the law requires from a seller.</p>
  <h2>3. Orders and prices</h2>
  <p>You send an order through the form. We check whether the public data for the property is available and reply by email. A contract is made only when we confirm the order and you pay. Prices are those shown on the pricing page when you order, in US dollars; launch prices apply to our first 20 customers. Bundle videos can be used for any properties you choose, one video per property. The ${KIT.name} is an add-on for single orders only.</p>
  <h2>3a. ${PLAN.name}</h2>
  <p>The ${PLAN.name} costs ${money(PLAN.price)} per ${PLAN.per}, billed in advance, and gives ${PLAN.count} videos per paid ${PLAN.per}, each with its fact sheet and your logo, each delivered within 24 hours of you sending the address (after our parcel check). You can cancel any time; the cancellation takes effect at the end of the ${PLAN.per} already paid, which stays yours to use. No refund is due for a ${PLAN.per} already started, except under section 5.</p>
  <h2>3b. Free preview still</h2>
  <p>A free preview is one watermarked still image of your parcel, sent by email within 24 hours. It costs nothing and creates no obligation. We make a limited number each day (${PREV.perDay}), and may decline a request if the public data is missing. The watermarked still may be used only to judge whether you want to order.</p>
  <h2>4. Delivery</h2>
  <p>We deliver the videos and the fact sheet by email (or a download link) within 24 hours of confirming your order and receiving payment. If something outside our control delays a delivery, we tell you straight away, and you can cancel for a full refund.</p>
  <h2>5. Redo or money back</h2>
  <p>If the video is not right (a wrong parcel, a wrong fact, a technical fault, or it simply does not show what we promised), tell us within 14 days of delivery. We redo it, or, if you prefer, you get your money back.</p>
  <h2>6. Consumers in the EU</h2>
  <p>The video is digital content made for your property. By asking us to start before the 14-day withdrawal period ends, you agree that the right of withdrawal ends once we deliver. This does not affect our redo-or-money-back promise above or your statutory rights for faulty digital content.</p>
  <h2>7. Using the video</h2>
  <p>You may use the video and fact sheet to market the property it shows: on listing sites, your website, social media, ads and printed material. The music is licensed for this use. Please do not sell the files on, or present the video as drone footage or the sheet as a survey. Agency videos may carry your logo, which you confirm you are allowed to use.</p>
  <h2>8. Your information</h2>
  <p>Please give a correct address or parcel number. If the property you send is not the one you meant, we redo the video for the right one once at no charge.</p>
  <h2>9. Liability</h2>
  <p>We take care that every fact is correctly copied from its source and dated, but public data can be out of date or wrong. Our liability is limited to the price paid for the order concerned, except where the law does not allow a limit (for example for intent or gross negligence, or a consumer's mandatory rights).</p>
  <h2>10. Law</h2>
  <p>These terms are governed by Czech law. If you are a consumer, you keep the protection of the mandatory rules of the country where you live. Consumers in the EU can also use the EU's online dispute resolution information at the European Commission.</p>
</div></section>`);

// ---------- SEO LANDINGS ----------
for (const l of LANDINGS) {
  page('/' + l.slug, {
    title: l.title, desc: l.desc, priority: 0.8,
    ld: [serviceLd(l.serviceName, l.desc, '/' + l.slug), ...(l.faq ? [faqLd(l.faq)] : [])],
  }, `${phead({ crumbs: [[null, l.nav]], eyebrow: l.eyebrow, h1: l.h1, lede: l.lede, img: l.img })}
<section style="padding-top:30px">
  <div class="wrap two">
    <div class="prose">${l.body}${l.faq ? `<h2>Questions</h2>${l.faq.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('')}` : ''}</div>
    <aside class="aside">
      <h3>${l.asideTitle || 'The short version'}</h3>
      <ul>
        <li><b>Within 24 hours</b> · by email, once we confirm your parcel</li>
        <li><b>No drone, no visit</b> · built from official map data</li>
        <li><b>Two formats</b> · 16:9 for listings, 9:16 for social</li>
        <li><b>Fact sheet</b> · every fact with its source</li>
        <li><b>${LAND.name}</b> · ${money(LAND.price)}; home video ${money(HOME.price)}</li>
        <li><b>Coverage</b> · ${COVERAGE.texas.replace(/:.*/, '')}; elsewhere on request, checked first</li>
        <li><b>Money back</b> · if the video is not right</li>
      </ul>
      <div class="btns"><a class="btn" href="/order?package=${l.pkg || 'land'}">Order</a>${previewBtn}</div>
      <p><a href="/example">Watch the example</a></p>
    </aside>
  </div>
</section>
${versus()}
${finalCta()}`);
}

// ---------- STATE PAGES ----------
for (const s of STATES) {
  const others = STATES.filter((o) => o.slug !== s.slug).map((o) => `<a href="/land-video/${o.slug}">${o.name}</a>`).join(' · ');
  page('/land-video/' + s.slug, {
    title: `${s.name} land video: drone-free 3D parcel flyover in 24 hours — ${SITE.name}`,
    desc: s.desc, priority: 0.8,
    ld: [serviceLd(`${s.name} land parcel flyover video`, s.desc, '/land-video/' + s.slug)],
  }, `${phead({ crumbs: [[null, 'US land'], [null, s.name]], eyebrow: `${s.name} · land parcel video`, h1: s.h1, lede: s.lede, img: s.img || '/img/16x9_t35s.jpg' })}
<section style="padding-top:30px">
  <div class="wrap two">
    <div class="prose">
      ${s.intro}
      <h2>The public data we use in <i>${s.name}</i></h2>
      <div class="scroll"><table class="tbl">
        <tr><th>Fact</th><th>Source in ${s.name}</th></tr>
        ${s.sources.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}
      </table></div>
      <h2>What the video <i>shows</i></h2>
      <ul>${s.shows.map((x) => `<li>${x}</li>`).join('')}</ul>
      ${s.extra || ''}
      <p class="cov"><strong>${s.slug === 'texas' ? 'Coverage:' : 'Honest note:'}</strong> ${s.slug === 'texas' ? COVERAGE.full : `today we produce Texas parcels every day. Orders in ${s.name} are checked first: we look up the county's public parcel data for your lot, and you only pay if we can make it.`}</p>
      <h2>How to order a ${s.name} land video</h2>
      <p>Send the address or the parcel number (APN) and the county. We check the county's parcel data within a few hours and email you; you only pay once we confirm. The video and fact sheet arrive within 24 hours. A drone shoot usually takes days or weeks to schedule; for land that sits far from town, that wait is often the longest part of getting a listing live.</p>
      <p style="margin-top:24px;font-size:14px">Other states: ${others}. Any other state: <a href="/order">tell us the county</a>.</p>
    </div>
    <aside class="aside">
      <h3>${s.name} land video</h3>
      <ul>
        <li><b>${LAND.name}</b> · ${money(LAND.price)} with the full fact sheet</li>
        <li><b>${KIT.name}</b> · +${money(KIT.price)}: ${KIT.detail}</li>
        <li><b>Agencies</b> · ${PLAN.name} ${money(PLAN.price)}/${PLAN.per} for ${PLAN.count}; bundles of ${P.bundles.map((b) => `${b.count} for ${money(b.price)}`).join(', ')}</li>
        <li><b>Within 24 hours</b> · by email after confirmation</li>
        <li><b>Money back</b> · if the video is not right</li>
      </ul>
      <div class="btns"><a class="btn" href="/order?package=land">Order for ${s.name}</a>${previewBtn}</div>
      <p><a href="/example">Watch the example</a></p>
    </aside>
  </div>
</section>
${finalCta(`Your ${s.name} land,<br><i>from above</i>.`)}`);
}

// ---------- 404 ----------
page('/404.html', { title: `Page not found — ${SITE.name}`, desc: 'This page does not exist.', noindex: true }, `${phead({ eyebrow: '404', h1: 'Off the <i>map</i>.', lede: 'This page does not exist. Try the home page, the example video or the order form.' })}
<section class="tight"><div class="wrap"><div class="btns"><a class="btn" href="/">Home</a><a class="btn ghost" href="/example">Example</a><a class="btn ghost" href="/order">Order</a></div></div></section>`);

// ---------- sitemap, robots, favicon ----------
const today = '2026-12-25';
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${SITE.base}${p.path === '/' ? '/' : p.path}</loc><lastmod>${today}</lastmod><priority>${p.priority.toFixed(1)}</priority></url>`).join('\n')}
</urlset>
`);
writeFileSync(join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE.base}/sitemap.xml\n`);
writeFileSync(join(ROOT, 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#0d0f0c"/><path d="M9 11 L22 8 L24 21 L11 24 Z" fill="none" stroke="#f2cf63" stroke-width="3" stroke-linejoin="round"/></svg>\n`);
console.log(`built ${pages.length} pages into ${ROOT}`);
