# Eagle Technology — Security Architecture

## 1. Account Separation & Privilege Boundaries
- **Public Signup (`/signup`, `POST /api/auth/signup`):** Strictly creates `client` (Customer) accounts. Any `roleId` in request payloads is ignored.
- **Internal Staff Provisioning (`/admin/users`, `/admin/invitations`, `POST /api/team-members`, `POST /api/invitations/staff`):** Restricted to `ceo` and `admin` (`admin.manage` permission).
- **Self-Modification Prevention:** No user may change their own role, promote themselves, or suspend themselves (`403 Forbidden`).

## 2. Authentication & Session Security
- Passwords hashed with `crypto.scrypt` + 16-byte random salt, verified via `crypto.timingSafeEqual`.
- Sessions signed with HMAC-SHA256 (`eagle_ops_session`), stored as SHA-256 hashes in `sessions`, with `HttpOnly`, `SameSite=Lax`, and 12-hour expiration.
- Sliding-window rate limiting on login and signup endpoints.
- Generic login failure message: `"Invalid email or password."` (prevents account enumeration).

## 3. Staff Invitations
- 32-byte cryptographically random tokens; only SHA-256 hashes stored in `staff_invitations`.
- Single-use, time-limited (`expires_at`), and revocable by CEO/Admin.

## 4. Security Headers & Confidentiality
- `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.
- Projects are private (`is_public = 0`, `publication_status = 'draft'`) by default and require `project.publish` permission to appear on `/work`.
- Every administrative, invitation, and publication action writes to `audit_logs`.
