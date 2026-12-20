import { NextResponse } from "next/server";
import { getDb } from "@/server/db/client";
import { requireFounderApiAuth } from "@/server/auth/session";
import { generateId, hashPassword } from "@/server/auth/crypto";
import { logAudit } from "@/server/auth/audit";
import { INTERNAL_ROLE_IDS, type RoleId } from "@/lib/dashboard-constants";

export async function GET() {
  const auth = await requireFounderApiAuth("admin.manage");
  if (!auth.ok) return auth.response;

  const db = getDb();
  const users = db
    .prepare(
      `SELECT u.id, u.username, u.role_id, u.display_label, u.is_active, u.email_verified_at, u.created_at, u.updated_at,
              r.title as role_title, r.short_title
       FROM users u
       JOIN roles r ON r.id = u.role_id
       ORDER BY u.created_at DESC`
    )
    .all();

  return NextResponse.json({ ok: true, users });
}

export async function POST(request: Request) {
  const auth = await requireFounderApiAuth("admin.manage");
  if (!auth.ok) return auth.response;

  let body: { username?: unknown; roleId?: unknown; displayLabel?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON." }, { status: 400 });
  }

  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const roleId = typeof body.roleId === "string" ? (body.roleId as RoleId) : ("" as RoleId);
  const displayLabel = typeof body.displayLabel === "string" ? body.displayLabel.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!username || username.length < 3 || !INTERNAL_ROLE_IDS.includes(roleId) || password.length < 8) {
    return NextResponse.json(
      { ok: false, error: "Valid username, internal roleId, and password (8+ chars) are required." },
      { status: 400 }
    );
  }

  const db = getDb();
  const existing = db.prepare("SELECT id FROM users WHERE lower(username) = ?").get(username);
  if (existing) {
    return NextResponse.json({ ok: false, error: "Username or email already exists." }, { status: 409 });
  }

  const userId = generateId("usr");
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO users (id, username, role_id, display_label, password_hash, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
  ).run(userId, username, roleId, displayLabel || username, hashPassword(password), now, now);

  logAudit(db, {
    actorUserId: auth.founder.userId,
    actorRole: auth.founder.roleId,
    action: "admin.user_created",
    targetType: "user",
    targetId: userId,
    status: "success",
    details: { roleId },
  });

  return NextResponse.json({ ok: true, userId }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireFounderApiAuth("admin.manage");
  if (!auth.ok) return auth.response;

  let body: { userId?: unknown; roleId?: unknown; isActive?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON." }, { status: 400 });
  }

  const targetUserId = typeof body.userId === "string" ? body.userId : "";
  if (!targetUserId) {
    return NextResponse.json({ ok: false, error: "userId is required." }, { status: 400 });
  }

  // Never allow users to change their own role or deactivate themselves
  if (targetUserId === auth.founder.userId) {
    return NextResponse.json(
      { ok: false, error: "You cannot modify your own role or suspend your own account." },
      { status: 403 }
    );
  }

  const db = getDb();
  const existing = db.prepare("SELECT id, role_id, is_active FROM users WHERE id = ?").get(targetUserId) as
    | { id: string; role_id: string; is_active: number }
    | undefined;
  if (!existing) {
    return NextResponse.json({ ok: false, error: "User not found." }, { status: 404 });
  }

  const now = new Date().toISOString();

  if (typeof body.roleId === "string") {
    const validRoles = [...INTERNAL_ROLE_IDS, "client"];
    if (!validRoles.includes(body.roleId)) {
      return NextResponse.json({ ok: false, error: "Invalid roleId." }, { status: 400 });
    }
    db.prepare("UPDATE users SET role_id = ?, updated_at = ? WHERE id = ?").run(
      body.roleId,
      now,
      targetUserId
    );
    logAudit(db, {
      actorUserId: auth.founder.userId,
      actorRole: auth.founder.roleId,
      action: "admin.user_role_changed",
      targetType: "user",
      targetId: targetUserId,
      status: "success",
      details: { previousRole: existing.role_id, newRole: body.roleId },
    });
  }

  if (typeof body.isActive === "boolean") {
    const activeInt = body.isActive ? 1 : 0;
    db.prepare("UPDATE users SET is_active = ?, updated_at = ? WHERE id = ?").run(
      activeInt,
      now,
      targetUserId
    );
    if (!body.isActive) {
      db.prepare("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL").run(
        now,
        targetUserId
      );
    }
    logAudit(db, {
      actorUserId: auth.founder.userId,
      actorRole: auth.founder.roleId,
      action: body.isActive ? "admin.user_reactivated" : "admin.user_suspended",
      targetType: "user",
      targetId: targetUserId,
      status: "success",
    });
  }

  return NextResponse.json({ ok: true });
}
