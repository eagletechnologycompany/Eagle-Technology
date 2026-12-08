import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import type { Permission, RoleId } from "@/lib/dashboard-constants";
import { getDb } from "@/server/db/client";
import {
  generateId,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  signSessionCookieValue,
  verifyPassword,
  verifySignedSessionCookie,
} from "./crypto";
import { logAudit } from "./audit";

export const SESSION_COOKIE_NAME = "eagle_ops_session";
const SESSION_DURATION_MS = 12 * 60 * 60 * 1000; // 12 hours

export interface AuthenticatedFounder {
  userId: string;
  username: string;
  roleId: RoleId;
  roleTitle: string;
  shortTitle: string;
  displayLabel: string;
  permissions: Permission[];
  sessionId: string;
  expiresAt: string;
}

export function getPermissionsForRole(roleId: string): Permission[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT permission_id FROM role_permissions WHERE role_id = ?")
    .all(roleId) as Array<{ permission_id: Permission }>;
  return rows.map((r) => r.permission_id);
}

export function authenticateFounderCredentials(
  username: string,
  password: string,
  userAgent?: string
): { ok: true; founder: AuthenticatedFounder; cookieValue: string } | { ok: false; reason: string } {
  const db = getDb();
  const normalizedUsername = username.trim().toLowerCase();

  const user = db
    .prepare(
      `SELECT u.id, u.username, u.role_id, u.display_label, u.password_hash, u.is_active,
              r.title as role_title, r.short_title
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE lower(u.username) = ?`
    )
    .get(normalizedUsername) as
    | {
        id: string;
        username: string;
        role_id: RoleId;
        display_label: string;
        password_hash: string;
        is_active: number;
        role_title: string;
        short_title: string;
      }
    | undefined;

  if (!user || !user.is_active) {
    logAudit(db, {
      actorUserId: user?.id ?? null,
      actorRole: user?.role_id ?? "anonymous",
      action: "auth.login",
      targetType: "session",
      targetId: normalizedUsername || "unknown",
      status: "denied",
      details: { reason: user ? "account_inactive" : "invalid_credentials" },
    });
    return { ok: false, reason: "Invalid role username or password." };
  }

  if (!verifyPassword(password, user.password_hash)) {
    logAudit(db, {
      actorUserId: user.id,
      actorRole: user.role_id,
      action: "auth.login",
      targetType: "session",
      targetId: user.id,
      status: "denied",
      details: { reason: "invalid_password" },
    });
    return { ok: false, reason: "Invalid role username or password." };
  }

  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const sessionId = generateId("ses");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS).toISOString();

  db.prepare(
    `INSERT INTO sessions (id, token_hash, user_id, expires_at, user_agent, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(sessionId, tokenHash, user.id, expiresAt, userAgent ?? "", now.toISOString());

  const permissions = getPermissionsForRole(user.role_id);

  logAudit(db, {
    actorUserId: user.id,
    actorRole: user.role_id,
    action: "auth.login",
    targetType: "session",
    targetId: sessionId,
    status: "success",
  });

  return {
    ok: true,
    cookieValue: signSessionCookieValue(rawToken),
    founder: {
      userId: user.id,
      username: user.username,
      roleId: user.role_id,
      roleTitle: user.role_title,
      shortTitle: user.short_title,
      displayLabel: user.display_label,
      permissions,
      sessionId,
      expiresAt,
    },
  };
}

export function registerClientAccount(params: {
  fullName: string;
  organization: string;
  email: string;
  password: string;
  useCase?: string;
  userAgent?: string;
}): { ok: true; founder: AuthenticatedFounder; cookieValue: string } | { ok: false; reason: string } {
  const db = getDb();
  const normalizedEmail = params.email.trim().toLowerCase();
  const trimmedName = params.fullName.trim();
  const trimmedOrg = params.organization.trim();

  if (!trimmedName || trimmedName.length < 2) {
    return { ok: false, reason: "Full name must be at least 2 characters long." };
  }

  if (!trimmedOrg || trimmedOrg.length < 2) {
    return { ok: false, reason: "Organization or company name must be at least 2 characters long." };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(normalizedEmail)) {
    return { ok: false, reason: "Please enter a valid work email address." };
  }

  if (!params.password || params.password.length < 8) {
    return { ok: false, reason: "Password must be at least 8 characters long." };
  }

  // Check if username/email already registered
  const existing = db
    .prepare("SELECT id FROM users WHERE lower(username) = ?")
    .get(normalizedEmail) as { id: string } | undefined;

  if (existing) {
    return {
      ok: false,
      reason: "An account with this email address already exists. Please sign in instead.",
    };
  }

  const newUserId = generateId("usr");
  const now = new Date();
  const nowIso = now.toISOString();
  const passwordHash = hashPassword(params.password);
  const displayLabel = `${trimmedName} (${trimmedOrg})`;

  // Insert user as client role
  db.prepare(
    `INSERT INTO users (id, username, role_id, display_label, password_hash, is_active, created_at, updated_at)
     VALUES (?, ?, 'client', ?, ?, 1, ?, ?)`
  ).run(newUserId, normalizedEmail, displayLabel, passwordHash, nowIso, nowIso);

  // Insert team_member_profile for profile integrity
  const responsibilities = [
    "Milestone Review & Verification",
    "Scope Inquiries & Requests",
    "Developer Sandbox Access",
    params.useCase || "Platform Evaluation",
  ];
  db.prepare(
    `INSERT OR IGNORE INTO team_member_profiles (user_id, role_id, placeholder_name, responsibilities_json, capacity_note, updated_at)
     VALUES (?, 'client', ?, ?, ?, ?)`
  ).run(
    newUserId,
    trimmedName,
    JSON.stringify(responsibilities),
    `Organization: ${trimmedOrg}`,
    nowIso
  );

  // Create session
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const sessionId = generateId("ses");
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS).toISOString();

  db.prepare(
    `INSERT INTO sessions (id, token_hash, user_id, expires_at, user_agent, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(sessionId, tokenHash, newUserId, expiresAt, params.userAgent ?? "", nowIso);

  const permissions = getPermissionsForRole("client");

  logAudit(db, {
    actorUserId: newUserId,
    actorRole: "client",
    action: "auth.signup",
    targetType: "user",
    targetId: newUserId,
    status: "success",
    details: { organization: trimmedOrg, useCase: params.useCase || "Commercial Client" },
  });

  return {
    ok: true,
    cookieValue: signSessionCookieValue(rawToken),
    founder: {
      userId: newUserId,
      username: normalizedEmail,
      roleId: "client",
      roleTitle: "Registered Customer",
      shortTitle: "Customer",
      displayLabel,
      permissions,
      sessionId,
      expiresAt,
    },
  };
}

export function resolveSessionFromCookieValue(
  cookieValue: string | undefined | null
): AuthenticatedFounder | null {
  if (!cookieValue) return null;
  const rawToken = verifySignedSessionCookie(cookieValue);
  if (!rawToken) return null;

  const db = getDb();
  const tokenHash = hashSessionToken(rawToken);
  const row = db
    .prepare(
      `SELECT s.id as session_id, s.expires_at, s.revoked_at,
              u.id as user_id, u.username, u.role_id, u.display_label, u.is_active,
              r.title as role_title, r.short_title
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       JOIN roles r ON r.id = u.role_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | {
        session_id: string;
        expires_at: string;
        revoked_at: string | null;
        user_id: string;
        username: string;
        role_id: RoleId;
        display_label: string;
        is_active: number;
        role_title: string;
        short_title: string;
      }
    | undefined;

  if (!row || row.revoked_at || !row.is_active) {
    return null;
  }

  if (new Date(row.expires_at).getTime() <= Date.now()) {
    return null;
  }

  return {
    userId: row.user_id,
    username: row.username,
    roleId: row.role_id,
    roleTitle: row.role_title,
    shortTitle: row.short_title,
    displayLabel: row.display_label,
    permissions: getPermissionsForRole(row.role_id),
    sessionId: row.session_id,
    expiresAt: row.expires_at,
  };
}

export async function getCurrentFounder(): Promise<AuthenticatedFounder | null> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(SESSION_COOKIE_NAME);
  return resolveSessionFromCookieValue(cookie?.value);
}

export async function requireFounderPage(
  requiredPermission?: Permission
): Promise<AuthenticatedFounder> {
  const founder = await getCurrentFounder();
  if (!founder) {
    redirect("/login?expired=1");
  }
  if (founder.roleId === "client") {
    redirect("/portal");
  }
  if (requiredPermission && !founder.permissions.includes(requiredPermission)) {
    redirect("/unauthorized");
  }
  return founder;
}

export async function requirePortalPage(
  requiredPermission?: Permission
): Promise<AuthenticatedFounder> {
  const user = await getCurrentFounder();
  if (!user) {
    redirect("/login?expired=1");
  }
  if (requiredPermission && !user.permissions.includes(requiredPermission)) {
    redirect("/unauthorized");
  }
  return user;
}

export function revokeSession(sessionId: string, actorUserId: string, actorRole: string): void {
  const db = getDb();
  db.prepare("UPDATE sessions SET revoked_at = ? WHERE id = ?").run(
    new Date().toISOString(),
    sessionId
  );
  logAudit(db, {
    actorUserId,
    actorRole,
    action: "auth.logout",
    targetType: "session",
    targetId: sessionId,
    status: "success",
  });
}

export function hasPermission(
  founder: AuthenticatedFounder,
  permission: Permission
): boolean {
  return founder.permissions.includes(permission);
}

export async function requireApiAuth(
  requiredPermission?: Permission
): Promise<
  | { ok: true; founder: AuthenticatedFounder }
  | { ok: false; response: NextResponse }
> {
  const founder = await getCurrentFounder();
  if (!founder) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Authentication required or session expired." },
        { status: 401 }
      ),
    };
  }

  if (requiredPermission && !founder.permissions.includes(requiredPermission)) {
    const db = getDb();
    logAudit(db, {
      actorUserId: founder.userId,
      actorRole: founder.roleId,
      action: "auth.permission_denied",
      targetType: "permission",
      targetId: requiredPermission,
      status: "denied",
    });
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: `Missing required permission: ${requiredPermission}` },
        { status: 403 }
      ),
    };
  }

  return { ok: true, founder };
}

export async function requireFounderApiAuth(
  requiredPermission?: Permission
): Promise<
  | { ok: true; founder: AuthenticatedFounder }
  | { ok: false; response: NextResponse }
> {
  const auth = await requireApiAuth(requiredPermission);
  if (!auth.ok) return auth;

  if (auth.founder.roleId === "client") {
    const db = getDb();
    logAudit(db, {
      actorUserId: auth.founder.userId,
      actorRole: auth.founder.roleId,
      action: "auth.permission_denied",
      targetType: "dashboard_api",
      targetId: requiredPermission ?? "founder_only",
      status: "denied",
    });
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Founder or internal staff access required." },
        { status: 403 }
      ),
    };
  }

  return auth;
}

export function getSessionCookieOptions(expiresAt?: string) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt ? new Date(expiresAt) : new Date(Date.now() + SESSION_DURATION_MS),
  };
}
