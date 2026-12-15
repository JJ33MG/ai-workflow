-- Crash Explainer pay first (Jarne, 16 Dec): when an order was paid (set by hand for now) and whether the firm asked
-- for a free preview still first (first order only). Additive only.
ALTER TABLE "CrashOrder" ADD COLUMN     "paidAt" TIMESTAMP(3),
ADD COLUMN     "previewRequested" BOOLEAN NOT NULL DEFAULT false;
