import type { DatabaseSync } from "node:sqlite";
import { generateId } from "@/server/auth/crypto";
import { logAudit } from "@/server/auth/audit";
import type { InquiryEntity } from "./types";

export class SqliteInquiryRepository {
  constructor(private readonly db: DatabaseSync) {}

  create(params: {
    fullName: string;
    organization?: string;
    email: string;
    phone?: string;
    subject: string;
    service: string;
    currentProblem?: string;
    desiredOutcome?: string;
    timeline?: string;
    budgetRange?: string;
    description: string;
    referralSource?: string;
  }): InquiryEntity {
    const id = generateId("inq");
    const now = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO inquiries (
          id, full_name, organization, email, phone, subject, service,
          current_problem, desired_outcome, timeline, budget_range, description,
          referral_source, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)`
      )
      .run(
        id,
        params.fullName.trim(),
        (params.organization ?? "").trim(),
        params.email.trim().toLowerCase(),
        (params.phone ?? "").trim(),
        params.subject.trim(),
        params.service.trim(),
        (params.currentProblem ?? "").trim(),
        (params.desiredOutcome ?? "").trim(),
        (params.timeline ?? "").trim(),
        (params.budgetRange ?? "").trim(),
        params.description.trim(),
        (params.referralSource ?? "").trim(),
        now,
        now
      );

    return this.findById(id)!;
  }

  findById(id: string): InquiryEntity | null {
    const row = this.db
      .prepare("SELECT * FROM inquiries WHERE id = ?")
      .get(id) as unknown as InquiryEntity | undefined;
    return row ?? null;
  }

  listAll(): InquiryEntity[] {
    return this.db
      .prepare("SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 100")
      .all() as unknown as InquiryEntity[];
  }

  updateStatus(params: {
    id: string;
    status: string;
    notes?: string;
    assignedTo?: string | null;
    actorUserId: string;
    actorRole: string;
  }): InquiryEntity | null {
    const existing = this.findById(params.id);
    if (!existing) return null;

    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE inquiries
         SET status = ?, notes = ?, assigned_to = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        params.status,
        params.notes ?? existing.notes,
        params.assignedTo !== undefined ? params.assignedTo : existing.assigned_to,
        now,
        params.id
      );

    logAudit(this.db, {
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      action: "inquiry.updated",
      targetType: "inquiry",
      targetId: params.id,
      status: "success",
      details: { status: params.status },
    });

    return this.findById(params.id);
  }
}
