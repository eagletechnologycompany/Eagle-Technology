# Changelog

## [Unreleased] — `feat/eagle-production-team-platform`

### Added
- Separate Express TypeScript backend (`backend/`) with layered `Routes -> Controllers -> Services -> Repositories -> Database` architecture, Zod validation, standardized JSON response envelopes, `X-Request-Id` tracing, `/api/openapi.json`, `/health` & `/ready` probes, and Supertest API suite.
- Admin governance routes (`/admin`, `/admin/users`, `/admin/invitations`, `/admin/roles`, `/admin/permissions`, `/admin/audit-logs`, `/admin/system`) and API endpoints (`/api/admin/users`, `/api/admin/roles`).
- Complete auth routes (`/signin`, `/forgot-password`, `/reset-password`, `/verify-email`, `/invite`) and API endpoints including `/api/auth/logout-all`.
- Project CRUD, archive/restore, and controlled publication workflow (`/dashboard/projects/new`, `/dashboard/content`, `/dashboard/team-members`, `/api/dashboard/projects/[id]/publish`, `/api/dashboard/projects/[id]/archive`) connected to DB-driven `/work` and `/work/[slug]`.
- Inquiry management (`/dashboard/inquiries`, `/api/dashboard/inquiries`) with customer portal provisioning.
- Updated CI/CD pipeline (`.github/workflows/ci.yml`) and operations/deployment/security/database/API/QA documentation.

### Fixed
- Removed network-dependent `next/font/google` build failure so `npm run build` succeeds offline.
- Fixed ESLint errors across `eslint.config.mjs` (ignoring `backend/dist/**`), `src/app/verify-email/page.tsx`, and `backend/src/middleware/auth.middleware.ts`.
- Updated `/signup` sign-in link to `/signin` for consistent public auth navigation.
- Fixed `lucide-react` `Github` icon imports, `AdminInvitationsPage` props, and `ContactPayload` optional fields so `tsc --noEmit` passes with zero errors.
