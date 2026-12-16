import type { DatabaseSync } from "node:sqlite";
import { generateId } from "../utils/crypto";

export interface AuditInput {
  actorUserId: string | null;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  status: "success" | "denied" | "error";
  details?: Record<string, unknown>;
}

export class AuditRepository {
  constructor(private readonly db: DatabaseSync) {}

  log(input: AuditInput): void {
    this.db
      .prepare(
        `INSERT INTO audit_logs (id, actor_user_id, actor_role, action, target_type, target_id, status, details_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        generateId("aud"),
        input.actorUserId,
        input.actorRole,
        input.action,
        input.targetType,
        input.targetId,
        input.status,
        JSON.stringify(input.details ?? {}),
        new Date().toISOString()
      );
  }

  listRecent(limit = 50) {
    return this.db
      .prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?")
      .all(limit);
  }
}
