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
  wide: 'https://ai-workflow-production-4c95.up.railway.app/files/videos/21379254011a4382.mp4',
  tall: 'https://ai-workflow-production-4c95.up.railway.app/files/videos/926dc4c094f23370.mp4',
  widePoster: '/img/16x9_t22s.jpg',
  tallPoster: '/img/9x16_t22s.jpg',
};

export const PRICING = {
  currency: 'USD',
  symbol: '$',
  launch: 'Launch prices for our first 20 customers.',
  private: [
    { id: 'home', name: 'Home neighbourhood video', price: 49, detail: 'Your home in its street and neighbourhood, distances to town, with the fact sheet' },
    { id: 'land', name: 'Land parcel video', price: 99, detail: 'Official boundary, terrain, access road, with the full fact sheet' },
  ],
  bundles: [
    { id: 'agency10', name: '10 videos', price: 390, count: 10 },
    { id: 'agency25', name: '25 videos', price: 790, count: 25 },
  ],
  custom: { id: 'custom', name: 'More than 25 videos', detail: 'Custom price for agencies and portfolios' },
};

export const money = (n) => PRICING.symbol + (Number.isInteger(n) ? String(n) : n.toFixed(2));
export const perVideo = (b) => money(Math.round((b.price / b.count) * 100) / 100);
