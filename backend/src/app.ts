import crypto from "node:crypto";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import type { DatabaseSync } from "node:sqlite";
import { loadConfig, type BackendConfig } from "./config/env";
import { buildRoutes } from "./routes";
import { sendError } from "./utils/response";

export function createApp(db: DatabaseSync, config: BackendConfig = loadConfig()) {
  const app = express();

  app.use((req: Request, res: Response, next: NextFunction) => {
    const incomingId = req.headers["x-request-id"];
    const requestId =
      typeof incomingId === "string" && incomingId.trim().length > 0
        ? incomingId.trim().slice(0, 64)
        : `req_${crypto.randomBytes(6).toString("hex")}`;
    res.setHeader("X-Request-Id", requestId);
    next();
  });

  app.use(helmet({ frameguard: false }));
  app.use(
    cors({
      origin: config.corsOrigins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));

  if (config.nodeEnv !== "test") {
    app.use(
      "/api/auth",
      rateLimit({
        windowMs: 60 * 1000,
        max: 30,
        standardHeaders: true,
        legacyHeaders: false,
      })
    );
  }

  app.use(buildRoutes(db, config));

  app.use((_req: Request, res: Response) => {
    return sendError(res, 404, "NOT_FOUND", "Endpoint not found.");
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    void err;
    void _next;
    return sendError(res, 500, "INTERNAL_ERROR", "An unexpected server error occurred.");
  });

  return app;
}
