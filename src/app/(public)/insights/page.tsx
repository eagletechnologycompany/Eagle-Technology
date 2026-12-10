import React from "react";
import type { Metadata } from "next";
import { BookOpen, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Insights",
  description:
    "Engineering notes, digital transformation perspectives, and AI automation insights from Eagle Technology.",
};

export default function InsightsPage() {
  const approvedArticles: Array<{
    id: string;
    category: string;
    title: string;
    summary: string;
  }> = [];

  return (
    <>
      <PageHeader
        eyebrow="Insights"
        title="Practical thinking on software, design, and automation"
        description="Published engineering notes and digital transformation insights appear here once formally reviewed and approved."
        badge="Editorial Publication"
      />

      <section className="bg-[var(--color-warm-off-white)] py-16 md:py-24">
        <div className="section-padding">
          {approvedArticles.length === 0 ? (
            <div className="mx-auto max-w-2xl rounded-2xl border border-[var(--color-soft-sand)] bg-white p-10 text-center shadow-xs">
              <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-pale-gold)] text-[var(--color-dark-brown)]">
                <BookOpen className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-bold text-[var(--color-dark-brown)]">
                Editorial Insights Coming Soon
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted-brown)]">
                No articles have been published yet. Approved engineering, design, and automation notes will be released here as our team documents real delivery work.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button href="/solutions" variant="outline" size="md">
                  Explore Solutions
                </Button>
                <Button href="/contact" size="md" className="gap-2">
                  Contact Eagle Technology
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
