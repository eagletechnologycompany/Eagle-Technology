import { NextResponse } from "next/server";
import { getDb } from "@/server/db/client";
import { hashPassword, hashSessionToken } from "@/server/auth/crypto";
import { logAudit } from "@/server/auth/audit";

export async function POST(request: Request) {
  let body: { token?: unknown; password?: unknown; confirmPassword?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request payload." }, { status: 400 });
  }

  const token = typeof body.token === "string" ? body.token.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";

  if (!token || password.length < 8) {
    return NextResponse.json(
      { ok: false, error: "Valid reset token and password (minimum 8 characters) are required." },
      { status: 400 }
    );
  }

  if (password !== confirmPassword) {
    return NextResponse.json(
      { ok: false, error: "Passwords do not match." },
      { status: 400 }
    );
  }

  const db = getDb();
  const tokenHash = hashSessionToken(token);
  const record = db
    .prepare(
      `SELECT pr.id, pr.user_id, pr.expires_at, pr.used_at, u.role_id
       FROM password_resets pr
       JOIN users u ON u.id = pr.user_id
       WHERE pr.token_hash = ?`
    )
    .get(tokenHash) as
    | { id: string; user_id: string; expires_at: string; used_at: string | null; role_id: string }
    | undefined;

  if (!record || record.used_at || new Date(record.expires_at).getTime() <= Date.now()) {
    return NextResponse.json(
      { ok: false, error: "Reset token is invalid or has expired." },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  const newHash = hashPassword(password);

  db.exec("BEGIN;");
  try {
    db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(
      newHash,
      nowIso,
      record.user_id
    );
    db.prepare("UPDATE password_resets SET used_at = ? WHERE id = ?").run(nowIso, record.id);
    db.prepare("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL").run(
      nowIso,
      record.user_id
    );
    logAudit(db, {
      actorUserId: record.user_id,
      actorRole: record.role_id,
      action: "auth.password_reset_completed",
      targetType: "user",
      targetId: record.user_id,
      status: "success",
    });
    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }

  return NextResponse.json({ ok: true });
}
