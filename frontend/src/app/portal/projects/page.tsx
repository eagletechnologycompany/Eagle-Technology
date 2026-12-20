import React from "react";
import Link from "next/link";
import { FolderKanban, ArrowRight, Calendar } from "lucide-react";
import { requirePortalPage } from "@/server/auth/session";
import { getDb } from "@/server/db/client";

export default async function PortalProjectsPage() {
  const user = await requirePortalPage();
  const db = getDb();
  const isClient = user.roleId === "client";

  const projects = (
    isClient
      ? db
          .prepare(
            `SELECT DISTINCT p.id, p.name, p.objective, p.status, p.phase, p.target_date, p.is_demo
             FROM projects p
             LEFT JOIN project_members pm ON pm.project_id = p.id
             WHERE p.deleted_at IS NULL
               AND (pm.user_id = ? OR p.is_demo = 1)
             ORDER BY p.updated_at DESC`
          )
          .all(user.userId)
      : db
          .prepare(
            `SELECT id, name, objective, status, phase, target_date, is_demo
             FROM projects
             WHERE deleted_at IS NULL
             ORDER BY updated_at DESC`
          )
          .all()
  ) as Array<{
    id: string;
    name: string;
    objective: string;
    status: string;
    phase: string;
    target_date: string | null;
    is_demo: number;
  }>;

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--color-soft-sand)] pb-5">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-pale-gold)] px-3 py-1 text-xs font-semibold text-[var(--color-dark-brown)]">
          <FolderKanban className="h-3.5 w-3.5 text-[var(--color-brown-gold)]" />
          Authorized Engagements
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-dark-brown)] sm:text-3xl">
          Your Projects
        </h1>
        <p className="mt-1 text-sm text-[var(--color-muted-brown)]">
          View active project milestones, status updates, and deliverables assigned to your account.
        </p>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-8 text-center">
          <p className="text-sm font-semibold text-[var(--color-dark-brown)]">
            No projects are assigned to your account yet.
          </p>
          <p className="mt-1 text-xs text-[var(--color-muted-brown)]">
            Submit a project request or contact Eagle Technology to begin onboarding.
          </p>
          <Link
            href="/portal/requests"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-brown-gold)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            Submit Request <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {projects.map((p) => (
            <Link
              key={p.id}
              href={`/portal/projects/${p.id}`}
              className="group flex flex-col justify-between rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6 transition-shadow hover:shadow-md"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[var(--color-pale-gold)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-dark-brown)]">
                    Phase: {p.phase}
                  </span>
                  <span className="rounded-full border border-[var(--color-soft-sand)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-muted-brown)]">
                    {p.status}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-[var(--color-dark-brown)] group-hover:text-[var(--color-brown-gold)]">
                  {p.name}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[var(--color-muted-brown)]">
                  {p.objective}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[var(--color-soft-sand)] pt-4 text-xs text-[var(--color-muted-brown)]">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Target: {p.target_date || "TBD"}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--color-brown-gold)]">
                  Open Project <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
