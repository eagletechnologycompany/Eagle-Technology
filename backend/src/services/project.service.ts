import type { DatabaseSync } from "node:sqlite";
import { AuditRepository } from "../repositories/audit.repository";
import { ProjectRepository } from "../repositories/project.repository";

export class ProjectService {
  private readonly projects: ProjectRepository;
  private readonly audit: AuditRepository;

  constructor(db: DatabaseSync) {
    this.projects = new ProjectRepository(db);
    this.audit = new AuditRepository(db);
  }

  listInternal(filters?: { search?: string; status?: string }) {
    return this.projects.listInternal(filters);
  }

  listPublic() {
    return this.projects.listPublishedPublic();
  }

  getPublicBySlug(slug: string) {
    return this.projects.findPublishedBySlug(slug);
  }

  getById(id: string) {
    return this.projects.findById(id);
  }

  create(
    input: Parameters<ProjectRepository["create"]>[0],
    actorRole: string
  ) {
    const project = this.projects.create(input);
    this.audit.log({
      actorUserId: input.createdBy,
      actorRole,
      action: "project.created",
      targetType: "project",
      targetId: project.id,
      status: "success",
      details: { title: project.title },
    });
    return project;
  }

  update(
    id: string,
    patch: Parameters<ProjectRepository["update"]>[1],
    actorUserId: string,
    actorRole: string
  ) {
    const updated = this.projects.update(id, patch, actorUserId);
    if (!updated) return null;
    this.audit.log({
      actorUserId,
      actorRole,
      action: "project.updated",
      targetType: "project",
      targetId: id,
      status: "success",
    });
    return updated;
  }

  publish(id: string, actorUserId: string, actorRole: string, isFeatured?: boolean) {
    const existing = this.projects.findById(id);
    if (!existing) {
      return { ok: false as const, status: 404, message: "Project not found." };
    }
    if (!existing.title || !existing.summary || !existing.problem || !existing.solution) {
      return {
        ok: false as const,
        status: 400,
        message: "Title, summary, problem, and solution are required before publishing.",
      };
    }
    const published = this.projects.publish(id, actorUserId, isFeatured);
    this.audit.log({
      actorUserId,
      actorRole,
      action: "project.published",
      targetType: "project",
      targetId: id,
      status: "success",
      details: { slug: published?.slug },
    });
    return { ok: true as const, project: published! };
  }

  unpublish(id: string, actorUserId: string, actorRole: string) {
    const existing = this.projects.findById(id);
    if (!existing) {
      return { ok: false as const, status: 404, message: "Project not found." };
    }
    const unpublished = this.projects.unpublish(id, actorUserId);
    this.audit.log({
      actorUserId,
      actorRole,
      action: "project.unpublished",
      targetType: "project",
      targetId: id,
      status: "success",
    });
    return { ok: true as const, project: unpublished! };
  }

  archive(id: string, actorUserId: string, actorRole: string) {
    const archived = this.projects.archive(id, actorUserId);
    if (!archived) return null;
    this.audit.log({
      actorUserId,
      actorRole,
      action: "project.archived",
      targetType: "project",
      targetId: id,
      status: "success",
    });
    return archived;
  }

  restore(id: string, actorUserId: string, actorRole: string) {
    const restored = this.projects.restore(id, actorUserId);
    if (!restored) return null;
    this.audit.log({
      actorUserId,
      actorRole,
      action: "project.restored",
      targetType: "project",
      targetId: id,
      status: "success",
    });
    return restored;
  }

  softDelete(id: string, actorUserId: string, actorRole: string): boolean {
    const ok = this.projects.softDelete(id, actorUserId);
    if (ok) {
      this.audit.log({
        actorUserId,
        actorRole,
        action: "project.deleted",
        targetType: "project",
        targetId: id,
        status: "success",
      });
    }
    return ok;
  }

  assignMember(
    projectId: string,
    userId: string,
    roleInProject: string,
    actorUserId: string,
    actorRole: string
  ) {
    const project = this.projects.findById(projectId);
    if (!project) return null;
    this.projects.assignMember(projectId, userId, roleInProject);
    this.audit.log({
      actorUserId,
      actorRole,
      action: "project.member_assigned",
      targetType: "project",
      targetId: projectId,
      status: "success",
      details: { userId, roleInProject },
    });
    return this.projects.listMembers(projectId);
  }

  removeMember(
    projectId: string,
    userId: string,
    actorUserId: string,
    actorRole: string
  ) {
    const ok = this.projects.removeMember(projectId, userId);
    if (ok) {
      this.audit.log({
        actorUserId,
        actorRole,
        action: "project.member_removed",
        targetType: "project",
        targetId: projectId,
        status: "success",
        details: { userId },
      });
    }
    return ok;
  }
}
