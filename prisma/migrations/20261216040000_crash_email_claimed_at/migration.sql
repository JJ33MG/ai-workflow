-- Review (16 Dec): when an e-mail was claimed for sending, so one stuck in "sending" can be flagged. Additive only.
ALTER TABLE "CrashEmail" ADD COLUMN "claimedAt" TIMESTAMP(3);
