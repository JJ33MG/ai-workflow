// Datawinkel (Apify Store), Jarne 15 Dec: the dashboard API for the Actors page, and the Actor zips Jarne uploads to
// Apify (unzip + `apify push`), and their Store logos. The zips hold only our own public-data code, so they are served without login.
import type { Express, NextFunction, Request, Response } from "express";
import path from "node:path";
import { apifyStoreOverview, zipPath } from "./lib/apifyStore.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;

export function apifyStoreRoutes(app: Express, requireAdmin: Mw, root = path.resolve(".")) {
  app.get("/api/apify-store", requireAdmin, async (_req, res) => {
    try {
      res.json(await apifyStoreOverview(root));
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get("/apify/:file", (req, res) => {
    const file = zipPath(root, String(req.params.file));
    if (!file) {
      res.status(404).send("Not found");
      return;
    }
    res.sendFile(file);
  });
}
