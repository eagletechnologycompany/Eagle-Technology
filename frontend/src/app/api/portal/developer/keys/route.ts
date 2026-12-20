import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireApiAuth } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { generateId, hashSessionToken } from "@/server/auth/crypto";
import { logAudit } from "@/server/auth/audit";

export async function GET() {
  const auth = await requireApiAuth("developer.access");
  if (!auth.ok) return auth.response;

  const db = getDb();
  const keys = db
    .prepare(
      `SELECT id, key_prefix, label, environment, last_used_at, created_at
       FROM developer_sandbox_keys
       WHERE user_id = ? AND revoked_at IS NULL
       ORDER BY created_at DESC`
    )
    .all(auth.founder.userId);

  return NextResponse.json({ ok: true, keys });
}

export async function POST(req: Request) {
  const auth = await requireApiAuth("developer.access");
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const rawLabel = typeof body?.label === "string" ? body.label.trim() : "";
    const label = (rawLabel || "Integration Sandbox Key").slice(0, 80);

    const db = getDb();
    const id = generateId("key");
    const randomSecret = crypto.randomBytes(16).toString("hex");
    const fullKey = `eag_test_${randomSecret}`;
    const keyPrefix = fullKey.slice(0, 12);
    const keyHash = hashSessionToken(fullKey);
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO developer_sandbox_keys (id, user_id, key_prefix, key_hash, label, environment, created_at)
       VALUES (?, ?, ?, ?, ?, 'sandbox', ?)`
    ).run(id, auth.founder.userId, keyPrefix, keyHash, label, now);

    logAudit(db, {
      actorUserId: auth.founder.userId,
      actorRole: auth.founder.roleId,
      action: "developer.create_key",
      targetType: "developer_sandbox_key",
      targetId: id,
      status: "success",
      details: { keyPrefix, label },
    });

    return NextResponse.json({
      ok: true,
      key: {
        id,
        fullKey,
        keyPrefix,
        label,
        environment: "sandbox",
        createdAt: now,
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to create sandbox key." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const auth = await requireApiAuth("developer.access");
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const keyId = typeof body?.id === "string" ? body.id.trim() : "";
    if (!keyId) {
      return NextResponse.json(
        { ok: false, error: "Key identifier is required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const now = new Date().toISOString();
    const result = db
      .prepare(
        `UPDATE developer_sandbox_keys
         SET revoked_at = ?
         WHERE id = ? AND user_id = ? AND revoked_at IS NULL`
      )
      .run(now, keyId, auth.founder.userId);

    if (result.changes === 0) {
      return NextResponse.json(
        { ok: false, error: "Sandbox key not found or already revoked." },
        { status: 404 }
      );
    }

    logAudit(db, {
      actorUserId: auth.founder.userId,
      actorRole: auth.founder.roleId,
      action: "developer.revoke_key",
      targetType: "developer_sandbox_key",
      targetId: keyId,
      status: "success",
    });

    return NextResponse.json({ ok: true, revokedAt: now });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to revoke sandbox key." },
      { status: 500 }
    );
  }
}
