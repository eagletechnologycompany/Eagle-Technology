import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/server/db/client";
import { requireFounderApiAuth } from "@/server/auth/session";
import { logAudit } from "@/server/auth/audit";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireFounderApiAuth("project.archive");
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const db = getDb();
  const now = new Date().toISOString();

  const existing = db.prepare("SELECT id FROM projects WHERE id = ? AND deleted_at IS NULL").get(id);
  if (!existing) {
    return NextResponse.json({ ok: false, error: "Project not found." }, { status: 404 });
  }

  db.prepare(
    `UPDATE projects
     SET archived_at = ?, is_public = 0, publication_status = 'archived', updated_by = ?, updated_at = ?
     WHERE id = ?`
  ).run(now, auth.founder.userId, now, id);

  logAudit(db, {
    actorUserId: auth.founder.userId,
    actorRole: auth.founder.roleId,
    action: "project.archived",
    targetType: "project",
    targetId: id,
    status: "success",
  });

  revalidatePath("/work");
  revalidatePath("/");
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireFounderApiAuth("project.archive");
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const db = getDb();
  const now = new Date().toISOString();

  const existing = db.prepare("SELECT id FROM projects WHERE id = ? AND deleted_at IS NULL").get(id);
  if (!existing) {
    return NextResponse.json({ ok: false, error: "Project not found." }, { status: 404 });
  }

  db.prepare(
    `UPDATE projects
     SET archived_at = NULL, publication_status = 'draft', updated_by = ?, updated_at = ?
     WHERE id = ?`
  ).run(auth.founder.userId, now, id);

  logAudit(db, {
    actorUserId: auth.founder.userId,
    actorRole: auth.founder.roleId,
    action: "project.restored",
    targetType: "project",
    targetId: id,
    status: "success",
  });

  return NextResponse.json({ ok: true });
}
