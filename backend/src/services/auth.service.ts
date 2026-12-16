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
}
