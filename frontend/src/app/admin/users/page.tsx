import React from "react";
import { getDb } from "@/server/db/client";
import { requireFounderPage } from "@/server/auth/session";
import { AdminUsersClient } from "@/components/admin/AdminUsersClient";

export default async function AdminUsersPage() {
  const admin = await requireFounderPage("admin.manage");
  const users = getDb()
    .prepare(
      `SELECT u.id, u.username, u.role_id, u.display_label, u.is_active, u.created_at, r.title as role_title
       FROM users u
       JOIN roles r ON r.id = u.role_id
       ORDER BY u.created_at DESC`
    )
    .all() as Array<{
    id: string;
    username: string;
    role_id: string;
    display_label: string;
    is_active: number;
    created_at: string;
    role_title: string;
  }>;

  return <AdminUsersClient initialUsers={users} currentUserId={admin.userId} />;
}
