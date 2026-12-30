// PlotFlight: houdt de campagne "pf-land-us-jan" bij. Een keer plakken, elk uur laten lopen.
// Zet de campagne NOOIT aan en verhoogt nooit een budget of bod. Zet haar wel uit bij EUR 160 of na 21 dagen.
var CAMPAIGN = 'pf-land-us-jan';
var MAX_DAY = 8, STOP_AT = 160, MAX_DAYS = 21;
var PLAN_URL = 'https://plotflight.com/ads-plan.json'; // nieuwe woorden en teksten; anders het plan hieronder
var PLAN = {
 "negatives": [
  "\"house\"",
  "\"houses\"",
  "\"home\"",
  "\"north carolina\"",
  "\"homes\"",
  "\"apartment\"",
  "\"apartments\"",
  "\"condo\"",
  "\"rental\"",
  "\"rentals\"",
  "\"job\"",
  "\"jobs\"",
  "\"salary\"",
  "\"career\"",
  "\"careers\"",
  "\"course\"",
  "\"courses\"",
  "\"class\"",
  "\"classes\"",
  "\"training\"",
  "\"license\"",
  "\"part 107\"",
  "\"stock footage\"",
  "\"stock video\"",
  "\"free footage\"",
  "\"drone for sale\"",
  "\"drones for sale\"",
  "\"buy a drone\"",
  "\"best drone\"",
  "\"dji\"",
  "\"software\"",
  "\"app\"",
  "\"apps\"",
  "\"template\"",
  "\"templates\"",
  "\"google earth\"",
  "\"landing\"",
  "\"moon\"",
  "\"landscape\"",
  "\"landscaping\"",
  "\"game\"",
  "\"minecraft\"",
  "\"roblox\"",
  "\"loan\"",
  "\"loans\"",
  "\"surveyor\"",
  "\"surveyors\"",
  "\"mailing list\"",
  "\"postcard\"",
  "\"postcards\"",
  "\"buy land\"",
  "\"land for sale near\"",
  "\"land for sale in\"",
  "\"cheap land\"",
  "\"wedding\"",
  "\"roof\""
 ],
 "groups": [
  {
   "name": "land-video",
   "url": "https://plotflight.com/vacant-land-marketing-video?utm_source=google&utm_medium=cpc&utm_campaign=pf-land-us-jan&utm_content=land-video&utm_term={keyword}",
   "path1": "Land-Video",
   "path2": "From-Map-Data",
   "keywords": [
    "\"land listing video\"",
    "\"vacant land video\"",
    "\"land parcel video\"",
    "\"land flyover video\"",
    "\"acreage listing video\"",
    "\"ranch listing video\"",
    "[video for land listing]",
    "[land for sale video]"
   ],
   "headlines": [
    "Land Listing Video, $99",
    "Your Land in a 3D Flyover",
    "Video of Your Land Parcel",
    "No Drone, No Site Visit",
    "Parcel Outline on Screen",
    "One-Page Fact Sheet Included",
    "Each Fact Names Its Source",
    "Get One Free Still First",
    "Pay Once We Confirm It",
    "Email Within 24h of Payment",
    "Widescreen and Vertical",
    "Road Frontage, Slope, Flood",
    "A Redo or Your Money Back",
    "Texas, Florida and Montana",
    "See Real Parcel Examples"
   ],
   "descriptions": [
    "3D flyover video of your parcel, made from official map data. $99 with a fact sheet.",
    "We check your parcel first. You pay once we confirm, and get it within 24h of payment.",
    "Not sure yet? Ask for one free watermarked still of your own parcel. No payment needed.",
    "Not drone footage and not a survey: a rendered flyover with the official parcel outline."
   ]
  },
  {
   "name": "land-marketing",
   "url": "https://plotflight.com/vacant-land-marketing-video?utm_source=google&utm_medium=cpc&utm_campaign=pf-land-us-jan&utm_content=land-marketing&utm_term={keyword}",
   "path1": "Land-Marketing",
   "path2": "Video",
   "keywords": [
    "\"vacant land marketing\"",
    "\"land marketing video\"",
    "\"marketing vacant land\"",
    "\"how to market vacant land\"",
    "\"how to market land for sale\"",
    "\"land listing marketing\"",
    "[market land for sale]",
    "[marketing land for sale]"
   ],
   "headlines": [
    "Vacant Land Marketing Video",
    "Show Land to Remote Buyers",
    "A Video for Every Lot",
    "Land Parcel Video, $99",
    "10 Videos for $390",
    "25 Videos for $790",
    "Your Logo on Bundle Videos",
    "Fact Sheet With Every Video",
    "Each Fact Names Its Source",
    "No Drone, No Site Visit",
    "Get One Free Still First",
    "Email Within 24h of Payment",
    "Vertical Version for Reels",
    "A Redo or Your Money Back",
    "Texas, Florida and Montana"
   ],
   "descriptions": [
    "Buyers ask where the lines run, how steep it is and which road reaches it. Show them.",
    "Each lot gets a 3D flyover video and a one-page fact sheet that names its sources.",
    "One parcel $99, 10 videos $390, 25 videos $790. Bundles carry your logo.",
    "We check every parcel first. You pay once we confirm we can make the video."
   ]
  },
  {
   "name": "land-drone",
   "url": "https://plotflight.com/vacant-land-marketing-video?utm_source=google&utm_medium=cpc&utm_campaign=pf-land-us-jan&utm_content=land-drone&utm_term={keyword}",
   "path1": "Land-Video",
   "path2": "No-Drone",
   "keywords": [
    "\"drone video of land\"",
    "\"land drone video\"",
    "\"drone video for land listing\"",
    "\"drone photography for land\"",
    "\"aerial video of land\"",
    "\"property line drone video\"",
    "[drone video of property lines]"
   ],
   "headlines": [
    "Land Video Without a Drone",
    "No Drone, No Site Visit",
    "Not Drone Footage: 3D Flyover",
    "3D Flyover of Your Parcel",
    "No Waiting on the Weather",
    "Parcel Outline on Screen",
    "Land Parcel Video, $99",
    "Email Within 24h of Payment",
    "Made From Official Map Data",
    "Fact Sheet Included",
    "Get One Free Still First",
    "Pay Once We Confirm It",
    "A Redo or Your Money Back",
    "Texas, Florida and Montana"
   ],
   "descriptions": [
    "A drone shoot usually takes days or weeks to schedule. We work from official map data.",
    "Rendered from public aerial photos and elevation data, with the parcel outline drawn in.",
    "$99 per land parcel with a one-page fact sheet. By email within 24 hours of payment.",
    "Ask for one free watermarked still of your own parcel first. No payment, no account."
   ]
  }
 ],
 "pauseKeywords": [],
 "stop": false
};

function main() {
  var it = AdsApp.campaigns().withCondition("campaign.name = '" + CAMPAIGN + "'").get();
  if (!it.hasNext()) { Logger.log('Campagne ' + CAMPAIGN + ' niet gevonden.'); return; }
  var c = it.next(), plan = readPlan();
  guard(c, plan);
  negatives(c, plan.negatives || []);
  firstGroup(c, plan.groups[0].name);
  plan.groups.forEach(function (g) { group(c, g); });
  pauseKeywords(c, plan.pauseKeywords || []);
  Logger.log('KLAAR. Campagne staat ' + (c.isPaused() ? 'op pauze.' : 'aan.'));
}

function readPlan() {
  try {
    var r = UrlFetchApp.fetch(PLAN_URL, { muteHttpExceptions: true });
    if (r.getResponseCode() === 200) {
      var p = JSON.parse(r.getContentText());
      if (p && p.groups && p.groups.length) return p;
    }
  } catch (e) { /* geen nieuw plan: gebruik het vaste plan */ }
  return PLAN;
}

function guard(c, plan) {
  if (c.getBudget().getAmount() > MAX_DAY) { c.getBudget().setAmount(MAX_DAY); Logger.log('Budget terug naar EUR ' + MAX_DAY); }
  var s = c.getStatsFor('ALL_TIME'), days = 0;
  var today = Utilities.formatDate(new Date(), AdsApp.currentAccount().getTimeZone(), 'yyyy-MM-dd');
  var rows = AdsApp.search("SELECT segments.date, metrics.impressions FROM campaign WHERE campaign.name = '" + CAMPAIGN +
    "' AND metrics.impressions > 0 AND segments.date BETWEEN '2026-12-28' AND '" + today + "'");
  while (rows.hasNext()) { rows.next(); days++; }
  Logger.log('Uitgegeven EUR ' + s.getCost() + ', ' + s.getClicks() + ' klikken, ' + days + ' dagen.');
  if (!c.isPaused() && (plan.stop || s.getCost() >= STOP_AT || days > MAX_DAYS)) { c.pause(); Logger.log('Campagne gestopt.'); }
}

function key(text, type) {
  var t = String(type || (text.charAt(0) === '[' ? 'EXACT' : text.charAt(0) === '"' ? 'PHRASE' : 'BROAD')).toUpperCase();
  return t + ':' + text.replace(/["\[\]]/g, '').toLowerCase();
}

function negatives(c, list) {
  var have = {}, n = 0, it = c.negativeKeywords().get();
  while (it.hasNext()) { var k = it.next(); have[key(k.getText(), k.getMatchType())] = 1; }
  list.forEach(function (w) { if (!have[key(w)]) { c.createNegativeKeyword(w); n++; } });
  Logger.log('Uitgesloten woorden: ' + n + ' toegevoegd, ' + (list.length - n) + ' stonden er al.');
}

function firstGroup(c, name) {
  if (c.adGroups().withCondition("ad_group.name = '" + name + "'").get().hasNext()) return;
  var it = c.adGroups().withCondition("ad_group.status != 'REMOVED'").get();
  if (it.totalNumEntities() === 1) { it.next().setName(name); Logger.log('Eerste groep heet nu ' + name); }
}

function group(c, g) {
  var it = c.adGroups().withCondition("ad_group.name = '" + g.name + "'").get(), a;
  if (it.hasNext()) a = it.next();
  else if (g.name === PLAN.groups[0].name && AdsApp.getExecutionInfo().isPreview()) return;
  else a = done(c.newAdGroupBuilder().withName(g.name).build(), 'groep ' + g.name);
  if (!a) return;
  var have = {}, n = 0, ks = a.keywords().get();
  while (ks.hasNext()) { var k = ks.next(); have[key(k.getText(), k.getMatchType())] = 1; }
  g.keywords.forEach(function (w) { if (!have[key(w)] && done(a.newKeywordBuilder().withText(w).build(), w)) n++; });
  var ad = a.ads().get().hasNext();
  if (!ad) done(a.newAd().responsiveSearchAdBuilder().withHeadlines(g.headlines).withDescriptions(g.descriptions)
    .withPath1(g.path1).withPath2(g.path2).withFinalUrl(g.url).build(), 'advertentie ' + g.name);
  Logger.log('Groep ' + g.name + ': ' + n + ' zoekwoorden toegevoegd, advertentie ' + (ad ? 'stond er al.' : 'gemaakt.'));
}

function pauseKeywords(c, list) {
  var off = {};
  list.forEach(function (w) { off[key(w)] = 1; });
  var it = c.keywords().get();
  while (list.length && it.hasNext()) { var k = it.next(); if (off[key(k.getText(), k.getMatchType())]) k.pause(); }
}

function done(op, what) {
  if (op.isSuccessful()) return op.getResult();
  Logger.log('MISLUKT ' + what + ': ' + op.getErrors().join('; '));
  return null;
}
