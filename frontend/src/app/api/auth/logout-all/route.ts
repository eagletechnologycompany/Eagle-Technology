import { NextResponse } from "next/server";
import { getDb } from "@/server/db/client";
import { getCurrentFounder, SESSION_COOKIE_NAME } from "@/server/auth/session";
import { logAudit } from "@/server/auth/audit";

export async function POST() {
  const founder = await getCurrentFounder();
  if (!founder) {
    return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
  }

  const db = getDb();
  const now = new Date().toISOString();
  const res = db
    .prepare("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL")
    .run(now, founder.userId);

  logAudit(db, {
    actorUserId: founder.userId,
    actorRole: founder.roleId,
    action: "auth.logout_all_sessions",
    targetType: "session",
    targetId: founder.userId,
    status: "success",
    details: { revokedCount: Number(res.changes ?? 0) },
  });

  const response = NextResponse.json({
    ok: true,
    revokedCount: Number(res.changes ?? 0),
  });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(0),
  });
  return response;
}
