import React from "react";
import Link from "next/link";
import { Globe, FileCheck2, EyeOff, ArrowRight, BookOpen } from "lucide-react";
import { requireFounderPage } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import type { ProjectEntity } from "@/server/repositories/types";
import { StatusBadge } from "@/components/dashboard/StatusBadge";

export const dynamic = "force-dynamic";

export default async function DashboardContentPage() {
  const founder = await requireFounderPage("project.view");
  const db = getDb();
  const allProjects = db
    .prepare("SELECT * FROM projects WHERE deleted_at IS NULL ORDER BY updated_at DESC")
    .all() as unknown as ProjectEntity[];
  const publishedProjects = allProjects.filter(
    (p) => Boolean(p.is_public) && p.publication_status === "published" && !p.archived_at
  );
  const readyForReview = allProjects.filter(
    (p) => !p.is_public && !p.archived_at && p.status !== "Archived"
  );

  const canPublish = founder.permissions.includes("project.publish");

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[var(--color-brown-gold)] uppercase">
            Public Content &amp; Portfolio Review
          </p>
          <h2 className="mt-1 text-xl font-bold text-[var(--color-dark-brown)]">
            Content Publication Governance
          </h2>
          <p className="mt-1 text-xs text-[var(--color-muted-brown)]">
            Only approved, client-safe projects with publication status &ldquo;published&rdquo; appear on{" "}
            <Link href="/work" className="font-semibold text-[var(--color-brown-gold)] underline">
              /work
            </Link>
            .
          </p>
        </div>
        <Link
          href="/dashboard/projects"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-brown-gold)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
        >
          Manage Projects
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Published Portfolio */}
        <section className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-emerald-600" />
              <h3 className="text-base font-bold text-[var(--color-dark-brown)]">
                Live on Public /work ({publishedProjects.length})
              </h3>
            </div>
            <span className="text-[11px] font-medium text-[var(--color-muted-brown)]">
              {canPublish ? "Publish permission active" : "View only"}
            </span>
          </div>
          {publishedProjects.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] p-5 text-xs text-[var(--color-muted-brown)]">
              No projects are currently published. Public /work displays the approved empty state.
            </p>
          ) : (
            <div className="divide-y divide-[var(--color-soft-sand)]">
              {publishedProjects.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link
                      href={`/dashboard/projects/${p.id}`}
                      className="truncate text-sm font-semibold text-[var(--color-dark-brown)] hover:text-[var(--color-brown-gold)]"
                    >
                      {p.name}
                    </Link>
                    <p className="text-xs text-[var(--color-muted-brown)]">
                      /work/{p.slug} · {p.category}
                    </p>
                  </div>
                  <StatusBadge value={p.publication_status} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Private / Pending Review */}
        <section className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6">
          <div className="mb-4 flex items-center gap-2">
            <EyeOff className="h-4 w-4 text-[var(--color-muted-brown)]" />
            <h3 className="text-base font-bold text-[var(--color-dark-brown)]">
              Private &amp; Draft Projects ({readyForReview.length})
            </h3>
          </div>
          {readyForReview.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] p-5 text-xs text-[var(--color-muted-brown)]">
              No private projects waiting for review.
            </p>
          ) : (
            <div className="divide-y divide-[var(--color-soft-sand)]">
              {readyForReview.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link
                      href={`/dashboard/projects/${p.id}`}
                      className="truncate text-sm font-semibold text-[var(--color-dark-brown)] hover:text-[var(--color-brown-gold)]"
                    >
                      {p.name}
                    </Link>
                    <p className="text-xs text-[var(--color-muted-brown)]">
                      {p.category} · {p.status}
                    </p>
                  </div>
                  <Link
                    href={`/dashboard/projects/${p.id}`}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--color-soft-sand)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-dark-brown)] hover:bg-[var(--color-pale-gold)]"
                  >
                    <FileCheck2 className="h-3 w-3" />
                    Review
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Insights Status */}
      <section className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-6">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[var(--color-brown-gold)]" />
          <h3 className="text-base font-bold text-[var(--color-dark-brown)]">
            Editorial Insights Status
          </h3>
        </div>
        <p className="mt-2 text-xs text-[var(--color-muted-brown)]">
          Public <code className="font-mono">/insights</code> currently displays a clean empty state until approved engineering and transformation articles are released.
        </p>
      </section>
    </div>
  );
}
