"use client";

import React, { useState } from "react";
import { Shield } from "lucide-react";

interface RoleEntry {
  id: string;
  title: string;
  short_title: string;
  permissions: string[];
}

export function AdminPermissionsClient({
  initialRoles,
  allPermissions,
  currentRoleId,
}: {
  initialRoles: RoleEntry[];
  allPermissions: readonly string[];
  currentRoleId: string;
}) {
  const [roles, setRoles] = useState<RoleEntry[]>(initialRoles);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  async function togglePermission(roleId: string, permissionId: string, enabled: boolean) {
    setError("");
    setFeedback("");
    const res = await fetch("/api/admin/roles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roleId, permissionId, enabled }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setError(data.error || "Unable to update permission.");
      return;
    }
    setRoles((prev) =>
      prev.map((r) => {
        if (r.id !== roleId) return r;
        const nextPerms = enabled
          ? Array.from(new Set([...r.permissions, permissionId]))
          : r.permissions.filter((p) => p !== permissionId);
        return { ...r, permissions: nextPerms };
      })
    );
    setFeedback(`Updated ${permissionId} for ${roleId}.`);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6">
        <h1 className="text-xl font-bold text-[var(--color-dark-brown)] flex items-center gap-2">
          <Shield className="h-5 w-5 text-[var(--color-brown-gold)]" />
          Role &amp; Permission Matrix
        </h1>
        <p className="mt-1 text-xs text-[var(--color-muted-brown)]">
          Configure role permissions dynamically without modifying application code. Self-role permission changes are blocked.
        </p>
      </div>

      {feedback && (
        <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-900">
          {feedback}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-900">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-[var(--color-soft-sand)] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] text-[var(--color-dark-brown)]">
            <tr>
              <th className="px-4 py-3 font-semibold">Permission</th>
              {roles.map((r) => (
                <th key={r.id} className="px-3 py-3 text-center font-semibold">
                  {r.short_title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-soft-sand)]">
            {allPermissions.map((perm) => (
              <tr key={perm}>
                <td className="px-4 py-2.5 font-mono text-[11px] font-medium text-[var(--color-dark-brown)]">
                  {perm}
                </td>
                {roles.map((r) => {
                  const checked = r.permissions.includes(perm);
                  const disabled = r.id === currentRoleId;
                  return (
                    <td key={r.id} className="px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={disabled}
                        onChange={(e) => togglePermission(r.id, perm, e.target.checked)}
                        aria-label={`${r.short_title} ${perm}`}
                        className="h-4 w-4 accent-[var(--color-brown-gold)] disabled:opacity-50"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
