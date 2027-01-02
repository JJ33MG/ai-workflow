CREATE TABLE "WealthFact" (
    "id" TEXT NOT NULL,
    "asset" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "data" JSONB,
    "by" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WealthFact_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "WealthFact_asset_field_createdAt_idx" ON "WealthFact"("asset", "field", "createdAt");
CREATE INDEX "WealthFact_field_createdAt_idx" ON "WealthFact"("field", "createdAt");
CREATE TABLE "WealthReport" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "body" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WealthReport_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "WealthReport_kind_period_key" ON "WealthReport"("kind", "period");
-- The old radar and robo-investor are gone (Jarne, 2 Jan): what still waited for them is closed, their history stays.
UPDATE "Task" SET "status" = 'done', "finishedAt" = CURRENT_TIMESTAMP, "error" = NULL
  WHERE "status" IN ('pending', 'running', 'failed', 'escalated') AND ("agentId" IN ('invest', 'robo') OR ("agentId" = 'learner' AND "type" = 'advice_review'));
