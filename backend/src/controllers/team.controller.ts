import type { Request, Response } from "express";
import type { RoleId } from "../models/types";
import type { TeamService } from "../services/team.service";
import { sendError, sendSuccess } from "../utils/response";
import {
  acceptInvitationSchema,
  createInvitationSchema,
  createTeamMemberSchema,
  updateTeamMemberSchema,
} from "../validators/schemas";

export class TeamController {
  constructor(private readonly teamService: TeamService) {}

  listMembers = (_req: Request, res: Response) => {
    return sendSuccess(res, { members: this.teamService.listUsers() });
  };

  getMember = (req: Request, res: Response) => {
    const id = String(req.params.id);
    const member = this.teamService.listUsers().find((u) => u.id === id);
    if (!member) {
      return sendError(res, 404, "NOT_FOUND", "Team member not found.");
    }
    return sendSuccess(res, { member });
  };

  createMember = (req: Request, res: Response) => {
    const parsed = createTeamMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 422, "VALIDATION_ERROR", "Invalid team member payload.", parsed.error.flatten());
    }
    const result = this.teamService.createTeamMember(
      { ...parsed.data, roleId: parsed.data.roleId as RoleId },
      req.auth!.userId,
      req.auth!.roleId
    );
    if (!result.ok) {
      return sendError(res, result.status, "TEAM_CREATE_FAILED", result.message);
    }
    return sendSuccess(res, { member: result.user }, 201);
  };

  updateMember = (req: Request, res: Response) => {
    const parsed = updateTeamMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 422, "VALIDATION_ERROR", "Invalid update payload.", parsed.error.flatten());
    }
    const id = String(req.params.id);
    const result = this.teamService.updateTeamMember(
      id,
      { roleId: parsed.data.roleId as RoleId | undefined, isActive: parsed.data.isActive },
      req.auth!.userId,
      req.auth!.roleId
    );
    if (!result.ok) {
      return sendError(res, result.status, "TEAM_UPDATE_FAILED", result.message);
    }
    return sendSuccess(res, { member: result.user });
  };

  suspendMember = (req: Request, res: Response) => {
    const id = String(req.params.id);
    const result = this.teamService.updateTeamMember(
      id,
      { isActive: false },
      req.auth!.userId,
      req.auth!.roleId
    );
    if (!result.ok) {
      return sendError(res, result.status, "SUSPEND_FAILED", result.message);
    }
    return sendSuccess(res, { member: result.user });
  };

  reactivateMember = (req: Request, res: Response) => {
    const id = String(req.params.id);
    const result = this.teamService.updateTeamMember(
      id,
      { isActive: true },
      req.auth!.userId,
      req.auth!.roleId
    );
    if (!result.ok) {
      return sendError(res, result.status, "REACTIVATE_FAILED", result.message);
    }
    return sendSuccess(res, { member: result.user });
  };

  createInvitation = (req: Request, res: Response) => {
    const parsed = createInvitationSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 422, "VALIDATION_ERROR", "Invalid invitation payload.", parsed.error.flatten());
    }
    const result = this.teamService.createInvitation(
      { ...parsed.data, roleId: parsed.data.roleId as RoleId },
      req.auth!.userId,
      req.auth!.roleId
    );
    if (!result.ok) {
      return sendError(res, result.status, "INVITE_FAILED", result.message);
    }
    return sendSuccess(res, { invitation: result.invitation, inviteToken: result.inviteToken }, 201);
  };

  acceptInvitation = (req: Request, res: Response) => {
    const parsed = acceptInvitationSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 422, "VALIDATION_ERROR", "Invalid acceptance payload.", parsed.error.flatten());
    }
    const result = this.teamService.acceptInvitation(parsed.data);
    if (!result.ok) {
      return sendError(res, result.status, "INVITE_ACCEPT_FAILED", result.message);
    }
    return sendSuccess(res, { user: result.user }, 201);
  };

  revokeInvitation = (req: Request, res: Response) => {
    const ok = this.teamService.revokeInvitation(String(req.params.id), req.auth!.userId, req.auth!.roleId);
    if (!ok) {
      return sendError(res, 404, "NOT_FOUND", "Pending invitation not found.");
    }
    return sendSuccess(res, { revoked: true });
  };
}
