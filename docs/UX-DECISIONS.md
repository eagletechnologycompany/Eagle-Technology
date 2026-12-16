# Eagle Technology — UX & Design Decisions

**Branch:** `feat/eagle-production-team-platform`  
**Status:** Active

---

## 1. Brand & Visual System
- **Official Palette:** Dark Brown (`#4B2E0F`), Brown Gold (`#B87333`), White (`#FFFFFF`), supported by Deep Brown (`#241507`), Warm Off-White (`#FBF8F3`), Soft Sand (`#EADCCB`), Muted Brown (`#765B40`), and Pale Gold (`#F4E7D6`).
- **Centralized Tokens:** Defined in `src/app/globals.css` using CSS custom properties for colors, typography, spacing, focus states, and borders.
- **Offline Font Reliability:** Removed `next/font/google` dependencies from `src/app/layout.tsx` so production builds succeed without internet access.

## 2. Public Website Content & Navigation
- **Navigation (`src/components/layout/Navbar.tsx`):** Exposes only public and auth entry points (`Home`, `About Us`, `Solutions`, `Our Work`, `Insights`, `Contact`, `Sign In`, `Sign Up`, `Start a Project`). Private routes (`/portal`, `/dashboard`, `/admin`) never appear in public navigation or `sitemap.xml`.
- **Founder Privacy:** Personal founder names are omitted from public pages (`CONTENT-REVIEW.md`); role-based capability summaries are shown instead.
- **Empty States:**
  - `/work` renders *"Our project stories are being prepared. Approved work will appear here as it is delivered."* when no approved projects are published.
  - `/insights` renders a clean *"Editorial Insights Coming Soon"* empty state instead of placeholder articles.

## 3. Authentication & Onboarding UX
- **Customer-Only Public Signup (`/signup`):** `SignUpForm` has no role selector. Includes password and confirm-password visibility toggles, NIST-style strength indicator, Terms & Privacy acceptance, and aligned `Full Name` / `Organization (Optional)` fields.
- **Generic Sign-In Errors (`/signin`, `/login`):** Displays `"Invalid email or password."` without leaking whether an account exists.
- **Unauthenticated Redirects:** Protected routes (`/dashboard/*`, `/portal/*`, `/admin/*`) redirect unauthenticated visitors directly to `/signin` rather than showing a false session-expired banner.
