import { NextResponse } from "next/server";
import { getDb } from "@/server/db/client";
import { requireFounderApiAuth } from "@/server/auth/session";
import { SqliteInquiryRepository } from "@/server/repositories/inquiry-repository";
import { generateId, generateSessionToken, hashPassword } from "@/server/auth/crypto";
import { logAudit } from "@/server/auth/audit";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireFounderApiAuth("inquiry.manage");
  if (!auth.ok) return auth.response;

  const { id } = await params;
  let body: { status?: unknown; notes?: unknown; assignedTo?: unknown; action?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON." }, { status: 400 });
  }

  const db = getDb();
  const repo = new SqliteInquiryRepository(db);

  if (body.action === "approve_customer") {
    const inquiry = repo.findById(id);
    if (!inquiry) {
      return NextResponse.json({ ok: false, error: "Inquiry not found." }, { status: 404 });
    }

    const existingUser = db
      .prepare("SELECT id FROM users WHERE lower(username) = ?")
      .get(inquiry.email.toLowerCase()) as { id: string } | undefined;

    let userId = existingUser?.id;
    const nowIso = new Date().toISOString();

    if (!userId) {
      userId = generateId("usr");
      const tempSecret = generateSessionToken();
      const displayLabel = inquiry.organization
        ? `${inquiry.full_name} (${inquiry.organization})`
        : inquiry.full_name;
      db.prepare(
        `INSERT INTO users (id, username, role_id, display_label, password_hash, is_active, created_at, updated_at)
         VALUES (?, ?, 'client', ?, ?, 1, ?, ?)`
      ).run(userId, inquiry.email.toLowerCase(), displayLabel, hashPassword(tempSecret), nowIso, nowIso);
    } else {
      db.prepare("UPDATE users SET is_active = 1, updated_at = ? WHERE id = ?").run(nowIso, userId);
    }

    db.prepare(
      "UPDATE inquiries SET approved_user_id = ?, status = 'approved', updated_at = ? WHERE id = ?"
    ).run(userId, nowIso, id);

    logAudit(db, {
      actorUserId: auth.founder.userId,
      actorRole: auth.founder.roleId,
      action: "inquiry.customer_approved",
      targetType: "inquiry",
      targetId: id,
      status: "success",
      details: { approvedUserId: userId },
    });

    return NextResponse.json({ ok: true, approvedUserId: userId, inquiry: repo.findById(id) });
  }

  const status = typeof body.status === "string" ? body.status : "reviewed";
  const updated = repo.updateStatus({
    id,
    status,
    notes: typeof body.notes === "string" ? body.notes : undefined,
    assignedTo: typeof body.assignedTo === "string" ? body.assignedTo : undefined,
    actorUserId: auth.founder.userId,
    actorRole: auth.founder.roleId,
  });

  if (!updated) {
    return NextResponse.json({ ok: false, error: "Inquiry not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, inquiry: updated });
}
