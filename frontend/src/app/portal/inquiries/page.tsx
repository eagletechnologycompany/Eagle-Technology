import React from "react";
import Link from "next/link";
import { Inbox, ArrowRight } from "lucide-react";
import { requirePortalPage } from "@/server/auth/session";
import { getDb } from "@/server/db/client";

export default async function PortalInquiriesPage() {
  const user = await requirePortalPage();
  const db = getDb();
  const isClient = user.roleId === "client";

  const inquiries = (
    isClient
      ? db
          .prepare(
            `SELECT id, subject, service, status, created_at
             FROM inquiries
             WHERE lower(email) = lower(?) OR converted_user_id = ?
             ORDER BY created_at DESC`
          )
          .all(user.username, user.userId)
      : db
          .prepare(
            `SELECT id, subject, service, status, created_at
             FROM inquiries
             ORDER BY created_at DESC
             LIMIT 25`
          )
          .all()
  ) as Array<{
    id: string;
    subject: string;
    service: string;
    status: string;
    created_at: string;
  }>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-soft-sand)] pb-5">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-pale-gold)] px-3 py-1 text-xs font-semibold text-[var(--color-dark-brown)]">
            <Inbox className="h-3.5 w-3.5 text-[var(--color-brown-gold)]" />
            Project Inquiries
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--color-dark-brown)] sm:text-3xl">
            Inquiries
          </h1>
          <p className="mt-1 text-sm text-[var(--color-muted-brown)]">
            Track inquiries submitted to Eagle Technology or start a new project inquiry.
          </p>
        </div>
        <Link
          href="/contact"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-brown-gold)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
        >
          New Inquiry <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {inquiries.length === 0 ? (
        <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-8 text-center">
          <p className="text-sm font-semibold text-[var(--color-dark-brown)]">
            No inquiries linked to your account yet.
          </p>
          <p className="mt-1 text-xs text-[var(--color-muted-brown)]">
            You can submit a new inquiry via the Contact page or send a portal request.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {inquiries.map((inq) => (
            <div
              key={inq.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-soft-sand)] bg-white p-4"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--color-dark-brown)]">
                  {inq.subject}
                </p>
                <p className="mt-0.5 text-xs text-[var(--color-muted-brown)]">
                  {inq.service} · Submitted {new Date(inq.created_at).toLocaleDateString()}
                </p>
              </div>
              <span className="rounded-full bg-[var(--color-pale-gold)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-dark-brown)]">
                {inq.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
