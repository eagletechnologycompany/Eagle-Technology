import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { MotionReveal } from "@/components/ui/MotionReveal";
import { SolutionIcon } from "@/components/ui/SolutionIcon";
import {
  COMPANY_FOUNDATION,
  VALUE_PROPOSITION,
  WORKING_PROCESS,
} from "@/data/company";
import { SOLUTION_AREAS } from "@/data/solutions";
import { getDb } from "@/server/db/client";
import { SqliteProjectRepository } from "@/server/repositories/project-repository";
import { QuietHero } from "@/components/home/QuietHero";
import { TechPlayground } from "@/components/home/TechPlayground";
import { ProjectEstimator } from "@/components/home/ProjectEstimator";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const publishedProjects = new SqliteProjectRepository(getDb()).listPublishedPublic().slice(0, 3);
  return (
    <>
      <QuietHero />

      {/* 2. Short Company Introduction */}
      <section className="border-b border-[var(--color-soft-sand)] bg-white py-20 md:py-24">
        <div className="section-padding">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold tracking-[0.2em] text-[var(--color-brown-gold)] uppercase">
                Who We Are
              </p>
              <h2 className="mt-3 text-3xl font-bold leading-tight text-[var(--color-dark-brown)] md:text-4xl">
                Built on practical engineering and honest growth.
              </h2>
            </div>
            <div className="space-y-4 text-base leading-relaxed text-[var(--color-muted-brown)] lg:col-span-7">
              {COMPANY_FOUNDATION.overview.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              <div className="pt-2">
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-dark-brown)] transition-colors hover:text-[var(--color-brown-gold)]"
                >
                  Read our vision, mission, and founding team
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Main Services / Solutions */}
      <section className="border-b border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] py-20 md:py-24">
        <div className="section-padding">
          <SectionHeading
            label="Solutions"
            title="Focused capabilities for real operational needs"
            description="Our five proposed service areas combine software engineering, design clarity, and practical automation. Every engagement is scoped directly with our founding team."
          />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {SOLUTION_AREAS.map((solution, index) => (
              <MotionReveal key={solution.id} delay={index * 0.05}>
                <div className="flex h-full flex-col justify-between rounded-2xl border border-[var(--color-soft-sand)] bg-white p-7 transition-shadow hover:shadow-md">
                  <div>
                    <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--color-pale-gold)] text-[var(--color-dark-brown)]">
                      <SolutionIcon id={solution.id} />
                    </div>
                    <h3 className="text-xl font-bold text-[var(--color-dark-brown)]">
                      {solution.name}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted-brown)]">
                      {solution.shortExplanation}
                    </p>
                  </div>
                  <div className="mt-6 border-t border-[var(--color-soft-sand)] pt-4">
                    <Link
                      href={`/solutions#${solution.id}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-brown-gold)] transition-colors hover:text-[var(--color-dark-brown)]"
                    >
                      Explore deliverables
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </MotionReveal>
            ))}

            {/* Honest Capability Card */}
            <MotionReveal delay={0.25}>
              <div className="flex h-full flex-col justify-between rounded-2xl border border-[var(--color-brown-gold)]/40 bg-[var(--color-pale-gold)]/45 p-7">
                <div>
                  <p className="text-xs font-semibold tracking-[0.18em] text-[var(--color-brown-gold)] uppercase">
                    Future Direction
                  </p>
                  <h3 className="mt-2 text-xl font-bold text-[var(--color-dark-brown)]">
                    Growing Into Products &amp; Platforms
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted-brown)]">
                    While Eagle begins with focused client software and digital services,
                    our long-term direction includes building proprietary products and
                    platforms as capacity matures.
                  </p>
                </div>
                <div className="mt-6">
                  <Button href="/solutions" variant="secondary" size="sm">
                    View Full Solutions Scope
                  </Button>
                </div>
              </div>
            </MotionReveal>
          </div>
        </div>
      </section>

      {/* 4. Interactive Developer Platform & Engine Showcase */}
      <section id="technology-showcase" className="scroll-mt-24 border-b border-[var(--color-dark-brown)] bg-[var(--color-deep-brown)] py-20 md:py-28">
        <div className="section-padding">
          <TechPlayground />
        </div>
      </section>

      {/* 5. Why Choose Eagle */}
      <section className="border-b border-[var(--color-soft-sand)] bg-white py-20 md:py-24">
        <div className="section-padding">
          <SectionHeading
            label="Why Choose Eagle"
            title="Substance, clarity, and dependable execution"
            description="Our goal is not simply to write software, but to build solutions that are useful, understandable, and maintainable for the people who rely on them."
          />

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {VALUE_PROPOSITION.map((item, idx) => (
              <MotionReveal key={item.title} delay={idx * 0.04}>
                <div className="h-full rounded-2xl border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] p-6">
                  <CheckCircle2
                    className="mb-3 h-5 w-5 text-[var(--color-brown-gold)]"
                    aria-hidden="true"
                  />
                  <h3 className="text-lg font-bold text-[var(--color-dark-brown)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted-brown)]">
                    {item.description}
                  </p>
                </div>
              </MotionReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Approved Published Work */}
      <section className="border-b border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] py-20 md:py-24">
        <div className="section-padding">
          <SectionHeading
            label="Our Work"
            title="Approved projects and delivered systems"
            description="Only reviewed, client-safe, and formally published work appears here."
          />

          {publishedProjects.length === 0 ? (
            <div className="mx-auto max-w-2xl rounded-2xl border border-[var(--color-soft-sand)] bg-white p-8 text-center">
              <p className="text-sm leading-relaxed text-[var(--color-muted-brown)]">
                Our project stories are being prepared. Approved work will appear here as it is delivered.
              </p>
              <div className="mt-5">
                <Button href="/work" variant="outline" size="sm">
                  View Our Work Policy
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {publishedProjects.map((item, idx) => (
                  <MotionReveal key={item.id} delay={idx * 0.05}>
                    <article className="flex h-full flex-col justify-between rounded-2xl border border-[var(--color-soft-sand)] bg-white p-7">
                      <div>
                        <span className="inline-block rounded-full bg-[var(--color-pale-gold)] px-3 py-1 text-[11px] font-semibold text-[var(--color-dark-brown)]">
                          {item.category}
                        </span>
                        <h3 className="mt-3 text-lg font-bold text-[var(--color-dark-brown)]">
                          <Link href={`/work/${item.slug}`} className="hover:text-[var(--color-brown-gold)]">
                            {item.title}
                          </Link>
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted-brown)]">
                          {item.summary}
                        </p>
                      </div>
                      <div className="mt-5 border-t border-[var(--color-soft-sand)] pt-4">
                        <Link
                          href={`/work/${item.slug}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-brown-gold)] hover:text-[var(--color-dark-brown)]"
                        >
                          Read Case Details
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  </MotionReveal>
                ))}
              </div>
              <div className="mt-10 text-center">
                <Button href="/work" variant="outline">
                  Explore All Published Work
                </Button>
              </div>
            </>
          )}
        </div>
      </section>

      {/* 6. Working Process */}
      <section className="border-b border-[var(--color-soft-sand)] bg-white py-20 md:py-24">
        <div className="section-padding">
          <SectionHeading
            label="How We Work"
            title="A clear, disciplined eight-step delivery process"
            description="Every engagement follows a transparent structure from problem discovery to review and ongoing evaluation."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WORKING_PROCESS.map((stage) => (
              <div
                key={stage.step}
                className="rounded-xl border border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] p-5"
              >
                <span className="font-mono text-xs font-bold text-[var(--color-brown-gold)]">
                  STEP {stage.step}
                </span>
                <h3 className="mt-2 text-base font-bold text-[var(--color-dark-brown)]">
                  {stage.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-muted-brown)]">
                  {stage.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Customer Portal Access */}
      <section className="border-b border-[var(--color-soft-sand)] bg-[var(--color-warm-off-white)] py-14">
        <div className="section-padding">
          <div className="rounded-2xl border border-[var(--color-brown-gold)]/30 bg-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-brown-gold)]">
                Customer &amp; Partner Portal
              </span>
              <h2 className="text-xl font-bold text-[var(--color-dark-brown)] mt-1">
                Collaborate inside your dedicated Eagle workspace
              </h2>
              <p className="text-xs text-[var(--color-muted-brown)] mt-1 max-w-xl">
                Register or sign in to track project milestones, review deliverables, submit structured scope requests, and access sandbox tools.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button href="/signin" variant="secondary" size="md">
                Sign In to Platform
              </Button>
              <Button href="/signup" size="md" className="gap-1.5">
                Create Customer Account
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Interactive Project Discovery & Scoping Estimator */}
      <section className="border-b border-[var(--color-soft-sand)] bg-white py-20 md:py-24">
        <div className="section-padding max-w-6xl mx-auto">
          <ProjectEstimator />
        </div>
      </section>

      {/* 9. Final CTA */}
      <section className="bg-[var(--color-dark-brown)] py-20 text-white">
        <div className="section-padding flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.2em] text-[var(--color-brown-gold)] uppercase">
              Start a Conversation
            </p>
            <h2 className="mt-3 text-3xl font-bold leading-tight md:text-4xl">
              Have a real-world challenge worth solving?
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--color-soft-sand)]/85">
              Share what your organization is working on. Our founding team will review your
              goals honestly and discuss practical next steps.
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Button href="/contact" size="lg" className="gap-2">
              Start a Project
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
