import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, CheckCircle2, Clock } from "lucide-react";
import { requirePortalPage } from "@/server/auth/session";
import { getDb } from "@/server/db/client";

export default async function PortalProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePortalPage();
  const { id } = await params;
  const db = getDb();
  const isClient = user.roleId === "client";

  const project = (
    isClient
      ? db
          .prepare(
            `SELECT p.id, p.name, p.objective, p.description, p.status, p.phase, p.start_date, p.target_date
             FROM projects p
             LEFT JOIN project_members pm ON pm.project_id = p.id
             WHERE p.id = ?
               AND p.deleted_at IS NULL
               AND (pm.user_id = ? OR p.is_demo = 1)
             LIMIT 1`
          )
          .get(id, user.userId)
      : db
          .prepare(
            `SELECT id, name, objective, description, status, phase, start_date, target_date
             FROM projects
             WHERE id = ? AND deleted_at IS NULL
             LIMIT 1`
          )
          .get(id)
  ) as
    | {
        id: string;
        name: string;
        objective: string;
        description: string;
        status: string;
        phase: string;
        start_date: string | null;
        target_date: string | null;
      }
    | undefined;

  if (!project) {
    notFound();
  }

  const milestones = db
    .prepare(
      `SELECT id, title, description, due_date, status
       FROM milestones
       WHERE project_id = ?
       ORDER BY due_date ASC`
    )
    .all(project.id) as Array<{
    id: string;
    title: string;
    description: string;
    due_date: string | null;
    status: string;
  }>;

  const deliverables = db
    .prepare(
      `SELECT id, title, status, created_at
       FROM client_deliverables
       WHERE project_id = ?
       ORDER BY created_at DESC`
    )
    .all(project.id) as Array<{
    id: string;
    title: string;
    status: string;
    created_at: string;
  }>;

  return (
    <div className="space-y-6">
      <Link
        href="/portal/projects"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-muted-brown)] hover:text-[var(--color-dark-brown)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Projects
      </Link>

      <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="rounded-full bg-[var(--color-pale-gold)] px-3 py-1 text-xs font-semibold text-[var(--color-dark-brown)]">
            {project.phase} · {project.status}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-muted-brown)]">
            <Calendar className="h-3.5 w-3.5" />
            Target: {project.target_date || "TBD"}
          </span>
        </div>
        <h1 className="mt-3 text-2xl font-bold text-[var(--color-dark-brown)]">
          {project.name}
        </h1>
        <p className="mt-2 text-sm text-[var(--color-muted-brown)]">
          {project.objective}
        </p>
        {project.description && (
          <p className="mt-4 text-xs leading-relaxed text-[var(--color-deep-brown)]">
            {project.description}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6">
          <h2 className="text-base font-bold text-[var(--color-dark-brown)]">
            Project Milestones
          </h2>
          {milestones.length === 0 ? (
            <p className="mt-3 text-xs text-[var(--color-muted-brown)]">
              No milestones published yet.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {milestones.map((m) => (
                <li
                  key={m.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] p-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-dark-brown)]">
                      {m.title}
                    </p>
                    {m.description && (
                      <p className="mt-1 text-xs text-[var(--color-muted-brown)]">
                        {m.description}
                      </p>
                    )}
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-dark-brown)] border border-[var(--color-soft-sand)]">
                    {m.status === "Completed" || m.status === "Done" ? (
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Clock className="h-3 w-3 text-[var(--color-brown-gold)]" />
                    )}
                    {m.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--color-dark-brown)]">
              Deliverables
            </h2>
            <Link
              href="/portal/deliverables"
              className="text-xs font-semibold text-[var(--color-brown-gold)] hover:underline"
            >
              Review All
            </Link>
          </div>
          {deliverables.length === 0 ? (
            <p className="mt-3 text-xs text-[var(--color-muted-brown)]">
              No deliverables submitted for this project yet.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {deliverables.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] p-3.5"
                >
                  <span className="text-sm font-semibold text-[var(--color-dark-brown)]">
                    {d.title}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-muted-brown)] border border-[var(--color-soft-sand)]">
                    {d.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
