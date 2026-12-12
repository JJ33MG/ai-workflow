-- Warnings on X recorded on an open paper position (never forces a sell)
ALTER TABLE "PaperTrade" ADD COLUMN "xWarnings" JSONB;
