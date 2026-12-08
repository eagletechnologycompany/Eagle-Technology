# Eagle Technology — Baseline Repository Audit

**Audit Date:** 2026-12-08  
**Branch:** `feat/eagle-production-team-platform`  
**Audited Baseline:** `main` (`dc7fce2`)

---

## 1. Existing Architecture
- **Framework:** Next.js `16.4.6` (App Router, Turbopack), React `19.3.0`, TypeScript `5.x`, Tailwind CSS `4.3.3`.
- **Database:** `node:sqlite` (`DatabaseSync`) with WAL mode at `data/eagle-ops.db` (`EAGLE_DB_PATH`).
- **Authentication:** `crypto.scryptSync` salted password hashing + HMAC-SHA256 signed `HttpOnly` session cookie (`eagle_ops_session`) backed by `sessions` table.
- **Testing:** Vitest `3.2.7` + Testing Library + jsdom.
- **CI:** `.github/workflows/ci.yml` running `typecheck`, `lint`, `test`, and `build` on `main` and `dev`.

---

## 2. Existing Routes
- **Public (`src/app/(public)/`):** `/`, `/about`, `/solutions`, `/work`, `/insights`, `/contact`, `/signup`, `/terms`, `/privacy`.
- **Auth & System:** `/login`, `/unauthorized`, `/robots.txt`, `/sitemap.xml`.
- **Customer Portal (`/portal/**`):** `/portal`, `/portal/deliverables`, `/portal/requests`, `/portal/developer`, `/portal/billing`.
- **Founder Operations (`/dashboard/**`):** `/dashboard`, `/dashboard/projects`, `/dashboard/projects/[id]`, `/dashboard/tasks`, `/dashboard/my-tasks`, `/dashboard/goals`, `/dashboard/decisions`, `/dashboard/documents`, `/dashboard/calendar`, `/dashboard/team`, `/dashboard/activity`, `/dashboard/settings`.

---

## 3. Existing Frontend, Backend, and Database State
- **Frontend:**
  - Public showcase with `QuietHero` + `EagleEyeRadar`, `TechPlayground`, `ArchitectureViewer`, `ProjectEstimator`, `ContactForm`, `SignUpForm`.
  - Portal UI with `OnboardingWalkthrough`, `DeliverablesClient`, `RequestsClient`, `DeveloperSandboxClient`.
  - Dashboard UI with `DashboardShell`, `ProjectsListClient`, `ProjectDetailClient`, `TasksWorkspace`, `GoalsClient`, `DecisionsClient`, `DocumentsClient`, `TeamClient`, `ActivityClient`, `SettingsClient`.
- **Database Schema (`src/server/db/migrations.ts`):**
  - v1: `roles`, `permissions`, `role_permissions`, `users`, `team_member_profiles`, `sessions`, `projects`, `project_members`, `milestones`, `project_risks`, `tasks`, `task_comments`, `task_attachments`, `weekly_check_ins`, `goals`, `decisions`, `meetings`, `documents`, `notifications`, `activity_logs`, `audit_logs`, `workspace_settings`.
  - v2: `client_deliverables`, `client_requests`, `developer_sandbox_keys`.
  - v3: `staff_invitations`.
- **Existing Tests:** 6 test files (26 tests) covering `brand-and-honesty`, `components`, `contact-validation`, `dashboard-security`, `signup-flow`, and `staff-invitations`.

---

## 4. Known Issues, Build Failures, and Gaps Identified
1. **Production Build Failure (`next/font/google`):** `src/app/layout.tsx` imported `Space_Grotesk`, `DM_Sans`, and `JetBrains_Mono` via `next/font/google`, causing `next build` to fail in offline/restricted-network environments. *(Fixed by switching to offline-resilient CSS font stacks in `globals.css`.)*
2. **Dashboard API Client Isolation Gap:** Several `/api/dashboard/*` routes (`overview`, `decisions`, `goals`, `activity`, `search`, `settings`, `notifications`) called `requireApiAuth()` without blocking `roleId === "client"`. *(Fixed via `requireFounderApiAuth()`.)*
3. **Portal Tenant Isolation Gap:** `/portal`, `/portal/requests`, and `GET /api/portal/requests` did not scope `client_requests` by `client_user_id` for `client` users. *(Fixed.)*
4. **Sandbox Key Hashing & Revocation:** `POST /api/portal/developer/keys` stored `hash_${randomSecret}` instead of a SHA-256 hash and lacked a `DELETE` revocation endpoint. *(Fixed.)*
5. **Missing Express TypeScript Backend (`backend/`):** No separate `backend/` Express + TypeScript layered API (`Routes -> Controllers -> Services -> Repositories -> Database`) existed yet.
6. **Missing Project Publication & Public Portfolio Pipeline:** `projects` lacked `slug`, `category`, `summary`, `problem`, `solution`, `impact`, `image_url`, `github_url`, `live_url`, `technologies_json`, `is_featured`, `is_public`, `publication_status`, `published_at`, `published_by`, `updated_by`, `deleted_at`; `/work` used static placeholders instead of database-driven published projects, and `/work/[slug]` did not exist.
7. **Missing Auth Routes:** `/signin` (alias/canonical route alongside `/login`), `/forgot-password`, `/reset-password`, `/verify-email`, and `/invite` (staff invitation acceptance) were missing.
8. **Missing Admin & Role-Aware Dashboards:** `/admin/**` routes (`users`, `invitations`, `roles`, `permissions`, `audit-logs`, `system`) and explicit role-aware views for all internal roles (including `fullstack` and `admin`) were missing.
9. **Public Content & Team Feedback Gaps:** Homepage had repetitive process/work sections and crowded text; `/work` and `/insights` needed clean empty states when no approved published items exist.
10. **Documentation & Portability Gaps:** Missing `docs/BASELINE-AUDIT.md`, `docs/UX-DECISIONS.md`, `docs/QA-REPORT.md`, `docs/PLATFORM-ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API.md`, `docs/DEPLOYMENT.md`, `docs/OPERATIONS.md`, `docs/BACKUP-RESTORE.md`, `docs/SECURITY.md`, `docs/AUTHENTICATION.md`, and `CHANGELOG.md`.

---

## 5. Recommended Implementation Order
1. Baseline audit & production build fix (`next/font/google` removal) — **Done**
2. Security hardening (`requireFounderApiAuth`, tenant isolation, security headers, SHA-256 keys) — **Done**
3. Database migration v4 (project publication fields, `inquiries`, `password_resets`, `email_verifications`, `fullstack` & `admin` roles) + portable repository layer
4. Staff invitations API + `/invite` + `/signin`, `/forgot-password`, `/reset-password`, `/verify-email`
5. Full Project CRUD + Publication workflow + `/work` & `/work/[slug]` database-driven public portfolio
6. Role-aware dashboards + `/admin/*` management console
7. Public website content refinement (concise, non-repetitive, no unapproved founder exposure)
8. Express TypeScript backend (`backend/`) with layered architecture + health/readiness + tests
9. Complete test suite, live server + browser visual QA, documentation, and branch push
