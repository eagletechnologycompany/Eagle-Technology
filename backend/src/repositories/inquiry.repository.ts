import type { DatabaseSync } from "node:sqlite";
import type { InquiryRecord } from "../models/types";
import { generateId } from "../utils/crypto";

export class InquiryRepository {
  constructor(private readonly db: DatabaseSync) {}

  create(input: {
    fullName: string;
    organization: string;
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
  }): InquiryRecord {
    const id = generateId("inq");
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO inquiries (
          id, full_name, organization, email, phone, subject, service,
          current_problem, desired_outcome, timeline, budget_range, description, referral_source,
          status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)`
      )
      .run(
        id,
        input.fullName.trim(),
        input.organization.trim(),
        input.email.trim().toLowerCase(),
        input.phone?.trim() || null,
        input.subject.trim(),
        input.service.trim(),
        input.currentProblem?.trim() || null,
        input.desiredOutcome?.trim() || null,
        input.timeline?.trim() || null,
        input.budgetRange?.trim() || null,
        input.description.trim(),
        input.referralSource?.trim() || null,
        now,
        now
      );
    return this.findById(id)!;
  }

  listAll(): InquiryRecord[] {
    const rows = this.db
      .prepare("SELECT * FROM inquiries ORDER BY created_at DESC")
      .all() as Array<Record<string, unknown>>;
    return rows.map(mapInquiry);
  }

  findById(id: string): InquiryRecord | null {
    const row = this.db.prepare("SELECT * FROM inquiries WHERE id = ?").get(id) as
      | Record<string, unknown>
      | undefined;
    return row ? mapInquiry(row) : null;
  }

  updateStatus(id: string, status: string, assignedTo?: string | null): InquiryRecord | null {
    const now = new Date().toISOString();
    this.db
      .prepare("UPDATE inquiries SET status = ?, assigned_to = COALESCE(?, assigned_to), updated_at = ? WHERE id = ?")
      .run(status, assignedTo ?? null, now, id);
    return this.findById(id);
  }

  approveCustomer(id: string, customerUserId: string): InquiryRecord | null {
    const now = new Date().toISOString();
    this.db
      .prepare("UPDATE inquiries SET status = 'approved', approved_customer_user_id = ?, updated_at = ? WHERE id = ?")
      .run(customerUserId, now, id);
    return this.findById(id);
  }
}

function mapInquiry(row: Record<string, unknown>): InquiryRecord {
  return {
    id: String(row.id),
    fullName: String(row.full_name),
    organization: String(row.organization),
    email: String(row.email),
    phone: row.phone ? String(row.phone) : null,
    subject: String(row.subject),
    service: String(row.service),
    currentProblem: row.current_problem ? String(row.current_problem) : null,
    desiredOutcome: row.desired_outcome ? String(row.desired_outcome) : null,
    timeline: row.timeline ? String(row.timeline) : null,
    budgetRange: row.budget_range ? String(row.budget_range) : null,
    description: String(row.description),
    referralSource: row.referral_source ? String(row.referral_source) : null,
    status: String(row.status),
    assignedTo: row.assigned_to ? String(row.assigned_to) : null,
    approvedCustomerUserId: row.approved_customer_user_id
      ? String(row.approved_customer_user_id)
      : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}
