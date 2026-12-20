import type { PublicationStatus } from "@/lib/dashboard-constants";

export interface ProjectEntity {
  id: string;
  name: string;
  slug: string | null;
  category: string;
  summary: string;
  objective: string;
  problem_or_opportunity: string;
  problem: string;
  solution: string;
  impact: string;
  description: string;
  image_url: string;
  github_url: string;
  live_url: string;
  technologies_json: string;
  lead_user_id: string;
  status: string;
  phase: string;
  start_date: string | null;
  target_date: string | null;
  is_featured: number;
  is_public: number;
  publication_status: PublicationStatus;
  published_at: string | null;
  published_by: string | null;
  updated_by: string | null;
  archived_at: string | null;
  deleted_at: string | null;
  is_demo: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface PublicProjectDTO {
  id: string;
  title: string;
  slug: string;
  category: string;
  summary: string;
  problem: string;
  solution: string;
  impact: string;
  imageUrl: string;
  githubUrl: string;
  liveUrl: string;
  technologies: string[];
  isFeatured: boolean;
  publishedAt: string | null;
}

export interface InquiryEntity {
  id: string;
  full_name: string;
  organization: string;
  email: string;
  phone: string;
  subject: string;
  service: string;
  current_problem: string;
  desired_outcome: string;
  timeline: string;
  budget_range: string;
  description: string;
  referral_source: string;
  status: string;
  assigned_to: string | null;
  notes: string;
  approved_user_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectRepository {
  listPublishedPublic(): PublicProjectDTO[];
  findPublishedBySlug(slug: string): PublicProjectDTO | null;
  findById(id: string): ProjectEntity | null;
  publish(params: {
    id: string;
    actorUserId: string;
    actorRole: string;
    isFeatured?: boolean;
  }): { ok: true; project: ProjectEntity } | { ok: false; error: string };
  unpublish(params: {
    id: string;
    actorUserId: string;
    actorRole: string;
  }): { ok: true; project: ProjectEntity } | { ok: false; error: string };
  softDelete(params: {
    id: string;
    actorUserId: string;
    actorRole: string;
  }): { ok: true } | { ok: false; error: string };
}
