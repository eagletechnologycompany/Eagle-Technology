import { NextResponse } from "next/server";
import { getDb } from "@/server/db/client";
import { requireApiAuth } from "@/server/auth/session";
import { hashPassword, verifyPassword } from "@/server/auth/crypto";
import { logAudit } from "@/server/auth/audit";

export async function PATCH(request: Request) {
  const auth = await requireApiAuth("portal.view");
  if (!auth.ok) return auth.response;

  let body: { currentPassword?: unknown; newPassword?: unknown };
  try {
    body = (await request.json()) as { currentPassword?: unknown; newPassword?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload." }, { status: 400 });
  }

  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

  if (!currentPassword || newPassword.length < 8) {
    return NextResponse.json(
      { ok: false, error: "Current password and a new password (min 8 chars) are required." },
      { status: 400 }
    );
  }

  const db = getDb();
  const user = db
    .prepare("SELECT password_hash FROM users WHERE id = ?")
    .get(auth.founder.userId) as { password_hash: string } | undefined;

  if (!user || !verifyPassword(currentPassword, user.password_hash)) {
    logAudit(db, {
      actorUserId: auth.founder.userId,
      actorRole: auth.founder.roleId,
      action: "auth.password_change",
      targetType: "user",
      targetId: auth.founder.userId,
      status: "denied",
    });
    return NextResponse.json(
      { ok: false, error: "Current password is incorrect." },
      { status: 403 }
    );
  }

  const now = new Date().toISOString();
  db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(
    hashPassword(newPassword),
    now,
    auth.founder.userId
  );

  logAudit(db, {
    actorUserId: auth.founder.userId,
    actorRole: auth.founder.roleId,
    action: "auth.password_change",
    targetType: "user",
    targetId: auth.founder.userId,
    status: "success",
  });

  return NextResponse.json({ ok: true, message: "Password updated successfully." });
}
