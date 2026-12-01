import { createHash, randomBytes } from "node:crypto";
import { config } from "../config.js";
import { getSetting, setSetting } from "../db.js";
import { alreadyUploaded } from "../lib/shopGuards.js";

// Etsy Open API v3. OAuth 2.0 with PKCE; access tokens last 1 hour and are
// refreshed with the stored refresh token.
const API = "https://openapi.etsy.com/v3/application";
const TOKEN_URL = "https://api.etsy.com/v3/public/oauth/token";
// shops_r: /users/me, the shop, its shipping profiles, return policies and production partners.
// transactions_w: marking orders shipped with Printful's tracking number.
const SCOPES = ["shops_r", "shops_w", "listings_r", "listings_w", "transactions_r", "transactions_w"];
const TOKEN_KEY = "etsy.oauth.token";
const PENDING_KEY = "etsy.oauth.pending";

interface StoredToken {
  access_token: string;
  refresh_token: string;
  expires_at: number; // epoch ms
}

// The shop ID can be set by hand (ETSY_SHOP_ID) but is normally looked up once when the shop is connected.
const SHOP_KEY = "etsy.shop.id";
let shopIdCache: string | null = config.etsy.shopId || null;

export async function shopId(): Promise<string> {
  shopIdCache ??= await getSetting<string>(SHOP_KEY);
  if (!shopIdCache) throw new Error("Etsy is not connected. Open /auth/etsy/start to authorise the shop.");
  return shopIdCache;
}

export const isEtsyConfigured = () => Boolean(config.etsy.apiKey);

/**
 * Shop settings every new listing needs. Set by hand (ETSY_* variables) or, normally, found
 * automatically by findEtsySetup() right after the shop is connected and loaded at startup.
 */
export const es = {
  taxonomyId: config.etsy.taxonomyId,
  shippingProfileId: Number(config.etsy.shippingProfileId) || 0,
  returnPolicyId: Number(config.etsy.returnPolicyId) || 0,
  productionPartnerId: Number(process.env.ETSY_PRODUCTION_PARTNER_ID) || 0,
  readinessStateId: Number(process.env.ETSY_READINESS_STATE_ID) || 0,
  currency: config.pod.currency,
  priceCents: config.pod.priceCents,
};
export const isEtsyListingReady = () => Boolean(es.taxonomyId && es.shippingProfileId && es.readinessStateId);

/** Connected = a token and a known shop. A connection that failed half-way counts as not connected. */
export async function isEtsyConnected(): Promise<boolean> {
  if ((await getSetting<StoredToken>(TOKEN_KEY)) === null) return false;
  return Boolean(config.etsy.shopId || (await getSetting<string>(SHOP_KEY)));
}

const redirectUri = () => `${config.publicUrl}/auth/etsy/callback`;

function apiKeyHeader(): string {
  // Etsy expects "keystring:shared_secret"; fall back to the bare keystring if no secret is set.
  return config.etsy.sharedSecret ? `${config.etsy.apiKey}:${config.etsy.sharedSecret}` : config.etsy.apiKey;
}

export async function buildAuthUrl(): Promise<string> {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const state = randomBytes(16).toString("hex");
  await setSetting(PENDING_KEY, { state, verifier });
  const params = new URLSearchParams({
    response_type: "code",
    client_id: config.etsy.apiKey,
    redirect_uri: redirectUri(),
    scope: SCOPES.join(" "),
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });
  return `https://www.etsy.com/oauth/connect?${params}`;
}

export async function handleCallback(code: string, state: string): Promise<void> {
  const pending = await getSetting<{ state: string; verifier: string }>(PENDING_KEY);
  if (!pending || pending.state !== state) throw new Error("OAuth state mismatch; start again");
  await requestToken({
    grant_type: "authorization_code",
    client_id: config.etsy.apiKey,
    redirect_uri: redirectUri(),
    code,
    code_verifier: pending.verifier,
  });
  await setSetting(PENDING_KEY, null);
  // Etsy tells us which shop belongs to the account that just approved access.
  const me = await etsy<{ user_id: number; shop_id: number | null }>("GET", "/users/me");
  if (!me.shop_id) throw new Error("This Etsy account has no shop");
  shopIdCache = String(me.shop_id);
  await setSetting(SHOP_KEY, shopIdCache);
}

async function requestToken(form: Record<string, string>): Promise<StoredToken> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(form),
  });
  if (!res.ok) throw new Error(`Etsy token request failed: ${res.status} ${await res.text()}`);
  const json = (await res.json()) as { access_token: string; refresh_token: string; expires_in: number };
  const token: StoredToken = {
    access_token: json.access_token,
    refresh_token: json.refresh_token,
    expires_at: Date.now() + json.expires_in * 1000,
  };
  await setSetting(TOKEN_KEY, token);
  return token;
}

async function accessToken(): Promise<string> {
  const token = await getSetting<StoredToken>(TOKEN_KEY);
  if (!token) throw new Error("Etsy is not connected. Open /auth/etsy/start to authorise the shop.");
  if (token.expires_at - Date.now() > 60_000) return token.access_token;
  const refreshed = await requestToken({
    grant_type: "refresh_token",
    client_id: config.etsy.apiKey,
    refresh_token: token.refresh_token,
  });
  return refreshed.access_token;
}

// Etsy allows only a few requests per second per app. All calls go through one queue with a
// short gap, and a 429 is retried after a pause instead of failing the task.
const MIN_GAP_MS = 250;
const RATE_LIMIT_RETRIES = 4;
let queue: Promise<unknown> = Promise.resolve();
let lastCall = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function throttled<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastCall + MIN_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    return fn();
  });
  queue = run.catch(() => undefined);
  return run;
}

/** Sends through the shared queue and, on a 429, waits (Retry-After, else 1s, 2s, 4s, 8s) and sends again. */
export async function withRateLimitRetry(send: () => Promise<Response>): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const res = await throttled(send);
    if (res.status !== 429 || attempt >= RATE_LIMIT_RETRIES) return res;
    const retryAfter = Number(res.headers.get("retry-after"));
    await sleep(retryAfter > 0 ? retryAfter * 1000 : 1000 * 2 ** attempt);
  }
}

async function etsy<T>(method: string, path: string, body?: unknown | FormData): Promise<T> {
  const res = await withRateLimitRetry(() => etsyRequest(method, path, body));
  if (!res.ok) throw new Error(`Etsy ${method} ${path} failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

async function etsyRequest(method: string, path: string, body?: unknown | FormData): Promise<Response> {
  const headers: Record<string, string> = {
    "x-api-key": apiKeyHeader(),
    authorization: `Bearer ${await accessToken()}`,
  };
  let payload: BodyInit | undefined;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    headers["content-type"] = "application/json";
    payload = JSON.stringify(body);
  }
  return fetch(`${API}${path}`, { method, headers, body: payload });
}

export interface DraftListingInput {
  title: string;
  description: string;
  priceCents: number;
  tags: string[];
  /** Category and shipping profile of the product type; default: the mug's. */
  taxonomyId?: number;
  shippingProfileId?: number;
  /** A digital download: no shipping, processing profile or production partner. */
  digital?: boolean;
}

/** Attaches a file the buyer downloads after paying (digital listings; 5 files max, 20 MB each). */
export async function uploadListingFile(listingId: string, data: Buffer, name: string, rank: number, type = "image/jpeg"): Promise<void> {
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(data)], { type }), name);
  form.append("name", name);
  form.append("rank", String(rank));
  await etsy("POST", `/shops/${await shopId()}/listings/${listingId}/files`, form);
}

/** Sizes, colours, prices and SKUs of a listing (body from lib/catalog.ts buildInventory). */
export async function updateListingInventory(listingId: string, inventory: unknown): Promise<void> {
  await etsy("PUT", `/listings/${listingId}/inventory`, inventory);
}

export async function createDraftListing(input: DraftListingInput): Promise<{ listing_id: number }> {
  const body: Record<string, unknown> = {
    quantity: 999,
    title: input.title,
    description: input.description,
    price: input.priceCents / 100,
    who_made: "i_did",
    when_made: "made_to_order",
    taxonomy_id: input.taxonomyId ?? es.taxonomyId,
    shipping_profile_id: input.shippingProfileId ?? es.shippingProfileId,
    tags: input.tags,
    type: "physical",
    is_supply: false,
  };
  if (input.digital) {
    body.type = "download";
    body.when_made = "2020_2026";
    delete body.shipping_profile_id;
    if (es.returnPolicyId) body.return_policy_id = es.returnPolicyId;
    return etsy("POST", `/shops/${await shopId()}/listings`, body);
  }
  // Etsy requires a processing profile ("readiness state") on physical listings.
  body.readiness_state_id = es.readinessStateId;
  if (es.returnPolicyId) body.return_policy_id = es.returnPolicyId;
  if (es.productionPartnerId) body.production_partner_ids = [es.productionPartnerId];
  return etsy("POST", `/shops/${await shopId()}/listings`, body);
}

/**
 * Uploads a photo to a listing, unless the very same photo is still on it (Jarne saw photos twice).
 * Returns false when it was skipped as a duplicate.
 */
export async function uploadListingImage(listingId: string, png: Buffer, rank = 1): Promise<boolean> {
  const hash = createHash("sha256").update(png).digest("hex");
  const key = `etsy.images.${listingId}`;
  const seen = (await getSetting<Record<string, string>>(key)) ?? {};
  if (Object.values(seen).includes(hash) && alreadyUploaded(seen, hash, await getListingImageIds(listingId))) return false;
  const form = new FormData();
  form.append("image", new Blob([new Uint8Array(png)], { type: "image/png" }), `image-${rank}.png`);
  form.append("rank", String(rank));
  const res = await etsy<{ listing_image_id?: number }>("POST", `/shops/${await shopId()}/listings/${listingId}/images`, form);
  if (res?.listing_image_id) await setSetting(key, { ...seen, [String(res.listing_image_id)]: hash });
  return true;
}

/** Moves a photo that is already on the listing to another place (rank 1 is the main photo). */
export async function setImageRank(listingId: string, imageId: number, rank: number): Promise<void> {
  const form = new FormData();
  form.append("listing_image_id", String(imageId));
  form.append("rank", String(rank));
  await etsy("POST", `/shops/${await shopId()}/listings/${listingId}/images`, form);
}

/** The hash of each photo the Brain uploaded to this listing (to find the close-up again). */
export const uploadedImageHashes = async (listingId: string) => (await getSetting<Record<string, string>>(`etsy.images.${listingId}`)) ?? {};

/** Listings in one state ("active", "draft", "inactive"), all pages. */
export async function getListingsByState(state: "active" | "draft" | "inactive"): Promise<EtsyListing[]> {
  const all: EtsyListing[] = [];
  for (let offset = 0; ; offset += 100) {
    const page = await etsy<{ count: number; results: EtsyListing[] }>(
      "GET",
      `/shops/${await shopId()}/listings?state=${state}&limit=100&offset=${offset}`,
    );
    all.push(...page.results);
    if (page.results.length < 100 || all.length >= page.count) return all;
  }
}

/** Replaces a listing's description. Free on Etsy. */
export async function updateListingDescription(listingId: string, description: string): Promise<void> {
  await etsy("PATCH", `/shops/${await shopId()}/listings/${listingId}`, { description });
}

/** Sets the return policy on one listing. Free on Etsy. */
export async function setListingReturnPolicy(listingId: string, returnPolicyId: number): Promise<void> {
  await etsy("PATCH", `/shops/${await shopId()}/listings/${listingId}`, { return_policy_id: returnPolicyId });
}

/** Deletes a listing that never went live (a draft waiting for review). */
export async function deleteDraftListing(listingId: string): Promise<void> {
  const res = await withRateLimitRetry(() => etsyRequest("DELETE", `/listings/${listingId}`));
  if (!res.ok && res.status !== 404) throw new Error(`Etsy DELETE listing ${listingId} failed: ${res.status} ${await res.text()}`);
}

/** Takes a listing offline (Etsy keeps it as "inactive"; it can be renewed later). */
export async function deactivateListing(listingId: string): Promise<void> {
  await etsy("PATCH", `/shops/${await shopId()}/listings/${listingId}`, { state: "inactive" });
}

/** New title and tags for a listing (the marketing agent's SEO refresh). Free on Etsy. */
export async function updateListingSeo(listingId: string, title: string, tags: string[]): Promise<void> {
  await etsy("PATCH", `/shops/${await shopId()}/listings/${listingId}`, { title, tags });
}

/** Turns Etsy's automatic renewal (another $0.20 after four months or a sale) on or off. Free; nothing is removed. */
export async function setAutoRenew(listingId: string, on: boolean): Promise<void> {
  await etsy("PATCH", `/shops/${await shopId()}/listings/${listingId}`, { should_auto_renew: on });
}

/** A listing's photos (id and a 570 px URL), in display order. */
export async function getListingImages(listingId: string): Promise<{ id: number; url: string; rank: number }[]> {
  const res = await etsy<{ results: { listing_image_id: number; rank: number; url_570xN: string }[] }>("GET", `/listings/${listingId}/images`);
  return res.results.sort((a, b) => a.rank - b.rank).map((r) => ({ id: r.listing_image_id, url: r.url_570xN, rank: r.rank }));
}

/** How many active Etsy listings match a search phrase: the competition for that phrase. */
export async function searchCount(keywords: string): Promise<number> {
  const res = await etsy<{ count: number }>("GET", `/listings/active?keywords=${encodeURIComponent(keywords)}&limit=1`);
  return res.count;
}

/** A listing's photo ids, in display order. */
export async function getListingImageIds(listingId: string): Promise<number[]> {
  const res = await etsy<{ results: { listing_image_id: number; rank: number }[] }>("GET", `/listings/${listingId}/images`);
  return res.results.sort((a, b) => a.rank - b.rank).map((r) => r.listing_image_id);
}

export async function deleteListingImage(listingId: string, imageId: number): Promise<void> {
  const shop = await shopId();
  const res = await withRateLimitRetry(() => etsyRequest("DELETE", `/shops/${shop}/listings/${listingId}/images/${imageId}`));
  if (!res.ok && res.status !== 404) throw new Error(`Etsy DELETE image ${imageId} failed: ${res.status} ${await res.text()}`);
}

export async function getListingVideoIds(listingId: string): Promise<number[]> {
  const res = await etsy<{ results: { video_id: number }[] }>("GET", `/listings/${listingId}/videos`);
  return res.results.map((r) => r.video_id);
}

export async function deleteListingVideo(listingId: string, videoId: number): Promise<void> {
  const shop = await shopId();
  const res = await withRateLimitRetry(() => etsyRequest("DELETE", `/shops/${shop}/listings/${listingId}/videos/${videoId}`));
  if (!res.ok && res.status !== 404) throw new Error(`Etsy DELETE video ${videoId} failed: ${res.status} ${await res.text()}`);
}

/** How many photos a listing has on Etsy. */
export async function getListingImageCount(listingId: string): Promise<number> {
  const res = await etsy<{ count: number }>("GET", `/listings/${listingId}/images`);
  return res.count;
}

export async function activateListing(listingId: string): Promise<void> {
  await etsy("PATCH", `/shops/${await shopId()}/listings/${listingId}`, { state: "active" });
}

export interface EtsyReceipt {
  receipt_id: number;
  name: string;
  first_line: string;
  second_line: string | null;
  city: string;
  state: string | null;
  zip: string;
  country_iso: string;
  create_timestamp: number;
  grandtotal: { amount: number; divisor: number; currency_code: string };
  /** sku: "PF-<Printful variant id>" for listings with sizes or colours (see lib/catalog.ts). */
  transactions: {
    listing_id: number;
    quantity: number;
    transaction_id: number;
    sku?: string | null;
    /** Size, colour and the buyer's personalization (property_id 54). */
    variations?: { property_id: number; formatted_name: string; formatted_value: string }[] | null;
  }[];
}

/**
 * Marks an order shipped with its tracking number; Etsy emails the buyer. An unknown carrier name
 * is refused by Etsy, so it is retried as "other" (the tracking code still reaches the buyer).
 */
export async function addReceiptTracking(receiptId: string, trackingCode: string, carrier: string): Promise<void> {
  const path = `/shops/${await shopId()}/receipts/${receiptId}/tracking`;
  try {
    await etsy("POST", path, { tracking_code: trackingCode, carrier_name: carrier, send_bcc: false });
  } catch (err) {
    if (!/400/.test((err as Error).message) || carrier === "other") throw err;
    await etsy("POST", path, { tracking_code: trackingCode, carrier_name: "other", send_bcc: false });
  }
}

export async function getPaidReceiptsSince(sinceEpochSeconds: number): Promise<EtsyReceipt[]> {
  const params = new URLSearchParams({
    was_paid: "true",
    min_created: String(sinceEpochSeconds),
    limit: "100",
  });
  const res = await etsy<{ results: EtsyReceipt[] }>("GET", `/shops/${await shopId()}/receipts?${params}`);
  return res.results;
}

export interface EtsyListing {
  listing_id: number;
  title: string;
  description: string;
  tags: string[];
  state: string;
  url: string;
  price: { amount: number; divisor: number; currency_code: string };
  shipping_profile_id?: number | null;
  return_policy_id?: number | null;
  num_favorers?: number;
  listing_type?: string;
  should_auto_renew?: boolean;
}

/** Every active listing in the shop, including ones placed by hand or through Printful. */
export async function getActiveListings(): Promise<EtsyListing[]> {
  const all: EtsyListing[] = [];
  for (let offset = 0; ; offset += 100) {
    const page = await etsy<{ count: number; results: EtsyListing[] }>(
      "GET",
      `/shops/${await shopId()}/listings/active?limit=100&offset=${offset}`,
    );
    all.push(...page.results);
    if (page.results.length < 100 || all.length >= page.count) return all;
  }
}

export const getShop = async () =>
  etsy<{ shop_id: number; shop_name: string; currency_code: string }>("GET", `/shops/${await shopId()}`);

export const getShippingProfiles = async () =>
  (await etsy<{ results: { shipping_profile_id: number; title: string }[] }>("GET", `/shops/${await shopId()}/shipping-profiles`)).results;

export interface ShippingDestination {
  destination_country_iso: string | null;
  destination_region: string | null;
  primary_cost: { amount: number; divisor: number; currency_code: string };
  secondary_cost: { amount: number; divisor: number; currency_code: string };
}

/** One shipping profile with what it charges per destination. */
export const getShippingProfile = async (profileId: number) =>
  etsy<{ shipping_profile_id: number; title: string; shipping_profile_destinations: ShippingDestination[] }>(
    "GET",
    `/shops/${await shopId()}/shipping-profiles/${profileId}`,
  );

/** What a profile charges a buyer in this country: the country's own rate, else EU / non-EU, else "everywhere else". */
export function shippingCostFor(destinations: ShippingDestination[], country: string, eu: boolean): number | null {
  const pick =
    destinations.find((d) => d.destination_country_iso === country) ??
    destinations.find((d) => d.destination_region === (eu ? "eu" : "non_eu")) ??
    destinations.find((d) => !d.destination_country_iso && (!d.destination_region || d.destination_region === "none"));
  return pick ? moneyToCents(pick.primary_cost) : null;
}

/** A shipping profile with its origin and each destination's id and delivery days. */
export interface ShippingProfileFull {
  shipping_profile_id: number;
  title: string;
  origin_country_iso: string;
  shipping_profile_destinations: (ShippingDestination & {
    shipping_profile_destination_id: number;
    min_delivery_days: number | null;
    max_delivery_days: number | null;
  })[];
}

export const getShippingProfileFull = async (profileId: number) =>
  etsy<ShippingProfileFull>("GET", `/shops/${await shopId()}/shipping-profiles/${profileId}`);

/** Riga (Printful's Latvian facility) and Charlotte NC (its US one): Etsy wants a postal code that fits the country. */
const ORIGIN_POSTAL: Record<string, string> = { LV: "LV-1045", US: "28273" };

export async function setShippingOrigin(profileId: number, originCountryIso: string): Promise<void> {
  await etsy("PUT", `/shops/${await shopId()}/shipping-profiles/${profileId}`, {
    origin_country_iso: originCountryIso,
    origin_postal_code: ORIGIN_POSTAL[originCountryIso] ?? "",
  });
}

/** Delivery days of one destination; the prices stay as they are. */
export async function setDestinationDays(
  profileId: number,
  d: ShippingProfileFull["shipping_profile_destinations"][number],
  minDays: number,
  maxDays: number,
): Promise<void> {
  await etsy("PUT", `/shops/${await shopId()}/shipping-profiles/${profileId}/destinations/${d.shipping_profile_destination_id}`, {
    primary_cost: d.primary_cost.amount / d.primary_cost.divisor,
    secondary_cost: d.secondary_cost.amount / d.secondary_cost.divisor,
    min_delivery_days: minDays,
    max_delivery_days: maxDays,
  });
}

export const getReturnPolicies = async () =>
  (await etsy<{ results: { return_policy_id: number; accepts_returns: boolean; accepts_exchanges: boolean }[] }>(
    "GET",
    `/shops/${await shopId()}/policies/return`,
  )).results;

/** Processing profiles: made to order or ready to ship, with a processing time. */
export const getReadinessStates = async () =>
  (await etsy<{
    results: {
      readiness_state_id: number;
      readiness_state: string;
      min_processing_time: number;
      max_processing_time: number;
      processing_time_unit: string;
    }[];
  }>("GET", `/shops/${await shopId()}/readiness-state-definitions`)).results;

export const getProductionPartners = async () =>
  (await etsy<{ results: { production_partner_id: number; partner_name: string }[] }>("GET", `/shops/${await shopId()}/production-partners`)).results;

export interface TaxonomyNode {
  id: number;
  name: string;
  children: TaxonomyNode[];
}
export const getTaxonomy = async () => (await etsy<{ results: TaxonomyNode[] }>("GET", "/seller-taxonomy/nodes")).results;

/** URL of a listing's main photo (570 px wide), if it has one. */
export async function getMainImageUrl(listingId: number): Promise<string | null> {
  const res = await etsy<{ results: { url_570xN: string; rank: number }[] }>("GET", `/listings/${listingId}/images`);
  return res.results.sort((a, b) => a.rank - b.rank)[0]?.url_570xN ?? null;
}

/** All of a listing's photos at full size, in display order. */
export async function getListingImageUrls(listingId: string): Promise<string[]> {
  const res = await etsy<{ results: { url_fullxfull: string; rank: number }[] }>("GET", `/listings/${listingId}/images`);
  return res.results.sort((a, b) => a.rank - b.rank).map((r) => r.url_fullxfull);
}

/** How many videos a listing has (Etsy shows one). */
export async function getListingVideoCount(listingId: string): Promise<number> {
  const res = await etsy<{ count: number }>("GET", `/listings/${listingId}/videos`);
  return res.count;
}

/** Adds a video to a listing (5-15 s, up to 100 MB). Etsy processes it after the upload. */
export async function uploadListingVideo(listingId: string, mp4: Buffer, name: string): Promise<void> {
  const form = new FormData();
  form.append("video", new Blob([new Uint8Array(mp4)], { type: "video/mp4" }), name);
  form.append("name", name);
  await etsy("POST", `/shops/${await shopId()}/listings/${listingId}/videos`, form);
}

/**
 * Sets the questions a buyer answers at checkout (Etsy's 2026 personalization API). Replaces what
 * the listing had, so it is safe to repeat.
 */
export async function setListingPersonalization(listingId: string, questions: Record<string, unknown>[]): Promise<void> {
  await etsy(
    "POST",
    `/shops/${await shopId()}/listings/${listingId}/personalization?supports_multiple_personalization_questions=true`,
    { personalization_questions: questions },
  );
}

/** The listing's main photo at full size (for Pinterest, which prefers large images). */
export async function getLargeImageUrl(listingId: string): Promise<string | null> {
  const res = await etsy<{ results: { url_fullxfull: string; rank: number }[] }>("GET", `/listings/${listingId}/images`);
  return res.results.sort((a, b) => a.rank - b.rank)[0]?.url_fullxfull ?? null;
}

/** Etsy amounts are { amount, divisor }; convert to minor units (cents). */
export function moneyToCents(m: { amount: number; divisor: number }): number {
  return Math.round((m.amount / m.divisor) * 100);
}
