-- Datawinkel (Jarne, 15 Dec): weekly Apify Store snapshots, candidate Actors and the agent's lessons. Additive only.
CREATE TABLE "StoreSnapshot" (
    "id" TEXT NOT NULL,
    "week" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "categories" JSONB NOT NULL DEFAULT '[]',
    "cluster" TEXT NOT NULL,
    "pricingModel" TEXT NOT NULL,
    "priceUsd" DOUBLE PRECISION,
    "priceUnit" TEXT,
    "users7d" INTEGER NOT NULL,
    "users30d" INTEGER NOT NULL,
    "users90d" INTEGER NOT NULL,
    "totalUsers" INTEGER NOT NULL,
    "totalRuns" DOUBLE PRECISION NOT NULL,
    "rating" DOUBLE PRECISION,
    "reviews" INTEGER NOT NULL,
    "takenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StoreSnapshot_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "StoreSnapshot_week_actorId_key" ON "StoreSnapshot"("week", "actorId");
CREATE INDEX "StoreSnapshot_week_cluster_idx" ON "StoreSnapshot"("week", "cluster");
CREATE INDEX "StoreSnapshot_takenAt_idx" ON "StoreSnapshot"("takenAt");

CREATE TABLE "DataCandidate" (
    "id" TEXT NOT NULL,
    "week" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "concept" JSONB NOT NULL,
    "cluster" TEXT NOT NULL,
    "scores" JSONB NOT NULL DEFAULT '{}',
    "total" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gates" JSONB NOT NULL DEFAULT '[]',
    "critic" TEXT,
    "whyNot" TEXT,
    "verdict" TEXT NOT NULL DEFAULT 'rejected',
    "ideaId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DataCandidate_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "DataCandidate_week_idx" ON "DataCandidate"("week");
CREATE INDEX "DataCandidate_runId_idx" ON "DataCandidate"("runId");

CREATE TABLE "DataLesson" (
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
    CONSTRAINT "DataLesson_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "DataLesson_key_key" ON "DataLesson"("key");
