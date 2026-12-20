import React from "react";
import { UserCheck } from "lucide-react";
import { requirePortalPage } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { PortalAccountClient } from "@/components/portal/PortalAccountClient";

export default async function PortalAccountPage() {
  const user = await requirePortalPage();
  const db = getDb();

  const row = db
    .prepare("SELECT email_verified_at FROM users WHERE id = ?")
    .get(user.userId) as { email_verified_at: string | null } | undefined;

  const sessionCount = db
    .prepare(
      "SELECT COUNT(*) as count FROM sessions WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ?"
    )
    .get(user.userId, new Date().toISOString()) as { count: number };

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--color-soft-sand)] pb-5">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-pale-gold)] px-3 py-1 text-xs font-semibold text-[var(--color-dark-brown)]">
          <UserCheck className="h-3.5 w-3.5 text-[var(--color-brown-gold)]" />
          Account &amp; Security
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-dark-brown)] sm:text-3xl">
          Your Account
        </h1>
      </div>

      <PortalAccountClient
        username={user.username}
        displayLabel={user.displayLabel}
        roleTitle={user.roleTitle}
        emailVerified={Boolean(row?.email_verified_at)}
        activeSessionCount={sessionCount.count}
      />
    </div>
  );
}
