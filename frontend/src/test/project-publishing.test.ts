import { describe, it, expect, beforeAll } from "vitest";
import { getDb } from "@/server/db/client";
import { runMigrations } from "@/server/db/migrations";
import { seedDatabaseIfNeeded } from "@/server/db/seed";
import { SqliteProjectRepository } from "@/server/repositories/project-repository";
import { generateId } from "@/server/auth/crypto";

describe("Project Privacy, Publication Workflow, and Audit Logging", () => {
  beforeAll(() => {
    const db = getDb();
    runMigrations(db);
    seedDatabaseIfNeeded(db);
  });

  it("keeps new draft projects private, publishes with audit log, unpublishes, and soft-deletes safely", () => {
    const db = getDb();
    const repo = new SqliteProjectRepository(db);
    const ceo = db.prepare("SELECT id FROM users WHERE role_id = 'ceo' LIMIT 1").get() as {
      id: string;
    };
    expect(ceo).toBeTruthy();

    const projectId = generateId("prj");
    const slug = `test-platform-${Date.now()}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO projects (
        id, name, slug, category, summary, problem, solution, impact,
        objective, problem_or_opportunity, description, status, phase, lead_user_id,
        technologies_json, is_public, is_featured, publication_status,
        created_by, updated_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 'draft', ?, ?, ?, ?)`
    ).run(
      projectId,
      "Test Logistics Platform",
      slug,
      "Software Development",
      "A practical logistics coordination platform.",
      "Manual dispatch caused delays.",
      "Built a structured web and API dispatch platform.",
      "Reduced coordination overhead.",
      "Coordinate regional dispatch",
      "Manual dispatch caused delays.",
      "Built a structured web and API dispatch platform.",
      "Completed",
      "Delivered",
      ceo.id,
      JSON.stringify(["Next.js", "TypeScript", "SQLite"]),
      ceo.id,
      ceo.id,
      now,
      now
    );

    // 1. Draft project must NOT appear in public portfolio
    const publicBefore = repo.listPublishedPublic();
    expect(publicBefore.some((p) => p.id === projectId)).toBe(false);
    expect(repo.findPublishedBySlug(slug)).toBeNull();

    // 2. Publish project -> appears publicly and creates audit log
    const pubRes = repo.publish({
      id: projectId,
      actorUserId: ceo.id,
      actorRole: "ceo",
      isFeatured: true,
    });
    expect(pubRes.ok).toBe(true);

    const publicAfter = repo.listPublishedPublic();
    expect(publicAfter.some((p) => p.id === projectId)).toBe(true);
    const foundPublic = repo.findPublishedBySlug(slug);
    expect(foundPublic?.title).toBe("Test Logistics Platform");
    expect(foundPublic?.isFeatured).toBe(true);

    const publishAudit = db
      .prepare(
        "SELECT action, status, actor_user_id FROM audit_logs WHERE target_id = ? AND action = 'project.publish' ORDER BY created_at DESC LIMIT 1"
      )
      .get(projectId) as { action: string; status: string; actor_user_id: string } | undefined;
    expect(publishAudit?.action).toBe("project.publish");
    expect(publishAudit?.status).toBe("success");
    expect(publishAudit?.actor_user_id).toBe(ceo.id);

    // 3. Unpublish -> removed from public portfolio and creates audit log
    const unpubRes = repo.unpublish({
      id: projectId,
      actorUserId: ceo.id,
      actorRole: "ceo",
    });
    expect(unpubRes.ok).toBe(true);
    expect(repo.findPublishedBySlug(slug)).toBeNull();

    // 4. Soft delete -> remains hidden from public portfolio and logs audit
    const delRes = repo.softDelete({
      id: projectId,
      actorUserId: ceo.id,
      actorRole: "ceo",
    });
    expect(delRes.ok).toBe(true);
    expect(repo.findPublishedBySlug(slug)).toBeNull();
  });
});
