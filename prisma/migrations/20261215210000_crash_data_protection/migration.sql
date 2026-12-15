-- Crash Explainer data protection (Jarne, 15 Dec): the form's three confirmations with the terms version, the case
-- files' status and purge dates, and an access log per order. Additive only.
ALTER TABLE "CrashOrder" ADD COLUMN "confirmAuthorised" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "CrashOrder" ADD COLUMN "confirmMinimised" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "CrashOrder" ADD COLUMN "confirmTerms" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "CrashOrder" ADD COLUMN "termsVersion" TEXT;
ALTER TABLE "CrashOrder" ADD COLUMN "termsAcceptedAt" TIMESTAMP(3);
ALTER TABLE "CrashOrder" ADD COLUMN "closedAt" TIMESTAMP(3);
ALTER TABLE "CrashOrder" ADD COLUMN "filesStatus" TEXT NOT NULL DEFAULT 'none';
ALTER TABLE "CrashOrder" ADD COLUMN "filesStoredAt" TIMESTAMP(3);
ALTER TABLE "CrashOrder" ADD COLUMN "filesPurgedAt" TIMESTAMP(3);

CREATE TABLE "CrashFileAccess" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "who" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "detail" TEXT NOT NULL DEFAULT '',
    CONSTRAINT "CrashFileAccess_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CrashFileAccess_orderId_at_idx" ON "CrashFileAccess"("orderId", "at");
