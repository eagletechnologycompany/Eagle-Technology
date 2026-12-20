import React from "react";
import { requireFounderPage } from "@/server/auth/session";
import { TeamClient } from "@/components/dashboard/TeamClient";

export default async function TeamPage() {
  const founder = await requireFounderPage("team.view");
  const canManageInvites = founder.permissions.includes("settings.manage");
  return <TeamClient currentUserId={founder.userId} canManageInvites={canManageInvites} />;
}
