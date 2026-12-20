import { z } from "zod";
import { INTERNAL_ROLES } from "../permissions/rbac";

export const signupSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters."),
    organization: z.string().trim().optional().default(""),
    email: z.string().trim().email("Please enter a valid email address."),
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string().optional(),
  })
  .refine((d) => d.confirmPassword === undefined || d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const signinSchema = z.object({
  email: z.string().trim().min(1, "Email or username is required."),
  password: z.string().min(1, "Password is required."),
});

export const createTeamMemberSchema = z.object({
  username: z.string().trim().min(3),
  roleId: z.enum(INTERNAL_ROLES as [string, ...string[]]),
  displayLabel: z.string().trim().min(2),
  password: z.string().min(8),
});

export const updateTeamMemberSchema = z.object({
  roleId: z.enum(INTERNAL_ROLES as [string, ...string[]]).optional(),
  isActive: z.boolean().optional(),
});

export const createInvitationSchema = z.object({
  email: z.string().trim().email(),
  roleId: z.enum(INTERNAL_ROLES as [string, ...string[]]),
  displayLabel: z.string().trim().min(2).optional(),
  expiresInHours: z.number().int().min(1).max(720).optional().default(72),
});

export const acceptInvitationSchema = z.object({
  token: z.string().min(16),
  password: z.string().min(8),
  displayLabel: z.string().trim().min(2).optional(),
});

export const createInquirySchema = z.object({
  fullName: z.string().trim().min(2),
  organization: z.string().trim().min(2),
  email: z.string().trim().email(),
  phone: z.string().trim().optional(),
  subject: z.string().trim().min(3),
  service: z.string().trim().min(2),
  currentProblem: z.string().trim().optional(),
  desiredOutcome: z.string().trim().optional(),
  timeline: z.string().trim().optional(),
  budgetRange: z.string().trim().optional(),
  description: z.string().trim().min(15),
  referralSource: z.string().trim().optional(),
});

export const createProjectSchema = z.object({
  title: z.string().trim().min(2),
  category: z.string().trim().min(2).default("Software Development"),
  summary: z.string().trim().min(10),
  problem: z.string().trim().min(10),
  solution: z.string().trim().min(10),
  impact: z.string().trim().optional().default(""),
  imageUrl: z.string().trim().nullable().optional(),
  githubUrl: z.string().trim().url().nullable().optional().or(z.literal("")),
  liveUrl: z.string().trim().url().nullable().optional().or(z.literal("")),
  technologies: z.array(z.string().trim()).optional().default([]),
  status: z.string().trim().optional().default("draft"),
});

export const updateProjectSchema = createProjectSchema.partial().extend({
  isFeatured: z.boolean().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(16),
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string().optional(),
  })
  .refine((d) => d.confirmPassword === undefined || d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const verifyEmailSchema = z.object({
  token: z.string().min(16),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8, "New password must be at least 8 characters."),
    confirmPassword: z.string().optional(),
  })
  .refine((d) => d.confirmPassword === undefined || d.newPassword === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const projectMemberSchema = z.object({
  userId: z.string().trim().min(1),
  roleInProject: z.string().trim().min(2).optional().default("contributor"),
});

export const createTaskSchema = z.object({
  projectId: z.string().trim().nullable().optional(),
  title: z.string().trim().min(2, "Task title is required."),
  description: z.string().trim().optional().default(""),
  assigneeId: z.string().trim().nullable().optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).optional().default("medium"),
  status: z
    .enum(["backlog", "ready", "in_progress", "review", "blocked", "completed", "archived"])
    .optional()
    .default("backlog"),
  dueDate: z.string().trim().nullable().optional(),
  blockerNote: z.string().trim().nullable().optional(),
  isCustomerVisible: z.boolean().optional().default(false),
});

export const updateTaskSchema = createTaskSchema.partial();
