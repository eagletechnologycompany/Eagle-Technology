import { createApp } from "./app";
import { loadConfig } from "./config/env";
import { runSessionCleanup } from "./jobs/session-cleanup";
import { openDatabase } from "./repositories/db";

const config = loadConfig();
const db = openDatabase(config.dbPath);
const app = createApp(db, config);

const server = app.listen(config.port, () => {
  console.log(`Eagle Technology Express API listening on port ${config.port} (${config.nodeEnv})`);
});

const cleanupTimer = setInterval(() => {
  runSessionCleanup(db);
}, 60 * 60 * 1000);
cleanupTimer.unref();

process.on("SIGTERM", () => {
  clearInterval(cleanupTimer);
  server.close(() => {
    db.close();
    process.exit(0);
  });
});
