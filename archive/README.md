# archive/ — code of stopped businesses

Moved here on 16 Dec 2026, after Jarne stopped these businesses on 15 Dec (pitch "Opruimen", see `src/businesses.ts`):
the Etsy shop All You Can Wish (`etsy-pod`, its download agent `etsy-digital` and its Printify clothing), eBay (stopped
12 Dec) and dropshipping (never started). Nothing here runs: the folder is outside the TypeScript build (`tsconfig.json`
`exclude`) and the test run (`vitest.config.ts` `exclude`), and nothing in `src/` imports it. No data was deleted: every
Prisma model, table, listing, sale, cost and setting stays, and nothing was changed on Etsy, eBay, Printful, Printify,
Pinterest or Meta. The listings stay online on Etsy.

The layout mirrors the repository: `archive/src/...` was `src/...`, `archive/test/...` was `test/...`. Imports inside
the files are unchanged, so a file works again once it is moved back to the same place.

## What moved

| File | What it did |
| --- | --- |
| `src/agents/etsyPod.ts` | The full Etsy agent as it was (niches, designs, listings, photos, videos, prices, titles, Printify, maintenance). The order part stays live in `src/agents/etsyPod.ts` (below). |
| `src/agents/etsyStrategy.ts` | Jarne's Etsy strategy tasks of 29 Nov (collections, redo, SEO, Printify photos). |
| `src/agents/etsyDigital.ts` | The download agent: coloring pages, activity packs and planners for Etsy. |
| `src/agents/printifyFlow.ts` | Clothing through Printify: setup, own products, photos, publishing. |
| `src/agents/ebay.ts` | The eBay agent (already unregistered since 12 Dec). |
| `src/agents/marketing.ts` | The marketing agent as it was, with the shop's tasks: `seo_rewrite_all`, `pinterest_pins`, `meta_posts` (and its `social_post`/`social_start` approvals), and the Etsy plays `etsy_seo_refresh`/`etsy_niche_focus` in `run_play`. The rest of the agent stays live in `src/agents/marketing.ts`. |
| `src/lib/etsyStrategy.ts`, `pricing.ts`, `seo.ts`, `digital.ts`, `euShipping.ts`, `printifyCatalog.ts`, `video.ts` | Helpers only those agents used (collections, Etsy prices, SEO batches, download PDFs, EU shipping times, the Printify catalogue, listing videos). |
| `src/integrations/printify.ts` | The Printify API client. |
| `test/*.test.ts` | Their tests: `ebay`, `etsy-strategy`, `etsy-strategy-tasks`, `eu-shipping`, `pricing`, `printify`, `printify-more`, `seo`, `digital`, `product-mix`, `video`, `meta-paused`, `meta-plan`, `meta-preview`, `social-approval`. |
| `test/*.archived.test.ts` | The parts of still-live test files that covered archived functions (`catalog`, `db`, `unit`, `shop-quality`, `fixes-1121`); move their tests back into those files. `db.archived.test.ts` also holds the full marketing play test (niche focus + SEO measuring); `test/db.test.ts` keeps the measuring half. |

## What stays in src/ and why

- **Order handling of the Etsy shop** (`keepRunning` in `src/businesses.ts`): `src/agents/etsyPod.ts` is now only
  `sync_sales` (fetch paid orders), `fulfil_receipt` (the Printful order, with the buyer's own print file for a
  personalized item and Jarne's approval above the spending limit or for a doubtful name) and `sync_shipments` (tracking
  to Etsy), with the approvals `printful_order_confirm` and `personal_text`. It needs `lib/catalog.ts`,
  `catalogSetup.ts` (+ `catalogRetire.ts`, `etsySetup.ts`), `design.ts`, `designStyles.ts`, `personalize.ts`,
  `printfulSetup.ts`, `shopGuards.ts` (used by the Etsy client) and the Etsy and Printful integrations; the server still
  loads the stored Printful, Etsy and catalog setup at start for it.
- **History on the dashboard**: the businesses stay in `src/businesses.ts` (stopped, with their products and numbers),
  and `etsy-digital` keeps a history-only entry in `src/agents/retired.ts` (`ARCHIVED_AGENTS`: no tasks), so its costs
  still count for the Etsy shop. The Etsy stats page, the pricing report, the listing review and the shop's OAuth,
  eBay's account-deletion hook (its developer app requires it) and the privacy page stay as routes in `src/shopRoutes.ts`.
- **Kleurboeken** (`kdp-coloring`) is parked, not stopped: its drawing line (`src/agents/kdpColoring.ts`,
  `src/lib/coloring.ts`) stays registered and tested for a new product.
- A task still queued for archived work is closed as skipped by the business gate (`src/lib/tasks.ts` checks the gate
  before looking for a handler; `SINGLE_BUSINESS_TASKS` in `src/lib/businessGate.ts` keeps the marketing tasks).

## Bringing it back

1. Remove the business's `status` in `src/businesses.ts` (as before), then `git mv` the files you need from
   `archive/src/...` and `archive/test/...` back to `src/...` and `test/...` (the full `etsyPod.ts` and `marketing.ts`
   replace the trimmed ones; check `git log` for changes made to the trimmed files since 16 Dec and carry them over).
2. Re-register: put the agent in `src/agents/index.ts` (and drop its entry from `ARCHIVED_AGENTS` in
   `src/agents/retired.ts`); add its jobs back to `SCHEDULE` in `src/scheduler.ts` (Etsy: `maintenance` 12:30,
   `sync_listings` :45; marketing: `seo_rewrite_all` 15:00, `meta_posts` 19:00); in `src/server.ts` `main()` enqueue
   the setup jobs again (`printful_setup`, `etsy_setup`, `catalog_setup`, `printify_setup`) when nothing is stored.
3. Move the `*.archived.test.ts` tests back into their files, then `npm run typecheck` and the whole test suite.
