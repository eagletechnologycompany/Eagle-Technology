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

  app.use(helmet());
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
