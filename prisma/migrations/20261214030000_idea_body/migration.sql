-- Pitches (Jarne, 14 Dec): an idea can carry a long, written pitch text that Telegram shows instead of the short card.
ALTER TABLE "Idea" ADD COLUMN "body" TEXT;
