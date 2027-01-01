CREATE TABLE "EstateFact" (
    "id" TEXT NOT NULL,
    "place" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "data" JSONB,
    "by" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EstateFact_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "EstateFact_place_field_createdAt_idx" ON "EstateFact"("place", "field", "createdAt");
CREATE INDEX "EstateFact_field_createdAt_idx" ON "EstateFact"("field", "createdAt");
CREATE TABLE "EstateSnapshot" (
    "id" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "body" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EstateSnapshot_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "EstateSnapshot_day_key" ON "EstateSnapshot"("day");
