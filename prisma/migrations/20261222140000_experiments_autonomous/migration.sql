-- Experiment without asking (Jarne, 22 Dec): lever, variants and how each test runs; the A/B arm of a mail. Additive only.
ALTER TABLE "LearnExperiment" ADD COLUMN "lever" TEXT,
ADD COLUMN "variants" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN "autonomous" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "execution" TEXT,
ADD COLUMN "conditions" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN "appliedAt" TIMESTAMP(3),
ADD COLUMN "appliedNote" TEXT;
ALTER TABLE "CrashEmail" ADD COLUMN "experimentArm" TEXT;
