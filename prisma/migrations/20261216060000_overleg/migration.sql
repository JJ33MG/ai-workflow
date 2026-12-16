-- Overleg (16 Dec): agents share and discuss like a company. Additive only.
CREATE TABLE "CouncilThread" (
    "id" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "participants" TEXT[],
    "pendingFor" TEXT[],
    "audience" TEXT[],
    "businessIds" TEXT[],
    "status" TEXT NOT NULL DEFAULT 'open',
    "importance" INTEGER NOT NULL DEFAULT 1,
    "links" JSONB NOT NULL DEFAULT '[]',
    "dedupeKey" TEXT,
    "debatedIn" TEXT,
    "decision" JSONB,
    "approvalId" TEXT,
    "stage" TEXT,
    "finisher" TEXT,
    "payload" JSONB,
    "rounds" INTEGER NOT NULL DEFAULT 0,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastDebatedAt" TIMESTAMP(3),
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CouncilThread_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CouncilMessage" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "cites" JSONB NOT NULL DEFAULT '[]',
    "round" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CouncilMessage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CouncilThread_dedupeKey_key" ON "CouncilThread"("dedupeKey");
CREATE INDEX "CouncilThread_status_importance_idx" ON "CouncilThread"("status", "importance");
CREATE INDEX "CouncilThread_kind_createdAt_idx" ON "CouncilThread"("kind", "createdAt");
CREATE INDEX "CouncilMessage_threadId_createdAt_idx" ON "CouncilMessage"("threadId", "createdAt");

ALTER TABLE "CouncilMessage" ADD CONSTRAINT "CouncilMessage_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "CouncilThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;
