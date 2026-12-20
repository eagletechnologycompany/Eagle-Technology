import type { Request, Response } from "express";
import type { TaskService } from "../services/task.service";
import { sendError, sendSuccess } from "../utils/response";
import { createTaskSchema, updateTaskSchema } from "../validators/schemas";

export class TaskController {
  constructor(private readonly service: TaskService) {}

  list = (req: Request, res: Response) => {
    const projectId = typeof req.query.projectId === "string" ? req.query.projectId : undefined;
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const assigneeId = typeof req.query.assigneeId === "string" ? req.query.assigneeId : undefined;
    const tasks = this.service.list({ projectId, status, assigneeId });
    return sendSuccess(res, { tasks }, 200, { total: tasks.length });
  };

  getOne = (req: Request, res: Response) => {
    const task = this.service.getById(String(req.params.id));
    if (!task) return sendError(res, 404, "NOT_FOUND", "Task not found.");
    return sendSuccess(res, { task });
  };

  create = (req: Request, res: Response) => {
    const parsed = createTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 422, "VALIDATION_ERROR", "Invalid task data.", parsed.error.flatten());
    }
    const task = this.service.create(parsed.data, req.auth!);
    return sendSuccess(res, { task }, 201);
  };

  update = (req: Request, res: Response) => {
    const parsed = updateTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 422, "VALIDATION_ERROR", "Invalid task update.", parsed.error.flatten());
    }
    const task = this.service.update(String(req.params.id), parsed.data, req.auth!);
    if (!task) return sendError(res, 404, "NOT_FOUND", "Task not found.");
    return sendSuccess(res, { task });
  };

  remove = (req: Request, res: Response) => {
    const ok = this.service.softDelete(String(req.params.id), req.auth!);
    if (!ok) return sendError(res, 404, "NOT_FOUND", "Task not found.");
    return sendSuccess(res, { deleted: true });
  };
}
