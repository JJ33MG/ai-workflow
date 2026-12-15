-- Every agent learns (Jarne, 15 Dec): the shared learning loop's evidence, experiments, lessons, KPIs and versioned docs. Additive only.
CREATE TABLE "LearnEvidence" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "claim" TEXT NOT NULL,
    "numbers" TEXT,
    "dated" TEXT,
    "topic" TEXT,
    "source" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LearnEvidence_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "LearnEvidence_agentId_url_key" ON "LearnEvidence"("agentId", "url");
CREATE INDEX "LearnEvidence_agentId_createdAt_idx" ON "LearnEvidence"("agentId", "createdAt");

CREATE TABLE "LearnExperiment" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "hypothesis" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "better" TEXT NOT NULL DEFAULT 'up',
    "minLiftPct" DOUBLE PRECISION NOT NULL DEFAULT 10,
    "durationDays" INTEGER NOT NULL DEFAULT 14,
    "paid" BOOLEAN NOT NULL DEFAULT false,
    "dailyBudgetCents" INTEGER,
    "budgetCents" INTEGER,
    "costCents" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "baseline" DOUBLE PRECISION,
    "result" DOUBLE PRECISION,
    "liftPct" DOUBLE PRECISION,
    "status" TEXT NOT NULL DEFAULT 'proposed',
    "verdict" TEXT,
    "lessonKey" TEXT,
    "lessonRule" TEXT,
    "evidenceUrls" JSONB NOT NULL DEFAULT '[]',
    "critic" TEXT,
    "approvalId" TEXT,
    "decidedBy" TEXT,
    "proposedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approvedAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "measureAfter" TIMESTAMP(3),
    "measuredAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "LearnExperiment_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "LearnExperiment_agentId_status_idx" ON "LearnExperiment"("agentId", "status");

CREATE TABLE "LearnLesson" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "rule" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "polarity" TEXT NOT NULL DEFAULT 'avoid',
    "pattern" TEXT,
    "status" TEXT NOT NULL DEFAULT 'candidate',
    "origin" TEXT NOT NULL,
    "support" INTEGER NOT NULL DEFAULT 0,
    "against" INTEGER NOT NULL DEFAULT 0,
    "why" TEXT,
    "keptAt" TIMESTAMP(3),
    "droppedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "LearnLesson_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "LearnLesson_agentId_key_key" ON "LearnLesson"("agentId", "key");

CREATE TABLE "LearnMetric" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "kpi" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "source" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LearnMetric_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "LearnMetric_agentId_kpi_day_key" ON "LearnMetric"("agentId", "kpi", "day");
CREATE INDEX "LearnMetric_agentId_day_idx" ON "LearnMetric"("agentId", "day");

CREATE TABLE "LearnDoc" (
    "id" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "body" JSONB NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LearnDoc_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "LearnDoc_agentId_kind_version_key" ON "LearnDoc"("agentId", "kind", "version");
