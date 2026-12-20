import type { DatabaseSync } from "node:sqlite";
import { logActivity, logAudit } from "@/server/auth/audit";
import type {
  ProjectEntity,
  ProjectRepository,
  PublicProjectDTO,
} from "./types";

function parseStringArray(json: string | null | undefined): string[] {
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export function slugifyProjectTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function toPublicDTO(row: ProjectEntity): PublicProjectDTO {
  return {
    id: row.id,
    title: row.name,
    slug: row.slug || slugifyProjectTitle(row.name),
    category: row.category || "Software Development",
    summary: row.summary || row.objective,
    problem: row.problem || row.problem_or_opportunity,
    solution: row.solution || row.description,
    impact: row.impact || "",
    imageUrl: row.image_url || "",
    githubUrl: row.github_url || "",
    liveUrl: row.live_url || "",
    technologies: parseStringArray(row.technologies_json),
    isFeatured: Boolean(row.is_featured),
    publishedAt: row.published_at,
  };
}

function isSafeHttpUrl(url: string): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export class SqliteProjectRepository implements ProjectRepository {
  constructor(private readonly db: DatabaseSync) {}

  listPublishedPublic(): PublicProjectDTO[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM projects
         WHERE is_public = 1
           AND publication_status = 'published'
           AND deleted_at IS NULL
           AND archived_at IS NULL
         ORDER BY is_featured DESC, published_at DESC, updated_at DESC`
      )
      .all() as unknown as ProjectEntity[];
    return rows.map(toPublicDTO);
  }

  findPublishedBySlug(slug: string): PublicProjectDTO | null {
    const row = this.db
      .prepare(
        `SELECT * FROM projects
         WHERE slug = ?
           AND is_public = 1
           AND publication_status = 'published'
           AND deleted_at IS NULL
           AND archived_at IS NULL
         LIMIT 1`
      )
      .get(slug) as unknown as ProjectEntity | undefined;
    return row ? toPublicDTO(row) : null;
  }

  findById(id: string): ProjectEntity | null {
    const row = this.db
      .prepare("SELECT * FROM projects WHERE id = ? AND deleted_at IS NULL")
      .get(id) as unknown as ProjectEntity | undefined;
    return row ?? null;
  }

  publish(params: {
    id: string;
    actorUserId: string;
    actorRole: string;
    isFeatured?: boolean;
  }): { ok: true; project: ProjectEntity } | { ok: false; error: string } {
    const existing = this.findById(params.id);
    if (!existing) {
      return { ok: false, error: "Project not found." };
    }
    if (existing.archived_at) {
      return { ok: false, error: "Archived projects cannot be published. Restore first." };
    }

    const summary = (existing.summary || existing.objective || "").trim();
    const problem = (existing.problem || existing.problem_or_opportunity || "").trim();
    const solution = (existing.solution || existing.description || "").trim();
    const slug = (existing.slug || slugifyProjectTitle(existing.name)).trim();

    if (!existing.name.trim() || !slug || !summary || !problem || !solution) {
      return {
        ok: false,
        error:
          "Required publication fields are incomplete (title, slug, summary, problem, and solution are required).",
      };
    }

    if (!isSafeHttpUrl(existing.github_url) || !isSafeHttpUrl(existing.live_url)) {
      return {
        ok: false,
        error: "GitHub URL and Live URL must use valid http:// or https:// links.",
      };
    }

    const slugConflict = this.db
      .prepare("SELECT id FROM projects WHERE slug = ? AND id != ?")
      .get(slug, existing.id);
    if (slugConflict) {
      return {
        ok: false,
        error: `Slug "${slug}" is already used by another project.`,
      };
    }

    const now = new Date().toISOString();
    const featured =
      params.isFeatured !== undefined ? (params.isFeatured ? 1 : 0) : existing.is_featured;

    this.db
      .prepare(
        `UPDATE projects
         SET slug = ?, summary = ?, problem = ?, solution = ?,
             is_public = 1, is_featured = ?, publication_status = 'published',
             published_at = COALESCE(published_at, ?),
             published_by = ?, updated_by = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        slug,
        summary,
        problem,
        solution,
        featured,
        now,
        params.actorUserId,
        params.actorUserId,
        now,
        existing.id
      );

    logActivity(this.db, {
      actorUserId: params.actorUserId,
      entityType: "project",
      entityId: existing.id,
      action: "published",
      summary: `Published project "${existing.name}" to public Our Work`,
    });

    logAudit(this.db, {
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      action: "project.publish",
      targetType: "project",
      targetId: existing.id,
      status: "success",
      details: { slug, isFeatured: Boolean(featured) },
    });

    return { ok: true, project: this.findById(existing.id)! };
  }

  unpublish(params: {
    id: string;
    actorUserId: string;
    actorRole: string;
  }): { ok: true; project: ProjectEntity } | { ok: false; error: string } {
    const existing = this.findById(params.id);
    if (!existing) {
      return { ok: false, error: "Project not found." };
    }

    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE projects
         SET is_public = 0, publication_status = 'draft', updated_by = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(params.actorUserId, now, existing.id);

    logActivity(this.db, {
      actorUserId: params.actorUserId,
      entityType: "project",
      entityId: existing.id,
      action: "unpublished",
      summary: `Unpublished project "${existing.name}" from public Our Work`,
    });

    logAudit(this.db, {
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      action: "project.unpublish",
      targetType: "project",
      targetId: existing.id,
      status: "success",
    });

    return { ok: true, project: this.findById(existing.id)! };
  }

  softDelete(params: {
    id: string;
    actorUserId: string;
    actorRole: string;
  }): { ok: true } | { ok: false; error: string } {
    const existing = this.findById(params.id);
    if (!existing) {
      return { ok: false, error: "Project not found." };
    }

    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE projects
         SET is_public = 0, publication_status = 'archived', deleted_at = ?, updated_by = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(now, params.actorUserId, now, existing.id);

    logActivity(this.db, {
      actorUserId: params.actorUserId,
      entityType: "project",
      entityId: existing.id,
      action: "deleted",
      summary: `Soft-deleted project "${existing.name}"`,
    });

    logAudit(this.db, {
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      action: "project.delete",
      targetType: "project",
      targetId: existing.id,
      status: "success",
    });

    return { ok: true };
  }
}
