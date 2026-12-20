import React from "react";
import Link from "next/link";
import { FileText, Download } from "lucide-react";
import { requirePortalPage } from "@/server/auth/session";
import { getDb } from "@/server/db/client";

export default async function PortalFilesPage() {
  await requirePortalPage();
  const db = getDb();

  const docs = db
    .prepare(
      `SELECT id, file_name, category, version, access_level, created_at
       FROM documents
       WHERE access_level IN ('client', 'public')
       ORDER BY created_at DESC`
    )
    .all() as Array<{
    id: string;
    file_name: string;
    category: string;
    version: string;
    access_level: string;
    created_at: string;
  }>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-soft-sand)] pb-5">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-pale-gold)] px-3 py-1 text-xs font-semibold text-[var(--color-dark-brown)]">
            <FileText className="h-3.5 w-3.5 text-[var(--color-brown-gold)]" />
            Approved Files
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--color-dark-brown)] sm:text-3xl">
            Shared Documents &amp; Deliverables
          </h1>
          <p className="mt-1 text-sm text-[var(--color-muted-brown)]">
            Only client-approved files and deliverables appear here. Internal working documents remain private.
          </p>
        </div>
        <Link
          href="/portal/deliverables"
          className="rounded-lg border border-[var(--color-soft-sand)] bg-white px-4 py-2 text-xs font-semibold text-[var(--color-dark-brown)] hover:bg-[var(--color-pale-gold)]"
        >
          View Deliverable Sign-Offs
        </Link>
      </div>

      {docs.length === 0 ? (
        <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-8 text-center">
          <p className="text-sm font-semibold text-[var(--color-dark-brown)]">
            No client-shared files are available yet.
          </p>
          <p className="mt-1 text-xs text-[var(--color-muted-brown)]">
            Approved project files and specifications will appear here once shared by your delivery team.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-soft-sand)] bg-white p-4"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--color-dark-brown)]">
                  {doc.file_name}
                </p>
                <p className="mt-0.5 text-xs text-[var(--color-muted-brown)]">
                  {doc.category} · v{doc.version}
                </p>
              </div>
              <a
                href={`/api/dashboard/documents/${doc.id}/download`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-soft-sand)] px-3 py-1.5 text-xs font-semibold text-[var(--color-dark-brown)] hover:bg-[var(--color-pale-gold)]"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
