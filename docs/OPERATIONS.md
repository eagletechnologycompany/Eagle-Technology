# Eagle Technology — Operations & Monitoring Runbook

## 1. Health & Readiness Endpoints
- **Liveness:** `GET /health` -> returns `{ "success": true, "data": { "status": "ok" } }`.
- **Readiness:** `GET /ready` -> executes `SELECT 1` against the SQLite database and returns `200` if connected, `503` if unavailable.

## 2. Background Maintenance
- The Express server runs an hourly `runSessionCleanup(db)` job to purge expired and revoked rows from `sessions`.

## 3. Incident Response
1. **Authentication Anomaly / Brute-Force:** Review `audit_logs` for `auth.login` or `auth.signin` with `status = 'denied'`. Suspend compromised accounts via `/admin/users` or `POST /api/team-members/:id/suspend` (which immediately revokes all active sessions).
2. **Accidental Public Exposure:** Immediately unpublish via `/dashboard/projects/[id]` or `POST /api/team/projects/:id/unpublish`. This sets `is_public = 0`, `publication_status = 'draft'`, logs an audit entry, and revalidates `/work` and `/`.
3. **Database Lock / Contention:** Verify WAL mode (`PRAGMA journal_mode = WAL`) and `busy_timeout = 5000` are active.

## 4. Dependency & Security Updates
- Run `npm audit` regularly in both root and `backend/`.
- Never commit `.env` files, `*.db` files, or credentials.
