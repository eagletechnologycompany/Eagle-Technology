"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, KeyRound, ShieldCheck, AlertCircle, CheckCircle2 } from "lucide-react";

interface VerifiedInvite {
  recipientEmail: string;
  roleId: string;
  roleTitle: string;
  expiresAt: string;
}

export function AcceptInviteForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [verifying, setVerifying] = useState(Boolean(token));
  const [invite, setInvite] = useState<VerifiedInvite | null>(null);
  const [verifyError, setVerifyError] = useState(
    token ? "" : "Missing invitation token. Please open the full invitation link provided by the CEO."
  );

  const [username, setUsername] = useState("");
  const [displayLabel, setDisplayLabel] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (!token) {
      return;
    }

    let cancelled = false;
    fetch(`/api/auth/invite?token=${encodeURIComponent(token)}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (data.ok && data.invitation) {
          setInvite(data.invitation);
        } else {
          setVerifyError(data.error || "Invalid or expired invitation.");
        }
      })
      .catch(() => {
        if (!cancelled) setVerifyError("Unable to verify invitation token.");
      })
      .finally(() => {
        if (!cancelled) setVerifying(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError("");
    if (password !== confirmPassword) {
      setSubmitError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          username,
          displayLabel,
          password,
          confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setSubmitError(data.error || "Unable to accept invitation.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setSubmitError("Network error while activating account.");
    } finally {
      setSubmitting(false);
    }
  }

  if (verifying) {
    return (
      <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-8 text-center shadow-xs">
        <p className="text-sm font-medium text-[var(--color-muted-brown)]">
          Verifying cryptographic invitation token...
        </p>
      </div>
    );
  }

  if (verifyError || !invite) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-8 shadow-xs">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <h1 className="text-lg font-bold text-[var(--color-dark-brown)]">
              Invitation Unavailable
            </h1>
            <p className="mt-1 text-sm text-red-700">{verifyError}</p>
            <div className="mt-5">
              <Link
                href="/login"
                className="inline-flex items-center rounded-lg bg-[var(--color-dark-brown)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--color-deep-brown)]"
              >
                Return to Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  return (
    <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6 sm:p-8 shadow-xs">
      <div className="mb-6 border-b border-[var(--color-soft-sand)] pb-5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-pale-gold)] px-3 py-1 text-xs font-semibold text-[var(--color-dark-brown)] mb-2">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-brown-gold)]" />
          Verified Single-Use Staff Invitation
        </div>
        <h1 className="text-2xl font-bold text-[var(--color-dark-brown)]">
          Activate Your Eagle Operations Account
        </h1>
        <p className="mt-1 text-xs text-[var(--color-muted-brown)]">
          Invited as <strong className="text-[var(--color-dark-brown)]">{invite.roleTitle}</strong> for{" "}
          <span className="font-mono">{invite.recipientEmail}</span>.
        </p>
      </div>

      {submitError && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="invite-username" className="block text-xs font-semibold text-[var(--color-dark-brown)] mb-1.5">
            Username (3–32 lowercase characters)
          </label>
          <input
            id="invite-username"
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. frontend.lead"
            className="w-full rounded-xl border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] px-3.5 py-2.5 text-sm text-[var(--color-dark-brown)] focus:border-[var(--color-brown-gold)] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="invite-label" className="block text-xs font-semibold text-[var(--color-dark-brown)] mb-1.5">
            Display Label (Optional)
          </label>
          <input
            id="invite-label"
            type="text"
            value={displayLabel}
            onChange={(e) => setDisplayLabel(e.target.value)}
            placeholder={`e.g. ${invite.roleTitle}`}
            className="w-full rounded-xl border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] px-3.5 py-2.5 text-sm text-[var(--color-dark-brown)] focus:border-[var(--color-brown-gold)] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="invite-password" className="block text-xs font-semibold text-[var(--color-dark-brown)] mb-1.5">
            Password (minimum 8 characters)
          </label>
          <div className="relative">
            <input
              id="invite-password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] px-3.5 py-2.5 pr-11 text-sm text-[var(--color-dark-brown)] focus:border-[var(--color-brown-gold)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[var(--color-muted-brown)] hover:text-[var(--color-dark-brown)]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="invite-confirm" className="block text-xs font-semibold text-[var(--color-dark-brown)] mb-1.5">
            Confirm Password
          </label>
          <div className="relative">
            <input
              id="invite-confirm"
              type={showConfirm ? "text" : "password"}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] px-3.5 py-2.5 pr-11 text-sm text-[var(--color-dark-brown)] focus:border-[var(--color-brown-gold)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
              aria-pressed={showConfirm}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[var(--color-muted-brown)] hover:text-[var(--color-dark-brown)]"
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {confirmPassword.length > 0 && (
            <p className={`mt-1 flex items-center gap-1 text-xs ${passwordsMatch ? "text-emerald-700" : "text-red-600"}`}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {passwordsMatch ? "Passwords match" : "Passwords do not match"}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-brown-gold)] px-4 py-3 text-sm font-semibold text-white shadow-xs hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          <KeyRound className="h-4 w-4" />
          {submitting ? "Activating Account..." : "Accept Invitation & Enter Dashboard"}
        </button>
      </form>
    </div>
  );
}
