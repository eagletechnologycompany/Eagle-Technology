import type { DatabaseSync } from "node:sqlite";
import { AuditRepository } from "../repositories/audit.repository";
import { InquiryRepository } from "../repositories/inquiry.repository";
import { UserRepository } from "../repositories/user.repository";
import { generateToken, hashPassword } from "../utils/crypto";

export class InquiryService {
  private readonly inquiries: InquiryRepository;
  private readonly users: UserRepository;
  private readonly audit: AuditRepository;

  constructor(db: DatabaseSync) {
    this.inquiries = new InquiryRepository(db);
    this.users = new UserRepository(db);
    this.audit = new AuditRepository(db);
  }

  submit(input: Parameters<InquiryRepository["create"]>[0]) {
    return this.inquiries.create(input);
  }

  listAll() {
    return this.inquiries.listAll();
  }

  findById(id: string) {
    return this.inquiries.findById(id);
  }

  updateStatus(id: string, status: string, assignedTo: string | null | undefined, actorUserId: string, actorRole: string) {
    const updated = this.inquiries.updateStatus(id, status, assignedTo);
    if (!updated) return null;
    this.audit.log({
      actorUserId,
      actorRole,
      action: "inquiry.updated",
      targetType: "inquiry",
      targetId: id,
      status: "success",
      details: { status },
    });
    return updated;
  }

  approveCustomer(id: string, actorUserId: string, actorRole: string) {
    const inquiry = this.inquiries.findById(id);
    if (!inquiry) {
      return { ok: false as const, status: 404, message: "Inquiry not found." };
    }
    let user = this.users.findByUsername(inquiry.email);
    if (!user) {
      user = this.users.create({
        username: inquiry.email,
        roleId: "client",
        displayLabel: `${inquiry.fullName} (${inquiry.organization})`,
        passwordHash: hashPassword(generateToken()),
      });
    }
    const updated = this.inquiries.approveCustomer(id, user.id);
    this.audit.log({
      actorUserId,
      actorRole,
      action: "inquiry.customer_approved",
      targetType: "inquiry",
      targetId: id,
      status: "success",
      details: { customerUserId: user.id },
    });
    return { ok: true as const, inquiry: updated!, customerUserId: user.id };
  }
}
