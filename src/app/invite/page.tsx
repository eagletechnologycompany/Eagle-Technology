import React, { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { EagleLogo } from "@/components/ui/EagleLogo";
import { AcceptInviteForm } from "@/components/auth/AcceptInviteForm";

export const metadata: Metadata = {
  title: "Accept Staff Invitation",
  robots: { index: false, follow: false },
};

export default function InvitePage() {
  return (
    <div className="min-h-screen bg-[var(--color-warm-off-white)] flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center">
          <Link href="/" className="inline-block" aria-label="Eagle Technology home">
            <EagleLogo size={130} />
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-8 text-center text-sm text-[var(--color-muted-brown)]">
              Loading invitation...
            </div>
          }
        >
          <AcceptInviteForm />
        </Suspense>
      </div>
    </div>
  );
}
