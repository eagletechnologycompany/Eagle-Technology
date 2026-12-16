import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/server/db/client";
import { requireFounderApiAuth } from "@/server/auth/session";
import { SqliteProjectRepository } from "@/server/repositories/project-repository";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireFounderApiAuth("project.publish");
  if (!auth.ok) return auth.response;

  const { id } = await params;
  let body: { isFeatured?: unknown } = {};
  try {
    body = (await request.json()) as { isFeatured?: unknown };
  } catch {
    body = {};
  }

  const repo = new SqliteProjectRepository(getDb());
  const result = repo.publish({
    id,
    actorUserId: auth.founder.userId,
    actorRole: auth.founder.roleId,
    isFeatured: typeof body.isFeatured === "boolean" ? body.isFeatured : undefined,
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }

  revalidatePath("/work");
  revalidatePath("/");
  return NextResponse.json({ ok: true, project: result.project });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireFounderApiAuth("project.publish");
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const repo = new SqliteProjectRepository(getDb());
  const result = repo.unpublish({
    id,
    actorUserId: auth.founder.userId,
    actorRole: auth.founder.roleId,
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }

  revalidatePath("/work");
  revalidatePath("/");
  return NextResponse.json({ ok: true, project: result.project });
}
