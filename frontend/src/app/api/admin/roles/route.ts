import { NextResponse } from "next/server";
import { getDb } from "@/server/db/client";
import { requireFounderApiAuth } from "@/server/auth/session";
import { logAudit } from "@/server/auth/audit";
import { PERMISSIONS, type Permission } from "@/lib/dashboard-constants";

export async function GET() {
  const auth = await requireFounderApiAuth("admin.manage");
  if (!auth.ok) return auth.response;

  const db = getDb();
  const roles = db.prepare("SELECT * FROM roles ORDER BY id ASC").all() as Array<{
    id: string;
    title: string;
    short_title: string;
    description: string;
  }>;
  const mappings = db
    .prepare("SELECT role_id, permission_id FROM role_permissions")
    .all() as Array<{ role_id: string; permission_id: string }>;

  const roleMap = roles.map((r) => ({
    ...r,
    permissions: mappings.filter((m) => m.role_id === r.id).map((m) => m.permission_id),
  }));

  return NextResponse.json({ ok: true, roles: roleMap, allPermissions: PERMISSIONS });
}

export async function PATCH(request: Request) {
  const auth = await requireFounderApiAuth("admin.manage");
  if (!auth.ok) return auth.response;

  let body: { roleId?: unknown; permissionId?: unknown; enabled?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON." }, { status: 400 });
  }

  const roleId = typeof body.roleId === "string" ? body.roleId : "";
  const permissionId = typeof body.permissionId === "string" ? (body.permissionId as Permission) : ("" as Permission);
  const enabled = typeof body.enabled === "boolean" ? body.enabled : null;

  if (!roleId || !(PERMISSIONS as readonly string[]).includes(permissionId) || enabled === null) {
    return NextResponse.json({ ok: false, error: "Invalid roleId, permissionId, or enabled flag." }, { status: 400 });
  }

  if (roleId === auth.founder.roleId) {
    return NextResponse.json(
      { ok: false, error: "You cannot modify permissions for your own active role." },
      { status: 403 }
    );
  }

  const db = getDb();
  if (enabled) {
    db.prepare("INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)").run(
      roleId,
      permissionId
    );
  } else {
    db.prepare("DELETE FROM role_permissions WHERE role_id = ? AND permission_id = ?").run(
      roleId,
      permissionId
    );
  }

  logAudit(db, {
    actorUserId: auth.founder.userId,
    actorRole: auth.founder.roleId,
    action: "admin.permission_updated",
    targetType: "role",
    targetId: roleId,
    status: "success",
    details: { permissionId, enabled },
  });

  return NextResponse.json({ ok: true });
}
