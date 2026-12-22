-- Product failure leads (22 Dec): where a lead came from, so the dashboard shows OpenStreetMap vs sites fed by hand
-- ("openstreetmap" | "website-list"; empty for leads stored before). Additive only.
ALTER TABLE "CrashLead" ADD COLUMN "foundVia" TEXT;
