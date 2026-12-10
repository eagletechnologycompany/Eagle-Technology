# Eagle Technology — Express Backend & Next.js API Reference

All Express backend endpoints (`backend/`) return the standardized envelope:
```json
{
  "success": true,
  "data": {},
  "error": null,
  "meta": { "timestamp": "2026-12-10T00:00:00.000Z" }
}
```

## System
- `GET /health` — Liveness probe
- `GET /ready` — Database readiness probe

## Authentication
- `POST /api/auth/signup` — Public customer registration (`client` role only)
- `POST /api/auth/signin` — Sign in with email/username & password
- `POST /api/auth/signout` — Revoke current session (Authenticated)
- `GET /api/auth/me` — Current authenticated user & permissions

## Controlled Internal Accounts (`admin.manage`)
- `GET /api/team-members` — List all accounts
- `POST /api/team-members` — Create internal staff account
- `PATCH /api/team-members/:id` — Update role or active status (self-edit blocked)
- `POST /api/team-members/:id/suspend` — Suspend account & revoke sessions
- `POST /api/team-members/:id/reactivate` — Reactivate account
- `POST /api/invitations/staff` — Issue single-use staff invitation
- `POST /api/invitations/accept` — Accept invitation token (Public with valid token)
- `POST /api/invitations/:id/revoke` — Revoke pending invitation

## Inquiries
- `POST /api/inquiries` — Public project inquiry submission (honeypot-protected)
- `GET /api/team/inquiries` — List inquiries (`inquiry.view`)
- `GET /api/team/inquiries/:id` — Get inquiry details (`inquiry.view`)
- `PATCH /api/team/inquiries/:id` — Update inquiry status/assignee (`inquiry.manage`)
- `POST /api/team/inquiries/:id/approve-customer` — Provision/link customer portal account (`inquiry.manage`)

## Projects & Controlled Publication
- `GET /api/team/projects` — List internal projects (`project.view`)
- `POST /api/team/projects` — Create private draft project (`project.create`)
- `GET /api/team/projects/:id` — Get project details (`project.view`)
- `PATCH /api/team/projects/:id` — Update project (`project.edit`)
- `DELETE /api/team/projects/:id` — Soft-delete project (`project.delete`)
- `POST /api/team/projects/:id/archive` — Archive & unpublish (`project.archive`)
- `POST /api/team/projects/:id/restore` — Restore archived project to draft (`project.archive`)
- `POST /api/team/projects/:id/publish` — Publish to public portfolio (`project.publish`)
- `POST /api/team/projects/:id/unpublish` — Remove from public portfolio (`project.publish`)

## Public Portfolio
- `GET /api/public/projects` — List published, non-deleted, non-archived projects
- `GET /api/public/projects/:slug` — Get single published project by slug
