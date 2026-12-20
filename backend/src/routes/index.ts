import { Router } from "express";
import type { DatabaseSync } from "node:sqlite";
import type { BackendConfig } from "../config/env";
import { AuthController } from "../controllers/auth.controller";
import { HealthController } from "../controllers/health.controller";
import { InquiryController } from "../controllers/inquiry.controller";
import { InsightController } from "../controllers/insight.controller";
import { ProjectController } from "../controllers/project.controller";
import { TaskController } from "../controllers/task.controller";
import { TeamController } from "../controllers/team.controller";
import { createAuthMiddleware } from "../middleware/auth.middleware";
import { AuditRepository } from "../repositories/audit.repository";
import { InsightRepository } from "../repositories/insight.repository";
import { AuthService } from "../services/auth.service";
import { InquiryService } from "../services/inquiry.service";
import { ProjectService } from "../services/project.service";
import { TaskService } from "../services/task.service";
import { TeamService } from "../services/team.service";
import { sendSuccess } from "../utils/response";

export function buildRoutes(db: DatabaseSync, config: BackendConfig): Router {
  const router = Router();
  const { requireAuth, requirePermission } = createAuthMiddleware(db, config.sessionSecret);

  const healthCtrl = new HealthController(db);
  const authCtrl = new AuthController(new AuthService(db, config.sessionSecret, config.sessionTtlMs));
  const teamCtrl = new TeamController(new TeamService(db));
  const projectCtrl = new ProjectController(new ProjectService(db));
  const inquiryCtrl = new InquiryController(new InquiryService(db));
  const taskCtrl = new TaskController(new TaskService(db));
  const insightCtrl = new InsightController(new InsightRepository(db));
  const auditRepo = new AuditRepository(db);

  // Health, readiness & OpenAPI contract
  router.get("/health", healthCtrl.health);
  router.get("/ready", healthCtrl.ready);
  router.get("/api/openapi.json", (_req, res) => {
    return res.json({
      openapi: "3.0.3",
      info: {
        title: "Eagle Technology Platform API",
        version: "1.0.0",
        description: "Authentication, RBAC, inquiries, project CRUD, and controlled publication API.",
      },
      paths: {
        "/health": { get: { summary: "Liveness probe" } },
        "/ready": { get: { summary: "Database readiness probe" } },
        "/api/auth/signup": { post: { summary: "Public customer registration (client role only)" } },
        "/api/auth/signin": { post: { summary: "Sign in with email/username and password" } },
        "/api/auth/signout": { post: { summary: "Revoke active session" } },
        "/api/team-members": { get: { summary: "List team members (admin.manage)" }, post: { summary: "Create staff account (admin.manage)" } },
        "/api/invitations/staff": { post: { summary: "Issue single-use staff invitation (admin.manage)" } },
        "/api/invitations/accept": { post: { summary: "Accept staff invitation token" } },
        "/api/inquiries": { post: { summary: "Submit public project inquiry" } },
        "/api/team/inquiries": { get: { summary: "List inquiries (inquiry.view)" } },
        "/api/team/projects": { get: { summary: "List internal projects with pagination (project.view)" }, post: { summary: "Create private project (project.create)" } },
        "/api/team/projects/{id}/publish": { post: { summary: "Publish approved project (project.publish)" } },
        "/api/public/projects": { get: { summary: "List approved published projects" } },
      },
    });
  });

  // Public auth
  router.post("/api/auth/signup", authCtrl.signup);
  router.post("/api/auth/signin", authCtrl.signin);
  router.post("/api/auth/signout", requireAuth, authCtrl.signout);
  router.post("/api/auth/refresh", requireAuth, authCtrl.refresh);
  router.post("/api/auth/forgot-password", authCtrl.forgotPassword);
  router.post("/api/auth/reset-password", authCtrl.resetPassword);
  router.post("/api/auth/verify-email", authCtrl.verifyEmail);
  router.post("/api/auth/change-password", requireAuth, authCtrl.changePassword);
  router.get("/api/auth/me", requireAuth, authCtrl.me);

  // Controlled internal team & invitations
  router.get("/api/team-members", requirePermission("admin.manage"), teamCtrl.listMembers);
  router.post("/api/team-members", requirePermission("admin.manage"), teamCtrl.createMember);
  router.get("/api/team-members/:id", requirePermission("admin.manage"), teamCtrl.getMember);
  router.patch("/api/team-members/:id", requirePermission("admin.manage"), teamCtrl.updateMember);
  router.post("/api/team-members/:id/suspend", requirePermission("admin.manage"), teamCtrl.suspendMember);
  router.post("/api/team-members/:id/reactivate", requirePermission("admin.manage"), teamCtrl.reactivateMember);
  router.post("/api/invitations/staff", requirePermission("admin.manage"), teamCtrl.createInvitation);
  router.post("/api/invitations/accept", teamCtrl.acceptInvitation);
  router.post("/api/invitations/:id/revoke", requirePermission("admin.manage"), teamCtrl.revokeInvitation);

  // Public & team inquiries
  router.post("/api/inquiries", inquiryCtrl.submit);
  router.get("/api/team/inquiries", requirePermission("inquiry.view"), inquiryCtrl.list);
  router.get("/api/team/inquiries/:id", requirePermission("inquiry.view"), inquiryCtrl.getOne);
  router.patch("/api/team/inquiries/:id", requirePermission("inquiry.manage"), inquiryCtrl.update);
  router.post(
    "/api/team/inquiries/:id/approve-customer",
    requirePermission("inquiry.manage"),
    inquiryCtrl.approveCustomer
  );

  // Team project CRUD & controlled publication
  router.get("/api/team/projects", requirePermission("project.view"), projectCtrl.listInternal);
  router.get("/api/team/projects/:id", requirePermission("project.view"), projectCtrl.getInternal);
  router.post("/api/team/projects", requirePermission("project.create"), projectCtrl.create);
  router.patch("/api/team/projects/:id", requirePermission("project.edit"), projectCtrl.update);
  router.delete("/api/team/projects/:id", requirePermission("project.delete"), projectCtrl.softDelete);
  router.post("/api/team/projects/:id/archive", requirePermission("project.archive"), projectCtrl.archive);
  router.post("/api/team/projects/:id/restore", requirePermission("project.archive"), projectCtrl.restore);
  router.post("/api/team/projects/:id/publish", requirePermission("project.publish"), projectCtrl.publish);
  router.post("/api/team/projects/:id/unpublish", requirePermission("project.publish"), projectCtrl.unpublish);
  router.post("/api/team/projects/:id/members", requirePermission("project.edit"), projectCtrl.assignMember);
  router.delete("/api/team/projects/:id/members/:userId", requirePermission("project.edit"), projectCtrl.removeMember);

  // Team task CRUD
  router.get("/api/team/tasks", requirePermission("task.view"), taskCtrl.list);
  router.post("/api/team/tasks", requirePermission("task.create"), taskCtrl.create);
  router.get("/api/team/tasks/:id", requirePermission("task.view"), taskCtrl.getOne);
  router.patch("/api/team/tasks/:id", requirePermission("task.edit"), taskCtrl.update);
  router.delete("/api/team/tasks/:id", requirePermission("task.delete"), taskCtrl.remove);

  // Public portfolio & insights
  router.get("/api/public/projects", projectCtrl.listPublic);
  router.get("/api/public/projects/:slug", projectCtrl.getPublicBySlug);
  router.get("/api/public/insights", insightCtrl.listPublic);
  router.get("/api/public/insights/:slug", insightCtrl.getPublicBySlug);

  // Audit logs
  router.get("/api/team/audit-logs", requirePermission("audit.view"), (_req, res) => {
    return sendSuccess(res, { logs: auditRepo.listRecent(100) });
  });

  return router;
}
