-- The time machine (16 Dec, observe only): simulated odds and the risk-based paper size next to each paper position. Additive only.
ALTER TABLE "CopyPosition" ADD COLUMN "timeMachine" JSONB;
ALTER TABLE "PaperTrade" ADD COLUMN "timeMachine" JSONB;
ALTER TABLE "SwingTrade" ADD COLUMN "timeMachine" JSONB;
