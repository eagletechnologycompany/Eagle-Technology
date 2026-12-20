import type { Request, Response } from "express";
import type { ProjectService } from "../services/project.service";
import { sendError, sendSuccess } from "../utils/response";
import { createProjectSchema, projectMemberSchema, updateProjectSchema } from "../validators/schemas";

export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  listPublic = (_req: Request, res: Response) => {
    const projects = this.projectService.listPublic();
    return sendSuccess(res, { projects }, 200, { count: projects.length });
  };

  getPublicBySlug = (req: Request, res: Response) => {
    const project = this.projectService.getPublicBySlug(String(req.params.slug));
    if (!project) {
      return sendError(res, 404, "NOT_FOUND", "Published project not found.");
    }
    return sendSuccess(res, { project });
  };

  listInternal = (req: Request, res: Response) => {
    const search = typeof req.query.search === "string" ? req.query.search : undefined;
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const page = Math.max(1, Number(req.query.page ?? 1) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 20) || 20));
    const all = this.projectService.listInternal({ search, status });
    const total = all.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const projects = all.slice((page - 1) * limit, page * limit);
    return sendSuccess(res, { projects }, 200, { count: projects.length, total, page, limit, totalPages });
  };

  getInternal = (req: Request, res: Response) => {
    const project = this.projectService.getById(String(req.params.id));
    if (!project) {
      return sendError(res, 404, "NOT_FOUND", "Project not found.");
    }
    return sendSuccess(res, { project });
  };

  create = (req: Request, res: Response) => {
    const parsed = createProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 422, "VALIDATION_ERROR", "Invalid project payload.", parsed.error.flatten());
    }
    const project = this.projectService.create(
      {
        ...parsed.data,
        githubUrl: parsed.data.githubUrl || null,
        liveUrl: parsed.data.liveUrl || null,
        createdBy: req.auth!.userId,
      },
      req.auth!.roleId
    );
    return sendSuccess(res, { project }, 201);
  };

  update = (req: Request, res: Response) => {
    const parsed = updateProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 422, "VALIDATION_ERROR", "Invalid project update.", parsed.error.flatten());
    }
    const updated = this.projectService.update(
      String(req.params.id),
      {
        ...parsed.data,
        githubUrl: parsed.data.githubUrl === "" ? null : parsed.data.githubUrl,
        liveUrl: parsed.data.liveUrl === "" ? null : parsed.data.liveUrl,
      },
      req.auth!.userId,
      req.auth!.roleId
    );
    if (!updated) {
      return sendError(res, 404, "NOT_FOUND", "Project not found.");
    }
    return sendSuccess(res, { project: updated });
  };

  publish = (req: Request, res: Response) => {
    const isFeatured = typeof req.body?.isFeatured === "boolean" ? req.body.isFeatured : undefined;
    const result = this.projectService.publish(
      String(req.params.id),
      req.auth!.userId,
      req.auth!.roleId,
      isFeatured
    );
    if (!result.ok) {
      return sendError(res, result.status, "PUBLISH_FAILED", result.message);
    }
    return sendSuccess(res, { project: result.project });
  };

  unpublish = (req: Request, res: Response) => {
    const result = this.projectService.unpublish(
      String(req.params.id),
      req.auth!.userId,
      req.auth!.roleId
    );
    if (!result.ok) {
      return sendError(res, result.status, "UNPUBLISH_FAILED", result.message);
    }
    return sendSuccess(res, { project: result.project });
  };

  archive = (req: Request, res: Response) => {
    const archived = this.projectService.archive(
      String(req.params.id),
      req.auth!.userId,
      req.auth!.roleId
    );
    if (!archived) {
      return sendError(res, 404, "NOT_FOUND", "Project not found.");
    }
    return sendSuccess(res, { project: archived });
  };

  restore = (req: Request, res: Response) => {
    const restored = this.projectService.restore(
      String(req.params.id),
      req.auth!.userId,
      req.auth!.roleId
    );
    if (!restored) {
      return sendError(res, 404, "NOT_FOUND", "Project not found.");
    }
    return sendSuccess(res, { project: restored });
  };

  softDelete = (req: Request, res: Response) => {
    const ok = this.projectService.softDelete(
      String(req.params.id),
      req.auth!.userId,
      req.auth!.roleId
    );
    if (!ok) {
      return sendError(res, 404, "NOT_FOUND", "Project not found.");
    }
    return sendSuccess(res, { deleted: true });
  };

  assignMember = (req: Request, res: Response) => {
    const parsed = projectMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 422, "VALIDATION_ERROR", "Invalid project member payload.", parsed.error.flatten());
    }
    const members = this.projectService.assignMember(
      String(req.params.id),
      parsed.data.userId,
      parsed.data.roleInProject,
      req.auth!.userId,
      req.auth!.roleId
    );
    if (!members) {
      return sendError(res, 404, "NOT_FOUND", "Project not found.");
    }
    return sendSuccess(res, { members });
  };

  removeMember = (req: Request, res: Response) => {
    const ok = this.projectService.removeMember(
      String(req.params.id),
      String(req.params.userId),
      req.auth!.userId,
      req.auth!.roleId
    );
    if (!ok) {
      return sendError(res, 404, "NOT_FOUND", "Project member assignment not found.");
    }
    return sendSuccess(res, { removed: true });
  };
}
