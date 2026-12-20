import type { DatabaseSync } from "node:sqlite";
import type { RoleId, UserRecord } from "../models/types";
import type { Permission } from "../permissions/rbac";
import { generateId } from "../utils/crypto";

interface RawUserRow {
  id: string;
  username: string;
  role_id: RoleId;
  display_label: string;
  password_hash: string;
  is_active: number;
  email_verified_at: string | null;
  created_at: string;
  updated_at: string;
}

function mapUser(row: RawUserRow): UserRecord {
  return {
    id: row.id,
    username: row.username,
    roleId: row.role_id,
    displayLabel: row.display_label,
    passwordHash: row.password_hash,
    isActive: row.is_active === 1,
    emailVerifiedAt: row.email_verified_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class UserRepository {
  constructor(private readonly db: DatabaseSync) {}

  findByUsername(username: string): UserRecord | null {
    const row = this.db
      .prepare("SELECT * FROM users WHERE lower(username) = ?")
      .get(username.trim().toLowerCase()) as RawUserRow | undefined;
    return row ? mapUser(row) : null;
  }

  findById(id: string): UserRecord | null {
    const row = this.db.prepare("SELECT * FROM users WHERE id = ?").get(id) as
      | RawUserRow
      | undefined;
    return row ? mapUser(row) : null;
  }

  listAll(): Omit<UserRecord, "passwordHash">[] {
    const rows = this.db
      .prepare("SELECT * FROM users ORDER BY created_at DESC")
      .all() as unknown as RawUserRow[];
    return rows.map((r) => {
      const mapped = mapUser(r);
      const { passwordHash: _, ...safe } = mapped;
      void _;
      return safe;
    });
  }

  create(input: {
    username: string;
    roleId: RoleId;
    displayLabel: string;
    passwordHash: string;
  }): UserRecord {
    const id = generateId("usr");
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO users (id, username, role_id, display_label, password_hash, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
      )
      .run(
        id,
        input.username.trim().toLowerCase(),
        input.roleId,
        input.displayLabel.trim() || input.username.trim(),
        input.passwordHash,
        now,
        now
      );
    return this.findById(id)!;
  }

  updateRole(userId: string, roleId: RoleId): void {
    this.db
      .prepare("UPDATE users SET role_id = ?, updated_at = ? WHERE id = ?")
      .run(roleId, new Date().toISOString(), userId);
  }

  setActive(userId: string, active: boolean): void {
    const now = new Date().toISOString();
    this.db
      .prepare("UPDATE users SET is_active = ?, updated_at = ? WHERE id = ?")
      .run(active ? 1 : 0, now, userId);
    if (!active) {
      this.db
        .prepare("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL")
        .run(now, userId);
    }
  }

  updatePassword(userId: string, passwordHash: string): void {
    this.db
      .prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?")
      .run(passwordHash, new Date().toISOString(), userId);
  }

  markEmailVerified(userId: string): void {
    const now = new Date().toISOString();
    this.db
      .prepare("UPDATE users SET email_verified_at = ?, updated_at = ? WHERE id = ?")
      .run(now, now, userId);
  }

  getPermissionsForRole(roleId: RoleId): Permission[] {
    const rows = this.db
      .prepare("SELECT permission_id FROM role_permissions WHERE role_id = ?")
      .all(roleId) as Array<{ permission_id: Permission }>;
    return rows.map((r) => r.permission_id);
  }

  createSession(input: {
    userId: string;
    tokenHash: string;
    userAgent: string;
    expiresAt: string;
  }): string {
    const id = generateId("ses");
    this.db
      .prepare(
        `INSERT INTO sessions (id, user_id, token_hash, user_agent, expires_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.userId,
        input.tokenHash,
        input.userAgent.slice(0, 250),
        input.expiresAt,
        new Date().toISOString()
      );
    return id;
  }

  findActiveSession(tokenHash: string) {
    const now = new Date().toISOString();
    return this.db
      .prepare(
        `SELECT s.id as session_id, s.expires_at, u.*
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ? AND u.is_active = 1`
      )
      .get(tokenHash, now) as (RawUserRow & { session_id: string; expires_at: string }) | undefined;
  }

  revokeSession(sessionId: string): void {
    this.db
      .prepare("UPDATE sessions SET revoked_at = ? WHERE id = ?")
      .run(new Date().toISOString(), sessionId);
  }

  cleanupExpiredSessions(): number {
    const res = this.db
      .prepare("DELETE FROM sessions WHERE expires_at < ? OR revoked_at IS NOT NULL")
      .run(new Date().toISOString());
    return Number(res.changes ?? 0);
  }

  createAuthToken(input: {
    userId: string;
    tokenType: "password_reset" | "email_verification";
    tokenHash: string;
    expiresAt: string;
  }): void {
    const id = generateId("tok");
    this.db
      .prepare(
        `INSERT INTO auth_tokens (id, user_id, token_type, token_hash, expires_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.userId,
        input.tokenType,
        input.tokenHash,
        input.expiresAt,
        new Date().toISOString()
      );
  }

  consumeAuthToken(
    tokenType: "password_reset" | "email_verification",
    tokenHash: string
  ): { userId: string } | null {
    const now = new Date().toISOString();
    const row = this.db
      .prepare(
        `SELECT id, user_id FROM auth_tokens
         WHERE token_type = ? AND token_hash = ? AND used_at IS NULL AND expires_at > ?`
      )
      .get(tokenType, tokenHash, now) as { id: string; user_id: string } | undefined;
    if (!row) return null;
    this.db.prepare("UPDATE auth_tokens SET used_at = ? WHERE id = ?").run(now, row.id);
    return { userId: row.user_id };
  }
}
