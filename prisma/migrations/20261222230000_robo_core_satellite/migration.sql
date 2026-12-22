-- Robo-investor core + satellite (Jarne, 22 Dec: "85% zo goed als vast, 15% om mee te spelen") and his physical gold
-- and silver. Additive only: existing rows become part of the Basis.
ALTER TABLE "RoboDecision" ADD COLUMN "sleeve" TEXT NOT NULL DEFAULT 'basis';
ALTER TABLE "RoboOrder" ADD COLUMN "sleeve" TEXT NOT NULL DEFAULT 'basis';
ALTER TABLE "RoboLot" ADD COLUMN "sleeve" TEXT NOT NULL DEFAULT 'basis';
ALTER TABLE "RoboSnapshot" ADD COLUMN "sleeves" JSONB;

CREATE TABLE "RoboMetal" (
    "id" TEXT NOT NULL,
    "metal" TEXT NOT NULL,
    "grams" DOUBLE PRECISION NOT NULL,
    "form" TEXT NOT NULL,
    "boughtAt" TIMESTAMP(3) NOT NULL,
    "pricePaidEur" DOUBLE PRECISION NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "removedAt" TIMESTAMP(3),
    CONSTRAINT "RoboMetal_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "RoboMetal_removedAt_idx" ON "RoboMetal"("removedAt");
