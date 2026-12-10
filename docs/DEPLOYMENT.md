# Eagle Technology — Deployment Guide

## 1. Environments

| Environment | Purpose | Database |
| :--- | :--- | :--- |
| `development` | Local engineering & visual QA | `data/eagle-ops.db` (SQLite WAL) |
| `test` | Automated Vitest & Supertest suites | `:memory:` or isolated temp SQLite |
| `staging` | Pre-production acceptance testing | Managed persistent volume / PostgreSQL target |
| `production` | Live public website, portal, and team platform | Persistent encrypted storage + automated backups |

## 2. Required Environment Variables

See `.env.example` for the complete template:
- `NODE_ENV` (`development` | `test` | `staging` | `production`)
- `EAGLE_SESSION_SECRET` (required 32+ byte random secret in production)
- `EAGLE_DB_PATH` (path to SQLite DB, e.g. `/var/lib/eagle/eagle-ops.db`)
- `NEXT_PUBLIC_SITE_URL` (canonical public URL for sitemap/OpenGraph)
- `BACKEND_PORT` (Express API port, default `4000`)
- `CORS_ORIGIN` (comma-separated allowed origins for Express)

## 3. Build & Start Commands

### Next.js Application
```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm run start
```

### Express TypeScript Backend (`backend/`)
```bash
cd backend
npm install
npm run typecheck
npm test
npm run build
npm run start
```

## 4. Offline Build Guarantee
`src/app/layout.tsx` uses local system font stacks and CSS custom properties (`src/app/globals.css`). No `next/font/google` network requests occur during `next build`.

## 5. Rollback Procedure
1. Stop incoming traffic or switch load balancer to the previous healthy release tag.
2. Restore the previous container/build artifact.
3. If a database migration was applied, restore the pre-deployment SQLite snapshot (see `docs/BACKUP-RESTORE.md`).
4. Verify `/health` and `/ready` return `200 OK`.
