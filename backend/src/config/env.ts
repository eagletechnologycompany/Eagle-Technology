import path from "node:path";

export type AppEnv = "development" | "test" | "staging" | "production";

export interface BackendConfig {
  nodeEnv: AppEnv;
  port: number;
  dbPath: string;
  sessionSecret: string;
  corsOrigins: string[];
  sessionTtlMs: number;
}

export function loadConfig(): BackendConfig {
  const rawEnv: string = process.env.NODE_ENV ?? "development";
  const nodeEnv: AppEnv =
    rawEnv === "production" || rawEnv === "staging" || rawEnv === "test"
      ? rawEnv
      : "development";

  const port = Number(process.env.BACKEND_PORT ?? process.env.PORT ?? 4000);
  const defaultDbPath = path.resolve(process.cwd(), "..", "data", "eagle-ops.db");
  const dbPath = process.env.EAGLE_DB_PATH || defaultDbPath;

  const sessionSecret =
    process.env.EAGLE_SESSION_SECRET ||
    (nodeEnv === "production" ? "" : "eagle-dev-session-secret-change-in-prod");

  if (nodeEnv === "production" && !sessionSecret) {
    throw new Error("EAGLE_SESSION_SECRET is required in production.");
  }

  const corsOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    nodeEnv,
    port: Number.isFinite(port) ? port : 4000,
    dbPath,
    sessionSecret,
    corsOrigins,
    sessionTtlMs: 12 * 60 * 60 * 1000,
  };
}
