import { NextResponse } from "next/server";
import { validateContactPayload } from "@/lib/contact-validation";
import { getDb } from "@/server/db/client";
import { SqliteInquiryRepository } from "@/server/repositories/inquiry-repository";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { ok: false, message: "Request payload must be an object." },
      { status: 400 }
    );
  }

  // Anti-bot honeypot check
  const rawBody = body as Record<string, unknown>;
  if (typeof rawBody.website === "string" && rawBody.website.trim().length > 0) {
    return NextResponse.json(
      {
        ok: true,
        mode: "filtered",
        message: "Thank you. Your inquiry has been received.",
      },
      { status: 200 }
    );
  }

  const { valid, errors, sanitized } = validateContactPayload(
    body as Record<string, string>
  );

  if (!valid) {
    return NextResponse.json(
      {
        ok: false,
        message: "Please review the highlighted fields.",
        errors,
      },
      { status: 422 }
    );
  }

  const repo = new SqliteInquiryRepository(getDb());
  const saved = repo.create({
    fullName: sanitized.fullName,
    organization: sanitized.organization,
    email: sanitized.email,
    phone: sanitized.phone,
    subject: sanitized.subject,
    service: sanitized.service,
    currentProblem: sanitized.currentProblem,
    desiredOutcome: sanitized.desiredOutcome,
    timeline: sanitized.timeline,
    budgetRange: sanitized.budgetRange,
    description: sanitized.description,
    referralSource: sanitized.referralSource,
  });

  // NOTE: Official email transport (e.g. SMTP / Resend) will be wired via
  // environment variables once the founding team provisions the official domain.
  const isMailConfigured = Boolean(process.env.CONTACT_RECIPIENT_EMAIL);

  return NextResponse.json(
    {
      ok: true,
      mode: isMailConfigured ? "configured" : "preview-placeholder",
      inquiry: {
        id: saved.id,
        fullName: sanitized.fullName,
        organization: sanitized.organization,
        service: sanitized.service,
        subject: sanitized.subject,
        receivedAt: saved.created_at,
      },
      message: isMailConfigured
        ? "Thank you. Your inquiry has been received by the Eagle Technology team."
        : "Your inquiry passed validation in preview mode. Official email forwarding is pending domain and SMTP configuration.",
    },
    { status: 200 }
  );
}
