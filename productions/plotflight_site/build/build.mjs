// Generates the static PlotFlight site into ../site (clean URLs: /pricing -> site/pricing/index.html).
// Run: node build/build.mjs   (no dependencies). Prices etc. live in config.mjs.
import { PREVIEWS } from './previews.mjs';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, EXAMPLES, EXAMPLES_NL, REGIONS, HERO, HERO_NL, FEATURED, PRICING, COVERAGE, HOUSE, HOUSE_PAGES, houseLive, HOUSE_FILM, legalDate, money, perVideo, byId, filmSources, ORDER_SAMPLE, packageGroups } from './config.mjs';
import { STATES, LANDINGS } from './content.mjs';
import { buildNl } from './nl.mjs';
import { EUROPE, GUIDES, buildGuides } from './guides.mjs';
import { houseBlock, houseBody, houseBtn, houseFaq, houseFields, houseVideoLd, sendBody } from './house.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.PF_SITE || join(HERE, '..', 'site'); // PF_SITE: see images.mjs
const IMAGES = JSON.parse(readFileSync(process.env.PF_SITE ? join(ROOT, '..', 'images.json') : join(HERE, 'images.json'), 'utf8')); // written by images.mjs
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
const INSIDE = byId('home_inside'); // only while houseLive
const IF = (html) => (houseLive ? html : ''); // the house film: on the site only while it is live
const previewHref = '/free-preview#ask'; // the short form itself (31 Dec): email and address, no package, no payment
const previewBtn = `<a class="btn ghost" href="${previewHref}">Get a free clip of your property</a>`;
const plainLine = 'Plain map flyovers exist elsewhere, but they come without the sourced fact sheet a buyer asks for.';

// ---------- examples and their images ----------
// Every landscape image on the site belongs to one example and carries data-ex="<slug>" (test/plotflight.test.ts reads
// it: no page may show the same example in two blocks in a row). Sizes come from images.json: nothing is upscaled.
const EX = Object.fromEntries(EXAMPLES.map((e) => [e.slug, e]));
for (const e of EXAMPLES) if (!IMAGES[e.slug]) throw new Error(`no images for example "${e.slug}": run node build/images.mjs`);
if (!EX[HERO] || !EX[FEATURED]) throw new Error('HERO and FEATURED in config.mjs must be slugs of EXAMPLES');
const RING = EXAMPLES.map((e) => e.slug);
const ring = (slug, step) => RING[(RING.indexOf(slug) + step + RING.length * 8) % RING.length];
const HOME_EX = EXAMPLES.find((e) => e.type === 'home') || null;
const acresNum = (e) => (Number.isInteger(e.acres) ? e.acres.toFixed(1) : String(e.acres)); // 15 -> "15.0", as on its fact card
const acresOf = (e) => e.size ?? `${acresNum(e)} acres`;       // "15.0 acres", or "4.25 ha" where land is measured that way
const sizeAdj = (e) => e.size ?? `${acresNum(e)}-acre`;        // "the 15.0-acre example parcel"
const sizeShort = (e) => e.size ?? `${acresNum(e)} ac`;
const placeOf = (e) => `${e.where}, ${e.region}`;
const noun = (e) => (e.type === 'home' ? 'home' : 'parcel');
const wideSet = (slug) => IMAGES[slug].wide.map(([w]) => `/img/ex/${slug}-${w}.jpg ${w}w`).join(', ');
const tallSet = (slug) => IMAGES[slug].tall.map(([w]) => `/img/ex/${slug}-p${w}.jpg ${w}w`).join(', ');
/** One example's master as a responsive <img>. `sizes` is the CSS width it is shown at. */
function exImg(slug, { sizes = '100vw', alt = '', cls = '', lazy = true, extra = '' } = {}) {
  const wide = IMAGES[slug].wide, [w, h] = wide[Math.min(2, wide.length - 1)]; // 1280 as the fallback src
  return `<img${cls ? ` class="${cls}"` : ''} data-ex="${slug}" src="/img/ex/${slug}-${w}.jpg" srcset="${wideSet(slug)}" sizes="${sizes}" alt="${esc(alt)}" width="${w}" height="${h}"${lazy ? ' loading="lazy"' : ''}${extra}>`;
}
const altOf = (e) => `Aerial 3D view of the ${sizeAdj(e)} example ${noun(e)} in ${placeOf(e)}, outlined in pale cream`;
const posterOf = (e) => { if (!IMAGES[e.slug].poster) throw new Error(`no poster for "${e.slug}": add build/masters/${e.slug}-poster.jpg and run node build/images.mjs`); return IMAGES[e.slug].poster; };
const posterTallOf = (e) => IMAGES[e.slug].posterTall || null;
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen'];
const numWord = (n) => NUM[n] ?? String(n);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const listOf = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const uniq = (a) => [...new Set(a)];
const regionsLine = listOf(uniq(EXAMPLES.map((e) => REGIONS[e.region].name)));                 // "Texas and North Carolina"
const outlinesLine = listOf(uniq(EXAMPLES.map((e) => REGIONS[e.region].outline)));
const SECS = EXAMPLES.map((e) => e.seconds), secs = Math.min(...SECS) === Math.max(...SECS) ? `${SECS[0]}` : `${Math.min(...SECS)} to ${Math.max(...SECS)}`; // the films we show
const art = (slug) => { if (!EX[slug]) throw new Error(`no live example "${slug}" for this picture`); return slug; };
const kindsLine = listOf(EXAMPLES.map((e) => e.kind.toLowerCase()));

/** "Any kind of property": one labelled still per example, linking to its place on /examples. Starts after `after`. */
function kinds({ after = RING[RING.length - 1], skip = null, eyebrow = 'Any kind of property', text = null } = {}) {
  const order = RING.map((_, i) => ring(after, i + 1)).filter((s) => s !== skip);
  const n = order.length, cols = n <= 5 ? n : n === 6 ? 3 : n <= 8 ? 4 : n <= 10 ? 5 : 6; // tiles per row on a wide screen; a shorter last row fills the width
  return `<div class="kinds">
  <div class="wrap kh"><div class="eyebrow">${eyebrow}</div><p>${text ?? `${cap(kindsLine)}: ${numWord(EXAMPLES.length)} real properties in ${regionsLine}, each filmed from public data alone.`} <a href="/examples">See all ${numWord(EXAMPLES.length)} examples →</a></p></div>
  <div class="strip" style="--cols:${cols}">
    ${order.map((s, i) => `<a href="/examples#${s}">${exImg(s, { sizes: `(max-width:760px) ${n % 2 && i === n - 1 ? 100 : 72}vw, ${Math.round(100 / (i < n - (n % cols) ? cols : n % cols))}vw`, alt: altOf(EX[s]), extra: ` style="object-position:50% ${Math.round((EX[s].focus?.[1] ?? 0.5) * 100)}%"` })}<span class="capn"><b>${EX[s].kind}</b>${acresOf(EX[s])} · ${placeOf(EX[s])}</span></a>`).join('\n    ')}
  </div>
</div>`;
}

const NAV = [
  ['/how-it-works', 'How it works'],
  ['/examples', 'Examples'],
  ['/pricing', 'Pricing'],
  ['/faq', 'FAQ'],
];

// The pages that exist in English and in Dutch (nl.mjs): each names the other for search engines.
const TWINS = [['/', '/nl'], ['/order', '/nl/bestellen'], ['/free-preview', '/nl/gratis-beeld'], ['/terms', '/nl/voorwaarden'], ['/privacy', '/nl/privacy'], ...(houseLive ? [[HOUSE_PAGES.en, HOUSE_PAGES.nl]] : [])];
const hreflang = (path) => {
  const t = TWINS.find((x) => x.includes(path));
  return t ? [['en', t[0]], ['nl', t[1]], ['x-default', t[0]]].map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${SITE.base}${p}">\n`).join('') : '';
};

const ORG = { '@type': 'Organization', name: SITE.name, url: SITE.base + '/', email: SITE.email };

function head({ title, desc, path, ld = [], image = IMAGES[HERO].og, noindex = false, lang = 'en' }) {
  const url = SITE.base + (path === '/' ? '/' : path);
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
${noindex ? '' : hreflang(path)}<meta property="og:type" content="website">
${lang === 'nl' ? '<meta property="og:locale" content="nl_BE">\n' : ''}<meta property="og:site_name" content="${SITE.name}">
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
<a class="skip" href="#main">${lang === 'nl' ? 'Naar de inhoud' : 'Skip to content'}</a>`;
}

function header(path) {
  const links = NAV.map(([h, t]) => `<a class="nl" href="${h}"${path === h ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  const drop = [['/', 'Home'], ...NAV, ['/order', 'Order']].map(([h, t]) => `<a href="${h}">${t}</a>`).join('');
  return `<header class="site-head"><div class="wrap">
  <a class="logo" href="/" aria-label="${SITE.name} home"><i></i><span>${SITE.name}</span></a>
  <nav aria-label="Main">${links}<a class="lang" href="/nl" hreflang="nl" lang="nl" aria-label="Nederlands">NL</a><a class="order" href="/order"${path === '/order' ? ' aria-current="page"' : ''}>Order</a>
  <details class="menu"><summary>Menu</summary><div class="drop">${drop}</div></details></nav>
</div></header>`;
}

function footer() {
  const st = STATES.map((s) => `<li><a href="/land-video/${s.slug}">${s.name}</a></li>`).join('');
  const ld = LANDINGS.map((l) => `<li><a href="/${l.slug}">${l.nav}</a></li>`).join('');
  return `<footer><div class="wrap">
  <div class="fgrid">
    <div><a class="logo" href="/"><i></i><span>${SITE.name}</span></a>
      <p style="margin-top:14px;max-width:320px">Drone-free 3D flyover videos of land and homes, made from official public map data. We check your parcel first; then by email within 24 hours of payment.${IF(' Homes also inside, from your own photos.')}</p>
      <p style="margin-top:14px"><a href="mailto:${SITE.email}">${SITE.email}</a></p></div>
    <div><h4>Product</h4><ul><li><a href="/how-it-works">How it works</a></li><li><a href="/examples">Examples</a></li><li><a href="/pricing">Pricing</a></li><li><a href="/order">Order</a></li><li><a href="/free-preview">Free preview</a></li><li><a href="/faq">FAQ</a></li><li><a href="/about">About us</a></li></ul></div>
    <div><h4>Uses</h4><ul>${ld}</ul></div>
    <div><h4>US land</h4><ul>${st}</ul></div>
    <div><h4>Europe</h4><ul>${EUROPE.map((e) => `<li><a href="/land-video/${e.slug}">${e.nav}</a></li>`).join('')}</ul></div>
    <div><h4>Guides</h4><ul><li><a href="/guides">All guides</a></li>${GUIDES.map((g) => `<li><a href="/guides/${g.slug}">${g.nav}</a></li>`).join('')}</ul></div>
  </div>
  <div class="legal"><span>© 2026 ${SITE.name} · operated by ${SITE.operator}, ${SITE.city}</span><span><a href="/terms">Terms</a> · <a href="/privacy">Privacy</a></span></div>
</div></footer>`;
}

function page(path, meta, body, { scripts = '' } = {}) {
  const html = `${head({ ...meta, path })}
${(meta.header ?? header)(path)}
<main id="main">
${body}
</main>
${(meta.footer ?? footer)()}
<script src="/js/source.js" defer></script>
<script src="/js/count.js" defer></script>
${scripts}
</body>
</html>
`;
  const file = path === '/' ? join(ROOT, 'index.html') : path.endsWith('.html') ? join(ROOT, path) : join(ROOT, path, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  if (!meta.noindex) pages.push({ path, priority: meta.priority ?? 0.7, date: meta.date });
}

const phead = ({ crumbs = [], eyebrow, h1, lede, art = RING[0] }) => `<div class="phead">
  ${exImg(art, { cls: 'bg', lazy: false })}
  <div class="wrap">
    ${crumbs.length ? `<div class="crumbs"><a href="/">Home</a>${crumbs.map(([h, t]) => ` / ${h ? `<a href="${h}">${t}</a>` : t}`).join('')}</div>` : ''}
    ${eyebrow ? `<div class="eyebrow" style="margin-top:14px">${eyebrow}</div>` : ''}
    <h1>${h1}</h1>
    ${lede ? `<p class="lede">${lede}</p>` : ''}
  </div>
</div>`;

const finalCta = (art, h = 'Your parcel,<br><i>from above</i>.', p = 'Send the address or parcel number. We check it within a few hours, and you only pay once we confirm we can make it.') => `<div class="final">
  ${exImg(art, { sizes: '(max-width:760px) 230vw, 100vw' })}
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
      <div class="us"><div class="eyebrow">${SITE.name}</div><h3 class="mt">Send an address</h3><div class="big">Within 24 hours</div><p style="color:var(--sand-2)">of payment, by email, once we have checked your parcel</p>
        <ul><li><b>No weather</b> · nothing has to fly</li><li><b>No site visit</b> · we work from the public record</li><li><b>Official boundary</b> · drawn on screen, with the source named</li><li><b>Honest limit</b> · the aerial photo is the latest public one, and trees are part of the photo</li></ul></div>
    </div>
    <p class="note" style="margin-top:16px;color:var(--sand-2);font-size:13px">Drone timings vary by area and season; "usually" is the honest word. You can use both: a drone for the house, a flyover for the land and the location.</p>
  </div>
</section>`;

const exampleFacts = `<div class="facts">
  <div class="fact"><div class="k">Size</div><div class="v">15.0 acres</div><div class="s">GIS outline; 16.71 acres deeded · Blanco CAD via TxGIO StratMap</div></div>
  <div class="fact"><div class="k">Gentle ground</div><div class="v">≈ 2.4 acres</div><div class="s">Under 15% slope, along the road · USGS 3DEP 1 m lidar</div></div>
  <div class="fact"><div class="k">Road frontage</div><div class="v">≈ 730 ft</div><div class="s">Along Brushy Ridge Trail · Overture Maps roads (© OpenStreetMap contributors)</div></div>
  <div class="fact"><div class="k">Flood zone</div><div class="v">No FEMA map here</div><div class="s">Not mapped is not the same as no risk · FEMA NFHL, queried 26 Dec 2026</div></div>
  <div class="fact"><div class="k">Septic</div><div class="v">Very limited</div><div class="s">Limestone at 11–15 in; engineered system likely · USDA NRCS soil survey</div></div>
  <div class="fact"><div class="k">Market value 2026</div><div class="v">$465,650</div><div class="s">Est. tax ≈ $5,350–$5,760/yr before exemptions · Blanco CAD, Texas Comptroller</div></div>
</div>`;

const sampleSheet = `<section id="sample-sheet">
  <div class="wrap split">
    <div class="intro"><div class="eyebrow">Sample fact sheet · real parcel</div><h2 class="mt">The page a buyer<br>actually <i>asks for</i>.</h2><p>This is the sheet that came with the example video: 16 lines on one page, each with its public source, and plain notes where the data stops (no FEMA map, mineral rights not public, a GIS outline is not a survey). You get one like it with every order.</p><div class="btns" style="margin-top:22px"><a class="btn" href="/sample-fact-sheet.pdf">Open the sample sheet (PDF)</a></div></div>
    <a href="/sample-fact-sheet.pdf" aria-label="Open the sample fact sheet as a PDF" style="display:block;background:#fff;padding:10px;border-radius:6px;box-shadow:0 18px 50px rgba(0,0,0,.45);max-width:460px;justify-self:end"><img src="/img/sample-sheet.jpg" alt="Sample one-page fact sheet for a 15-acre parcel in Blanco County, Texas, with a slope map and the source of every fact" loading="lazy" width="935" height="1210" style="display:block;width:100%;height:auto"></a>
  </div>
</section>`;

// Card backgrounds: the home example once there is one (the private column sells the home video), else a lot between
// houses; the agency column gets a different kind of ground, never the hero's or the featured example's.
const CARD_A = HOME_EX ? HOME_EX.slug : RING[1];
const CARD_B = RING.find((s) => ![CARD_A, HERO, FEATURED].includes(s)) || ring(CARD_A, 1);
const priceCols = (withLinks = true) => `<div class="cols">
  <div class="pc dense">${exImg(CARD_A, { sizes: '(max-width:860px) 100vw, 50vw' })}
    <h3>${houseLive ? 'One property' : 'Private sellers'}</h3><div class="who">${houseLive ? 'For owners and for agents · one property, one price' : 'Selling your own land or home · one property, one price'}</div>
    ${P.private.map((p) => `<div class="pr"><span>${p.name}<small>${p.detail}${p.id === 'home' && HOME_EX ? ` · <a href="/real-estate-flyover-video#home-example">see a home example</a>` : ''}${p.id === 'home_inside' ? ` · <a href="${HOUSE_PAGES.en}">watch the example</a>` : ''}</small></span><span class="p"><b>${money(p.price)}</b>${withLinks ? `<a class="go" href="/order?package=${p.id}">Order</a>` : ''}</span></div>`).join('')}
    <div class="pr addon"><span>+ ${KIT.name}<small>${KIT.detail} · add it to a single ${houseLive ? 'land or home neighborhood video' : 'order'}</small></span><span class="p"><b>+${money(KIT.price)}</b></span></div>
  </div>
  <div class="pc dense">${exImg(CARD_B, { sizes: '(max-width:860px) 100vw, 50vw' })}
    <h3>Agencies &amp; investors</h3><div class="who">Estate agencies, land brokers, investors · your logo on every video</div>
    <div class="pr plan"><span><em class="tagline">Recurring</em>${PLAN.name}: ${PLAN.count} videos a ${PLAN.per}<small>${PLAN.detail}</small></span><span class="p"><b>${money(PLAN.price)}<small>/${PLAN.per === 'month' ? 'mo' : PLAN.per}</small></b>${withLinks ? `<a class="go" href="/order?package=${PLAN.id}">Start</a>` : ''}</span></div>
    ${P.bundles.map((b) => `<div class="pr"><span>${b.name}<small>${perVideo(b)} per property · homes or land</small></span><span class="p"><b>${money(b.price)}</b>${withLinks ? `<a class="go" href="/order?package=${b.id}">Order</a>` : ''}</span></div>`).join('')}
    <div class="pr custom"><span>${P.custom.name}<small>${P.custom.detail}</small></span><span class="p"><b>Ask us</b>${withLinks ? `<a class="go" href="/order?package=${P.custom.id}">Ask</a>` : ''}</span></div>
  </div>
</div>
<div class="notes3"><div><b>Within 24 hours of payment</b>A drone shoot usually takes days or weeks to schedule. Your video and sheet arrive by email within 24 hours of payment, and you pay only once we confirm your parcel.${IF(` The house film with the inside takes up to ${HOUSE.hours} hours, once all photos are in.`)}</div><div><b>Launch price</b>${P.launch} Prices in ${P.currency}. ${COVERAGE.texas}</div><div><b>Money back</b>Video not right? We redo it, or you get your money back. Not sure yet? <a href="${previewHref}" style="color:var(--gold)">Get a free clip of your property</a>.</div></div>`;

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
      <div class="promise"><p>We are new, so we show our work instead of testimonials. <a href="/about" style="color:var(--gold)">How to check us</a>.</p><small>The films on this site are our own examples on real parcels. They are not drone videos and not surveys: the boundary is the official GIS outline, and every fact on the sheet names its source. If something is not public, the sheet says so. If your video is not right, you get your money back.</small></div>
    </div>
  </div>
</section>`;

// ---------- FAQ ----------
const FAQ = [
  ['How fast do I get the video?', `Within 24 hours of payment, by email. You pay only after we have checked your parcel, which takes a few hours. A drone shoot usually takes days or weeks to schedule because of weather, pilot travel and permits. We need none of that: the flyover is built from official map data.`],
  ['Is it filmed with a drone?', `No. It is rendered in 3D from lidar or national elevation data and official aerial photos. Trees and houses are part of the photo, so it looks like a smooth Google Earth style flight rather than drone footage. We never sell it as drone footage.${IF(' In the house film the house itself is a 3D model, built from your photos and floor plan.')}`],
  ['What exactly do I get?', `A video of ${secs} seconds, as long as its facts need, in two formats, widescreen 1920×1080 for listings and websites and vertical 1080×1920 for Reels, Shorts and TikTok, with licensed music, plus a one-page fact sheet (PDF) with the source of every fact. ${plainLine} Add the ${KIT.name} (+${money(KIT.price)}) for stills, a teaser and a square version.`],
  ['What is on the fact sheet?', `Everything we can find in that country's public registers: size, boundary, elevation and slope, road access and frontage, nearest towns, flood zone, soil (septic suitability in the US), zoning or land-use designation, heritage or protected areas, and value or tax data where it is public. The video shows the key facts, one at a time, so it stays readable.`],
  ['What if a fact is not public?', `Then the sheet says it is missing. We never guess or invent a number. Each fact carries its source and date so a buyer can check it.`],
  ['How exact is the boundary?', `It is the official GIS outline from the county or the national cadastre. That is close, but it is not a legal survey. In our Blanco County example the GIS outline measures 15.0 acres while the deed says 16.71 acres; we show the official figure and say where it comes from.`],
  ['How old is the aerial photo?', `We use the newest public orthophoto for that place. Depending on the area it can be one to four years old; the imagery date is on the sheet. In our Blanco County example it is from 2022.`],
  ['Which countries do you cover?', `${COVERAGE.texas} ${COVERAGE.rest} In the rest of Europe we look at countries with an open cadastre, such as France, Spain, Denmark and Austria. More about <a href="/land-video/europe">land video in Europe</a>.`],
  ['When do I pay?', `After we have checked that we can make your video. You send the order, we reply within a few hours, and you only pay once we confirm.`],
  ['What if the video is not right?', `Tell us within 14 days of delivery what is wrong. We redo it, or you get your money back.`],
  ['Can I use the video in ads and listings?', `Yes: on listing sites, your own website, social media and in ads for that property. Agency videos carry your logo.`],
  ['Do you need access to the property?', `No. Nobody visits the land and nothing flies over it. We only need the address or the parcel number (APN, cadastral number) and the county or region.${IF(' For the inside of a home you send us photos.')}`],
  ['Does it work for a home, not just land?', `Yes, but be clear on what it is: your home in its street and surroundings from the aerial photo, with the key facts. In the US roofs and trees are flat, because they are part of the photo. ${houseLive ? `Want the house itself and the rooms too? That is the <a href="${HOUSE_PAGES.en}">house film</a>, built from your own photos for ${money(INSIDE.price)}.` : 'For the house itself (architecture, interior) a photographer or drone still adds something. Land is where the flyover shows the most.'}${HOME_EX ? ` <a href="/real-estate-flyover-video#home-example">Watch the home example</a>.` : ''}`],
  [`What is the ${KIT.name}?`, `An add-on for single orders (${P.private.filter((p) => KIT.for.includes(p.id)).map((p) => p.name.toLowerCase()).join(' or ')}) for +${money(KIT.price)}: ${KIT.detail}. Handy for listing photos, ads and feeds that want a square video.`],
  [`How does the ${PLAN.name} work?`, `${money(PLAN.price)} per ${PLAN.per} for ${PLAN.count} videos every ${PLAN.per}, each with its fact sheet and your logo, each delivered within 24 hours of sending the address. Cancel any time; the ${PLAN.per} you paid for stays yours.`],
  ['Can I see my own property before I pay?', `Yes: ask for a free preview. You get a 6-second watermarked clip of your land or home from above, plus a still, by email within 24 hours, free and with no payment. We make up to ${PREV.perDay} a day, so requests are handled in order. <a href="/free-preview">What the free clip shows</a>.`],
  ['Is the fact sheet legal or survey advice?', `No. It collects public information with its sources. It does not replace a survey, a title search or the disclosure forms your state or country requires.`],
];
const faqHtml = (items) => items.map(([q, a]) => `<div class="qa"><h3>${q}</h3><p>${a}</p></div>`).join('\n');
const faqLd = (items) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

const serviceLd = (name, desc, url) => ({
  '@context': 'https://schema.org', '@type': 'Service', name, description: desc, url: SITE.base + url,
  serviceType: '3D aerial flyover video of land parcels and homes', provider: ORG,
  areaServed: ['United States', 'Belgium', 'Netherlands'].map((n) => ({ '@type': 'Country', name: n })),
  offers: { '@type': 'AggregateOffer', priceCurrency: P.currency, lowPrice: Math.min(...P.private.map((p) => p.price)), highPrice: Math.max(...P.bundles.map((b) => b.price)) },
});

/** A plain page (order form, terms, privacy, free preview) for search engines, with its place on the site. */
const webPageLd = (path, name, description) => ({ '@context': 'https://schema.org', '@type': 'WebPage', name, description, url: SITE.base + path, inLanguage: 'en', isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.base + '/' }, publisher: ORG });

/** An example's film: 16:9 with its poster, and the 9:16 one for the phone frame (its own tall poster when we have one). */
const filmWide = (e, label = `Flyover video of the ${acresOf(e)} example ${noun(e)} in ${placeOf(e)}, widescreen 16:9`) => { const [src, w, h] = posterOf(e); return `<video data-ex="${e.slug}" controls preload="none" playsinline poster="${src}" width="${w}" height="${h}" aria-label="${esc(label)}">${filmSources(e.wide)}</video>`; };
const filmTall = (e) => { const t = posterTallOf(e); return `<video data-ex="${e.slug}" controls preload="none" playsinline${t ? ` poster="${t[0]}" width="${t[1]}" height="${t[2]}"` : ''} aria-label="${esc(`Flyover video of the ${acresOf(e)} example ${noun(e)} in ${placeOf(e)}, vertical 9:16`)}">${filmSources(e.tall)}</video>`; };

// ---------- HOME ----------
page('/', {
  title: `3D flyover videos of land and homes from map data — ${SITE.name}`,
  desc: `Drone-free 3D flyover videos of land and homes from official map data, with a fact sheet that names every source. By email within 24 hours of payment, from ${fromPrice}.`,
  priority: 1.0,
  ld: [serviceLd(`${SITE.name} parcel flyover video`, '3D flyover video of a land parcel or home from official public map data, with a one-page fact sheet that lists the source of every fact. Delivered by email within 24 hours of payment.', '/'), { '@context': 'https://schema.org', ...ORG }],
}, `<div class="hero">
  <picture>
    <source media="(max-width:700px)" srcset="${tallSet(HERO)}" sizes="100vw" width="${IMAGES[HERO].tall.at(-1)[0]}" height="${IMAGES[HERO].tall.at(-1)[1]}">
    ${exImg(HERO, { alt: altOf(EX[HERO]), lazy: false, extra: ' fetchpriority="high"' })}
  </picture>
  <div class="tag"><b>Example flyover</b>${placeOf(EX[HERO])}<br>${acresOf(EX[HERO])}</div>
  <div class="copy"><div class="wrap">
    <h1>Your land or home<br>from above.<br><i>In your inbox within 24&nbsp;hours of&nbsp;payment.</i></h1>
    <div class="side"><span class="fast">No drone · no site visit</span>A drone shoot usually takes days or weeks to schedule: weather, pilot travel, permits. We make a cinematic 3D flyover of your land or home from official map data, with the fact sheet a buyer asks for: every fact with its source. We check your parcel first; you pay after that.
      <div class="btns"><a class="btn" href="${previewHref}">See your own property first · free</a><a class="btn ghost" href="/order?package=land">Order a land video · ${money(LAND.price)}</a></div>
      <p class="sub"><a href="/examples">Watch the examples</a> · ${COVERAGE.texas.replace(/:.*/, '')}; elsewhere on request${IF(`<br>Selling a house? <a href="${HOUSE_PAGES.en}">We also film it inside</a>, from your photos`)}</p></div>
  </div></div>
</div>

${kinds({ after: ring(HERO, 1) })}
${IF(houseLive && houseBlock(false))}
${versus()}

<section class="alt" id="how">
  <div class="wrap">
    <div class="head2"><div><div class="eyebrow">How it works</div><h2 class="mt">An address in.<br>A <i>film</i> out.</h2></div><p>We turn the public record of a property into something a buyer can actually see: where it is, how the ground falls, which road reaches it. <a href="/how-it-works" style="color:var(--gold)">The full process →</a></p></div>
    <div class="steps">
      <div class="step"><div class="n">1</div><h3>Send the address or parcel number</h3><p>Texas, Flanders and the Netherlands today. Another state or country? Send it anyway. We check within a few hours that the public data is there, and you only pay once we confirm.</p></div>
      <div class="step"><div class="n">2</div><h3>We build the dossier and fly it</h3><p>That country's own registers: boundary, terrain, aerial photo, flood, soil, zoning. Then a smooth 3D flight with the key facts on screen.</p></div>
      <div class="step"><div class="n">3</div><h3>Within 24 hours of payment</h3><p>In your inbox: widescreen for listings, vertical for Reels and Shorts, plus the one-page fact sheet as a PDF.</p></div>
    </div>
  </div>
</section>

<section id="example" style="padding-top:clamp(64px,9vw,140px)">
  <div class="cinema">
    ${filmWide(EX[FEATURED])}
    <span class="lbl">Example · real parcel, our own demo</span>
  </div>
  <div class="wrap">
    <div class="below">
      <div>
        <div class="eyebrow">The example</div>
        <h2 class="mt">15 acres of<br><i>Hill Country</i>.</h2>
        <p>A vacant wooded hillside north of Blanco, Texas. The ${EX[FEATURED].seconds}-second film opens on the region, moves in on the lot, draws its boundary and shows it from several sides, one fact at a time. Made entirely from free public data: no drone, no visit.</p>
        <div class="meta"><div><b>${EX[FEATURED].seconds} s</b>video length</div><div><b>2</b>formats</div><div><b>7</b>public sources</div></div>
        <div class="btns"><a class="btn ghost" href="/example">Sources and details</a><a class="btn ghost" href="/examples">See more examples</a></div>
      </div>
      <div class="phone">${filmTall(EX[FEATURED])}</div>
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
    <div class="head2"><div><div class="eyebrow">Who it is for</div><h2 class="mt">Made for <i>selling land and homes</i>.</h2></div><p>Anyone who needs a buyer to understand a property before they drive out to it.</p></div>
    <div class="cards">
      <a class="card" href="/land-listing-video"><h3>Land sellers</h3><p>A listing video that shows the boundary, the slope and the road, not just grass from the gate.</p><span class="more">Land listing video →</span></a>
      <a class="card" href="/real-estate-flyover-video"><h3>Estate agents</h3><p>${houseLive ? 'A farmhouse, a ranch or a house on acreage: the land, the house and the rooms in one film. Or a flyover for every listing, with your logo.' : `A flyover for every listing in a day, with your logo: ${PLAN.count} a ${PLAN.per} on the ${PLAN.name}, or a bundle.`}</p><span class="more">${houseLive ? 'House film' : 'Real estate flyover'} →</span></a>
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

${finalCta(ring(CARD_B, 1) === CARD_A ? HERO : ring(CARD_B, 1))}`);

// ---------- PRICING ----------
const offerCatalog = {
  '@context': 'https://schema.org', '@type': 'Service', name: `${SITE.name} parcel and home flyover videos`, url: SITE.base + '/pricing', provider: ORG,
  description: '3D flyover video from official map data plus a one-page fact sheet with sources, delivered by email within 24 hours of payment.',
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
  desc: houseLive ? `Land video ${money(LAND.price)}, home video ${money(HOME.price)}, house film with the inside ${money(INSIDE.price)}, bundles from ${minPer} per property. You pay only after our check.` : `Land video ${money(LAND.price)}, home video ${money(HOME.price)}, ${PLAN.count} videos a ${PLAN.per} for ${money(PLAN.price)}, bundles from ${minPer} per property. You pay only after we confirm your parcel.`,
  priority: 0.9, ld: [offerCatalog],
}, `${phead({ crumbs: [[null, 'Pricing']], eyebrow: 'Pricing', h1: 'One property, or <i>the whole list</i>.', lede: `A drone shoot usually takes days or weeks to schedule. With ${SITE.name} you get the video by email within 24 hours of payment, at a fixed price per property. ${P.launch}`, art: HERO })}
<section style="padding-top:20px">
  <div class="wrap">${priceCols()}</div>
</section>
<section class="alt">
  <div class="wrap split">
    <div class="intro"><div class="eyebrow">Included in every video</div><h2 class="mt">What you <i>get</i>.</h2><p>Every package, private or agency, gets the same production. The agency plan and bundles add your logo and a lower price per property.</p><p>${plainLine}</p></div>
    <div class="prose">
      <ul>
        <li><strong>Widescreen video</strong>, 1920×1080, ${secs} seconds, for listing sites and your website</li>
        <li><strong>Vertical video</strong>, 1080×1920, for Instagram Reels, YouTube Shorts and TikTok</li>
        <li><strong>Licensed music</strong>, mixed to social-media loudness</li>
        <li><strong>The official boundary</strong> drawn on the terrain (land videos) or the home marked in its street</li>
        <li><strong>The key facts</strong> on screen, one at a time: size, road frontage, slope, flood zone and more, each with its source</li>
        <li><strong>A one-page fact sheet (PDF)</strong> with every fact we found and the source of each</li>
        <li><strong>Delivery by email within 24 hours</strong> of payment</li>
        <li><strong>A redo or your money back</strong> if the video is not right</li>
        <li><strong>Optional ${KIT.name}</strong> (+${money(KIT.price)}, single orders): ${KIT.detail}</li>
      </ul>${IF(`
      <p><strong>The house film</strong> adds the house in 3D and up to ${HOUSE.maxRooms} rooms from your photos, plus a version without our name in it for the MLS. It arrives within ${HOUSE.hours} hours of payment, once all photos are in. <a href="${HOUSE_PAGES.en}">What you get and what you send</a>.</p>`)}
    </div>
  </div>
</section>
${versus('Why book a drone <i>and wait</i>?')}
<section class="alt">
  <div class="wrap faqgrid">
    <div><div class="eyebrow">Pricing questions</div><h2 class="mt">Good to <i>know</i>.</h2></div>
    <div>
      <div class="qa"><h3>When do I pay?</h3><p>Only after we confirm we can make your video. Send the order; we check the public data for your parcel within a few hours and reply by email with a payment link.</p></div>
      <div class="qa"><h3>How fast is it, really?</h3><p>Within 24 hours of payment, by email; you pay only once we confirm your parcel. A drone shoot usually takes days or weeks to schedule because of weather, pilot travel and permits.</p></div>
      <div class="qa"><h3>What is the launch price?</h3><p>The prices on this page are for our first 20 customers. If they change later, we will say so here; an order you already placed keeps its price.</p></div>
      <div class="qa"><h3>What if it is not right?</h3><p>Tell us within 14 days of delivery what is wrong. We redo the video, or you get your money back.</p></div>
      <div class="qa"><h3>What is the ${KIT.name}?</h3><p>+${money(KIT.price)} on a single ${LAND.name.toLowerCase()} or ${HOME.name.toLowerCase()}: ${KIT.detail}.</p></div>
      <div class="qa"><h3>How does the ${PLAN.name} work?</h3><p>${money(PLAN.price)} a ${PLAN.per} for ${PLAN.count} videos, each with its fact sheet and your logo, each within 24 hours of sending the address. Cancel any time; the ${PLAN.per} you paid for stays yours.</p></div>
      <div class="qa"><h3>Can I try it first?</h3><p>Yes. <a href="${previewHref}">Ask for a free preview</a> of your parcel: a 6-second watermarked clip from above, plus a still, by email within 24 hours, free, no payment.</p></div>
      <div class="qa"><h3>More than 25 properties?</h3><p>Ask us for a custom price with the number of properties and the countries. <a href="/order?package=custom">Send a request</a>.</p></div>
    </div>
  </div>
</section>
${finalCta(ring(CARD_B, 1) === HERO ? ring(CARD_B, 2) : ring(CARD_B, 1), 'Ready when <i>you</i> are.')}`); // never the picture the page opened with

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
  desc: `Order a drone-free 3D flyover video of your land or home. We check your parcel in a few hours; pay only once we confirm. By email within 24 hours of payment.`,
  priority: 0.9, ld: [webPageLd('/order', 'Order a flyover video', 'Order form for a 3D flyover video of a land parcel or home.'), offerCatalog],
}, `${phead({ crumbs: [[null, 'Order']], eyebrow: 'Order', h1: 'Tell us which <i>property</i>.', lede: `You get a 3D film of your own property and a fact sheet that names the source of every fact, built on official public data. We check your parcel first and email you within a few hours. You only pay once we confirm we can make it; the video arrives within 24 hours of payment.`, art: art('gillespie') })}
<section style="padding-top:30px">
  <div class="wrap two">
    <div>
      ${ORDER_SAMPLE({ film: '/img/ex/blanco-640.jpg', filmAlt: 'Aerial 3D view of a 15-acre wooded parcel in Blanco County, Texas, with its outline', filmUrl: '/examples#blanco', filmCap: '<b>The film</b> · watch this one', sheet: '/img/sample-sheet.jpg', sheetSize: [935, 1210], sheetAlt: 'One-page fact sheet of the same parcel, with a slope map and the source of every fact', sheetUrl: '/sample-fact-sheet.pdf', sheetCap: '<b>The fact sheet</b> · open PDF', free: 'Want to see your own property first? <a href="/free-preview">Ask for a free still</a>: by email within 24 hours, no payment.', label: 'What you get, shown on a sample parcel in Texas' })}
      <p class="hint" style="margin:0 0 18px"><b>Is my area covered?</b> ${COVERAGE.anyway}</p>
      <div id="order-status" class="status" role="status" aria-live="polite" hidden></div>
      <form id="order-form" class="form" novalidate data-api="${SITE.orderApi}" data-email="${SITE.email}">
        <div><label for="f-name">Name</label><input id="f-name" name="name" autocomplete="name" required maxlength="120"></div>
        <div><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" required maxlength="200"></div>
        <div><label for="f-role">You are <small>(optional)</small></label><select id="f-role" name="role"><option value="">Choose…</option><option value="private_seller">Private seller</option><option value="agent">Estate agent / broker</option><option value="investor">Land investor</option><option value="other">Other</option></select></div>
        <div><label for="f-country">Country</label><select id="f-country" name="country" required><option value="">Choose…</option>${countries.map((c) => `<option>${c}</option>`).join('')}</select></div>
        <div class="full"><label for="f-address">Address or parcel number <small>(APN, cadastral number)</small></label><input id="f-address" name="address" required maxlength="300" placeholder="e.g. 123 Ranch Rd, or APN 12-345-678"></div>
        <div><label for="f-county">County / region</label><input id="f-county" name="county" maxlength="120" placeholder="e.g. Blanco County, TX"><div class="hint">In the US the county tells us where the parcel map is.</div></div>
        <div><label for="f-listing">Listing link <small>(optional${IF(', or a folder with photos')})</small></label><input id="f-listing" name="listingUrl" type="url" maxlength="500" placeholder="https://"></div>
        <div class="full"><label for="f-package">Package</label><select id="f-package" name="package" required>${packageGroups(pkgOptions, 'One property', 'For agencies: several videos')}</select>
          <div class="hint" id="f-preview-note" hidden>${PREV.detail} Limited to ${PREV.perDay} a day. The <a href="${previewHref}">short form</a> asks only your email and the address.</div></div>
${IF(`        ${houseLive && houseFields(false)}\n`)}        <div class="full" id="f-kit-row"><label class="check" for="f-kit"><input id="f-kit" name="kit" type="checkbox" value="1" data-price="${KIT.price}" data-for="${KIT.for.join(' ')}"><span><strong style="color:var(--sand)">Add the ${KIT.name}, +${money(KIT.price)}</strong>: ${KIT.detail}.</span></label></div>
        <div class="full"><label for="f-notes">Notes <small>(optional)</small></label><textarea id="f-notes" name="notes" maxlength="2000" placeholder="Anything we should know: the selling points, the access road, your logo for agency videos, more addresses…"></textarea></div>
        <div class="hp" aria-hidden="true"><label for="f-web">Leave empty</label><input id="f-web" name="website" tabindex="-1" autocomplete="off"></div>
        <div class="full"><label class="check" for="f-consent"><input id="f-consent" name="consent" type="checkbox" required><span>You may contact me by email about this order. (We use your details only for this order; see the <a href="/privacy" style="color:var(--gold)">privacy notice</a>.)</span></label></div>
        <div class="full submitrow"><button class="btn" type="submit" id="f-submit">Send my order</button><span class="total" id="f-total" aria-live="polite" data-symbol="${P.symbol}"></span></div>
        <div class="full"><p class="hint" id="f-paynote">Nothing is charged now: you only pay once we confirm we can make it.</p><p class="hint"><b>Who is behind this?</b> ${SITE.name} is operated by ${SITE.operator} in Prague, Czech Republic. You pay on a secure Stripe page, and if the video is not right we redo it or you get your money back. Questions, or problems with the form? Email <span style="user-select:all;color:var(--sand)">${SITE.email}</span>.</p></div>
      </form>
    </div>
    <aside class="aside">
      <h3>What happens next</h3>
      <ul>
        <li><b>Right away</b> · a confirmation email with your order number</li>
        <li><b>Within a few hours</b> · we check that your parcel's public data exists and email you</li>
        <li data-paid><b>You pay</b> · only once we confirm we can make it, through the payment link in that email</li>
        <li data-paid><b>Within 24 hours of payment</b> · the video in two formats and the fact sheet in your inbox</li>
${IF(`        <li data-paid><b>House film with the inside</b> · you add your photos in the next step; it arrives within ${HOUSE.hours} hours of payment, once all photos are in</li>\n`)}        <li data-paid><b>Not right?</b> · tell us within 14 days: we redo it, or you get your money back</li>
      </ul>
      <p>A drone shoot usually takes days or weeks to schedule. We check your parcel within a few hours and need one day after payment.</p>
      <p>${COVERAGE.full}</p>
      <p>Not sure yet? Ask for the <a href="/free-preview">free preview</a>: one watermarked still of your property from above within 24 hours.</p>
    </aside>
  </div>
</section>`, { scripts: '<script src="/js/order.js" defer></script>' });

// ---------- FREE PREVIEW ----------
// Exactly what a preview order gives (land_flyover/make_order.py --still-only: a silent 6-second 1280x720
// clip and one 1920x1080 still, both with a "PlotFlight preview" watermark and the outline; no facts, no sheet). Never promise more here.
const PV = art('gillespie');
const previewFaq = [
  ['Is it really free?', 'Yes. There is no payment, no account and no obligation to order.'],
  ['Does the clip show facts about my property?', 'No. It shows the property from above and its outline. The facts, such as road frontage, slope and flood zone, come with the full video and its one-page fact sheet, each with its source.'],
  ['Does it work for a home?', 'Yes. You see the home from above, on its land, with the outline of the property. Roofs and trees are part of the aerial photo, and the clip does not show the inside.'],
  ['Can I put the free clip in my listing?', 'No, it carries a watermark and is only for judging whether you want to order. Clean stills come with the Listing kit.'],
  ['What if my property is outside Texas, Flanders and the Netherlands?', 'Send it anyway. We look at the public data for your county or country first, and we email you if we cannot make the clip.'],
  ['What happens to my address and email?', 'We use them for this request only. The <a href="/privacy">privacy notice</a> says how long we keep them.'],
];
// The easiest way in (31 Dec, a buyer walk: the free still asked as much as a paid order, next to "You pay"): only what a
// still needs. Sent to the same address as an order, as package "preview"; site/js/still.js, checked in lib/plotflight.ts.
const US_STATES = 'Alabama,Alaska,Arizona,Arkansas,California,Colorado,Connecticut,Delaware,Florida,Georgia,Hawaii,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Louisiana,Maine,Maryland,Massachusetts,Michigan,Minnesota,Mississippi,Missouri,Montana,Nebraska,Nevada,New Hampshire,New Jersey,New Mexico,New York,North Carolina,North Dakota,Ohio,Oklahoma,Oregon,Pennsylvania,Rhode Island,South Carolina,South Dakota,Tennessee,Texas,Utah,Vermont,Virginia,Washington,West Virginia,Wisconsin,Wyoming'.split(',');
const stillForm = `      <div id="ask" class="ask">
      <h2>Get your free clip</h2>
      <div id="still-status" class="status" role="status" aria-live="polite" hidden></div>
      <form id="still-form" class="form" novalidate data-api="${SITE.orderApi}" data-email="${SITE.email}">
        <div class="full"><label for="s-email">Your email</label><input id="s-email" name="email" type="email" autocomplete="email" required maxlength="200"></div>
        <div class="full"><label for="s-address">Address or parcel number</label><input id="s-address" name="address" required maxlength="300" placeholder="e.g. 123 Ranch Rd, or APN 12-345-678"></div>
        <div class="full"><label for="s-country">Country</label><select id="s-country" name="country" required>${countries.map((c) => c.replace(/ \(.*/, '')).map((c) => `<option>${c}</option>`).join('')}</select></div>
        <div data-us><label for="s-county">County</label><input id="s-county" name="county" required maxlength="80" placeholder="e.g. Blanco County"></div>
        <div data-us><label for="s-state">State</label><select id="s-state" name="state" required><option value="">Choose…</option>${US_STATES.map((s) => `<option>${s}</option>`).join('')}</select></div>
        <div class="hp" aria-hidden="true"><label for="s-web">Leave empty</label><input id="s-web" name="website" tabindex="-1" autocomplete="off"></div>
        <div class="full submitrow"><button class="btn" type="submit" id="s-submit">Send my free clip</button><span class="total">Free · by email within 24 hours</span></div>
        <div class="full"><p class="hint">We use your email and address only for this request; see the <a href="/privacy">privacy notice</a>. Problems with the form? Email <span style="user-select:all;color:var(--sand)">${SITE.email}</span>.</p></div>
      </form>
      </div>`;
page('/free-preview', {
  title: `Free aerial preview of your land or home — ${SITE.name}`,
  desc: `A free 6-second aerial clip of your own land or home by email within 24 hours: the property from above with its official outline, watermarked. No payment.`,
  priority: 0.8, image: IMAGES[PV].og,
  ld: [webPageLd('/free-preview', 'Free preview clip of your property', 'A 6-second watermarked aerial clip of your own land or home by email within 24 hours, free.'), faqLd(previewFaq)],
}, `${phead({ crumbs: [[null, 'Free preview']], eyebrow: 'Free preview', h1: 'See your own property <i>first</i>.', lede: 'Land or a home: send us the address or parcel number. Within 24 hours you get a 6-second clip of the property from above by email, with its official outline drawing itself on the ground, and a still. It is free, and there is nothing to pay later unless you order.', art: PV })}
<section style="padding-top:30px">
  <div class="wrap two">
    <div>
${stillForm}
    <div class="prose">
      <figure style="margin:0 0 34px">
        <video controls autoplay muted loop playsinline preload="none" poster="/img/free-preview-1280.jpg" width="1280" height="720" style="width:100%;height:auto;display:block" aria-label="Example of a free preview clip: wooded land in Blanco County, Texas, while its outline draws itself, with a watermark"><source src="/film/free-preview.mp4" type="video/mp4"></video>
        <figcaption style="margin-top:10px;font-size:14px;opacity:.75">An example: land in Blanco County, Texas, as the free clip shows it.</figcaption>
      </figure>
      <h2 style="margin-top:0">What you get</h2>
      <ul>
        <li><strong>A 6-second clip</strong> that glides round your land or home from above, 1280×720, without sound: the official aerial photo laid over measured terrain</li>
        <li><strong>One still image</strong> of the same view, 1920×1080</li>
        <li><strong>The outline of the property</strong> from the county or national parcel map</li>
        <li><strong>A "${SITE.name} preview" watermark</strong>, so it is for your eyes and not for a listing</li>
      </ul>
      <div class="btns"><a class="btn" href="${previewHref}">Get my free clip</a></div>
      <h2>What it does not show</h2>
      <p>The clip has no facts on it and comes without a fact sheet. For a home it shows the roof and the land around it, not the house up close and not the inside. The outline is the official mapped one, not a survey, and the aerial photo is the newest public one, which can be a few years old.</p>
      <p>The full video runs ${secs} seconds, with music and the key facts one at a time, and comes with a one-page sheet that names the source of every fact. See it in <a href="/examples">the examples</a>, or compare <a href="/pricing">the prices</a>.</p>
      <h2>How to ask for it</h2>
      <ol>
        <li>Fill in the form on this page: your email and the address or parcel number. In the US, add the county and the state.</li>
        <li>We look up the public map data of your property.</li>
        <li>We email you the clip and the still within 24 hours. If the public data for your property is missing, we tell you.</li>
      </ol>
      <p>We make up to ${PREV.perDay} free clips a day. When a day is full, the form says so and you can try again the next day.</p>
      <div class="btns"><a class="btn" href="${previewHref}">Get my free clip</a></div>
      <h2>Questions</h2>
      ${previewFaq.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('')}
    </div>
    </div>
    <aside class="aside">
      <h3>The short version</h3>
      <ul>
        <li><b>Price</b> · free, no payment details asked</li>
        <li><b>By email</b> · within 24 hours</li>
        <li><b>A 6-second clip and a still</b> · from above, with the outline of your property and a watermark</li>
        <li><b>No obligation</b> · order the video only if you like what you see</li>
      </ul>
      <div class="btns"><a class="btn" href="${previewHref}">Get my free clip</a></div>
      <p>Already sure? <a href="/order?package=land">Order the land video</a> for ${money(LAND.price)} or <a href="/order?package=home">the home video</a> for ${money(HOME.price)}.</p>
    </aside>
  </div>
</section>
${kinds({ after: PV })}`, { scripts: '<script src="/js/still.js" defer></script>' });

// ---------- EXAMPLE ----------
page('/example', {
  title: `Example flyover: 15 acres in Blanco County, Texas — ${SITE.name}`,
  desc: 'Watch a real example: a 46-second 3D flyover of 15 vacant acres in the Texas Hill Country, made without a drone from free public data. Sources listed.',
  priority: 0.8, image: IMAGES.blanco.og,
  ld: [{ '@context': 'https://schema.org', '@type': 'VideoObject', name: 'Example parcel flyover: 15 acres, Blanco County, Texas', description: 'Drone-free 3D flyover of a 15-acre vacant parcel made from public map data (TxGIO parcels and orthoimagery, USGS 3DEP lidar).', thumbnailUrl: SITE.base + posterOf(EX.blanco)[0], contentUrl: EX.blanco.wide, uploadDate: EX.blanco.made, duration: `PT${EX.blanco.seconds}S` }],
}, `${phead({ crumbs: [[null, 'Example']], eyebrow: 'Example · real parcel, our own demo', h1: '15 acres of <i>Hill Country</i>.', lede: 'A vacant wooded hillside north of Blanco, Texas, about 7 miles from town by road. We made this flyover ourselves, only from free public data, to show what you get. It is an example, not a customer order.', art: 'blanco' })}
<section style="padding-top:20px">
  <div class="cinema">
    ${filmWide(EX.blanco)}
    <span class="lbl">Example · 16:9 for listings</span>
  </div>
  <div class="wrap">
    <div class="below">
      <div>
        <div class="eyebrow">Two formats</div>
        <h2 class="mt">Widescreen and <i>vertical</i>.</h2>
        <p>The same flight, framed twice: 1920×1080 for listing sites and websites, 1080×1920 for Reels, Shorts and TikTok, with the text laid out for each. Both are 46 seconds at 30 frames per second, with licensed music.</p>
        <div class="meta"><div><b>46 s</b>length</div><div><b>15.0 ac</b>GIS area</div><div><b>30 cm</b>aerial photo</div><div><b>1 m</b>lidar terrain</div></div>
      </div>
      <div class="phone">${filmTall(EX.blanco)}</div>
    </div>
  </div>
</section>
<section class="alt">
  <div class="wrap split">
    <div class="intro"><div class="eyebrow">On screen</div><h2 class="mt">What the <i>film</i> says.</h2><p>Every number in the video comes from a public source, named under it. The film gives what a buyer asks first, one fact at a time; the fact sheet below has all 16 lines.</p></div>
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
      <tr><td>Aerial photo</td><td>TxGIO StratMap 2022 orthoimagery, 12-inch (30 cm)</td><td>One pixel is about 30 cm on the ground</td></tr>
      <tr><td>Terrain near the parcel</td><td>USGS 3D Elevation Program (3DEP), 1 m lidar</td><td>463–533 m, about 1,520–1,750 ft</td></tr>
      <tr><td>Terrain further out</td><td>USGS 3DEP 1/3 arc-second elevation model</td><td>About 10 m resolution</td></tr>
      <tr><td>Roads and distance</td><td>Overture Maps roads (© OpenStreetMap contributors)</td><td>About 730 ft of frontage along Brushy Ridge Trail; about 7 miles to Blanco by road</td></tr>
      <tr><td>Flood zone</td><td>FEMA National Flood Hazard Layer</td><td>No digital flood map covers this parcel</td></tr>
      <tr><td>Soil and septic</td><td>USDA NRCS soil survey</td><td>Very limited for a standard septic field; bedrock at 11–15 in</td></tr>
      <tr><td>Tax estimate</td><td>Texas Comptroller, 2025 rates</td><td>$5,350–$5,760 a year on the 2026 appraisal of $465,650, before exemptions</td></tr>
    </table></div>
  </div>
</section>
<section class="alt">
  <div class="wrap prose">
    <h2>What it is, and what it is <i>not</i>.</h2>
    <p><strong>It is</strong> an accurate picture of where the land is, how the ground rises and falls, where the official boundary runs and which road reaches it, made in a day instead of waiting for a drone pilot.</p>
    <p><strong>It is not</strong> drone footage. The terrain is bare-earth lidar with the aerial photo laid on top, so trees and buildings are flat parts of the photo. It is not a survey: the outline is the appraisal district's GIS outline, which here measures 15.0 acres while the deed says 16.71 acres. The photo is from 2022. We put these facts on the sheet so nobody is misled.</p>
    <p>Owner names appear in some public parcel data. We never put them in a video.</p>
    <div class="btns"><a class="btn" href="/order?package=land">Order one for your land · ${money(LAND.price)}</a>${previewBtn}<a class="btn ghost" href="/examples">See more examples</a></div>
  </div>
</section>
${kinds({ after: 'blanco', skip: 'blanco', eyebrow: 'More examples', text: `This was one kind of land. Other kinds we filmed: ${listOf(EXAMPLES.filter((e) => e.slug !== 'blanco').map((e) => e.kind.toLowerCase()))}.` })}
${finalCta(ring('blanco', 2))}`);

// ---------- EXAMPLES (gallery) ----------
// Every example. Facts, media and sheets come from EXAMPLES in config.mjs (copied from each parcel's facts.json).
const exLimit = `${houseLive ? 'Every flyover example below' : 'Every example on this page'} was made from public data only, without a site visit. The boundary is the official mapped outline (${outlinesLine}), not a survey.`;
const exNoun = HOME_EX ? 'properties' : 'parcels';
const sheetBtn = (e) => (e.sheet ? `<a class="btn" href="${e.sheet}">Open its fact sheet (PDF)</a>` : '');
const sheetNote = (e) => (e.sheet ? '' : `<p class="onreq">Its fact sheet is not linked here: a home's sheet names the address, so we send this one on request only.</p>`);
const exCard = (e, i) => `<section class="ex${i % 2 ? ' alt' : ''}" id="${e.slug}">
  <div class="wrap">
    <div class="head2"><div><div class="eyebrow">${placeOf(e)} · example ${i + 1} of ${EXAMPLES.length}</div><h2 class="mt">${e.title}.</h2></div><p>${e.terrain}</p></div>
    <div class="exgrid">
      <div>
        <div class="cinema">${filmWide(e)}
          <span class="lbl">${e.where} · ${sizeShort(e)}</span></div>
        <div class="btns">${sheetBtn(e)}<a class="btn ghost" href="${e.tall}">Vertical 9:16 version</a>${e.more ? `<a class="btn ghost" href="${e.more}">Sources and details</a>` : ''}${e.type === 'home' ? `<a class="btn ghost" href="/order?package=home">Order a home video · ${money(HOME.price)}</a>` : ''}</div>${sheetNote(e)}
      </div>
      <div>
        <div class="facts">${e.facts.map(([k, v, s]) => `<div class="fact"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join('')}</div>
        <figure class="exstill">${exImg(e.slug, { sizes: '(max-width:980px) 100vw, 40vw', alt: `Still of the ${sizeAdj(e)} ${noun(e)} in ${e.where}, its boundary drawn as a pale cream line on the aerial photo` })}<figcaption>The same land as a still</figcaption></figure>
      </div>
    </div>
  </div>
</section>`;
page('/examples', {
  title: `Land flyover video examples, US and Europe — ${SITE.name}`,
  desc: `${EXAMPLES.length} example flyovers of real ${HOME_EX ? 'land and homes' : 'land'} in ${listOf(uniq(EXAMPLES.map((e) => REGIONS[e.region].name)))}, made without a drone from public data.`,
  priority: 0.8, image: IMAGES[HERO].og,
  ld: [{ '@context': 'https://schema.org', '@type': 'ItemList', name: `${SITE.name} example flyovers`, itemListElement: EXAMPLES.map((e, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'VideoObject', name: `Example ${noun(e)} flyover: ${acresOf(e)}, ${placeOf(e)}`, description: `Drone-free 3D flyover of a ${sizeAdj(e)} ${noun(e)} in ${placeOf(e)}, made from public map data. ${e.terrain}`, thumbnailUrl: SITE.base + posterOf(e)[0], contentUrl: e.wide, uploadDate: e.made, duration: `PT${e.seconds}S` } })) }],
}, `${phead({ crumbs: [[null, 'Examples']], eyebrow: `Examples · real ${exNoun}, our own demos`, h1: `${cap(numWord(EXAMPLES.length))} ${exNoun},<br><i>${numWord(EXAMPLES.length)} kinds of ${HOME_EX ? 'place' : 'land'}</i>.`, lede: `${cap(kindsLine)}. We made these ourselves to show what you get: each one came out of the same automated process as a customer order. They are examples, not customer orders.`, art: art('brewster') })}
<section class="tight exintro">
  <div class="wrap">
    <p class="limit">${exLimit}</p>
    <nav class="exnav" aria-label="Examples on this page"${EXAMPLES.length > 7 ? ` style="--ncols:${EXAMPLES.length % 3 ? Math.ceil(EXAMPLES.length / 2) : 3}"` : ''}>${EXAMPLES.map((e) => `<a href="#${e.slug}"><b>${sizeShort(e)}</b>${e.kind} · ${placeOf(e)}</a>`).join('')}</nav>
  </div>
</section>
${IF(houseLive && houseBlock(false, { alt: false }))}
${EXAMPLES.map(exCard).join('\n')}
<section>
  <div class="wrap prose">
    <h2>What these films are, and what they are <i>not</i>.</h2>
    <p><strong>They are</strong> an accurate picture of where each property is, how the ground rises and falls, where the official boundary runs and which road reaches it. Each video is ${secs} seconds, in widescreen and vertical, with a one-page fact sheet that names the source of every fact.</p>
    <p><strong>They are not</strong> drone footage: trees and buildings are flat parts of the aerial photo${EXAMPLES.some((e) => e.raised) ? ', except where a film says its houses were raised from measured heights' : ''}. They are not surveys either. Where the data stops, the film and the sheet say so: ${numWord(EXAMPLES.filter((e) => e.facts.some((f) => f[1] === 'None found')).length)} parcels here have no road in open data along their boundary and no FEMA flood map, and both are printed as they are.</p>
    <p>Owner names appear in some public parcel data. We never put them in a video, and we left them out of the sample sheets here.${HOME_EX ? ' A home is somebody\'s address, so this page gives its town only: no street name, and its sheet on request.' : ''}</p>
    <p>Want to know what yours would cost, or see it first? <a href="/pricing">All prices are on one page</a>, and a <a href="/free-preview">free clip</a> shows your own property from above before you pay.</p>
  </div>
</section>
${finalCta(art('gillespie'))}`);

// ---------- HOW IT WORKS ----------
page('/how-it-works', {
  title: `How it works — ${SITE.name} drone-free parcel videos`,
  desc: 'From address to 3D flyover: we check your parcel, collect the facts from that country\'s public registers, render the flight and email video and fact sheet.',
  priority: 0.8,
  ld: [{ '@context': 'https://schema.org', '@type': 'HowTo', name: `How a ${SITE.name} flyover is made`, totalTime: 'PT24H', step: [
    { '@type': 'HowToStep', name: 'Send the address or parcel number', text: 'Order online with the address or parcel number and the county or region.' },
    { '@type': 'HowToStep', name: 'Parcel check', text: 'Within a few hours we confirm the public data exists and send a payment link.' },
    { '@type': 'HowToStep', name: 'Dossier', text: 'We collect boundary, terrain, aerial photo, hazards, soil, zoning and value from that country\'s public registers.' },
    { '@type': 'HowToStep', name: 'Flight', text: 'We render a 3D flyover with the official boundary and the key facts one at a time, in widescreen and vertical.' },
    { '@type': 'HowToStep', name: 'Delivery', text: 'Within 24 hours of payment you receive both videos and the one-page fact sheet by email.' },
  ] }],
}, `${phead({ crumbs: [[null, 'How it works']], eyebrow: 'How it works', h1: 'From address to <i>film</i> in a day.', lede: 'A drone shoot usually takes days or weeks to schedule: weather, pilot travel, permits. We work from the public record instead, so nothing has to fly and nobody has to visit.', art: art('gillespie') })}
<section style="padding-top:30px">
  <div class="wrap">
    <div class="steps four">
      <div class="step"><div class="n">1</div><h3>You send the property</h3><p>Address or parcel number (APN in the US, cadastral number in Europe), the county or region, and optionally your listing link.</p></div>
      <div class="step"><div class="n">2</div><h3>We check it, you pay</h3><p>Within a few hours we confirm the public data for that parcel exists and email you. You only pay once we confirm.</p></div>
      <div class="step"><div class="n">3</div><h3>Dossier and flight</h3><p>We collect everything public about the parcel in that country, then render a smooth 3D flight with the boundary and the key facts.</p></div>
      <div class="step"><div class="n">4</div><h3>In your inbox</h3><p>Within 24 hours of payment: the widescreen and vertical videos and the one-page fact sheet with the source of every fact.</p></div>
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
        <tr><td>United States</td><td>County parcel maps and appraisal or assessor records (statewide layers where they exist, such as TxGIO in Texas), USGS 3DEP lidar, state orthophotos and USDA NAIP, FEMA flood maps, USDA NRCS soils</td></tr>
        <tr><td>Belgium (Flanders)</td><td>Geopunt and the Flemish cadastral parcel map, Flemish orthophotos and elevation model, the open flood maps (the official P- and G-score is a separate report, and the sheet says where to get it), the zoning (bestemming), soil and heritage registers</td></tr>
        <tr><td>Netherlands</td><td>Kadaster (BRK) parcels via PDOK, the AHN elevation model, national aerial photos, zoning plans</td></tr>
        <tr><td>France</td><td>The open cadastral plan (cadastre.gouv.fr), IGN aerial photos and elevation, natural-risk information (Géorisques), public sale prices (DVF)</td></tr>
        <tr><td>Spain</td><td>Sede Electrónica del Catastro, PNOA aerial photos and elevation (IGN)</td></tr>
        <tr><td>Denmark</td><td>Matriklen (cadastre) via Dataforsyningen, Danish elevation model and orthophotos</td></tr>
        <tr><td>Austria</td><td>BEV cadastral map, basemap.at orthophotos, regional elevation and hazard maps</td></tr>
      </table></div>
      <p style="margin-top:18px">Plus a web search on the address for anything public that the registers miss. A fact we cannot find is listed as missing; we never fill a gap with a guess.</p>
      <h2>What the video <i>shows</i>.</h2>
      <ul>
        <li>An opening over the region with the nearest town, so a buyer sees where the property sits</li>
        <li>The official boundary from almost straight above, with the size and the road frontage shown on the land itself</li>
        <li>The land from the side, so the relief shows: the gentle ground, the low and the high point</li>
        <li>One fact at a time, in plain words with its source: flood zone, soil, and value, tax or zoning where public</li>
        <li>A pull-back to finish, with all sources in the credits</li>
      </ul>
      <h2>What it is <i>not</i>.</h2>
      <p>It is not drone footage and not a survey. Trees and buildings are part of the aerial photo, the boundary is the official GIS outline, and the photo date is on the sheet. It does not replace the disclosure forms your state or country requires.</p>
    </div>
    <aside class="aside">
      <h3>Coverage</h3>
      <p>${COVERAGE.full}</p>
      <ul>
        <li><b>Texas</b> · today, every county with public parcel data</li>
        <li><b>Other US states</b> · on request; tell us the county. We do not work in North Carolina at the moment</li>
        <li><b>Flanders and the Netherlands</b> · today, with metric sizes and the official local terms</li>
        <li><b>Other European countries</b> · on request, where an open cadastre exists (France, Spain, Denmark, Austria). <a href="/land-video/europe">What differs per country</a></li>
      </ul>
      <div class="btns"><a class="btn" href="/order?package=land">Check my parcel</a>${previewBtn}</div>
    </aside>
  </div>
</section>
${kinds({ after: art('crescent') })}
${finalCta(art('gillespie'))}`);

// ---------- FAQ ----------
page('/faq', {
  title: `FAQ — ${SITE.name} drone-free flyover videos`,
  desc: 'How fast, how exact, which countries, what the fact sheet contains, and what happens if the video is not right. Answers about PlotFlight parcel flyover videos.',
  priority: 0.7, ld: [faqLd(FAQ)],
}, `${phead({ crumbs: [[null, 'FAQ']], eyebrow: 'FAQ', h1: 'Before you <i>order</i>.', lede: `Straight answers, including the limits. Missing something? Email <span style="user-select:all">${SITE.email}</span>.`, art: art('crescent') })}
<section style="padding-top:20px">
  <div class="wrap faqgrid">
    <div><div class="eyebrow">Questions</div><p style="color:var(--sand-2);margin-top:14px;max-width:320px">The short version: within 24 hours of payment, from official data, every fact with its source, pay only after we confirm, and a redo or your money back.</p><div class="btns"><a class="btn" href="/order?package=land">Order a land video</a>${previewBtn}</div></div>
    <div>${faqHtml(FAQ)}</div>
  </div>
</section>
${finalCta(art('gillespie'))}`);

// ---------- ABOUT (29 Dec, Jarne: "zou ik zo niet echt zeker weten of dat een scam is of niet") ----------
page('/about', {
  title: `About ${SITE.name}: who we are and how to check us`,
  desc: `Got an email from ${SITE.name}? Who sends it, how to check us before you spend anything, and what we will never ask for.`,
  priority: 0.7, ld: [webPageLd('/about', `About ${SITE.name}`, 'Who runs PlotFlight and how to check us.')],
}, `${phead({ crumbs: [[null, 'About']], eyebrow: 'About us', h1: 'Got an email from us? <i>Check us first.</i>', lede: `Brokers get a lot of unwanted email. Here is who we are, and how to see for yourself that this is real before you spend anything.`, art: art('blanco') })}
<section style="padding-top:30px">
  <div class="wrap">
    <div class="steps four">
      <div class="step"><div class="n">1</div><h3>Look at the sender</h3><p>Our emails come from ${SITE.email} and from no other address. When we write to you first, our postal address and a one-click unsubscribe link are in it.</p></div>
      <div class="step"><div class="n">2</div><h3>Ask for a free clip</h3><p>Send us a parcel you know well. You get 6 seconds of it from above with its outline, free. No card and no account.</p></div>
      <div class="step"><div class="n">3</div><h3>Check our facts</h3><p>Open a <a href="/sample-fact-sheet.pdf">sample fact sheet</a> and compare it with the county's own website. Every fact names its source.</p></div>
      <div class="step"><div class="n">4</div><h3>Pay after the check</h3><p>We first confirm that we can make your video. Only then do you get a payment link, on Stripe's own checkout page.</p></div>
    </div>
  </div>
</section>
<section class="alt">
  <div class="wrap two">
    <div class="prose">
      <h2>Who we <i>are</i>.</h2>
      <p>${SITE.name} is a small, new business in ${SITE.city}, operated by ${SITE.operator}. Our emails are signed by Jarne, who runs it. We make one thing: short 3D flyover videos of land and homes, from official maps and aerial photos.</p>
      <p>We are new, so we have no praise from customers to show yet, and we will not invent any. What you can judge is the work: <a href="/examples">the films on this site</a> are real parcels that we made ourselves.</p>
      <h2>Why you got <i>our email</i>.</h2>
      <p>We write to brokers who have land for sale on their own website. We look at one listing and write about that listing. If you do not want our email, use the link at the bottom of it, and we will not write again.</p>
      <h2>If it is <i>not right</i>.</h2>
      <p>Tell us within 14 days what is wrong. We redo the video, or you get your money back. The <a href="/terms">terms</a> say the same.</p>
    </div>
    <aside class="aside">
      <h3>We never ask for</h3>
      <ul>
        <li>Your password or a login to your listing system</li>
        <li>Card details by email</li>
        <li>A bank transfer, gift card or crypto</li>
        <li>Money before we have confirmed your order</li>
      </ul>
      <p>Unsure about an email? Write to <span style="user-select:all">${SITE.email}</span> yourself and ask if it was us.</p>
      <div class="btns">${previewBtn}</div>
    </aside>
  </div>
</section>
${finalCta(art('gillespie'))}`);

// ---------- LEGAL ----------
page('/privacy', {
  title: `Privacy notice — ${SITE.name}`, desc: `How ${SITE.name} handles the personal data you send with an order: what we collect, why, how long we keep it, and your rights. No cookies.`, priority: 0.3,
  ld: [webPageLd('/privacy', 'Privacy notice', 'How PlotFlight handles the personal data sent with an order.')],
}, `${phead({ crumbs: [[null, 'Privacy']], eyebrow: 'Legal', h1: 'Privacy <i>notice</i>.', lede: 'Short and plain. Last updated ' + legalDate('29 December 2026') + '.', art: art('blanco') })}
<!-- TODO: add the operator's street address (virtual office, Prague) and company ID (IČO) once registered. -->
<section style="padding-top:20px"><div class="wrap prose">
  <h2>Who is responsible</h2>
  <p>${SITE.name} is operated by ${SITE.operator}, ${SITE.city}. Contact: <span style="user-select:all">${SITE.email}</span>. ${SITE.operator} is the controller of the personal data described here.</p>
  <h2>What we collect</h2>
  <p>What you type into the order form or send us by email (for a free preview only your email address and where the property is): your name, email address, your role (seller, agent, investor), the country, the property address or parcel number, the county or region, an optional listing link, the package and your notes${IF(', and for a house film your photos and floor plan')}. When you pay, the payment provider processes your payment details; we do not see or store card numbers.</p>
  <p>If you came here through one of our ads or links, its label (for example the campaign and the keyword) stays in the page address while you look around this site and is sent along with your order or preview request, so we know which ad it came from; nothing is saved on your device for this.</p>
  <p>We also use public data about the property (parcel maps, aerial photos, registers). Some public parcel records contain owner names; we do not copy them into videos or fact sheets.</p>
${IF(`  <h2>Photos for a house film</h2>\n  <p>For a house film you send photos of the rooms and the outside, and a floor plan if you like, or a link to them. We use them only to make and correct that film. Your browser makes the photos smaller and removes the location from them before they are sent; a floor plan in PDF is sent as it is. We store them encrypted, only we can open them, and they are never shown on this site. We delete them 60 days after delivery. If you do not finish sending them, we delete what came in after 48 hours; if the order does not go ahead, after 60 days. You can remove a photo yourself through your link, or ask us by email. Please send no pictures of people and no papers with personal details on them.</p>\n`)}  <h2>Why, and on what legal basis</h2>
  <ul>
    <li><strong>To check, make and deliver your order</strong> and to reply to you (performance of a contract, GDPR Art. 6(1)(b)). Your consent tick on the order form confirms you want us to contact you about this order. The short form for a free preview has no tick: you ask us to email you the still, and we use your details only for that.</li>
    <li><strong>To keep invoices and accounting records</strong> as the law requires (legal obligation, Art. 6(1)(c)).</li>
  </ul>
  <p>We do not send newsletters or marketing mail to customers without asking separately, and we do not sell personal data.</p>
  <h2>Who else processes it</h2>
  <p>Our hosting provider (the servers this site and the order system run on), our email provider (to send and receive mail) and our payment provider (to take payments). Each processes the data only for us. Some of them are based in the United States; where data leaves the EU, it is covered by the EU–US Data Privacy Framework or standard contractual clauses.</p>
  <h2>How long we keep it</h2>
  <p>Order details are kept while we work on the order and answer follow-up questions, and invoices for as long as Czech accounting and tax law requires. Order requests that never became an order are deleted within 12 months.</p>
  <h2>Cookies and tracking</h2>
  <p>This site sets no cookies, stores nothing in your browser and has no advertising trackers. We count how often pages are opened, whether a visitor stays ten seconds, starts a film or opens or starts the order form, and which of our ads or links they came from. These are totals only, kept on our own server: no name, no visitor number, no IP address. To stop abuse, our server holds the IP address of such a count in memory for about an hour and never saves it. Fonts are loaded from Google Fonts, which means your browser connects to Google's servers and shares your IP address with them when a page loads.</p>
  <h2>Your rights</h2>
  <p>You can ask for a copy of your data, a correction, deletion, restriction, or to take your data elsewhere, and you can object to processing. Email <span style="user-select:all">${SITE.email}</span>. You may also complain to the Czech data protection authority (Úřad pro ochranu osobních údajů, uoou.gov.cz) or the authority in your own EU country.</p>
</div></section>`);

page('/terms', {
  title: `${SITE.name} terms: orders, 24-hour delivery and refunds`, desc: `Orders, prices, delivery${houseLive ? '' : ' within 24 hours of payment'}, a redo or your money back, and how you may use your ${SITE.name} video.`, priority: 0.3,
  ld: [webPageLd('/terms', `${SITE.name} terms`, 'The terms for ordering a PlotFlight flyover video.')],
}, `${phead({ crumbs: [[null, 'Terms']], eyebrow: 'Legal', h1: 'Terms of <i>service</i>.', lede: 'Plain terms for a simple service. Last updated ' + legalDate('24 December 2026') + '.', art: art('gillespie') })}
<!-- TODO: add the operator's street address (virtual office, Prague) and company ID (IČO) once registered. -->
<section style="padding-top:20px"><div class="wrap prose">
  <h2>1. Who we are</h2>
  <p>${SITE.name} is operated by ${SITE.operator}, ${SITE.city} ("we"). Contact: <span style="user-select:all">${SITE.email}</span>.</p>
  <h2>2. The service</h2>
  <p>We make a computer-rendered 3D flyover video of a land parcel or home and a one-page fact sheet, using public map data and public registers. The video is not drone footage. The boundary shown is the official GIS outline published by the county or national cadastre; it is not a legal survey. The fact sheet collects public information with its sources; it is not legal, survey, valuation, tax or environmental advice, and it does not replace any disclosure the law requires from a seller.</p>
${IF(`  <h2>2a. House film</h2>\n  <p>The house film adds a 3D model of the house and up to ${HOUSE.maxRooms} rooms. We build it from the photos and the floor plan you send. With a floor plan the film shows the layout, and the room sizes your plan gives; without one it shows the house from outside and the rooms from your photos, with no layout and no sizes. Furniture is simplified and colors are close, not exact. It is not a survey, an appraisal or a virtual tour. You also get a version without our name in it.</p>\n`)}  <h2>3. Orders and prices</h2>
  <p>You send an order through the form. We check whether the public data for the property is available and reply by email. A contract is made only when we confirm the order and you pay. Prices are those shown on the pricing page when you order, in US dollars; launch prices apply to our first 20 customers. Bundle videos can be used for any properties you choose, one video per property. The ${KIT.name} is an add-on for single orders only.</p>
  <h2>3a. ${PLAN.name}</h2>
  <p>The ${PLAN.name} costs ${money(PLAN.price)} per ${PLAN.per}, billed in advance, and gives ${PLAN.count} videos per paid ${PLAN.per}, each with its fact sheet and your logo, each delivered within 24 hours of you sending the address (after our parcel check). You can cancel any time; the cancellation takes effect at the end of the ${PLAN.per} already paid, which stays yours to use. No refund is due for a ${PLAN.per} already started, except under section 5.</p>
  <h2>3b. Free preview</h2>
  <p>A free preview is one watermarked clip of about 6 seconds and one watermarked still image of your parcel, sent by email within 24 hours. It costs nothing and creates no obligation. We make a limited number each day (${PREV.perDay}), and may decline a request if the public data is missing. The watermarked clip and still may be used only to judge whether you want to order.</p>
  <h2>4. Delivery</h2>
  <p>We deliver the videos and the fact sheet by email (or a download link) within 24 hours of confirming your order and receiving payment.${IF(` A house film with the inside follows within ${HOUSE.hours} hours of payment, once all photos are in.`)} If something outside our control delays a delivery, we tell you straight away, and you can cancel for a full refund.</p>
  <h2>5. Redo or money back</h2>
  <p>If the video is not right (a wrong parcel, a wrong fact, a technical fault, or it simply does not show what we promised), tell us within 14 days of delivery. We redo it, or, if you prefer, you get your money back.</p>
  <h2>6. Consumers in the EU</h2>
  <p>The video is digital content made for your property. By asking us to start before the 14-day withdrawal period ends, you agree that the right of withdrawal ends once we deliver. This does not affect our redo-or-money-back promise above or your statutory rights for faulty digital content.</p>
  <h2>7. Using the video</h2>
  <p>You may use the video and fact sheet to market the property it shows: on listing sites, your website, social media, ads and printed material. The music is licensed for this use. Please do not sell the files on, or present the video as drone footage or the sheet as a survey. Agency videos may carry your logo, which you confirm you are allowed to use.</p>
  <h2>8. Your information</h2>
  <p>Please give a correct address or parcel number. If the property you send is not the one you meant, we redo the video for the right one once at no charge.${IF(' For a house film you confirm that you may use the photos and the floor plan, that they show the house as it is now, and that the seller agrees to the film. You allow us to use them to make it, and for nothing else.')}</p>
  <h2>9. Liability</h2>
  <p>We take care that every fact is correctly copied from its source and dated, but public data can be out of date or wrong. Our liability is limited to the price paid for the order concerned, except where the law does not allow a limit (for example for intent or gross negligence, or a consumer's mandatory rights).</p>
  <h2>10. Law</h2>
  <p>These terms are governed by Czech law. If you are a consumer, you keep the protection of the mandatory rules of the country where you live. Consumers in the EU can also turn to the consumer dispute body of their own country.</p>
</div></section>`);

// ---------- SEO LANDINGS ----------
// One example with its film and facts: the home where the home video is sold, and on a state's page the one from that state.
const exampleBlock = (e, id) => `<section class="alt ex" id="${id}">
  <div class="wrap">
    <div class="head2"><div><div class="eyebrow">${placeOf(e)} · a real ${noun(e)}, our own demo</div><h2 class="mt">${e.title}.</h2></div><p>${e.terrain}</p></div>
    <div class="exgrid">
      <div>
        <div class="cinema">${filmWide(e)}<span class="lbl">${e.where} · ${e.type === 'home' ? 'home' : sizeShort(e)}</span></div>
        <div class="btns"><a class="btn" href="/order?package=${e.type}">Order a ${e.type} video · ${money(byId(e.type).price)}</a>${e.sheet ? `<a class="btn ghost" href="${e.sheet}">Open its fact sheet (PDF)</a>` : ''}<a class="btn ghost" href="${e.tall}">Vertical 9:16 version</a><a class="btn ghost" href="/examples#${e.slug}">All examples</a></div>${sheetNote(e)}
      </div>
      <div><div class="facts">${e.facts.map(([k, v, s]) => `<div class="fact"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join('')}</div></div>
    </div>
  </div>
</section>`;
const homeBlock = (id) => (HOME_EX ? exampleBlock(HOME_EX, id) : '');
// The page for homes while the house film is live: that film first, then what the page already had (outside only).
function housePage(l) {
  const desc = `A film of the land, the house in 3D and the rooms inside, built from your own photos. No drone, no visit. ${money(INSIDE.price)}, within ${HOUSE.hours} hours of payment.`;
  page(HOUSE_PAGES.en, {
    title: `Real estate video: land, house and rooms in one film — ${SITE.name}`, desc, priority: 0.9, image: IMAGES[lArt(l)].og, date: HOUSE_DATE,
    ld: [serviceLd('House film, outside and inside', desc, HOUSE_PAGES.en), houseVideoLd(false), faqLd(houseFaq(false, COVERAGE.full))],
  }, `${phead({ crumbs: [[null, 'House film']], eyebrow: 'House film · for listings with land, and any home', h1: 'The land, the house<br><i>and the rooms</i>.', lede: `Selling a farmhouse, a ranch or a house on acreage? Photos show the rooms, a map shows the land. This film shows both: the property from above with its boundary and facts, then the house in 3D, then inside. Built from your own photos, so nobody has to visit. It works for a home in town too.`, art: lArt(l) })}
<section style="padding:0 0 40px"><div class="wrap"><div class="btns">${houseBtn(false)}${previewBtn}</div></div></section>
${houseBody(false, { coverage: COVERAGE.full, rest: `<section id="outside-only">
  <div class="wrap two">
    <div class="prose">
      <div class="eyebrow">Outside only · ${money(HOME.price)}</div>
      <h2 class="mt">Just the home <i>in its place</i>?</h2>
      <p>The neighborhood video shows the home in its street and surroundings from the aerial photo, with the key facts one at a time: lot size, street frontage, terrain, flood zone and the nearest school. We need no photos from you, and it arrives within 24 hours of payment. It does not show the house up close and does not go inside.</p>
      <h3>For agents with many listings</h3>
      <p>The ${PLAN.name} (${money(PLAN.price)} a ${PLAN.per} for ${PLAN.count} videos) and the bundles of ${P.bundles.map((b) => b.count).join(' and ')} are for land videos and this neighborhood video, with your logo. House films are ordered one by one.</p>
    </div>
    <aside class="aside"><h3>Which one?</h3><ul><li><b>Outside only</b> · ${money(HOME.price)}, no photos needed, within 24 hours of payment</li><li><b>Outside and inside</b> · ${money(INSIDE.price)}, from your photos, within ${HOUSE.hours} hours of payment</li><li><b>Only land?</b> · <a href="/land-listing-video">the land video</a>, ${money(LAND.price)}</li></ul><div class="btns"><a class="btn ghost" href="/order?package=home">Order outside only</a></div></aside>
  </div>
</section>
${homeBlock('home-example')}` })}
<div class="final">
  ${exImg(ring(lArt(l), 2), { sizes: '(max-width:760px) 230vw, 100vw' })}
  <div class="wrap"><h2>Your listing,<br><i>outside and in</i>.</h2><p>Send the address and the photos. We check both, and you only pay once we confirm we can make the film.</p><div class="btns">${houseBtn(false)}${previewBtn}</div></div>
</div>`);
}
const HOUSE_DATE = HOUSE_FILM.made;
const GUIDE_FOR = {
  'vacant-land-marketing-video': [['/guides/how-to-market-vacant-land', 'how to market vacant land']],
  'drone-video-alternative': [['/guides/drone-photography-for-land', 'drone photography for land, with prices']],
  'land-listing-video': [['/guides/how-to-sell-land-by-owner', 'how to sell land by owner'], ['/guides/show-property-lines-on-land-video', 'how to show property lines']],
};
const lArt = (l) => art(l.art ?? 'blanco'); // a landing's backdrop
for (const l of LANDINGS) {
  if (houseLive && '/' + l.slug === HOUSE_PAGES.en) { housePage(l); continue; }
  page('/' + l.slug, {
    title: l.title, desc: l.desc, priority: 0.8,
    ld: [serviceLd(l.serviceName, l.desc, '/' + l.slug), ...(l.faq ? [faqLd(l.faq)] : [])],
  }, `${phead({ crumbs: [[null, l.nav]], eyebrow: l.eyebrow, h1: l.h1, lede: l.lede, art: lArt(l) })}
${l.film ? exampleBlock(EX[l.film], 'film') : ''}
<section style="padding-top:30px">
  <div class="wrap two">
    <div class="prose">${l.body}${l.faq ? `<h2>Questions</h2>${l.faq.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('')}` : ''}</div>
    <aside class="aside">
      <h3>${l.asideTitle || 'The short version'}</h3>
      <ul>
        <li><b>Within 24 hours</b> · by email, once your parcel is confirmed and paid</li>
        <li><b>No drone, no visit</b> · built from official map data</li>
        <li><b>Two formats</b> · 16:9 for listings, 9:16 for social</li>
        <li><b>Fact sheet</b> · every fact with its source</li>
        <li><b>${LAND.name}</b> · ${money(LAND.price)}; home video ${money(HOME.price)}</li>
        <li><b>Coverage</b> · ${COVERAGE.texas.replace(/:.*/, '')}; elsewhere on request, checked first</li>
        <li><b>Money back</b> · if the video is not right</li>
      </ul>
      <div class="btns"><a class="btn" href="/order?package=${l.pkg || 'land'}">Order</a>${previewBtn}</div>
      <p><a href="/examples">Watch the examples</a></p>${GUIDE_FOR[l.slug] ? `
      <p>Guide: ${GUIDE_FOR[l.slug].map(([h, t]) => `<a href="${h}">${t}</a>`).join(' · ')}</p>` : ''}
    </aside>
  </div>
</section>
${l.pkg === 'home' && HOME_EX ? exampleBlock(HOME_EX, 'home-example') : ''}
${versus()}
${kinds({ after: lArt(l) })}
${finalCta(ring(lArt(l), 2))}`);
}

// ---------- STATE PAGES ----------
for (const s of STATES) {
  const others = STATES.filter((o) => o.slug !== s.slug).map((o) => `<a href="/land-video/${o.slug}">${o.name}</a>`).join(' · ');
  page('/land-video/' + s.slug, {
    title: `${s.name} land video: 3D flyover, no drone — ${SITE.name}`,
    desc: s.desc, priority: 0.8,
    ld: [serviceLd(`${s.name} land parcel flyover video`, s.desc, '/land-video/' + s.slug)],
  }, `${phead({ crumbs: [[null, 'US land'], [null, s.name]], eyebrow: `${s.name} · land parcel video`, h1: s.h1, lede: s.lede, art: art(s.art) })}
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
      <p class="cov"><strong>${s.slug === 'texas' ? 'Coverage:' : 'Honest note:'}</strong> ${s.slug === 'texas' ? COVERAGE.full : s.cov ?? `most of our US examples so far are in Texas. Orders in ${s.name} are checked first: we look up the county's public parcel data for your lot, and you only pay if we can make it.`}</p>
      <h2>How to order ${/^[AEIOU]/.test(s.name) ? 'an' : 'a'} ${s.name} land video</h2>
      <p>Send the address or the parcel number (APN) and the county. We check the county's parcel data within a few hours and email you; you only pay once we confirm. The video and fact sheet arrive within 24 hours of payment. A drone shoot usually takes days or weeks to schedule; for land that sits far from town, that wait is often the longest part of getting a listing live.</p>
      <p style="margin-top:24px;font-size:14px">Other states: ${others}. Any other state: <a href="/order">tell us the county</a>. Land in <a href="/land-video/europe">Europe</a>.</p>
      <p style="font-size:14px">Guides: <a href="/guides/how-to-sell-land-by-owner">how to sell land by owner</a> · <a href="/guides/show-property-lines-on-land-video">how to show property lines</a>.</p>
    </div>
    <aside class="aside">
      <h3>${s.name} land video</h3>
      <ul>
        <li><b>${LAND.name}</b> · ${money(LAND.price)} with the full fact sheet</li>
        <li><b>${KIT.name}</b> · +${money(KIT.price)}: ${KIT.detail}</li>
        <li><b>Agencies</b> · ${PLAN.name} ${money(PLAN.price)}/${PLAN.per} for ${PLAN.count}; bundles of ${P.bundles.map((b) => `${b.count} for ${money(b.price)}`).join(', ')}</li>
        <li><b>Within 24 hours</b> · by email, after our check and your payment</li>
        <li><b>Money back</b> · if the video is not right</li>
      </ul>
      <div class="btns"><a class="btn" href="/order?package=land">Order for ${s.name}</a>${previewBtn}</div>
      <p><a href="/examples">Watch the examples</a></p>
    </aside>
  </div>
</section>
${kinds(s.example ? { after: art(s.art), skip: s.example, eyebrow: 'Other kinds of property', text: `Not only ${s.name}: ${listOf(EXAMPLES.filter((e) => e.slug !== s.example).map((e) => e.kind.toLowerCase()))}.` } : { after: art(s.art) })}
${s.example ? exampleBlock(EX[art(s.example)], 'state-example') : ''}
${finalCta(art(s.final), `Your ${s.name} land,<br><i>from above</i>.`)}`);
}

// ---------- PREVIEWS MADE AHEAD (previews.mjs) ----------
for (const p of PREVIEWS) {
  const img = `/img/for/${p.slug}.jpg`;
  page(`/for/${p.slug}`, { title: `${p.name}, from above — ${SITE.name}`, desc: `A free preview still of ${p.name} in ${p.place}, made from public map data.`, noindex: true, ld: [webPageLd(`/for/${p.slug}`, `${p.name}, from above`, `A free preview still of ${p.name}.`)] },
    `${phead({ eyebrow: 'A free preview, made for you', h1: `${esc(p.name)}, <i>from above</i>.`, lede: `${p.acres} acres in ${p.place}, made without a drone and without visiting the land.` })}
<section style="padding-top:20px"><div class="wrap">
  <figure style="margin:0">
    <img src="${img}" width="1920" height="1080" style="width:100%;height:auto;display:block" alt="${esc(`Aerial preview of ${p.name}, ${p.acres} acres in ${p.place}, with its outline and a watermark`)}">
    <figcaption style="margin-top:10px;font-size:14px;opacity:.75">Outline: ${p.parcels}, from the county parcel map. Aerial photo from ${p.photo}, so newer work on the land does not show. This is not a survey.</figcaption>
  </figure>
  <div class="prose" style="margin-top:34px">
    <h2 style="margin-top:0">This still is free. The video does more.</h2>
    <p>The full video flies in from the region to the land, draws this outline on the ground and explains one fact at a time: road frontage, slope, water and flood zone. It comes with a one-page fact sheet that names the source of every fact.</p>
    <p>It costs $${P.private.find((x) => x.id === 'land').price}, and you have it within 24 hours of payment. You only pay after we confirm we can make it.</p>
    <div class="btns"><a class="btn" href="/order?package=land">Order the video</a><a class="btn ghost" href="/examples">See finished examples</a></div>
    <p style="margin-top:26px">Is the outline not right, or should this page come down? Reply to our email and we fix or remove it the same day.</p>
  </div>
</div></section>`);
}

// ---------- SENDING THE PHOTOS (the personal link of a house order) ----------
// Off: the pages and their script are not on the site at all, also not when an earlier build was live.
for (const f of [join(ROOT, HOUSE_PAGES.send), join(ROOT, HOUSE_PAGES.sendNl), join(ROOT, HOUSE_PAGES.nl), join(ROOT, 'js/house.js')]) if (!houseLive) rmSync(f, { recursive: true, force: true });
if (houseLive) {
  mkdirSync(join(ROOT, 'js'), { recursive: true });
  copyFileSync(join(HERE, 'house.js'), join(ROOT, 'js/house.js'));
  page(HOUSE_PAGES.send, { title: `Send the photos for your house film — ${SITE.name}`, desc: 'Add the photos of the rooms, the outside and the floor plan for your PlotFlight house film. Works from a phone, with the link in our email.', noindex: true },
    `${phead({ eyebrow: 'House film', h1: 'Your <i>photos</i>.', lede: 'The rooms, the outside, and the floor plan if you have one.', art: art('llano') })}\n${sendBody(false)}`, { scripts: '<script src="/js/house.js" defer></script>' });
}

// ---------- 404 ----------
page('/404.html', { title: `Page not found — ${SITE.name}`, desc: 'This page does not exist.', noindex: true }, `${phead({ eyebrow: '404', h1: 'Off the <i>map</i>.', lede: 'This page does not exist. Try the home page, the example videos or the order form.', art: art('gillespie') })}
<section class="tight"><div class="wrap"><div class="btns"><a class="btn" href="/">Home</a><a class="btn ghost" href="/examples">Examples</a><a class="btn ghost" href="/order">Order</a></div></div></section>`);

// ---------- the guides and the Europe pages ----------
buildGuides({ page, phead, finalCta, exampleBlock, kinds, faqLd, serviceLd, SITE, ORG, IMAGES, EX, secs });

// ---------- the Dutch pages ----------
buildNl({ page, exImg, tallSet, IMAGES, EX, faqLd, ORG });

// ---------- sitemap, robots, favicon ----------
const today = '2026-12-26';
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${SITE.base}${p.path === '/' ? '/' : p.path}</loc><lastmod>${p.date ?? today}</lastmod><priority>${p.priority.toFixed(1)}</priority></url>`).join('\n')}
</urlset>
`);
// the sample sheets: only those of the examples that are on (build/sheets/<slug>.pdf holds them all)
for (const f of readdirSync(ROOT)) if (/^sample-.*\.pdf$/.test(f)) rmSync(join(ROOT, f));
for (const e of EXAMPLES) if (e.sheet) {
  if (e.type === 'home') throw new Error(`${e.slug}: a home's sheet names its address and never goes on the site`);
  copyFileSync(join(HERE, 'sheets', `${e.slug}.pdf`), join(ROOT, e.sheet));
}
for (const [slug, e] of Object.entries(EXAMPLES_NL)) if (e.sheet) {      // the same in Dutch, for /nl (build/sheets/<slug>-nl.pdf)
  if (EX[slug].type === 'home') throw new Error(`${slug}: a home's sheet names its address and never goes on the site`);
  copyFileSync(join(HERE, 'sheets', `${slug}-nl.pdf`), join(ROOT, e.sheet));
}
writeFileSync(join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE.base}/sitemap.xml\n`);
writeFileSync(join(ROOT, 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#0d0f0c"/><path d="M9 11 L22 8 L24 21 L11 24 Z" fill="none" stroke="#f2cf63" stroke-width="3" stroke-linejoin="round"/></svg>\n`);
console.log(`built ${pages.length} pages into ${ROOT}`);
