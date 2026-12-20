import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Layers, ArrowRight, ExternalLink, GitBranch, FolderKanban } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { getDb } from "@/server/db/client";
import { SqliteProjectRepository } from "@/server/repositories/project-repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Work",
  description:
    "Explore approved and published projects delivered by Eagle Technology.",
};

export default function WorkPage() {
  const repo = new SqliteProjectRepository(getDb());
  const publishedProjects = repo.listPublishedPublic();

  return (
    <>
      <PageHeader
        eyebrow="Our Work"
        title="Approved work and delivered solutions"
        description="Only reviewed, client-safe, and formally approved projects appear here."
        badge="Published Portfolio"
      />

      <section className="border-b border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] py-16 md:py-24">
        <div className="section-padding">
          {publishedProjects.length === 0 ? (
            <div className="mx-auto max-w-2xl rounded-2xl border border-[var(--color-soft-sand)] bg-white p-10 text-center shadow-xs">
              <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-pale-gold)] text-[var(--color-dark-brown)]">
                <FolderKanban className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-bold text-[var(--color-dark-brown)]">
                Project Stories in Preparation
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted-brown)]">
                Our project stories are being prepared. Approved work will appear here as it is delivered.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button href="/solutions" variant="outline" size="md">
                  Explore Capabilities
                </Button>
                <Button href="/contact" size="md" className="gap-2">
                  Start a Project
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {publishedProjects.map((project) => (
                <article
                  key={project.id}
                  className="flex h-full flex-col justify-between rounded-2xl border border-[var(--color-soft-sand)] bg-white p-7 transition-shadow hover:shadow-md"
                >
                  <div>
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-pale-gold)] px-3 py-1 text-[11px] font-semibold text-[var(--color-dark-brown)]">
                        <Layers className="h-3 w-3 text-[var(--color-brown-gold)]" aria-hidden="true" />
                        {project.category}
                      </span>
                      {project.isFeatured && (
                        <span className="rounded-full border border-[var(--color-brown-gold)]/40 px-2.5 py-0.5 text-[10px] font-semibold text-[var(--color-brown-gold)] uppercase">
                          Featured
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl font-bold text-[var(--color-dark-brown)]">
                      <Link
                        href={`/work/${project.slug}`}
                        className="hover:text-[var(--color-brown-gold)] transition-colors"
                      >
                        {project.title}
                      </Link>
                    </h2>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--color-muted-brown)]">
                      {project.summary}
                    </p>
                    {project.technologies.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {project.technologies.slice(0, 5).map((tech) => (
                          <span
                            key={tech}
                            className="rounded-md border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] px-2 py-0.5 font-mono text-[11px] text-[var(--color-dark-brown)]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[var(--color-soft-sand)] pt-4">
                    <Link
                      href={`/work/${project.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-brown-gold)] hover:text-[var(--color-dark-brown)]"
                    >
                      Read Case Details
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <div className="flex items-center gap-2">
                      {project.githubUrl && (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${project.title} GitHub repository`}
                          className="text-[var(--color-muted-brown)] hover:text-[var(--color-dark-brown)]"
                        >
                          <GitBranch className="h-4 w-4" />
                        </a>
                      )}
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${project.title} live site`}
                          className="text-[var(--color-muted-brown)] hover:text-[var(--color-dark-brown)]"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
