import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ExternalLink, GitBranch, Layers } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { getDb } from "@/server/db/client";
import { SqliteProjectRepository } from "@/server/repositories/project-repository";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = new SqliteProjectRepository(getDb()).findPublishedBySlug(slug);
  if (!project) {
    return { title: "Project Not Found" };
  }
  return {
    title: project.title,
    description: project.summary,
  };
}

export default async function PublicProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = new SqliteProjectRepository(getDb()).findPublishedBySlug(slug);

  if (!project) {
    notFound();
  }

  return (
    <article className="bg-[var(--color-warm-off-white)] py-14 md:py-20">
      <div className="section-padding mx-auto max-w-4xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/work"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--color-brown-gold)] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Our Work
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-pale-gold)] px-3 py-1 text-xs font-semibold text-[var(--color-dark-brown)]">
            <Layers className="h-3.5 w-3.5 text-[var(--color-brown-gold)]" aria-hidden="true" />
            {project.category}
          </span>
        </div>

        <div className="rounded-2xl border border-[var(--color-soft-sand)] bg-white p-8 md:p-12 shadow-sm">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--color-dark-brown)] md:text-4xl">
            {project.title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[var(--color-muted-brown)]">
            {project.summary}
          </p>

          {(project.liveUrl || project.githubUrl) && (
            <div className="mt-6 flex flex-wrap gap-3">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--color-brown-gold)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
                >
                  View Live Deployment
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--color-soft-sand)] px-4 py-2 text-xs font-semibold text-[var(--color-dark-brown)] hover:bg-[var(--color-warm-off-white)]"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  Source Repository
                </a>
              )}
            </div>
          )}

          <div className="mt-10 grid grid-cols-1 gap-6 border-t border-[var(--color-soft-sand)] pt-8 md:grid-cols-2">
            <div className="rounded-xl border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] p-5">
              <h2 className="text-xs font-semibold tracking-wider text-[var(--color-brown-gold)] uppercase">
                Problem Addressed
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-deep-brown)]">
                {project.problem}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] p-5">
              <h2 className="text-xs font-semibold tracking-wider text-[var(--color-brown-gold)] uppercase">
                Solution Delivered
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-deep-brown)]">
                {project.solution}
              </p>
            </div>
          </div>

          {project.impact && (
            <div className="mt-6 rounded-xl border border-[var(--color-brown-gold)]/30 bg-[var(--color-pale-gold)]/45 p-5">
              <h2 className="text-xs font-semibold tracking-wider text-[var(--color-brown-gold)] uppercase">
                Impact &amp; Outcome
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-dark-brown)]">
                {project.impact}
              </p>
            </div>
          )}

          {project.technologies.length > 0 && (
            <div className="mt-8 border-t border-[var(--color-soft-sand)] pt-6">
              <h2 className="text-xs font-semibold tracking-wider text-[var(--color-dark-brown)] uppercase">
                Technologies Used
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {project.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] px-3 py-1 font-mono text-xs text-[var(--color-dark-brown)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-soft-sand)] pt-6">
            <p className="text-xs text-[var(--color-muted-brown)]">
              Interested in building something similar with Eagle Technology?
            </p>
            <Button href="/contact" size="md" className="gap-2">
              Start a Project
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
