# Skulii School ERP — Agent Context

## What this is

Skulii is a full school ERP web app for Kenyan/African schools, modeled on schoolyerp.com. It is a multi-tenant SaaS (every table except `organizations` is scoped by `organization_id`). Web-only for now; PWA support planned.

**Goal:** a professional, production-quality codebase — no "vibecoded" shortcuts. Type-safe, consistent architecture, clean UI.

## Stack

- **Monorepo:** Turborepo + pnpm 12 (`pnpm@12.29.0`), Node >= 20
- **App:** Next.js 15 App Router, React 19, TypeScript
- **Auth:** Clerk v6 (`@clerk/nextjs`), roles in Clerk `publicMetadata.role` AND mirrored in DB `users.role`
- **DB:** Neon Postgres (serverless HTTP driver) + Drizzle ORM + drizzle-kit
- **UI:** Tailwind CSS v3 + local shadcn-style components in `apps/web/src/components/ui/`
- **Forms:** react-hook-form + zod (`zodResolver` cast to `any` due to a resolver type mismatch — keep the cast)
- **Toasts:** sonner via `apps/web/src/components/ui/toast.tsx`
- **Icons:** lucide-react

## Repository layout

```
C:\Users\Peter\Skulii\            <- git root (moved here from C:\Users\Peter on 2026-12-17)
├── apps/web/                      Next.js app
│   ├── .env.local                 local env (gitignored; required for next build — Next only loads from app dir)
│   ├── src/app/                   routes
│   │   ├── (root)/                landing page
│   │   ├── sign-in, sign-up/      Clerk catch-all routes
│   │   ├── onboarding/            school setup for new users (server guard + client form)
│   │   ├── dashboard/             app shell (AuthWrapper + Sidebar); guard redirects to /onboarding
│   │   ├── students/, teachers/   Phase 1 CRUD
│   │   ├── attendance/            Phase 2 (mark, reports)
│   │   ├── exams/                 Phase 3 (list/create, [id]/marks, results)
│   │   ├── timetable/             Phase 4 (weekly grid, slot editor)
│   │   ├── finance/               Phase 5 (overview, fees, invoices, payments, receipts)
│   │   ├── reports/, settings/    report hub + school profile
│   │   ├── offline/               PWA offline fallback page
│   │   ├── setup/                 classes, subjects, academic year
│   │   └── unauthorized/
│   ├── src/components/            sidebar, navbar, auth-wrapper, pwa, finance-nav, ui/*
│   ├── src/lib/actions/           server actions: auth, onboarding, students, teachers, attendance, academics, exams, timetable, finance, settings
│   ├── src/components/finance-nav.tsx  finance section navigation
│   ├── src/lib/grades.ts          Kenyan grading bands + percentage helper
│   ├── src/lib/format.ts          KES currency + date formatting helpers
│   └── src/middleware.ts          clerkMiddleware + route role guards
├── packages/db/
│   ├── .env.local                 copy of root env (gitignored)
│   ├── drizzle.config.ts          uses `dbCredentials.url` (NOT connectionString), dotenv + strict:false
│   └── src/
│       ├── schema.ts              all tables, enums, Zod insert schemas, types
│       ├── client.ts              neon() + drizzle() — import schema via ./schema (no cycle)
│       └── repositories/          students, teachers, attendance, school, academics, exams, timetable, finance
├── packages/lib/, packages/ui/    minimal shared packages (mostly unused)
├── .env.local                     root env (gitignored; drizzle.config.ts loads ../.. from packages/db)
├── .env.example                   env template
└── AGENTS.md                      this file
```

## Commands

```powershell
pnpm install                 # from repo root (pnpm 12; build scripts allowed via pnpm-workspace.yaml allowBuilds)
pnpm dev                     # turbo run dev --parallel
pnpm exec tsc --noEmit -p apps/web/tsconfig.json
pnpm exec next build         # from apps/web
pnpm db:push                 # from packages/db (applies schema to Neon; non-interactive via strict:false)
```

## Environment

`.env.local` (root, apps/web, packages/db) contains real test credentials supplied by the user:
`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `DATABASE_URL` (Neon), `NEXT_PUBLIC_APP_URL=http://localhost:3000`.
Never commit env files. If moving the repo, update `.env.local` in all three locations and the `../../.env.local` path in `packages/db/drizzle.config.ts`.

## What has been done

1. **Phase 0 — Scaffold:** monorepo, Next app, Drizzle schema (full ERP model), Clerk helpers, PWA manifest + service worker, build passing.
2. **Phase 1 — Students & Staff:** repositories, org-scoped server actions, list/create pages, shadcn-style UI components, sidebar/navbar.
3. **Phase 2 — Attendance:** attendance repo (mark, bulk mark, reports/stats), `/attendance/mark`, `/attendance/reports`, org-scoped queries.
4. **DB live:** all tables pushed to Neon via `drizzle-kit push` — 18 tables, enums, FKs, indexes. Unique indexes on admission numbers, staff numbers, subject codes and invoice numbers are scoped per organization.
5. **Onboarding:** `/onboarding` provisions organization + admin user + current academic year + 3 terms; new users are redirected there from `requireOrganization()` and the dashboard layout; Clerk `publicMetadata.role` set to `school_admin`.
6. **Academic setup module:** `/setup/classes` (classes with nested streams, create/delete), `/setup/subjects` (search, create/delete), `/setup/year` (current year + terms overview); org-scoped repo + actions; sidebar links.
7. **Infrastructure fixes:** ClerkProvider isolated in a client `AuthWrapper` so builds work without keys at prerender; drizzle-kit upgraded to 0.31.11 (PG17 introspection bug); schema relations moved below all table definitions to avoid TDZ during build; db client imports `./schema` directly to break a circular init.
8. **Phase 3 — Exams & Results:** `/exams` (list/create/delete with filters), `/exams/[id]/marks` (marks grid with upsert), `/exams/results` (exam analysis + student report cards), `apps/web/src/lib/grades.ts` (Kenyan grading bands). Unique index on `(exam_id, student_id)` added to `exam_results` and pushed to Neon.
9. **Phase 4 — Timetable:** `/timetable` weekly grid (5 days x 8 periods) with class/stream/term filters, slot add/edit/remove dialog, fixed period times, and repository-level teacher double-booking checks. Org-scoped reference validation for class, stream, subject, teacher, year and term.
10. **Phase 5 — Finance:** `/finance` overview (billed/collected/outstanding/today + recent activity), `/finance/fees` (fee structures by class/term), `/finance/invoices` (create from fee structure or custom amount, status filters), `/finance/payments` (cash/M-Pesa/bank/cheque, balance validation), `/finance/receipts/[id]` printable receipt. Invoice balances and statuses update on payment; `payment_status` enum from schema is used.
11. **Phase 6 — PWA + remaining pages:** proper install prompt and service-worker registration in `src/components/pwa.tsx`; `sw.js` now cache-first only for hashed/static assets, network-first for navigation with `/offline` fallback; generated 180/192/512 PNG icons, app shortcuts and full metadata; `/reports` hub, `/settings` school profile, working sidebar sign-out via Clerk `signOut()`; full README.

Git: repo pushed to `https://github.com/Anthropicdaddy/Skulii.git`, branch `main`, GitHub CLI authenticated as `Anthropicdaddy` with git credential helper configured globally.

## What is next

- **Verification:** run the app against the live Neon database and click through onboarding, exams, timetable and finance flows; DB writes from new modules have been typechecked/built but not exercised via the UI yet.
- **Clerk RBAC:** configure the `role` custom claim in the Clerk session token so middleware can see it (middleware reads `sessionClaims.role`). Without it, role-guarded routes redirect to `/unauthorized`.
- **Further modules:** parent/student portals, notifications, M-Pesa callbacks and automated fee schedules.
- **Quality:** add tests (unit for repositories/grading, e2e for critical flows), improve bulk invoice generation and report exports.
- **Deployment:** Vercel project with the four env vars; run `pnpm db:push` carefully against production.

## Conventions / gotchas

- **Multi-tenancy:** every repository query must filter by `organization_id`. `requireOrganization()` is the single choke point in server actions; it redirects signed-in-but-unprovisioned users to `/onboarding`.
- **Server actions** are in `apps/web/src/lib/actions/*.ts`, always start with `requireOrganization()` outside try/catch (so `redirect()` is not swallowed). Return `{ success, error }` shapes.
- **Pages:** list pages are client components that fetch via server actions on mount; `/dashboard`, `/onboarding`, `/setup/year` are server components with `export const dynamic = "force-dynamic"`.
- **Tailwind v3 syntax** in globals.css (`@tailwind base/components/utilities`), `postcss.config.mjs` uses ESM `export default`.
- **Drizzle config:** `url` (not `connectionString`), `strict: false` for non-interactive push. drizzle-kit injects env from root `.env.local` itself. `dotenv` path points to `../../.env.local`.
- **Radix:** some radix packages 404 on the registry (`react-badge`, `react-button`, `react-input`, `react-textarea`) — those UI components are plain HTML.
- **Windows PowerShell:** no `grep`/`tail`/`head`; prefer dedicated tools. `git add` specific project paths only (never `git add .` from a home directory).
