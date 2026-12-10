export type RoleId =
  | "ceo"
  | "frontend"
  | "backend"
  | "fullstack"
  | "design"
  | "ai_automation"
  | "admin"
  | "client";

export type PublicationStatus =
  | "draft"
  | "in_review"
  | "approved_for_publication"
  | "published"
  | "archived";

export interface UserRecord {
  id: string;
  username: string;
  roleId: RoleId;
  displayLabel: string;
  passwordHash: string;
  isActive: boolean;
  emailVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectRecord {
  id: string;
  title: string;
  slug: string;
  category: string;
  summary: string;
  problem: string;
  solution: string;
  impact: string;
  imageUrl: string | null;
  githubUrl: string | null;
  liveUrl: string | null;
  technologies: string[];
  status: string;
  isFeatured: boolean;
  isPublic: boolean;
  publicationStatus: PublicationStatus;
  publishedAt: string | null;
  archivedAt: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  publishedBy: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface InquiryRecord {
  id: string;
  fullName: string;
  organization: string;
  email: string;
  phone: string | null;
  subject: string;
  service: string;
  currentProblem: string | null;
  desiredOutcome: string | null;
  timeline: string | null;
  budgetRange: string | null;
  description: string;
  referralSource: string | null;
  status: string;
  assignedTo: string | null;
  approvedCustomerUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StaffInvitationRecord {
  id: string;
  email: string;
  roleId: RoleId;
  displayLabel: string;
  tokenHash: string;
  invitedBy: string;
  status: "pending" | "accepted" | "revoked" | "expired";
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}
