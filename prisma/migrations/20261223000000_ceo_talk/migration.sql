-- Praat met de CEO (Jarne, 22 Dec): conversations, their plan items and rule proposals. Additive only.
-- CreateTable
CREATE TABLE "CeoThread" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "summarizedCount" INTEGER NOT NULL DEFAULT 0,
    "lastMessageAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CeoThread_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CeoMessage" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "sources" JSONB NOT NULL DEFAULT '[]',
    "model" TEXT,
    "costCents" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CeoMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CeoTask" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "what" TEXT NOT NULL,
    "due" TEXT,
    "metric" TEXT,
    "task" TEXT,
    "status" TEXT NOT NULL DEFAULT 'voorstel',
    "ref" TEXT,
    "note" TEXT,
    "reportedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CeoTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CeoRule" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "rule" TEXT NOT NULL,
    "quote" TEXT NOT NULL,
    "section" TEXT,
    "status" TEXT NOT NULL DEFAULT 'voorstel',
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CeoRule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CeoThread_lastMessageAt_idx" ON "CeoThread"("lastMessageAt");

-- CreateIndex
CREATE INDEX "CeoMessage_threadId_createdAt_idx" ON "CeoMessage"("threadId", "createdAt");

-- CreateIndex
CREATE INDEX "CeoTask_status_idx" ON "CeoTask"("status");

-- CreateIndex
CREATE INDEX "CeoTask_threadId_idx" ON "CeoTask"("threadId");

-- CreateIndex
CREATE INDEX "CeoRule_status_idx" ON "CeoRule"("status");

-- AddForeignKey
ALTER TABLE "CeoMessage" ADD CONSTRAINT "CeoMessage_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "CeoThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CeoTask" ADD CONSTRAINT "CeoTask_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "CeoThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

