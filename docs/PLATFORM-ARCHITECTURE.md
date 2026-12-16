# Eagle Technology — Platform Architecture

**Branch:** `feat/eagle-production-team-platform`

---

## 1. Dual-Runtime Overview
- **Frontend & SSR (`src/`):** Next.js 16.4.6 (App Router, React 19.3.0, TypeScript) serving public pages (`src/app/(public)/`), Customer Portal (`src/app/portal/`), Team Operations Dashboard (`src/app/dashboard/`), Administrator Governance (`src/app/admin/`), and Next.js API Route Handlers (`src/app/api/`).
- **Standalone Express Backend (`backend/src/`):** Modular TypeScript Express 5 API following `Routes -> Controllers -> Services -> Repositories -> Database` with Zod validation, Helmet, CORS, rate limiting, and OpenAPI contract at `/api/openapi.json`.

## 2. Account & RBAC Architecture
- **Customer Accounts (`client`):** Self-register at `/signup` or `POST /api/auth/signup`. Scoped strictly to `/portal/*` and `/api/portal/*`. Blocked from `/dashboard/*` and `/admin/*`.
- **Internal Team Accounts (`ceo`, `frontend`, `backend`, `fullstack`, `design`, `ai_automation`, `admin`):** Public registration disabled. Created or invited exclusively by `ceo` or `admin` via single-use, hashed invitation tokens (`staff_invitations`).
- **Role-Aware Dashboards:** Every internal role accesses `/dashboard/*` with permission-gated actions (`project.create`, `project.edit`, `project.publish`, `project.archive`, `project.delete`, `admin.manage`, `audit.view`, `inquiry.view`, `inquiry.manage`).

## 3. Data & Portability Layer
- **Current Engine:** Node.js built-in `node:sqlite` (`DatabaseSync`) with WAL mode and versioned migrations (`src/server/db/migrations.ts`).
- **Portability:** Business logic depends on repository interfaces (`src/server/repositories/types.ts` and `backend/src/repositories/`), enabling future migration to PostgreSQL or MongoDB without rewriting UI components or domain services.
