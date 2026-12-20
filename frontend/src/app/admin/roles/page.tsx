import React from "react";
import { getDb } from "@/server/db/client";
import { requireFounderPage } from "@/server/auth/session";
import { PERMISSIONS } from "@/lib/dashboard-constants";
import { AdminPermissionsClient } from "@/components/admin/AdminPermissionsClient";

async function loadRolesMatrix() {
  const db = getDb();
  const roles = db.prepare("SELECT id, title, short_title FROM roles ORDER BY id ASC").all() as Array<{
    id: string;
    title: string;
    short_title: string;
  }>;
  const mappings = db
    .prepare("SELECT role_id, permission_id FROM role_permissions")
    .all() as Array<{ role_id: string; permission_id: string }>;

  return roles.map((r) => ({
    ...r,
    permissions: mappings.filter((m) => m.role_id === r.id).map((m) => m.permission_id),
  }));
}

export default async function AdminRolesPage() {
  const admin = await requireFounderPage("admin.manage");
  const roles = await loadRolesMatrix();

  return (
    <AdminPermissionsClient
      initialRoles={roles}
      allPermissions={PERMISSIONS}
      currentRoleId={admin.roleId}
    />
  );
}
