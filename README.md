# WRNXT Client Portal (Unified Next.js + Supabase Starter)

One single repo powering **both** dashboards:
- **Admin Dashboard** (you): `/admin/*`
- **Client Dashboard** (your teammate): `/client/*`
- **Shared Login** (auto-redirects by role): `/login`

## 1. Quick Start
```bash
cp .env.local.example .env.local
# Paste your Supabase Project URL and anon key into .env.local
npm install
npm run dev
```
Open `http://localhost:3000` (redirects to `/login`).

## 2. One-Time Supabase Setup
1. Create a Supabase project (choose **South Asia (Mumbai) `ap-south-1`** for India).
2. Disable public sign-ups: **Authentication → Sign In / Providers → Email** → turn OFF *Allow new users to sign up*.
3. Run `supabase/01_schema_and_rls.sql` in **SQL Editor**.
4. Run `supabase/02_seed_sample_data.sql` in **SQL Editor**.
5. Create users in **Authentication → Users → Add user** (check *Auto Confirm User*), then run `supabase/03_assign_user_roles.sql`.

## 3. Team Folder Ownership (Avoid Git Conflicts)
| Owner | Folders |
|---|---|
| **You (Admin Dashboard)** | `src/app/admin/`, `src/components/admin/`, `src/lib/adminQueries.ts` |
| **Teammate (Client Dashboard)** | `src/app/client/`, `src/components/client/`, `src/lib/clientQueries.ts` |
| **Shared** *(coordinate before editing)* | `src/lib/supabaseClient.ts`, `src/lib/types.ts`, `src/lib/utils.ts`, `src/components/ui/`, `src/components/layout/`, `src/app/login/` |

Work on separate branches:
```bash
git checkout -b admin-dashboard    # you
git checkout -b client-dashboard   # teammate
```

## 4. What's Already Working
- `/login` — real Supabase Auth login + automatic role redirect (`ADMIN`/`EMPLOYEE` → `/admin/dashboard`, `CLIENT` → `/client/dashboard`)
- `RoleGuard` — protects `/admin/*` and `/client/*` routes
- `/admin/dashboard` — live stats, pending approvals, recent updates via `getAdminOverview()`
- `/client/dashboard` — live project progress, active projects, recent updates, pending approvals via `getClientOverview()`
- All remaining routes scaffolded cleanly and ready for both of you to build!
