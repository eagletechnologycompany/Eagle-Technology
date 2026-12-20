import type { DatabaseSync } from "node:sqlite";
import type { TaskRecord } from "../models/types";
import { generateId } from "../utils/crypto";

interface RawTaskRow {
  id: string;
  project_id: string | null;
  title: string;
  description: string;
  assignee_id: string | null;
  priority: TaskRecord["priority"];
  status: TaskRecord["status"];
  due_date: string | null;
  blocker_note: string | null;
  is_customer_visible: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

function mapTask(row: RawTaskRow): TaskRecord {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    description: row.description,
    assigneeId: row.assignee_id,
    priority: row.priority,
    status: row.status,
    dueDate: row.due_date,
    blockerNote: row.blocker_note,
    isCustomerVisible: row.is_customer_visible === 1,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export class TaskRepository {
  constructor(private readonly db: DatabaseSync) {}

  list(filters?: { projectId?: string; status?: string; assigneeId?: string }): TaskRecord[] {
    const clauses = ["deleted_at IS NULL"];
    const params: string[] = [];
    if (filters?.projectId) {
      clauses.push("project_id = ?");
      params.push(filters.projectId);
    }
    if (filters?.status) {
      clauses.push("status = ?");
      params.push(filters.status);
    }
    if (filters?.assigneeId) {
      clauses.push("assignee_id = ?");
      params.push(filters.assigneeId);
    }
    const rows = this.db
      .prepare(`SELECT * FROM tasks WHERE ${clauses.join(" AND ")} ORDER BY updated_at DESC`)
      .all(...params) as unknown as RawTaskRow[];
    return rows.map(mapTask);
  }

  findById(id: string): TaskRecord | null {
    const row = this.db
      .prepare("SELECT * FROM tasks WHERE id = ? AND deleted_at IS NULL")
      .get(id) as RawTaskRow | undefined;
    return row ? mapTask(row) : null;
  }

  create(input: {
    projectId?: string | null;
    title: string;
    description?: string;
    assigneeId?: string | null;
    priority?: TaskRecord["priority"];
    status?: TaskRecord["status"];
    dueDate?: string | null;
    blockerNote?: string | null;
    isCustomerVisible?: boolean;
    createdBy: string;
  }): TaskRecord {
    const id = generateId("tsk");
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO tasks (
          id, project_id, title, description, assignee_id, priority, status,
          due_date, blocker_note, is_customer_visible, created_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.projectId ?? null,
        input.title.trim(),
        (input.description ?? "").trim(),
        input.assigneeId ?? null,
        input.priority ?? "medium",
        input.status ?? "backlog",
        input.dueDate ?? null,
        input.blockerNote ?? null,
        input.isCustomerVisible ? 1 : 0,
        input.createdBy,
        now,
        now
      );
    return this.findById(id)!;
  }

  update(
    id: string,
    patch: Partial<{
      projectId: string | null;
      title: string;
      description: string;
      assigneeId: string | null;
      priority: TaskRecord["priority"];
      status: TaskRecord["status"];
      dueDate: string | null;
      blockerNote: string | null;
      isCustomerVisible: boolean;
    }>
  ): TaskRecord | null {
    const existing = this.findById(id);
    if (!existing) return null;
    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE tasks SET
          project_id = ?, title = ?, description = ?, assignee_id = ?,
          priority = ?, status = ?, due_date = ?, blocker_note = ?,
          is_customer_visible = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        patch.projectId !== undefined ? patch.projectId : existing.projectId,
        patch.title !== undefined ? patch.title.trim() : existing.title,
        patch.description !== undefined ? patch.description.trim() : existing.description,
        patch.assigneeId !== undefined ? patch.assigneeId : existing.assigneeId,
        patch.priority ?? existing.priority,
        patch.status ?? existing.status,
        patch.dueDate !== undefined ? patch.dueDate : existing.dueDate,
        patch.blockerNote !== undefined ? patch.blockerNote : existing.blockerNote,
        patch.isCustomerVisible !== undefined
          ? patch.isCustomerVisible
            ? 1
            : 0
          : existing.isCustomerVisible
            ? 1
            : 0,
        now,
        id
      );
    return this.findById(id);
  }

  softDelete(id: string): boolean {
    const existing = this.findById(id);
    if (!existing) return false;
    const now = new Date().toISOString();
    this.db
      .prepare("UPDATE tasks SET deleted_at = ?, updated_at = ? WHERE id = ?")
      .run(now, now, id);
    return true;
  }
}
