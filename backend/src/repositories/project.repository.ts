import type { DatabaseSync } from "node:sqlite";
import type { ProjectRecord, PublicationStatus } from "../models/types";
import { generateId } from "../utils/crypto";

interface RawProjectRow {
  id: string;
  title: string;
  slug: string | null;
  category: string;
  summary: string;
  problem: string;
  solution: string;
  impact: string;
  image_url: string | null;
  github_url: string | null;
  live_url: string | null;
  technologies_json: string;
  status: string;
  is_featured: number;
  is_public: number;
  publication_status: PublicationStatus;
  published_at: string | null;
  archived_at: string | null;
  created_by: string | null;
  updated_by: string | null;
  published_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "project"
  );
}

function parseTech(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function mapProject(row: RawProjectRow): ProjectRecord {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug ?? row.id,
    category: row.category,
    summary: row.summary,
    problem: row.problem,
    solution: row.solution,
    impact: row.impact,
    imageUrl: row.image_url,
    githubUrl: row.github_url,
    liveUrl: row.live_url,
    technologies: parseTech(row.technologies_json),
    status: row.status,
    isFeatured: row.is_featured === 1,
    isPublic: row.is_public === 1,
    publicationStatus: row.publication_status,
    publishedAt: row.published_at,
    archivedAt: row.archived_at,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
    publishedBy: row.published_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export class ProjectRepository {
  constructor(private readonly db: DatabaseSync) {}

  listInternal(filters?: { search?: string; status?: string }): ProjectRecord[] {
    const rows = this.db
      .prepare("SELECT * FROM projects WHERE deleted_at IS NULL ORDER BY updated_at DESC")
      .all() as unknown as RawProjectRow[];
    let mapped = rows.map(mapProject);
    if (filters?.status) {
      mapped = mapped.filter(
        (p) => p.status === filters.status || p.publicationStatus === filters.status
      );
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      mapped = mapped.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.summary.toLowerCase().includes(q)
      );
    }
    return mapped;
  }

  listPublishedPublic(): ProjectRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM projects
         WHERE is_public = 1 AND publication_status = 'published' AND deleted_at IS NULL AND archived_at IS NULL
         ORDER BY is_featured DESC, published_at DESC`
      )
      .all() as unknown as RawProjectRow[];
    return rows.map(mapProject);
  }

  findById(id: string): ProjectRecord | null {
    const row = this.db
      .prepare("SELECT * FROM projects WHERE id = ? AND deleted_at IS NULL")
      .get(id) as RawProjectRow | undefined;
    return row ? mapProject(row) : null;
  }

  findPublishedBySlug(slug: string): ProjectRecord | null {
    const row = this.db
      .prepare(
        `SELECT * FROM projects
         WHERE slug = ? AND is_public = 1 AND publication_status = 'published' AND deleted_at IS NULL AND archived_at IS NULL`
      )
      .get(slug) as RawProjectRow | undefined;
    return row ? mapProject(row) : null;
  }

  create(input: {
    title: string;
    category: string;
    summary: string;
    problem: string;
    solution: string;
    impact?: string;
    imageUrl?: string | null;
    githubUrl?: string | null;
    liveUrl?: string | null;
    technologies?: string[];
    status?: string;
    createdBy: string;
  }): ProjectRecord {
    const id = generateId("prj");
    const now = new Date().toISOString();
    const baseSlug = slugify(input.title);
    const existingSlug = this.db.prepare("SELECT id FROM projects WHERE slug = ?").get(baseSlug);
    const slug = existingSlug ? `${baseSlug}-${id.slice(-4)}` : baseSlug;

    this.db
      .prepare(
        `INSERT INTO projects (
          id, title, slug, category, summary, problem, solution, impact,
          image_url, github_url, live_url, technologies_json, status,
          is_featured, is_public, publication_status, created_by, updated_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 'draft', ?, ?, ?, ?)`
      )
      .run(
        id,
        input.title.trim(),
        slug,
        input.category.trim(),
        input.summary.trim(),
        input.problem.trim(),
        input.solution.trim(),
        (input.impact ?? "").trim(),
        input.imageUrl ?? null,
        input.githubUrl ?? null,
        input.liveUrl ?? null,
        JSON.stringify(input.technologies ?? []),
        input.status ?? "draft",
        input.createdBy,
        input.createdBy,
        now,
        now
      );

    return this.findById(id)!;
  }

  update(
    id: string,
    patch: Partial<{
      title: string;
      category: string;
      summary: string;
      problem: string;
      solution: string;
      impact: string;
      imageUrl: string | null;
      githubUrl: string | null;
      liveUrl: string | null;
      technologies: string[];
      status: string;
      isFeatured: boolean;
    }>,
    updatedBy: string
  ): ProjectRecord | null {
    const existing = this.findById(id);
    if (!existing) return null;
    const now = new Date().toISOString();

    this.db
      .prepare(
        `UPDATE projects SET
          title = ?, category = ?, summary = ?, problem = ?, solution = ?, impact = ?,
          image_url = ?, github_url = ?, live_url = ?, technologies_json = ?,
          status = ?, is_featured = ?, updated_by = ?, updated_at = ?
         WHERE id = ? AND deleted_at IS NULL`
      )
      .run(
        patch.title?.trim() ?? existing.title,
        patch.category?.trim() ?? existing.category,
        patch.summary?.trim() ?? existing.summary,
        patch.problem?.trim() ?? existing.problem,
        patch.solution?.trim() ?? existing.solution,
        patch.impact?.trim() ?? existing.impact,
        patch.imageUrl !== undefined ? patch.imageUrl : existing.imageUrl,
        patch.githubUrl !== undefined ? patch.githubUrl : existing.githubUrl,
        patch.liveUrl !== undefined ? patch.liveUrl : existing.liveUrl,
        patch.technologies ? JSON.stringify(patch.technologies) : JSON.stringify(existing.technologies),
        patch.status ?? existing.status,
        patch.isFeatured !== undefined ? (patch.isFeatured ? 1 : 0) : existing.isFeatured ? 1 : 0,
        updatedBy,
        now,
        id
      );

    return this.findById(id);
  }

  publish(id: string, actorUserId: string, isFeatured?: boolean): ProjectRecord | null {
    const existing = this.findById(id);
    if (!existing) return null;
    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE projects SET
          is_public = 1,
          publication_status = 'published',
          published_at = ?,
          published_by = ?,
          archived_at = NULL,
          is_featured = ?,
          updated_by = ?,
          updated_at = ?
         WHERE id = ? AND deleted_at IS NULL`
      )
      .run(
        now,
        actorUserId,
        isFeatured !== undefined ? (isFeatured ? 1 : 0) : existing.isFeatured ? 1 : 0,
        actorUserId,
        now,
        id
      );
    return this.findById(id);
  }

  unpublish(id: string, actorUserId: string): ProjectRecord | null {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE projects SET
          is_public = 0,
          publication_status = 'draft',
          updated_by = ?,
          updated_at = ?
         WHERE id = ? AND deleted_at IS NULL`
      )
      .run(actorUserId, now, id);
    return this.findById(id);
  }

  archive(id: string, actorUserId: string): ProjectRecord | null {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE projects SET
          archived_at = ?,
          is_public = 0,
          publication_status = 'archived',
          updated_by = ?,
          updated_at = ?
         WHERE id = ? AND deleted_at IS NULL`
      )
      .run(now, actorUserId, now, id);
    return this.findById(id);
  }

  restore(id: string, actorUserId: string): ProjectRecord | null {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE projects SET
          archived_at = NULL,
          publication_status = 'draft',
          updated_by = ?,
          updated_at = ?
         WHERE id = ? AND deleted_at IS NULL`
      )
      .run(actorUserId, now, id);
    return this.findById(id);
  }

  softDelete(id: string, actorUserId: string): boolean {
    const now = new Date().toISOString();
    const res = this.db
      .prepare(
        `UPDATE projects SET
          deleted_at = ?,
          is_public = 0,
          publication_status = 'archived',
          updated_by = ?,
          updated_at = ?
         WHERE id = ? AND deleted_at IS NULL`
      )
      .run(now, actorUserId, now, id);
    return Number(res.changes ?? 0) > 0;
  }

  assignMember(projectId: string, userId: string, roleInProject = "contributor"): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO project_members (project_id, user_id, role_in_project, assigned_at)
         VALUES (?, ?, ?, ?)`
      )
      .run(projectId, userId, roleInProject, new Date().toISOString());
  }

  removeMember(projectId: string, userId: string): boolean {
    const res = this.db
      .prepare("DELETE FROM project_members WHERE project_id = ? AND user_id = ?")
      .run(projectId, userId);
    return Number(res.changes ?? 0) > 0;
  }

  listMembers(projectId: string) {
    return this.db
      .prepare(
        `SELECT pm.user_id as userId, pm.role_in_project as roleInProject, pm.assigned_at as assignedAt, u.display_label as displayLabel, u.role_id as roleId
         FROM project_members pm
         JOIN users u ON u.id = pm.user_id
         WHERE pm.project_id = ?`
      )
      .all(projectId);
  }
}
