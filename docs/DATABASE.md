# Eagle Technology — Database Architecture & Portability Strategy

## 1. Current Engine
- **SQLite** via Node.js built-in `node:sqlite` (`DatabaseSync`) with `PRAGMA journal_mode = WAL` and `PRAGMA busy_timeout = 5000`.
- Shared between the Next.js server layer (`src/server/db/`) and the Express TypeScript backend (`backend/src/repositories/`).

## 2. Core Entities
`users`, `roles`, `permissions`, `role_permissions`, `sessions`, `auth_tokens`, `staff_invitations`, `inquiries`, `projects`, `project_members`, `tasks`, `task_comments`, `documents`, `notifications`, `activity_logs`, `audit_logs`, `goals`, `decisions`, `weekly_checkins`.

## 3. Public Portfolio Visibility Rule
A project is visible on `/work` and `GET /api/public/projects` **only** when:
```sql
is_public = 1 AND publication_status = 'published' AND deleted_at IS NULL AND archived_at IS NULL
```

## 4. Future PostgreSQL / MongoDB Migration Strategy
- All SQL queries are encapsulated in repository classes (`src/server/repositories/`, `backend/src/repositories/`).
- Services, controllers, and React components depend only on portable TypeScript domain interfaces (`ProjectRecord`, `InquiryRecord`, `UserRecord`), never raw SQLite rows.
- Migrating to PostgreSQL or MongoDB requires implementing the repository interfaces for the target driver and running data export/import—without rewriting UI or business logic.
