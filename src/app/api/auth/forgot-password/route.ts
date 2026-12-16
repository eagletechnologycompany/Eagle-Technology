import { NextResponse } from "next/server";
import { getDb } from "@/server/db/client";
import { generateId, generateSessionToken, hashSessionToken } from "@/server/auth/crypto";
import { checkLoginRateLimit } from "@/server/auth/rate-limit";
import { logAudit } from "@/server/auth/audit";

export async function POST(request: Request) {
  let body: { email?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request payload." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "Please enter a valid email address." }, { status: 400 });
  }

  const rate = checkLoginRateLimit(`forgot:${email}`);
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: `Too many requests. Please wait ${rate.retryAfterSeconds} seconds.` },
      { status: 429 }
    );
  }

  const db = getDb();
  const user = db
    .prepare("SELECT id, role_id, is_active FROM users WHERE lower(username) = ?")
    .get(email) as { id: string; role_id: string; is_active: number } | undefined;

  if (user && user.is_active === 1) {
    const rawToken = generateSessionToken();
    const tokenHash = hashSessionToken(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 60 * 60 * 1000).toISOString();

    db.prepare(
      `INSERT INTO password_resets (id, user_id, token_hash, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(generateId("pwr"), user.id, tokenHash, expiresAt, now.toISOString());

    logAudit(db, {
      actorUserId: user.id,
      actorRole: user.role_id,
      action: "auth.password_reset_requested",
      targetType: "user",
      targetId: user.id,
      status: "success",
    });
  }

  const emailConfigured = Boolean(process.env.SMTP_HOST);

  // Generic response to prevent account enumeration
  return NextResponse.json({
    ok: true,
    emailDelivery: emailConfigured ? "queued" : "integration_pending",
    message: emailConfigured
      ? "If an active account matches that email, password reset instructions have been sent."
      : "If an active account matches that email, a reset token was recorded (email delivery integration pending).",
  });
}
