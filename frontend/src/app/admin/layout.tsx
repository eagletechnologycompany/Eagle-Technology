import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Shield, Users, Mail, KeyRound, Activity, Server, ArrowLeft } from "lucide-react";
import { requireFounderPage } from "@/server/auth/session";
import { EagleLogoMark } from "@/components/ui/EagleLogo";

export const metadata: Metadata = {
  title: "Administrator Console — Eagle Technology",
  robots: { index: false, follow: false },
};

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: Shield },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/invitations", label: "Invitations", icon: Mail },
  { href: "/admin/roles", label: "Roles", icon: KeyRound },
  { href: "/admin/permissions", label: "Permissions", icon: KeyRound },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: Activity },
  { href: "/admin/system", label: "System", icon: Server },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireFounderPage("admin.manage");

  return (
    <div className="min-h-screen bg-[var(--color-warm-off-white)] text-[var(--color-deep-brown)]">
      <header className="border-b border-[var(--color-soft-sand)] bg-[var(--color-deep-brown)] text-white">
        <div className="section-padding flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-3">
            <EagleLogoMark size={36} color="var(--color-white)" accentColor="var(--color-brown-gold)" />
            <div>
              <p className="text-sm font-bold">Eagle Technology · Administrator Console</p>
              <p className="text-[11px] text-[var(--color-brown-gold)]">
                Signed in as {admin.roleTitle}
              </p>
            </div>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-muted-brown)]/40 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--color-dark-brown)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Team Dashboard
          </Link>
        </div>
        <nav className="section-padding flex flex-wrap gap-2 pb-3" aria-label="Administrator navigation">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-dark-brown)]/60 px-3 py-1.5 text-xs font-medium text-[var(--color-soft-sand)] hover:bg-[var(--color-brown-gold)] hover:text-white"
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="section-padding py-8">{children}</main>
    </div>
  );
}
