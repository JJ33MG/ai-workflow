-- Jarne's feedback on the idea lab (22 Dec): per idea or general, typed or dictated. Additive only.
CREATE TABLE "IdeaFeedback" (
    "id" TEXT NOT NULL,
    "ideaId" TEXT,
    "text" TEXT NOT NULL,
    "vote" TEXT,
    "source" TEXT NOT NULL DEFAULT 'dashboard',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "IdeaFeedback_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "IdeaFeedback_ideaId_createdAt_idx" ON "IdeaFeedback"("ideaId", "createdAt");
CREATE INDEX "IdeaFeedback_createdAt_idx" ON "IdeaFeedback"("createdAt");
