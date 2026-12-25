// PlotFlight site config: the ONE place for prices, contact and video URLs.
// Change a value here, then run `node build/build.mjs` to regenerate site/.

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
  widePoster: '/img/16x9_t22s.jpg',
  tallPoster: '/img/9x16_t22s.jpg',
};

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
