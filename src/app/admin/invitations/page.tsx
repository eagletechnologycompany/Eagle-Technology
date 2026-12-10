import React from "react";
import { requireFounderPage } from "@/server/auth/session";
import { TeamClient } from "@/components/dashboard/TeamClient";

export default async function AdminInvitationsPage() {
  const admin = await requireFounderPage("admin.manage");
  return (
    <TeamClient
      currentUserId={admin.userId}
      canManageInvites={admin.permissions.includes("admin.manage")}
    />
  );
}
