import type { Request, Response } from "express";
import type { AuthService } from "../services/auth.service";
import { sendError, sendSuccess } from "../utils/response";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  signinSchema,
  signupSchema,
  verifyEmailSchema,
} from "../validators/schemas";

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

  refresh = (req: Request, res: Response) => {
    if (!req.auth) {
      return sendError(res, 401, "UNAUTHORIZED", "Authentication required.");
    }
    const result = this.authService.refreshSession({
      sessionId: req.auth.sessionId,
      userId: req.auth.userId,
      roleId: req.auth.roleId,
      userAgent: req.headers["user-agent"] ?? "",
    });
    if (!result.ok) {
      return sendError(res, result.status, result.code, result.message);
    }
    return sendSuccess(res, { token: result.token, expiresAt: result.expiresAt });
  };

  forgotPassword = (req: Request, res: Response) => {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 422, "VALIDATION_ERROR", "Valid email is required.");
    }
    const result = this.authService.requestPasswordReset(parsed.data.email);
    return sendSuccess(res, {
      message: "If an account exists, a password reset instruction has been recorded.",
      integrationPending: result.integrationPending,
      ...(result.devResetToken ? { devResetToken: result.devResetToken } : {}),
    });
  };

  resetPassword = (req: Request, res: Response) => {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 422, "VALIDATION_ERROR", "Invalid reset request.", parsed.error.flatten());
    }
    const result = this.authService.resetPassword(parsed.data);
    if (!result.ok) {
      return sendError(res, result.status, result.code, result.message);
    }
    return sendSuccess(res, { reset: true });
  };

  verifyEmail = (req: Request, res: Response) => {
    const parsed = verifyEmailSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 422, "VALIDATION_ERROR", "Verification token is required.");
    }
    const result = this.authService.verifyEmail(parsed.data.token);
    if (!result.ok) {
      return sendError(res, result.status, result.code, result.message);
    }
    return sendSuccess(res, { verified: true });
  };

  changePassword = (req: Request, res: Response) => {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 422, "VALIDATION_ERROR", "Invalid password update.", parsed.error.flatten());
    }
    const result = this.authService.changePassword({
      userId: req.auth!.userId,
      currentPassword: parsed.data.currentPassword,
      newPassword: parsed.data.newPassword,
    });
    if (!result.ok) {
      return sendError(res, result.status, result.code, result.message);
    }
    return sendSuccess(res, { changed: true });
  };
}
