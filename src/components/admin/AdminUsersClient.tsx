"use client";

import React, { useState } from "react";
import { UserPlus, ShieldAlert, CheckCircle2 } from "lucide-react";
import { INTERNAL_ROLE_IDS, ROLE_DEFINITIONS, type RoleId } from "@/lib/dashboard-constants";

interface AdminUserRow {
  id: string;
  username: string;
  role_id: string;
  display_label: string;
  is_active: number;
  created_at: string;
  role_title: string;
}

export function AdminUsersClient({
  initialUsers,
  currentUserId,
}: {
  initialUsers: AdminUserRow[];
  currentUserId: string;
}) {
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [username, setUsername] = useState("");
  const [displayLabel, setDisplayLabel] = useState("");
  const [roleId, setRoleId] = useState<RoleId>("frontend");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  async function refresh() {
    const res = await fetch("/api/admin/users");
    const data = await res.json();
    if (data.ok) setUsers(data.users);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFeedback("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, displayLabel, roleId, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Unable to create user.");
        return;
      }
      setUsername("");
      setDisplayLabel("");
      setPassword("");
      setFeedback("Internal team member account created.");
      await refresh();
    } catch {
      setError("Network error creating account.");
    } finally {
      setLoading(false);
    }
  }

  async function updateUser(userId: string, patch: { roleId?: string; isActive?: boolean }) {
    setError("");
    setFeedback("");
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...patch }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setError(data.error || "Unable to update account.");
      return;
    }
    setFeedback("Account updated successfully.");
    await refresh();
  }

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6">
        <h1 className="text-xl font-bold text-[var(--color-dark-brown)] flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-[var(--color-brown-gold)]" />
          Create Internal Team Member
        </h1>
        <p className="mt-1 text-xs text-[var(--color-muted-brown)]">
          Internal team accounts can only be provisioned by the Founder CEO or Administrator.
        </p>

        {error && (
          <div role="alert" className="mt-4 flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-900">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {feedback && (
          <div role="status" className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        <form onSubmit={handleCreate} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="text"
            required
            placeholder="Username or email"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="min-h-11 rounded-lg border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] px-3 py-2 text-xs"
          />
          <input
            type="text"
            placeholder="Display label"
            value={displayLabel}
            onChange={(e) => setDisplayLabel(e.target.value)}
            className="min-h-11 rounded-lg border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] px-3 py-2 text-xs"
          />
          <select
            value={roleId}
            onChange={(e) => setRoleId(e.target.value as RoleId)}
            aria-label="Internal Role"
            className="min-h-11 rounded-lg border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] px-3 py-2 text-xs"
          >
            {INTERNAL_ROLE_IDS.map((rid) => (
              <option key={rid} value={rid}>
                {ROLE_DEFINITIONS[rid].title}
              </option>
            ))}
          </select>
          <input
            type="password"
            required
            minLength={8}
            placeholder="Initial password (8+ chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="min-h-11 rounded-lg border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={loading}
            className="min-h-11 rounded-lg bg-[var(--color-brown-gold)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            {loading ? "Creating..." : "Create Account"}
          </button>
        </form>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[var(--color-soft-sand)] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] text-[var(--color-dark-brown)] uppercase">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-soft-sand)]">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-[var(--color-dark-brown)]">{u.display_label}</p>
                  <p className="text-[11px] text-[var(--color-muted-brown)]">{u.username}</p>
                </td>
                <td className="px-4 py-3">
                  <select
                    disabled={u.id === currentUserId}
                    value={u.role_id}
                    onChange={(e) => updateUser(u.id, { roleId: e.target.value })}
                    aria-label={`Role for ${u.username}`}
                    className="rounded-lg border border-[var(--color-soft-sand)] bg-white px-2.5 py-1.5 text-xs disabled:opacity-60"
                  >
                    {[...INTERNAL_ROLE_IDS, "client"].map((rid) => (
                      <option key={rid} value={rid}>
                        {ROLE_DEFINITIONS[rid as RoleId]?.title ?? rid}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      u.is_active === 1
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {u.is_active === 1 ? "Active" : "Suspended"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {u.id !== currentUserId && (
                    <button
                      type="button"
                      onClick={() => updateUser(u.id, { isActive: u.is_active !== 1 })}
                      className="rounded-lg border border-[var(--color-soft-sand)] px-3 py-1 font-semibold hover:bg-[var(--color-warm-off-white)]"
                    >
                      {u.is_active === 1 ? "Suspend" : "Reactivate"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
