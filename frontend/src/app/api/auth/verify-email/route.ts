import { NextResponse } from "next/server";
import { getDb } from "@/server/db/client";
import { hashSessionToken } from "@/server/auth/crypto";
import { logAudit } from "@/server/auth/audit";

export async function POST(request: Request) {
  let body: { token?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request payload." }, { status: 400 });
  }

  const token = typeof body.token === "string" ? body.token.trim() : "";
  if (!token) {
    return NextResponse.json({ ok: false, error: "Verification token is required." }, { status: 400 });
  }

  const db = getDb();
  const tokenHash = hashSessionToken(token);
  const record = db
    .prepare(
      `SELECT ev.id, ev.user_id, ev.expires_at, ev.verified_at, u.role_id
       FROM email_verifications ev
       JOIN users u ON u.id = ev.user_id
       WHERE ev.token_hash = ?`
    )
    .get(tokenHash) as
    | {
        id: string;
        user_id: string;
        expires_at: string;
        verified_at: string | null;
        role_id: string;
      }
    | undefined;

  if (!record || record.verified_at || new Date(record.expires_at).getTime() <= Date.now()) {
    return NextResponse.json(
      { ok: false, error: "Verification link is invalid or has expired." },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  db.exec("BEGIN;");
  try {
    db.prepare("UPDATE email_verifications SET verified_at = ? WHERE id = ?").run(nowIso, record.id);
    db.prepare("UPDATE users SET email_verified_at = ?, updated_at = ? WHERE id = ?").run(
      nowIso,
      nowIso,
      record.user_id
    );
    logAudit(db, {
      actorUserId: record.user_id,
      actorRole: record.role_id,
      action: "auth.email_verified",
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
