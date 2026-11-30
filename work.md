# Eagle Technology — Team Presentation & Platform Operations Guide (`work.md`)

> **Company:** Eagle Technology (Ethiopian-founded technology company in formation, Addis Ababa)  
> **Slogan:** *"See Further. Build Smarter."*  
> **Purpose of this Document:** Complete page-by-page walkthrough for team meetings—explaining how every page works, what each founding role owns, and how to present the platform live.

---

## 1. Platform Overview (Tri-Tier Architecture)

Eagle Technology is built as a single, unified **Next.js 16 (App Router) + React 19 + SQLite (WAL)** platform divided into three security-isolated layers:

1. **Public Showcase Website** — Open to all visitors, prospective clients, and partners. No login required.
2. **Customer & Partner Portal (`/portal`)** — Self-service workspace for commercial clients who sign up at `/signup` or sign in at `/login`.
3. **Private Founder Operations Workspace (`/dashboard`)** — Internal command center for the 5 founding roles (`ceo`, `frontend`, `backend`, `design`, `ai_automation`).

> **Security & Confidentiality Rule:**  
> Public registration (`/signup`) **only** creates `client` accounts. Internal founder/staff accounts can **never** be created from `/signup` and are provisioned strictly via single-use cryptographic invitation links generated in **Dashboard → Team**. No passwords or internal tokens are ever exposed in public pages or client bundles.

---

## 2. Live Team Meeting Presentation Script (15-Minute Demo Flow)

When presenting the platform to the team, follow this exact order:

1. **Start on `/` (Home Page)** — Show the **Eagle Eye Radar** (move mouse to demonstrate 3D parallax + Addis Ababa telemetry), scroll to the **5-Language Technical Playground** (switch languages and run the 4-step pipeline simulator), click through the **Multi-Tier Architecture Canvas** (`Simulate Data Flow`), and configure a scope in the **Project Estimator**.
2. **Click "Start Project Inquiry With This Scope"** — Show how `/contact` automatically pre-fills the service, tier, milestones, and sandbox selection from the estimator.
3. **Walk through `/solutions`, `/work`, `/about`, `/insights`** — Highlight brand honesty (zero fake clients/testimonials; all demonstration studies are labeled transparently).
4. **Open `/signup` & `/login`** — Demonstrate the split-screen customer registration, NIST-style password strength meter, **Confirm Password** live match/mismatch feedback, and **Show/Hide Password** eye toggles.
5. **Enter `/portal` (Customer View)** — Show the 3-step onboarding walkthrough, deliverable sign-off/revision modal (`/portal/deliverables`), scope request submission (`/portal/requests`), developer sandbox key generation (`/portal/developer`), and milestone billing schedule (`/portal/billing`).
6. **Enter `/dashboard` (Founder View)** — Show CR-01..CR-12 foundation goals, Kanban tasks, private document vault, decision approvals, team invitations, and immutable audit logs.

---

## 3. Page-by-Page Guide: Public Website

| Route | Page Name | How It Works (User & System Flow) | Team Ownership & What to Work On |
| :--- | :--- | :--- | :--- |
| `/` | **Home Page** | Hero with cursor-reactive **Eagle Eye Radar** (`9.03° N, 38.74° E`), **Who We Are**, **5 Solutions**, **Technical Playground** (TS/Python/Rust/Go/cURL + 4-step pipeline simulator + Architecture Canvas), **Why Choose Eagle**, **Early-Stage Work**, **8-Step Process**, **Digital Ecosystem**, and **Project Scope & Milestone Estimator**. | **Frontend & Design:** Keep kinetic animations smooth and accessible (`prefers-reduced-motion`). **CEO:** Approve any copy updates in `src/data/`. |
| `/about` | **About Us** | Presents Eagle Technology's vision, mission, core values, founding charter, and the **5 Founding Roles** (without fabricating fake team bios or metrics). | **CEO & Design:** Update founding milestones and approved company story as formation progresses (`docs/CONTENT-REVIEW.md`). |
| `/solutions` | **Solutions** | Detailed breakdown of the 5 core service pillars: Software Development, Web Platforms, UI/UX & Creative Design, AI & Automation, and Digital Transformation, each with deliverables and direct `/contact?service=...` links. | **All Leads:** Keep deliverables, technical scope, and realistic timelines aligned with team capacity. |
| `/work` | **Our Work** | Showcases early-stage internal builds and **Capability & Demonstration Studies** with an explicit transparency policy distinguishing internal demos from future verified client case studies. | **Design & Backend/AI:** Publish real completed internal demos and verified client case studies only after founder sign-off. |
| `/insights` | **Insights** | Editorial space for engineering notes, architecture thinking, and company updates. | **All Roles:** Contribute technical articles, design system notes, and AI/automation lessons learned. |
| `/contact` | **Contact Us** | Structured project inquiry form backed by Zod validation (`src/lib/contact-validation.ts`), anti-bot honeypot (`website`), and `POST /api/contact`. Automatically pre-fills `service`, `tier`, `milestones`, and `sandbox` when coming from the Home Estimator. | **CEO:** Triage incoming client inquiries and coordinate discovery calls with relevant technical leads. |
| `/terms` & `/privacy` | **Legal Disclosures** | Terms of Service and Privacy Policy pages linked from Sign Up and Footer. | **CEO:** Review with legal counsel before commercial launch (`CONTENT-REVIEW.md`). |

---

## 4. Page-by-Page Guide: Authentication & Customer Portal

| Route | Page Name | How It Works (User & System Flow) | Team Ownership & What to Work On |
| :--- | :--- | :--- | :--- |
| `/signup` | **Customer Registration** | Split-screen layout. Right card collects Full Name, Organization, Work Email, Primary Objective, **Password** (live 0–4 strength meter + 3-rule checklist), **Confirm Password** (live match/mismatch indicator), Show/Hide eye toggles (`aria-pressed`), and Terms checkbox. `POST /api/auth/signup` enforces `roleId = "client"`, hashes with `crypto.scrypt`, sets `HttpOnly` HMAC-signed cookie, and redirects to `/portal?onboarding=true`. | **Backend:** Maintain rate limiting (3 req/min) & validation. **Frontend:** Keep form accessible (44px touch targets). |
| `/login` | **Platform Sign In** | Clean sign-in for both clients (routed to `/portal`) and founding staff (routed to `/dashboard`). Features Show/Hide password eye toggle, expired-session banner (`?expired=1`), and generic error masking (*"Invalid username/email or password"*). | **Backend:** Maintain sliding-window rate limit (5 req/min) & `timingSafeEqual` verification. |
| `/portal` | **Customer Portal Overview** | Displays active project status, milestone progress, and triggers the **3-Step Onboarding Walkthrough** modal (`?onboarding=true`, dismissible via `Escape` or backdrop click). | **CEO & Frontend:** Ensure client-facing project summaries and milestone statuses stay accurate. |
| `/portal/deliverables` | **Deliverables & Review** | Lists milestone deliverables with category badges, Figma/spec links, and review logs. Clients can click **Approve Deliverable** or **Request Revision** (opens accessible dialog with `Escape` + backdrop close, submits to `POST /api/portal/deliverables`). | **Design & Frontend/Backend:** Upload real staging links, Figma specs, and architecture deliverables for client sign-off. |
| `/portal/requests` | **Requests & Inquiries** | Clients submit new feature requests, scope changes, or bug reports (`POST /api/portal/requests`) with priority levels and track founding team responses. | **CEO:** Review incoming client requests in weekly founder syncs and post status updates. |
| `/portal/developer` | **Developer Sandbox** | Clients and technical partners can generate `eag_test_...` sandbox API keys (`POST /api/portal/developer/keys`), test simulated HMAC-SHA256 webhook dispatches, and copy TypeScript, Python, or cURL SDK snippets. | **Backend & AI:** Maintain API contracts, webhook signature patterns, and SDK examples. |
| `/portal/billing` | **Milestones & Billing** | Displays the transparent milestone-gated payment structure (25% / 40% / 20% / 15%) and phase status. | **CEO:** Align invoice milestones with approved deliverable sign-offs. |

---

## 5. Page-by-Page Guide: Private Founder Operations (`/dashboard`)

Access to `/dashboard/*` is strictly restricted to authenticated internal founding roles (`ceo`, `frontend`, `backend`, `design`, `ai_automation`). Clients are automatically redirected to `/unauthorized` or `/portal`.

| Route | Page Name | How It Works & What to Work On |
| :--- | :--- | :--- |
| `/dashboard` | **Executive Overview** | Real-time KPI summary of active projects, open tasks, foundation goals (`CR-01`..`CR-12`), recent decisions, and team check-ins. |
| `/dashboard/projects` & `/dashboard/projects/[id]` | **Projects & Milestones** | Manage commercial & internal projects, milestone timelines, health status, and assigned leads (`ceo` creates/edits/archives; all roles view). |
| `/dashboard/tasks` & `/dashboard/my-tasks` | **Task Workspace** | Full team Kanban/task board (`/dashboard/tasks`) and personal filtered queue (`/dashboard/my-tasks`). Supports status updates, comments, and file attachments. |
| `/dashboard/goals` | **Foundation Goals (CR-01..12)** | Tracks pre-launch company formation milestones from `CONTENT-REVIEW.md` (legal registration, domain/email provisioning, brand guidelines, etc.). |
| `/dashboard/decisions` | **Decision Log** | Team members propose architectural or operational decisions (`decision.create`); the CEO formally approves/records them (`decision.approve`). |
| `/dashboard/documents` | **Private Document Vault** | Role-isolated file storage (`storage/documents/` outside `public/`). Authenticated downloads stream via `/api/dashboard/documents/[id]/download`. |
| `/dashboard/calendar` | **Team Calendar** | Tracks milestone due dates, sprint reviews, and weekly founder alignment syncs. |
| `/dashboard/team` | **Team & Invitations** | View the 5 founding roles and capacity. **CEO only:** Issue 64-char SHA-256 single-use invitation tokens to onboard new staff securely. |
| `/dashboard/activity` | **Audit Trail** | **CEO only:** Immutable security and operations log tracking logins, signups, deliverable approvals, invitations, and password changes. |
| `/dashboard/settings` | **Account & Security Settings** | Rotate account password, manage active sessions, and configure workspace preferences. |

---

## 6. Founding Team Responsibilities Matrix

| Role | Primary Focus Areas on the Platform |
| :--- | :--- |
| **Founder & CEO (`ceo`)** | Company strategy, `/contact` inquiry triage, `/portal/requests` responses, `/dashboard/goals` (`CR-01..12`), decision approvals, project creation, staff invitations (`/dashboard/team`), and audit review. |
| **Frontend Developer (`frontend`)** | Public showcase UI, Tailwind v4 design tokens (`globals.css`), kinetic components (`EagleEyeRadar`, `TechPlayground`, `ProjectEstimator`), WCAG 2.1 AA accessibility, and `/portal` & `/dashboard` UIs. |
| **Backend Developer (`backend`)** | Next.js API routes, SQLite WAL & migrations (`src/server/db/`), `scrypt` & HMAC session auth (`src/server/auth/`), Zod validation, rate limiting, and Developer Sandbox APIs. |
| **Graphic Designer & Video Editor (`design`)** | Visual brand consistency (`#4B2E0F`, `#B87333`), Eagle SVG logo assets, UI/UX prototypes in `/portal/deliverables`, and media assets. |
| **AI & Automation Specialist (`ai_automation`)** | Workflow automation, cognitive API integrations, AI pipeline architecture demos, and automated testing/evaluation workflows. |

---

## 7. Quick Verification Commands (Before Any Release)

```bash
npm run typecheck   # Must exit 0
npm run lint        # Must exit 0
npm run test        # All Vitest suites must pass
npm run build       # Production build must compile with 0 errors
```

For environment setup and credential bootstrap rules, see [`README.md`](README.md) and [`docs/OPERATIONS_SECURITY.md`](docs/OPERATIONS_SECURITY.md).
