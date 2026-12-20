import React from "react";
import { getDb } from "@/server/db/client";
import { requireFounderPage } from "@/server/auth/session";

export default async function AdminAuditLogsPage() {
  await requireFounderPage("audit.view");
  const logs = getDb()
    .prepare(
      `SELECT id, actor_role, action, target_type, target_id, status, details_json, created_at
       FROM audit_logs
       ORDER BY created_at DESC
       LIMIT 100`
    )
    .all() as Array<{
    id: string;
    actor_role: string;
    action: string;
    target_type: string;
    target_id: string;
    status: string;
    details_json: string;
    created_at: string;
  }>;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6">
        <h1 className="text-xl font-bold text-[var(--color-dark-brown)]">Security Audit Logs</h1>
        <p className="mt-1 text-xs text-[var(--color-muted-brown)]">
          Immutable log of authentication, role changes, invitations, project publishing, and document access events.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[var(--color-soft-sand)] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] uppercase">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Target</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-soft-sand)]">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="px-4 py-2.5 font-mono text-[11px]">{log.created_at}</td>
                <td className="px-4 py-2.5 font-semibold">{log.actor_role}</td>
                <td className="px-4 py-2.5 font-mono text-[11px]">{log.action}</td>
                <td className="px-4 py-2.5 text-[11px]">{log.target_type}:{log.target_id}</td>
                <td className="px-4 py-2.5">{log.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
