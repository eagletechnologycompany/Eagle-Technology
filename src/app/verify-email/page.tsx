"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";
import { EagleLogo } from "@/components/ui/EagleLogo";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [status, setStatus] = useState<"verifying" | "success" | "error">("verifying");
  const [message, setMessage] = useState("Verifying your email address...");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }

    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setStatus("error");
          setMessage(data.error || "Verification link is invalid or has expired.");
          return;
        }
        setStatus("success");
        setMessage("Your email address has been verified.");
      })
      .catch(() => {
        setStatus("error");
        setMessage("Unable to verify email right now.");
      });
  }, [token]);

  return (
    <div className="w-full max-w-md rounded-2xl border border-[var(--color-soft-sand)] bg-white p-8 text-center shadow-sm">
      <div className="flex justify-center">
        <EagleLogo size={110} color="var(--color-dark-brown)" accentColor="var(--color-brown-gold)" />
      </div>
      <div className="mt-6 flex justify-center">
        {status === "success" ? (
          <CheckCircle2 className="h-10 w-10 text-emerald-600" />
        ) : status === "error" ? (
          <AlertCircle className="h-10 w-10 text-red-600" />
        ) : null}
      </div>
      <h1 className="mt-4 text-xl font-bold text-[var(--color-dark-brown)]">Email Verification</h1>
      <p className="mt-2 text-sm text-[var(--color-muted-brown)]">{message}</p>
      <div className="mt-6">
        <Link
          href={status === "success" ? "/signin?verified=1" : "/signin"}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--color-brown-gold)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
        >
          Continue to Sign In
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--color-warm-off-white)] px-4 py-12">
      <Suspense fallback={<div className="text-sm text-[var(--color-muted-brown)]">Verifying...</div>}>
        <VerifyEmailContent />
      </Suspense>
    </main>
  );
}
