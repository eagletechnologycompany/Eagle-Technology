import { NextResponse } from "next/server";
import { requireApiAuth } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { generateId } from "@/server/auth/crypto";
import { logAudit } from "@/server/auth/audit";

export async function GET() {
  const auth = await requireApiAuth("portal.view");
  if (!auth.ok) return auth.response;

  const db = getDb();
  const isClient = auth.founder.roleId === "client";
  const requests = db
    .prepare(
      `SELECT r.*, u.display_label as requester_name, p.name as project_name
       FROM client_requests r
       JOIN users u ON u.id = r.client_user_id
       LEFT JOIN projects p ON p.id = r.project_id
       ${isClient ? "WHERE r.client_user_id = ?" : ""}
       ORDER BY r.created_at DESC`
    )
    .all(...(isClient ? [auth.founder.userId] : []));

  return NextResponse.json({ ok: true, requests });
}

const ALLOWED_TYPES = new Set(["feature", "change_request", "bug", "consultation", "general"]);
const ALLOWED_PRIORITIES = new Set(["low", "medium", "high", "urgent"]);

export async function POST(req: Request) {
  const auth = await requireApiAuth("portal.requests");
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const { title, type, priority, details, projectId } = body as {
      title?: unknown;
      type?: unknown;
      priority?: unknown;
      details?: unknown;
      projectId?: unknown;
    };

    if (
      typeof title !== "string" ||
      typeof details !== "string" ||
      typeof type !== "string" ||
      !title.trim() ||
      !details.trim() ||
      !ALLOWED_TYPES.has(type)
    ) {
      return NextResponse.json(
        { ok: false, error: "Valid title, request type, and details are required." },
        { status: 400 }
      );
    }

    const safePriority =
      typeof priority === "string" && ALLOWED_PRIORITIES.has(priority) ? priority : "medium";
    const safeTitle = title.trim().slice(0, 160);
    const safeDetails = details.trim().slice(0, 4000);
    const safeProjectId = typeof projectId === "string" && projectId.trim() ? projectId.trim() : null;

    const db = getDb();
    const id = generateId("req");
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO client_requests (id, client_user_id, project_id, title, type, priority, details, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'received', ?, ?)`
    ).run(
      id,
      auth.founder.userId,
      safeProjectId,
      safeTitle,
      type,
      safePriority,
      safeDetails,
      now,
      now
    );

    logAudit(db, {
      actorUserId: auth.founder.userId,
      actorRole: auth.founder.roleId,
      action: "request.create",
      targetType: "client_request",
      targetId: id,
      status: "success",
      details: { title: safeTitle, type, priority: safePriority },
    });

    return NextResponse.json({ ok: true, id, createdAt: now });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to submit request at this time." },
      { status: 500 }
    );
  }
}
