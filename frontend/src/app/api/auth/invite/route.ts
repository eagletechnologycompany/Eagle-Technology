import { NextResponse } from "next/server";
import { acceptStaffInvitation, verifyStaffInvitation } from "@/server/auth/invitations";
import { checkLoginRateLimit, resetLoginRateLimit } from "@/server/auth/rate-limit";
import { getSessionCookieOptions, SESSION_COOKIE_NAME } from "@/server/auth/session";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token") ?? "";
  const result = verifyStaffInvitation(token);

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error, code: result.code },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    invitation: {
      recipientEmail: result.invitation.recipientEmail,
      roleId: result.invitation.roleId,
      roleTitle: result.invitation.roleTitle,
      expiresAt: result.invitation.expiresAt,
    },
  });
}

export async function POST(request: Request) {
  let body: {
    token?: unknown;
    username?: unknown;
    password?: unknown;
    confirmPassword?: unknown;
    displayLabel?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request payload." }, { status: 400 });
  }

  const token = typeof body.token === "string" ? body.token : "";
  const username = typeof body.username === "string" ? body.username : "";
  const password = typeof body.password === "string" ? body.password : "";
  const confirmPassword =
    typeof body.confirmPassword === "string" ? body.confirmPassword : undefined;
  const displayLabel = typeof body.displayLabel === "string" ? body.displayLabel : undefined;

  if (!token || !username || !password) {
    return NextResponse.json(
      { ok: false, error: "Invitation token, username, and password are required." },
      { status: 400 }
    );
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    return NextResponse.json(
      { ok: false, error: "Passwords do not match." },
      { status: 400 }
    );
  }

  const rateKey = `invite:${username.trim().toLowerCase()}`;
  const rate = checkLoginRateLimit(rateKey);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Too many attempts. Please wait ${rate.retryAfterSeconds} seconds.`,
      },
      { status: 429 }
    );
  }

  const result = acceptStaffInvitation({
    rawToken: token,
    username,
    password,
    displayLabel,
    userAgent: request.headers.get("user-agent") ?? "",
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }

  resetLoginRateLimit(rateKey);

  const response = NextResponse.json({
    ok: true,
    founder: {
      userId: result.founder.userId,
      username: result.founder.username,
      roleId: result.founder.roleId,
      roleTitle: result.founder.roleTitle,
      displayLabel: result.founder.displayLabel,
    },
  });

  response.cookies.set(
    SESSION_COOKIE_NAME,
    result.cookieValue,
    getSessionCookieOptions(result.founder.expiresAt)
  );

  return response;
}
