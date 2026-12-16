import type { Request, Response } from "express";
import type { DatabaseSync } from "node:sqlite";
import { sendError, sendSuccess } from "../utils/response";

export class HealthController {
  constructor(private readonly db: DatabaseSync) {}

  health = (_req: Request, res: Response) => {
    return sendSuccess(res, { status: "ok", service: "eagle-technology-backend" });
  };

  ready = (_req: Request, res: Response) => {
    try {
      this.db.prepare("SELECT 1 as ok").get();
      return sendSuccess(res, { status: "ready", database: "connected" });
    } catch {
      return sendError(res, 503, "DB_UNAVAILABLE", "Database readiness check failed.");
    }
  };
}
