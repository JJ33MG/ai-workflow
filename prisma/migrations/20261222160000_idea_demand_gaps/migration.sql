-- Ideas from search demand (Jarne, 22 Dec): demand gaps in the evidence bank and on each pitch. Additive only.
ALTER TABLE "IdeaEvidence" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'money';
ALTER TABLE "IdeaEvidence" ADD COLUMN "demand" TEXT;
ALTER TABLE "IdeaEvidence" ADD COLUMN "answers" TEXT;
ALTER TABLE "IdeaEvidence" ADD COLUMN "demandScore" INTEGER;
CREATE INDEX "IdeaEvidence_kind_createdAt_idx" ON "IdeaEvidence"("kind", "createdAt");
ALTER TABLE "Idea" ADD COLUMN "demand" JSONB;
