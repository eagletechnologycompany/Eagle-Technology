import { NextResponse } from "next/server";
import type { RoleId } from "@/lib/dashboard-constants";
import { requireFounderApiAuth } from "@/server/auth/session";
import { createStaffInvitation } from "@/server/auth/invitations";
import { logAudit } from "@/server/auth/audit";
import { getDb } from "@/server/db/client";

export async function GET() {
  const auth = await requireFounderApiAuth("settings.manage");
  if (!auth.ok) return auth.response;

  const db = getDb();
  const invitations = db
    .prepare(
      `SELECT i.id, i.recipient_email, i.role_id, r.title as role_title,
              i.expires_at, i.used_at, i.revoked_at, i.created_at
       FROM staff_invitations i
       JOIN roles r ON r.id = i.role_id
       ORDER BY i.created_at DESC
       LIMIT 50`
    )
    .all();

  return NextResponse.json({ ok: true, invitations });
}

export async function POST(request: Request) {
  const auth = await requireFounderApiAuth("settings.manage");
  if (!auth.ok) return auth.response;

  let body: { recipientEmail?: unknown; roleId?: unknown; expiresInDays?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON request body." }, { status: 400 });
  }

  const recipientEmail = typeof body.recipientEmail === "string" ? body.recipientEmail : "";
  const roleId = typeof body.roleId === "string" ? (body.roleId as RoleId) : ("" as RoleId);
  const expiresInDays =
    typeof body.expiresInDays === "number" && body.expiresInDays >= 1 && body.expiresInDays <= 30
      ? Math.floor(body.expiresInDays)
      : 7;

  const result = createStaffInvitation({
    recipientEmail,
    roleId,
    invitedByUserId: auth.founder.userId,
    expiresInDays,
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    invitationId: result.invitationId,
    rawToken: result.rawToken,
    invitePath: `/invite?token=${result.rawToken}`,
    expiresAt: result.expiresAt,
  });
}

export async function DELETE(request: Request) {
  const auth = await requireFounderApiAuth("settings.manage");
  if (!auth.ok) return auth.response;

  let body: { id?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON request body." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!id) {
    return NextResponse.json({ ok: false, error: "Invitation ID is required." }, { status: 400 });
  }

  const db = getDb();
  const now = new Date().toISOString();
  const res = db
    .prepare(
      `UPDATE staff_invitations
       SET revoked_at = ?
       WHERE id = ? AND used_at IS NULL AND revoked_at IS NULL`
    )
    .run(now, id);

  if (res.changes === 0) {
    return NextResponse.json(
      { ok: false, error: "Invitation not found, already used, or already revoked." },
      { status: 404 }
    );
  }

  logAudit(db, {
    actorUserId: auth.founder.userId,
    actorRole: auth.founder.roleId,
    action: "auth.invitation.revoked",
    targetType: "invitation",
    targetId: id,
    status: "success",
  });

  return NextResponse.json({ ok: true, revokedAt: now });
}
