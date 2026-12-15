-- Idea lab (Jarne, 15 Dec): evidence bank, daily candidates with their debate, and the lessons the idea agent learns.
ALTER TABLE "Idea" ADD COLUMN "businessId" TEXT;

CREATE TABLE "IdeaEvidence" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "what" TEXT NOT NULL,
    "payer" TEXT NOT NULL,
    "amount" TEXT NOT NULL,
    "amountUsd" DOUBLE PRECISION,
    "dated" TEXT,
    "sector" TEXT,
    "source" TEXT NOT NULL,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "IdeaEvidence_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "IdeaEvidence_url_key" ON "IdeaEvidence"("url");
CREATE INDEX "IdeaEvidence_createdAt_idx" ON "IdeaEvidence"("createdAt");

CREATE TABLE "IdeaCandidate" (
    "id" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "origin" TEXT NOT NULL DEFAULT 'daily',
    "title" TEXT NOT NULL,
    "concept" JSONB NOT NULL,
    "scores" JSONB NOT NULL DEFAULT '{}',
    "total" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gates" JSONB NOT NULL DEFAULT '[]',
    "critic" TEXT,
    "taste" TEXT,
    "rebuttal" TEXT,
    "debate" TEXT,
    "verdict" TEXT NOT NULL DEFAULT 'rejected',
    "ideaId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "IdeaCandidate_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "IdeaCandidate_day_idx" ON "IdeaCandidate"("day");
CREATE INDEX "IdeaCandidate_createdAt_idx" ON "IdeaCandidate"("createdAt");

CREATE TABLE "IdeaLesson" (
    "id" TEXT NOT NULL,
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
    CONSTRAINT "IdeaLesson_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "IdeaLesson_key_key" ON "IdeaLesson"("key");
CREATE INDEX "IdeaLesson_status_idx" ON "IdeaLesson"("status");
