import type { Request, Response } from "express";
import type { AuthService } from "../services/auth.service";
import { sendError, sendSuccess } from "../utils/response";
import { signinSchema, signupSchema } from "../validators/schemas";

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  signup = (req: Request, res: Response) => {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 422, "VALIDATION_ERROR", "Invalid signup input.", parsed.error.flatten());
    }
    const result = this.authService.signupCustomer({
      ...parsed.data,
      userAgent: req.headers["user-agent"] ?? "",
    });
    if (!result.ok) {
      return sendError(res, result.status, result.code, result.message);
    }
    return sendSuccess(res, { user: result.user, token: result.token, expiresAt: result.expiresAt }, 201);
  };

  signin = (req: Request, res: Response) => {
    const parsed = signinSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 422, "VALIDATION_ERROR", "Email and password are required.");
    }
    const result = this.authService.signin({
      ...parsed.data,
      userAgent: req.headers["user-agent"] ?? "",
    });
    if (!result.ok) {
      return sendError(res, result.status, result.code, result.message);
    }
    return sendSuccess(res, { user: result.user, token: result.token, expiresAt: result.expiresAt });
  };

  signout = (req: Request, res: Response) => {
    if (req.auth) {
      this.authService.signout(req.auth.sessionId, req.auth.userId, req.auth.roleId);
    }
    return sendSuccess(res, { signedOut: true });
  };

  me = (req: Request, res: Response) => {
    return sendSuccess(res, { user: req.auth });
  };
}
