import type { NextFunction, Request, Response } from "express";
import type { DatabaseSync } from "node:sqlite";
import type { Permission } from "../permissions/rbac";
import type { RoleId } from "../models/types";
import { UserRepository } from "../repositories/user.repository";
import { hashToken, verifySignedSessionToken } from "../utils/crypto";
import { sendError } from "../utils/response";

export interface AuthContext {
  userId: string;
  username: string;
  roleId: RoleId;
  displayLabel: string;
  permissions: Permission[];
  sessionId: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

export function extractBearerOrCookie(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const match = cookieHeader
      .split(";")
      .map((c) => c.trim())
      .find((c) => c.startsWith("eagle_ops_session="));
    if (match) {
      return decodeURIComponent(match.slice("eagle_ops_session=".length));
    }
  }
  return null;
}

export function createAuthMiddleware(db: DatabaseSync, sessionSecret: string) {
  const userRepo = new UserRepository(db);

  function requireAuth(req: Request, res: Response, next: NextFunction) {
    const raw = extractBearerOrCookie(req);
    if (!raw) {
      return sendError(res, 401, "UNAUTHORIZED", "Authentication required.");
    }
    const token = verifySignedSessionToken(raw, sessionSecret);
    if (!token) {
      return sendError(res, 401, "UNAUTHORIZED", "Invalid or expired session.");
    }
    const session = userRepo.findActiveSession(hashToken(token));
    if (!session) {
      return sendError(res, 401, "UNAUTHORIZED", "Session expired or revoked.");
    }
    const permissions = userRepo.getPermissionsForRole(session.role_id);
    req.auth = {
      userId: session.id,
      username: session.username,
      roleId: session.role_id,
      displayLabel: session.display_label,
      permissions,
      sessionId: session.session_id,
    };
    return next();
  }

  function requireInternal(req: Request, res: Response, next: NextFunction) {
    requireAuth(req, res, () => {
      if (!req.auth || req.auth.roleId === "client") {
        return sendError(res, 403, "FORBIDDEN", "Internal team access required.");
      }
      return next();
    });
  }

  function requirePermission(permission: Permission) {
    return (req: Request, res: Response, next: NextFunction) => {
      requireInternal(req, res, () => {
        if (!req.auth || !req.auth.permissions.includes(permission)) {
          return sendError(res, 403, "FORBIDDEN", `Missing required permission: ${permission}`);
        }
        return next();
      });
    };
  }

  return { requireAuth, requireInternal, requirePermission };
}
