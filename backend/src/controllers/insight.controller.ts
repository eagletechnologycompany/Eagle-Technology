import type { Request, Response } from "express";
import type { InsightRepository } from "../repositories/insight.repository";
import { sendError, sendSuccess } from "../utils/response";

export class InsightController {
  constructor(private readonly insights: InsightRepository) {}

  listPublic = (_req: Request, res: Response) => {
    const items = this.insights.listPublished();
    return sendSuccess(res, { insights: items }, 200, { total: items.length });
  };

  getPublicBySlug = (req: Request, res: Response) => {
    const item = this.insights.findPublishedBySlug(String(req.params.slug));
    if (!item) return sendError(res, 404, "NOT_FOUND", "Insight not found.");
    return sendSuccess(res, { insight: item });
  };
}
