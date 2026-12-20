import type { DatabaseSync } from "node:sqlite";
import { AuditRepository } from "../repositories/audit.repository";
import { UserRepository } from "../repositories/user.repository";
import {
  generateToken,
  hashPassword,
  hashToken,
  signSessionToken,
  verifyPassword,
} from "../utils/crypto";

export class AuthService {
  private readonly users: UserRepository;
  private readonly audit: AuditRepository;

  constructor(
    db: DatabaseSync,
    private readonly sessionSecret: string,
    private readonly sessionTtlMs: number
  ) {
    this.users = new UserRepository(db);
    this.audit = new AuditRepository(db);
  }

  signupCustomer(input: {
    fullName: string;
    organization?: string;
    email: string;
    password: string;
    userAgent?: string;
  }) {
    const email = input.email.trim().toLowerCase();
    if (this.users.findByUsername(email)) {
      return { ok: false as const, status: 409, code: "DUPLICATE_EMAIL", message: "An account with this email already exists." };
    }

    const displayLabel = input.organization?.trim()
      ? `${input.fullName.trim()} (${input.organization.trim()})`
      : input.fullName.trim();

    // Public signup ALWAYS assigns "client" role — never an internal role
    const user = this.users.create({
      username: email,
      roleId: "client",
      displayLabel,
      passwordHash: hashPassword(input.password),
    });

    const rawToken = generateToken();
    const expiresAt = new Date(Date.now() + this.sessionTtlMs).toISOString();
    this.users.createSession({
      userId: user.id,
      tokenHash: hashToken(rawToken),
      userAgent: input.userAgent ?? "",
      expiresAt,
    });

    this.audit.log({
      actorUserId: user.id,
      actorRole: "client",
      action: "auth.customer_signup",
      targetType: "user",
      targetId: user.id,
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
      token: signSessionToken(rawToken, this.sessionSecret),
      expiresAt,
    };
  }

  signin(input: { email: string; password: string; userAgent?: string }) {
    const user = this.users.findByUsername(input.email);
    if (!user || !user.isActive || !verifyPassword(input.password, user.passwordHash)) {
      this.audit.log({
        actorUserId: user?.id ?? null,
        actorRole: user?.roleId ?? "anonymous",
        action: "auth.signin",
        targetType: "session",
        targetId: input.email.trim().toLowerCase(),
        status: "denied",
      });
      return {
        ok: false as const,
        status: 401,
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password.",
      };
    }

    const rawToken = generateToken();
    const expiresAt = new Date(Date.now() + this.sessionTtlMs).toISOString();
    this.users.createSession({
      userId: user.id,
      tokenHash: hashToken(rawToken),
      userAgent: input.userAgent ?? "",
      expiresAt,
    });

    this.audit.log({
      actorUserId: user.id,
      actorRole: user.roleId,
      action: "auth.signin",
      targetType: "session",
      targetId: user.id,
      status: "success",
    });

    return {
      ok: true as const,
      user: {
        id: user.id,
        username: user.username,
        roleId: user.roleId,
        displayLabel: user.displayLabel,
        permissions: this.users.getPermissionsForRole(user.roleId),
      },
      token: signSessionToken(rawToken, this.sessionSecret),
      expiresAt,
    };
  }

  signout(sessionId: string, actorUserId: string, actorRole: string) {
    this.users.revokeSession(sessionId);
    this.audit.log({
      actorUserId,
      actorRole,
      action: "auth.signout",
      targetType: "session",
      targetId: sessionId,
      status: "success",
    });
  }

  refreshSession(input: {
    sessionId: string;
    userId: string;
    roleId: string;
    userAgent?: string;
  }) {
    const user = this.users.findById(input.userId);
    if (!user || !user.isActive) {
      return { ok: false as const, status: 401, code: "UNAUTHORIZED", message: "Session invalid." };
    }
    this.users.revokeSession(input.sessionId);
    const rawToken = generateToken();
    const expiresAt = new Date(Date.now() + this.sessionTtlMs).toISOString();
    this.users.createSession({
      userId: user.id,
      tokenHash: hashToken(rawToken),
      userAgent: input.userAgent ?? "",
      expiresAt,
    });
    return {
      ok: true as const,
      token: signSessionToken(rawToken, this.sessionSecret),
      expiresAt,
    };
  }

  requestPasswordReset(email: string) {
    const user = this.users.findByUsername(email);
    if (!user || !user.isActive) {
      return { ok: true as const, integrationPending: !process.env.SMTP_HOST };
    }
    const rawToken = generateToken();
    this.users.createAuthToken({
      userId: user.id,
      tokenType: "password_reset",
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    });
    this.audit.log({
      actorUserId: user.id,
      actorRole: user.roleId,
      action: "auth.password_reset_requested",
      targetType: "user",
      targetId: user.id,
      status: "success",
    });
    return {
      ok: true as const,
      integrationPending: !process.env.SMTP_HOST,
      devResetToken: process.env.NODE_ENV === "test" ? rawToken : undefined,
    };
  }

  resetPassword(input: { token: string; password: string }) {
    const consumed = this.users.consumeAuthToken("password_reset", hashToken(input.token));
    if (!consumed) {
      return {
        ok: false as const,
        status: 400,
        code: "INVALID_OR_EXPIRED_TOKEN",
        message: "Password reset link is invalid or has expired.",
      };
    }
    this.users.updatePassword(consumed.userId, hashPassword(input.password));
    const user = this.users.findById(consumed.userId);
    this.audit.log({
      actorUserId: consumed.userId,
      actorRole: user?.roleId ?? "client",
      action: "auth.password_reset",
      targetType: "user",
      targetId: consumed.userId,
      status: "success",
    });
    return { ok: true as const };
  }

  verifyEmail(token: string) {
    const consumed = this.users.consumeAuthToken("email_verification", hashToken(token));
    if (!consumed) {
      return {
        ok: false as const,
        status: 400,
        code: "INVALID_OR_EXPIRED_TOKEN",
        message: "Verification link is invalid or has expired.",
      };
    }
    this.users.markEmailVerified(consumed.userId);
    const user = this.users.findById(consumed.userId);
    this.audit.log({
      actorUserId: consumed.userId,
      actorRole: user?.roleId ?? "client",
      action: "auth.email_verified",
      targetType: "user",
      targetId: consumed.userId,
      status: "success",
    });
    return { ok: true as const };
  }

  changePassword(input: {
    userId: string;
    currentPassword: string;
    newPassword: string;
  }) {
    const user = this.users.findById(input.userId);
    if (!user || !verifyPassword(input.currentPassword, user.passwordHash)) {
      return {
        ok: false as const,
        status: 400,
        code: "INVALID_CURRENT_PASSWORD",
        message: "Current password is incorrect.",
      };
    }
    this.users.updatePassword(user.id, hashPassword(input.newPassword));
    this.audit.log({
      actorUserId: user.id,
      actorRole: user.roleId,
      action: "auth.password_changed",
      targetType: "user",
      targetId: user.id,
      status: "success",
    });
    return { ok: true as const };
  }
}
