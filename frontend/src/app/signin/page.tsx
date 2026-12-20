import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentFounder } from "@/server/auth/session";
import { LoginForm } from "@/components/dashboard/LoginForm";

export const metadata: Metadata = {
  title: "Sign In — Eagle Technology",
  robots: { index: false, follow: false },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string; verified?: string; reset?: string }>;
}) {
  const founder = await getCurrentFounder();
  if (founder) {
    redirect(founder.roleId === "client" ? "/portal" : "/dashboard");
  }

  const params = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--color-warm-off-white)] px-4 py-12">
      <LoginForm
        sessionExpired={params.expired === "1"}
        emailVerified={params.verified === "1"}
        passwordReset={params.reset === "1"}
      />
    </main>
  );
}
