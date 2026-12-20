"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LogOut, ShieldCheck, Eye, EyeOff, CheckCircle2, AlertCircle } from "lucide-react";

interface PortalAccountClientProps {
  username: string;
  displayLabel: string;
  roleTitle: string;
  emailVerified: boolean;
  activeSessionCount: number;
}

export function PortalAccountClient({
  username,
  displayLabel,
  roleTitle,
  emailVerified,
  activeSessionCount,
}: PortalAccountClientProps) {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/portal/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Unable to update password.");
      } else {
        setSuccess(data.message || "Password updated.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      setError("Network error updating password.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogoutAll() {
    setRevoking(true);
    setError("");
    try {
      await fetch("/api/auth/logout-all", { method: "POST" });
      router.push("/signin");
      router.refresh();
    } catch {
      setError("Failed to sign out of all sessions.");
      setRevoking(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[var(--color-brown-gold)] uppercase">
              Account Profile
            </p>
            <h2 className="mt-1 text-xl font-bold text-[var(--color-dark-brown)]">
              {displayLabel}
            </h2>
            <p className="mt-1 text-xs text-[var(--color-muted-brown)]">
              Account identifier: <span className="font-mono text-[var(--color-dark-brown)]">{username}</span> · Role:{" "}
              <span className="font-semibold text-[var(--color-dark-brown)]">{roleTitle}</span>
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              emailVerified
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-amber-50 text-amber-800 border border-amber-200"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {emailVerified ? "Verified Account" : "Verification Pending"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form
          onSubmit={handlePasswordUpdate}
          className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[var(--color-brown-gold)]" />
            <h3 className="text-base font-bold text-[var(--color-dark-brown)]">
              Change Password
            </h3>
          </div>

          {error && (
            <div role="alert" className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div role="status" className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div>
            <label htmlFor="portal-current-password" className="mb-1 block text-xs font-semibold text-[var(--color-dark-brown)]">
              Current Password
            </label>
            <div className="relative">
              <input
                id="portal-current-password"
                type={showCurrent ? "text" : "password"}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] px-3 py-2 pr-10 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((p) => !p)}
                aria-label={showCurrent ? "Hide current password" : "Show current password"}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-[var(--color-muted-brown)]"
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="portal-new-password" className="mb-1 block text-xs font-semibold text-[var(--color-dark-brown)]">
              New Password (min 8 characters)
            </label>
            <div className="relative">
              <input
                id="portal-new-password"
                type={showNew ? "text" : "password"}
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] px-3 py-2 pr-10 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowNew((p) => !p)}
                aria-label={showNew ? "Hide new password" : "Show new password"}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-[var(--color-muted-brown)]"
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="portal-confirm-password" className="mb-1 block text-xs font-semibold text-[var(--color-dark-brown)]">
              Confirm New Password
            </label>
            <input
              id="portal-confirm-password"
              type={showNew ? "text" : "password"}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-11 rounded-lg bg-[var(--color-brown-gold)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {saving ? "Updating..." : "Update Password"}
          </button>
        </form>

        <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[var(--color-dark-brown)]">
              Session Security
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--color-muted-brown)]">
              You currently have <strong className="text-[var(--color-dark-brown)]">{activeSessionCount}</strong> active session(s). If you signed in on a shared device, you can revoke all active sessions immediately.
            </p>
          </div>
          <div className="mt-6">
            <button
              type="button"
              disabled={revoking}
              onClick={handleLogoutAll}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" />
              {revoking ? "Signing out..." : "Sign Out From All Sessions"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
