import React from "react";
import Link from "next/link";
import { Users, Mail, Shield, Activity, ArrowRight } from "lucide-react";
import { getDb } from "@/server/db/client";
import { requireFounderPage } from "@/server/auth/session";

export default async function AdminOverviewPage() {
  await requireFounderPage("admin.manage");
  const db = getDb();

  const userCount = (db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number }).c;
  const activeStaffCount = (
    db.prepare("SELECT COUNT(*) as c FROM users WHERE role_id != 'client' AND is_active = 1").get() as { c: number }
  ).c;
  const pendingInvites = (
    db
      .prepare("SELECT COUNT(*) as c FROM staff_invitations WHERE used_at IS NULL AND revoked_at IS NULL")
      .get() as { c: number }
  ).c;
  const auditCount = (db.prepare("SELECT COUNT(*) as c FROM audit_logs").get() as { c: number }).c;

  const cards = [
    { label: "Total Accounts", value: userCount, href: "/admin/users", icon: Users },
    { label: "Active Staff", value: activeStaffCount, href: "/admin/roles", icon: Shield },
    { label: "Pending Invitations", value: pendingInvites, href: "/admin/invitations", icon: Mail },
    { label: "Audit Events", value: auditCount, href: "/admin/audit-logs", icon: Activity },
  ];

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6">
        <h1 className="text-2xl font-bold text-[var(--color-dark-brown)]">
          Platform Administration &amp; Governance
        </h1>
        <p className="mt-1 text-sm text-[var(--color-muted-brown)]">
          Manage internal team accounts, role permissions, staff invitations, audit logs, and system health.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6 transition-shadow hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <Icon className="h-5 w-5 text-[var(--color-brown-gold)]" />
                <ArrowRight className="h-4 w-4 text-[var(--color-muted-brown)]" />
              </div>
              <p className="mt-4 text-3xl font-bold text-[var(--color-dark-brown)]">{card.value}</p>
              <p className="mt-1 text-xs font-medium text-[var(--color-muted-brown)]">{card.label}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
