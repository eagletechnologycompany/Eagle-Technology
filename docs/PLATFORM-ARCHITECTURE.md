# Eagle Technology — Platform Architecture

**Branch:** `feat/eagle-frontend-backend-separation`

---

## 1. Dual-Application Monorepo (`frontend/` + `backend/`)
- **Frontend (`frontend/`):** Next.js 16.4.6 (App Router, React 19.3.0, TypeScript) serving public pages (`frontend/src/app/(public)/`), Customer Portal (`frontend/src/app/portal/`), Team Operations Dashboard (`frontend/src/app/dashboard/`), and Administrator Governance (`frontend/src/app/admin/`).
- **Standalone Express Backend (`backend/`):** Modular TypeScript Express 5 API following `Routes -> Controllers -> Services -> Repositories -> Database` with Zod validation, Helmet, CORS, rate limiting, and OpenAPI contract at `/api/openapi.json`.
- **Root Workspace (`package.json`):** Coordinates `frontend` and `backend` npm workspaces (`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run ci`).

## 2. Account & RBAC Architecture
- **Customer Accounts (`client`):** Self-register at `/signup` or `POST /api/auth/signup`. Scoped strictly to `/portal/*` and `/api/portal/*`. Blocked from `/dashboard/*` and `/admin/*`.
- **Internal Team Accounts (`ceo`, `frontend`, `backend`, `fullstack`, `design`, `ai_automation`, `admin`):** Public registration disabled. Created or invited exclusively by `ceo` or `admin` via single-use, hashed invitation tokens (`staff_invitations`).
- **Role-Aware Dashboards:** Every internal role accesses `/dashboard/*` with permission-gated actions (`project.create`, `project.edit`, `project.publish`, `project.archive`, `project.delete`, `admin.manage`, `audit.view`, `inquiry.view`, `inquiry.manage`).

## 3. Data & Portability Layer
- **Current Engine:** Node.js built-in `node:sqlite` (`DatabaseSync`) with WAL mode and versioned migrations (`src/server/db/migrations.ts`).
- **Portability:** Business logic depends on repository interfaces (`src/server/repositories/types.ts` and `backend/src/repositories/`), enabling future migration to PostgreSQL or MongoDB without rewriting UI components or domain services.
