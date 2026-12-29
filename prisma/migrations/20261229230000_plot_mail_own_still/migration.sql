-- PlotFlight cold mail (29 Dec): a preview still of the recipient's own listing, per mail. Additive only.
CREATE TABLE "PlotMailStill" (
    "mailId" TEXT NOT NULL,
    "jpeg" BYTEA NOT NULL,
    "height" INTEGER NOT NULL,
    "place" TEXT NOT NULL,
    "listedAcres" DOUBLE PRECISION NOT NULL,
    "officialAcres" DOUBLE PRECISION NOT NULL,
    "parcelIds" JSONB NOT NULL,
    "proof" TEXT NOT NULL,
    "placed" TEXT NOT NULL DEFAULT 'public_map',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlotMailStill_pkey" PRIMARY KEY ("mailId")
);

ALTER TABLE "PlotMailStill" ADD CONSTRAINT "PlotMailStill_mailId_fkey" FOREIGN KEY ("mailId") REFERENCES "PlotMail"("id") ON DELETE CASCADE ON UPDATE CASCADE;
