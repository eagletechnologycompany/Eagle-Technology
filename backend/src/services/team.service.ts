import type { DatabaseSync } from "node:sqlite";
import type { RoleId } from "../models/types";
import { isInternalRole } from "../permissions/rbac";
import { AuditRepository } from "../repositories/audit.repository";
import { InvitationRepository } from "../repositories/invitation.repository";
import { UserRepository } from "../repositories/user.repository";
import { generateToken, hashPassword, hashToken } from "../utils/crypto";

export class TeamService {
  private readonly users: UserRepository;
  private readonly invitations: InvitationRepository;
  private readonly audit: AuditRepository;

  constructor(db: DatabaseSync) {
    this.users = new UserRepository(db);
    this.invitations = new InvitationRepository(db);
    this.audit = new AuditRepository(db);
  }

  listUsers() {
    return this.users.listAll();
  }

  createTeamMember(
    input: { username: string; roleId: RoleId; displayLabel: string; password: string },
    actorUserId: string,
    actorRole: string
  ) {
    if (!isInternalRole(input.roleId) || input.roleId === "client") {
      return { ok: false as const, status: 400, message: "Valid internal role is required." };
    }
    if (this.users.findByUsername(input.username)) {
      return { ok: false as const, status: 409, message: "Username already exists." };
    }
    const user = this.users.create({
      username: input.username,
      roleId: input.roleId,
      displayLabel: input.displayLabel,
      passwordHash: hashPassword(input.password),
    });
    this.audit.log({
      actorUserId,
      actorRole,
      action: "team.member_created",
      targetType: "user",
      targetId: user.id,
      status: "success",
      details: { roleId: input.roleId },
    });
    return { ok: true as const, user };
  }

  updateTeamMember(
    targetUserId: string,
    patch: { roleId?: RoleId; isActive?: boolean },
    actorUserId: string,
    actorRole: string
  ) {
    if (targetUserId === actorUserId) {
      return {
        ok: false as const,
        status: 403,
        message: "Users cannot modify their own role or suspend themselves.",
      };
    }
    const existing = this.users.findById(targetUserId);
    if (!existing) {
      return { ok: false as const, status: 404, message: "Team member not found." };
    }
    if (patch.roleId && isInternalRole(patch.roleId)) {
      this.users.updateRole(targetUserId, patch.roleId);
      this.audit.log({
        actorUserId,
        actorRole,
        action: "team.role_changed",
        targetType: "user",
        targetId: targetUserId,
        status: "success",
        details: { from: existing.roleId, to: patch.roleId },
      });
    }
    if (typeof patch.isActive === "boolean") {
      this.users.setActive(targetUserId, patch.isActive);
      this.audit.log({
        actorUserId,
        actorRole,
        action: patch.isActive ? "team.reactivated" : "team.suspended",
        targetType: "user",
        targetId: targetUserId,
        status: "success",
      });
    }
    return { ok: true as const, user: this.users.findById(targetUserId)! };
  }

  createInvitation(
    input: { email: string; roleId: RoleId; displayLabel?: string; expiresInHours?: number },
    actorUserId: string,
    actorRole: string
  ) {
    if (!isInternalRole(input.roleId) || input.roleId === "client") {
      return { ok: false as const, status: 400, message: "Valid internal role is required." };
    }
    const rawToken = generateToken();
    const expiresAt = new Date(
      Date.now() + (input.expiresInHours ?? 72) * 60 * 60 * 1000
    ).toISOString();
    const invitation = this.invitations.create({
      email: input.email,
      roleId: input.roleId,
      displayLabel: input.displayLabel || input.email,
      tokenHash: hashToken(rawToken),
      invitedBy: actorUserId,
      expiresAt,
    });
    this.audit.log({
      actorUserId,
      actorRole,
      action: "team.invitation_created",
      targetType: "invitation",
      targetId: invitation.id,
      status: "success",
      details: { roleId: input.roleId },
    });
    return { ok: true as const, invitation, inviteToken: rawToken };
  }

  acceptInvitation(input: { token: string; password: string; displayLabel?: string }) {
    const inv = this.invitations.findByTokenHash(hashToken(input.token));
    if (!inv) {
      return { ok: false as const, status: 404, message: "Invalid invitation token." };
    }
    if (inv.status !== "pending") {
      return { ok: false as const, status: 400, message: `Invitation has already been ${inv.status}.` };
    }
    if (new Date(inv.expiresAt).getTime() <= Date.now()) {
      return { ok: false as const, status: 400, message: "Invitation has expired." };
    }
    if (this.users.findByUsername(inv.email)) {
      return { ok: false as const, status: 409, message: "An account for this email already exists." };
    }

    const user = this.users.create({
      username: inv.email,
      roleId: inv.roleId,
      displayLabel: input.displayLabel || inv.displayLabel,
      passwordHash: hashPassword(input.password),
    });
    this.invitations.markAccepted(inv.id);
    this.audit.log({
      actorUserId: user.id,
      actorRole: user.roleId,
      action: "team.invitation_accepted",
      targetType: "invitation",
      targetId: inv.id,
      status: "success",
    });
    return {
      ok: true as const,
      user: {
        id: user.id,
        username: user.username,
        roleId: user.roleId,
        displayLabel: user.displayLabel,
      },
    };
  }

  revokeInvitation(id: string, actorUserId: string, actorRole: string): boolean {
    const ok = this.invitations.revoke(id);
    if (ok) {
      this.audit.log({
        actorUserId,
        actorRole,
        action: "team.invitation_revoked",
        targetType: "invitation",
        targetId: id,
        status: "success",
      });
    }
    return ok;
  }
}
