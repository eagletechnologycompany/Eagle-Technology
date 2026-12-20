import React from "react";
import { getDb } from "@/server/db/client";
import { requireFounderPage } from "@/server/auth/session";

export default async function AdminSystemPage() {
  await requireFounderPage("admin.manage");
  const db = getDb();
  const migrations = db
    .prepare("SELECT version, name, applied_at FROM schema_migrations ORDER BY version ASC")
    .all() as Array<{ version: number; name: string; applied_at: string }>;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6">
        <h1 className="text-xl font-bold text-[var(--color-dark-brown)]">System Health &amp; Migrations</h1>
        <p className="mt-1 text-xs text-[var(--color-muted-brown)]">
          Embedded SQLite WAL status, applied schema migrations, and runtime verification.
        </p>
      </div>

      <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6">
        <h2 className="text-sm font-bold text-[var(--color-dark-brown)]">Applied Database Migrations</h2>
        <ul className="mt-4 space-y-2 text-xs">
          {migrations.map((m) => (
            <li key={m.version} className="flex items-center justify-between rounded-lg border border-[var(--color-soft-sand)] px-4 py-2.5">
              <span className="font-mono font-semibold">v{m.version} · {m.name}</span>
              <span className="text-[var(--color-muted-brown)]">{m.applied_at}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
