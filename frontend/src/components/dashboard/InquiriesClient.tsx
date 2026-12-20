"use client";

import React, { useState } from "react";
import { Mail, Building2, CheckCircle2, Clock, UserCheck } from "lucide-react";
import type { InquiryEntity } from "@/server/repositories/types";

export function InquiriesClient({
  initialInquiries,
  canManage,
}: {
  initialInquiries: InquiryEntity[];
  canManage: boolean;
}) {
  const [inquiries, setInquiries] = useState<InquiryEntity[]>(initialInquiries);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  async function handleAction(id: string, payload: Record<string, unknown>, msg: string) {
    setBusyId(id);
    setError("");
    setFeedback("");
    try {
      const res = await fetch(`/api/dashboard/inquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Failed to update inquiry.");
        return;
      }
      setInquiries((prev) =>
        prev.map((item) => (item.id === id && data.inquiry ? data.inquiry : item))
      );
      setFeedback(msg);
    } catch {
      setError("Network error updating inquiry.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6">
        <h2 className="text-xl font-bold text-[var(--color-dark-brown)]">
          Project Inquiries &amp; Customer Provisioning
        </h2>
        <p className="mt-1 text-sm text-[var(--color-muted-brown)]">
          Review incoming project inquiries, update review status, and approve customer portal access.
        </p>
      </div>

      {feedback && (
        <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-900">
          {feedback}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs text-red-900">
          {error}
        </div>
      )}

      {inquiries.length === 0 ? (
        <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-10 text-center text-sm text-[var(--color-muted-brown)]">
          No project inquiries have been submitted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {inquiries.map((inq) => (
            <article
              key={inq.id}
              className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-soft-sand)] pb-4">
                <div>
                  <span className="inline-block rounded-full bg-[var(--color-pale-gold)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-dark-brown)] uppercase">
                    {inq.service} · {inq.status}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-[var(--color-dark-brown)]">
                    {inq.subject}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-[var(--color-muted-brown)]">
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5" />
                      {inq.full_name} ({inq.email})
                    </span>
                    {inq.organization && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5" />
                        {inq.organization}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {inq.created_at.slice(0, 10)}
                    </span>
                  </div>
                </div>

                {canManage && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === inq.id}
                      onClick={() =>
                        handleAction(inq.id, { status: "under_review" }, "Marked as under review.")
                      }
                      className="min-h-10 rounded-lg border border-[var(--color-soft-sand)] px-3 py-1.5 text-xs font-semibold text-[var(--color-dark-brown)] hover:bg-[var(--color-warm-off-white)] disabled:opacity-50"
                    >
                      Mark Under Review
                    </button>
                    <button
                      type="button"
                      disabled={busyId === inq.id || Boolean(inq.approved_user_id)}
                      onClick={() =>
                        handleAction(
                          inq.id,
                          { action: "approve_customer" },
                          "Customer portal access approved."
                        )
                      }
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--color-brown-gold)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
                    >
                      {inq.approved_user_id ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Customer Approved
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-3.5 w-3.5" />
                          Approve Customer Portal Access
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[var(--color-muted-brown)]">
                {inq.description}
              </p>
              {(inq.timeline || inq.budget_range) && (
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-[var(--color-dark-brown)]">
                  {inq.timeline && <span><strong>Timeline:</strong> {inq.timeline}</span>}
                  {inq.budget_range && <span><strong>Budget:</strong> {inq.budget_range}</span>}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
