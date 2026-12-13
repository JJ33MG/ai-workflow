-- A cost can name the business it was spent for (13 Dec): work a company-wide agent (marketing, ceo, scout) does for
-- one business is counted for that business in "Kosten vs. opbrengst". Null: the agent's own business counts, as before.
ALTER TABLE "Cost" ADD COLUMN "businessId" TEXT;

-- Backfill, only where it is certain: Etsy Ads spend (category etsy_ads) is only ever written by the Etsy Stats upload
-- (src/lib/etsyStats.ts) and is the Etsy shop's ad spend. No other old row has a reliable business hint.
UPDATE "Cost" SET "businessId" = 'etsy-pod' WHERE "category" = 'etsy_ads' AND "businessId" IS NULL;
