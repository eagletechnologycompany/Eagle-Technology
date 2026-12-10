import type { RoleId } from "../models/types";

export const INTERNAL_ROLES: RoleId[] = [
  "ceo",
  "frontend",
  "backend",
  "fullstack",
  "design",
  "ai_automation",
  "admin",
];

export const ALL_PERMISSIONS = [
  "project.view",
  "project.create",
  "project.edit",
  "project.archive",
  "project.publish",
  "project.delete",
  "task.view",
  "task.create",
  "task.assign",
  "task.edit",
  "task.delete",
  "inquiry.view",
  "inquiry.manage",
  "audit.view",
  "settings.manage",
  "admin.manage",
  "portal.view",
  "portal.deliverables",
  "portal.requests",
] as const;

export type Permission = (typeof ALL_PERMISSIONS)[number];

const CONTRIBUTOR_PERMS: Permission[] = [
  "project.view",
  "task.view",
  "task.create",
  "task.edit",
];

export const DEFAULT_ROLE_PERMISSIONS: Record<RoleId, Permission[]> = {
  ceo: [...ALL_PERMISSIONS],
  admin: [
    "project.view",
    "project.create",
    "project.edit",
    "project.archive",
    "project.publish",
    "project.delete",
    "task.view",
    "task.create",
    "task.assign",
    "task.edit",
    "task.delete",
    "inquiry.view",
    "inquiry.manage",
    "audit.view",
    "settings.manage",
    "admin.manage",
  ],
  frontend: [...CONTRIBUTOR_PERMS],
  backend: [...CONTRIBUTOR_PERMS],
  fullstack: [...CONTRIBUTOR_PERMS],
  design: [...CONTRIBUTOR_PERMS],
  ai_automation: [...CONTRIBUTOR_PERMS],
  client: ["portal.view", "portal.deliverables", "portal.requests"],
};

export function isInternalRole(roleId: string): roleId is RoleId {
  return INTERNAL_ROLES.includes(roleId as RoleId);
}
