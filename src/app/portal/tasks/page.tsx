import React from "react";
import { CheckSquare } from "lucide-react";
import { requirePortalPage } from "@/server/auth/session";
import { getDb } from "@/server/db/client";

export default async function PortalTasksPage() {
  const user = await requirePortalPage();
  const db = getDb();
  const isClient = user.roleId === "client";

  const milestones = (
    isClient
      ? db
          .prepare(
            `SELECT m.id, m.title, m.description, m.due_date, m.status, p.name as project_name
             FROM milestones m
             JOIN projects p ON p.id = m.project_id
             LEFT JOIN project_members pm ON pm.project_id = p.id
             WHERE p.deleted_at IS NULL
               AND (pm.user_id = ? OR p.is_demo = 1)
             ORDER BY m.due_date ASC`
          )
          .all(user.userId)
      : db
          .prepare(
            `SELECT m.id, m.title, m.description, m.due_date, m.status, p.name as project_name
             FROM milestones m
             JOIN projects p ON p.id = m.project_id
             WHERE p.deleted_at IS NULL
             ORDER BY m.due_date ASC`
          )
          .all()
  ) as Array<{
    id: string;
    title: string;
    description: string;
    due_date: string | null;
    status: string;
    project_name: string;
  }>;

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--color-soft-sand)] pb-5">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-pale-gold)] px-3 py-1 text-xs font-semibold text-[var(--color-dark-brown)]">
          <CheckSquare className="h-3.5 w-3.5 text-[var(--color-brown-gold)]" />
          Customer-Visible Milestones
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-dark-brown)] sm:text-3xl">
          Project Tasks &amp; Milestones
        </h1>
        <p className="mt-1 text-sm text-[var(--color-muted-brown)]">
          Track customer-visible delivery milestones. Internal engineering notes remain private to the delivery team.
        </p>
      </div>

      {milestones.length === 0 ? (
        <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-8 text-center">
          <p className="text-sm font-semibold text-[var(--color-dark-brown)]">
            No customer-visible tasks or milestones yet.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {milestones.map((m) => (
            <div
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-soft-sand)] bg-white p-4"
            >
              <div>
                <p className="text-xs font-semibold text-[var(--color-brown-gold)]">
                  {m.project_name}
                </p>
                <p className="text-sm font-bold text-[var(--color-dark-brown)]">
                  {m.title}
                </p>
                {m.description && (
                  <p className="mt-0.5 text-xs text-[var(--color-muted-brown)]">
                    {m.description}
                  </p>
                )}
              </div>
              <div className="text-right">
                <span className="rounded-full bg-[var(--color-pale-gold)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-dark-brown)]">
                  {m.status}
                </span>
                <p className="mt-1 text-[11px] text-[var(--color-muted-brown)]">
                  Due: {m.due_date || "TBD"}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
