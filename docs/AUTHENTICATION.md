# Eagle Technology — Authentication & Access Control

## 1. Account Categories
- **Public Customer Accounts (`client`):** Created via `/signup` (`POST /api/auth/signup`). Public signup never accepts a role parameter and never displays a role selector.
- **Internal Team Accounts (`ceo`, `frontend`, `backend`, `fullstack`, `design`, `ai_automation`, `admin`):** Created or invited exclusively by the CEO or Administrator (`admin.manage` permission).

## 2. Authentication Routes
- `/signin` & `/login` — Sign in with generic error `"Invalid email or password."`
- `/signup` — Customer registration with password confirmation, visibility toggles, and NIST-style strength meter
- `/forgot-password` & `/reset-password` — Time-limited single-use password reset tokens
- `/verify-email` — Email verification token flow
- `/invite` — Staff invitation acceptance (single-use, time-limited, revocable)

## 3. Boundary Enforcement
- Customers (`client`) are redirected to `/unauthorized` if they visit `/dashboard` or `/admin`, and receive `403 Forbidden` on `/api/dashboard/*`, `/api/admin/*`, and `/api/team/*`.
- No user can modify their own role or suspend themselves.
