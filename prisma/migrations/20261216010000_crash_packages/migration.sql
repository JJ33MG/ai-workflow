-- Crash Explainer multi-case packages (Jarne, 15 Dec): CrashOrder gets package + credits, cases move to CrashCase. Additive only.
-- AlterTable
ALTER TABLE "CrashFileAccess" ADD COLUMN     "caseId" TEXT;

-- AlterTable
ALTER TABLE "CrashOrder" ADD COLUMN     "addToken" TEXT,
ADD COLUMN     "country" TEXT,
ADD COLUMN     "credits" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "creditsExpireAt" TIMESTAMP(3),
ADD COLUMN     "package" TEXT NOT NULL DEFAULT 'single';

-- CreateTable
CREATE TABLE "CrashCase" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "n" INTEGER NOT NULL,
    "summary" TEXT NOT NULL,
    "filesLink" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'new',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "acceptedAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "filesStatus" TEXT NOT NULL DEFAULT 'none',
    "filesStoredAt" TIMESTAMP(3),
    "filesPurgedAt" TIMESTAMP(3),

    CONSTRAINT "CrashCase_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CrashCase_closedAt_idx" ON "CrashCase"("closedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CrashCase_orderId_n_key" ON "CrashCase"("orderId", "n");

-- CreateIndex
CREATE UNIQUE INDEX "CrashOrder_addToken_key" ON "CrashOrder"("addToken");

-- AddForeignKey
ALTER TABLE "CrashCase" ADD CONSTRAINT "CrashCase_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "CrashOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- BACKFILL (also run by test/crash-packages-db.test.ts, safe to re-run): every order from before packages becomes a
-- single order with exactly one case. The case keeps the order's id, so its encrypted files (stored under the order's
-- id, bound to it) stay readable, and it takes over the order's status and files clock.
INSERT INTO "CrashCase" ("id", "orderId", "n", "summary", "filesLink", "status", "createdAt", "deliveredAt", "closedAt", "filesStatus", "filesStoredAt", "filesPurgedAt")
SELECT o."id", o."id", 1, o."caseSummary", o."filesLink", o."status", o."createdAt",
       CASE WHEN o."status" = 'delivered' THEN o."closedAt" END, o."closedAt", o."filesStatus", o."filesStoredAt", o."filesPurgedAt"
FROM "CrashOrder" o
WHERE NOT EXISTS (SELECT 1 FROM "CrashCase" c WHERE c."orderId" = o."id");

UPDATE "CrashOrder" SET "country" = substring("note" from 'Country: ([A-Z]{2})') WHERE "country" IS NULL AND "note" LIKE 'Country: %';
UPDATE "CrashOrder" SET "creditsExpireAt" = "createdAt" + interval '6 months' WHERE "creditsExpireAt" IS NULL;
