import type { DatabaseSync } from "node:sqlite";
import type { RoleId, StaffInvitationRecord } from "../models/types";
import { generateId } from "../utils/crypto";

export class InvitationRepository {
  constructor(private readonly db: DatabaseSync) {}

  create(input: {
    email: string;
    roleId: RoleId;
    displayLabel: string;
    tokenHash: string;
    invitedBy: string;
    expiresAt: string;
  }): StaffInvitationRecord {
    const id = generateId("inv");
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO staff_invitations (id, email, role_id, display_label, token_hash, invited_by, status, expires_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`
      )
      .run(
        id,
        input.email.trim().toLowerCase(),
        input.roleId,
        input.displayLabel.trim(),
        input.tokenHash,
        input.invitedBy,
        input.expiresAt,
        now
      );
    return this.findById(id)!;
  }

  findById(id: string): StaffInvitationRecord | null {
    const row = this.db.prepare("SELECT * FROM staff_invitations WHERE id = ?").get(id) as
      | Record<string, unknown>
      | undefined;
    return row ? mapInvitation(row) : null;
  }

  findByTokenHash(tokenHash: string): StaffInvitationRecord | null {
    const row = this.db
      .prepare("SELECT * FROM staff_invitations WHERE token_hash = ?")
      .get(tokenHash) as Record<string, unknown> | undefined;
    return row ? mapInvitation(row) : null;
  }

  markAccepted(id: string): void {
    this.db
      .prepare("UPDATE staff_invitations SET status = 'accepted', accepted_at = ? WHERE id = ?")
      .run(new Date().toISOString(), id);
  }

  revoke(id: string): boolean {
    const res = this.db
      .prepare(
        "UPDATE staff_invitations SET status = 'revoked', revoked_at = ? WHERE id = ? AND status = 'pending'"
      )
      .run(new Date().toISOString(), id);
    return Number(res.changes ?? 0) > 0;
  }
}

function mapInvitation(row: Record<string, unknown>): StaffInvitationRecord {
  return {
    id: String(row.id),
    email: String(row.email),
    roleId: String(row.role_id) as RoleId,
    displayLabel: String(row.display_label),
    tokenHash: String(row.token_hash),
    invitedBy: String(row.invited_by),
    status: String(row.status) as StaffInvitationRecord["status"],
    expiresAt: String(row.expires_at),
    acceptedAt: row.accepted_at ? String(row.accepted_at) : null,
    revokedAt: row.revoked_at ? String(row.revoked_at) : null,
    createdAt: String(row.created_at),
  };
}
