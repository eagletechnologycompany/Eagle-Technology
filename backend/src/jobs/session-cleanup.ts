import type { DatabaseSync } from "node:sqlite";
import { UserRepository } from "../repositories/user.repository";

export function runSessionCleanup(db: DatabaseSync): number {
  const users = new UserRepository(db);
  return users.cleanupExpiredSessions();
}
