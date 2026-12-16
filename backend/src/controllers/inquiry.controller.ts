import type { Request, Response } from "express";
import type { InquiryService } from "../services/inquiry.service";
import { sendError, sendSuccess } from "../utils/response";
import { createInquirySchema } from "../validators/schemas";

export class InquiryController {
  constructor(private readonly inquiryService: InquiryService) {}

  submit = (req: Request, res: Response) => {
    if (typeof req.body?.website === "string" && req.body.website.trim().length > 0) {
      return sendSuccess(res, { filtered: true });
    }
    const parsed = createInquirySchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 422, "VALIDATION_ERROR", "Please check the inquiry fields.", parsed.error.flatten());
    }
    const inquiry = this.inquiryService.submit(parsed.data);
    return sendSuccess(res, { inquiry }, 201);
  };

  list = (_req: Request, res: Response) => {
    const inquiries = this.inquiryService.listAll();
    return sendSuccess(res, { inquiries }, 200, { count: inquiries.length });
  };

  getOne = (req: Request, res: Response) => {
    const inquiry = this.inquiryService.findById(String(req.params.id));
    if (!inquiry) {
      return sendError(res, 404, "NOT_FOUND", "Inquiry not found.");
    }
    return sendSuccess(res, { inquiry });
  };

  update = (req: Request, res: Response) => {
    const status = typeof req.body?.status === "string" ? req.body.status : "reviewed";
    const assignedTo = typeof req.body?.assignedTo === "string" ? req.body.assignedTo : null;
    const updated = this.inquiryService.updateStatus(
      String(req.params.id),
      status,
      assignedTo,
      req.auth!.userId,
      req.auth!.roleId
    );
    if (!updated) {
      return sendError(res, 404, "NOT_FOUND", "Inquiry not found.");
    }
    return sendSuccess(res, { inquiry: updated });
  };

  approveCustomer = (req: Request, res: Response) => {
    const result = this.inquiryService.approveCustomer(
      String(req.params.id),
      req.auth!.userId,
      req.auth!.roleId
    );
    if (!result.ok) {
      return sendError(res, result.status, "APPROVE_FAILED", result.message);
    }
    return sendSuccess(res, { inquiry: result.inquiry, customerUserId: result.customerUserId });
  };
}
