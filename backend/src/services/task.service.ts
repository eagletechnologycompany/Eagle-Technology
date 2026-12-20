import type { DatabaseSync } from "node:sqlite";
import type { TaskRecord } from "../models/types";
import { AuditRepository } from "../repositories/audit.repository";
import { TaskRepository } from "../repositories/task.repository";

export class TaskService {
  private readonly tasks: TaskRepository;
  private readonly audit: AuditRepository;

  constructor(db: DatabaseSync) {
    this.tasks = new TaskRepository(db);
    this.audit = new AuditRepository(db);
  }

  list(filters?: { projectId?: string; status?: string; assigneeId?: string }) {
    return this.tasks.list(filters);
  }

  getById(id: string) {
    return this.tasks.findById(id);
  }

  create(
    input: {
      projectId?: string | null;
      title: string;
      description?: string;
      assigneeId?: string | null;
      priority?: TaskRecord["priority"];
      status?: TaskRecord["status"];
      dueDate?: string | null;
      blockerNote?: string | null;
      isCustomerVisible?: boolean;
    },
    actor: { userId: string; roleId: string }
  ) {
    const task = this.tasks.create({ ...input, createdBy: actor.userId });
    this.audit.log({
      actorUserId: actor.userId,
      actorRole: actor.roleId,
      action: "task.create",
      targetType: "task",
      targetId: task.id,
      status: "success",
      details: { title: task.title, projectId: task.projectId },
    });
    return task;
  }

  update(
    id: string,
    patch: Parameters<TaskRepository["update"]>[1],
    actor: { userId: string; roleId: string }
  ) {
    const updated = this.tasks.update(id, patch);
    if (!updated) return null;
    this.audit.log({
      actorUserId: actor.userId,
      actorRole: actor.roleId,
      action: "task.update",
      targetType: "task",
      targetId: id,
      status: "success",
      details: { status: updated.status, assigneeId: updated.assigneeId },
    });
    return updated;
  }

  softDelete(id: string, actor: { userId: string; roleId: string }) {
    const deleted = this.tasks.softDelete(id);
    if (!deleted) return false;
    this.audit.log({
      actorUserId: actor.userId,
      actorRole: actor.roleId,
      action: "task.delete",
      targetType: "task",
      targetId: id,
      status: "success",
    });
    return true;
  }
}
