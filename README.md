# Skulii

A multi-tenant school management ERP for Kenyan and African schools, built as a
web app with offline-friendly PWA support.

## Features

- **Students & staff** — admission records, staff records, org-scoped CRUD.
- **Attendance** — daily class registers, bulk marking, attendance reports.
- **Academic setup** — classes, streams, subjects and academic year/terms.
- **Exams & results** — exam creation, marks entry grid, grading bands, result
  analysis and student report cards.
- **Timetable** — weekly class grid with subject/teacher assignment and teacher
  double-booking checks.
- **Finance** — fee structures, invoices, payments (cash, M-Pesa, bank, cheque)
  and printable receipts.
- **Auth & roles** — Clerk authentication with roles mirrored in the database.
- **PWA** — install prompt, app icons, offline fallback and app shortcuts.

## Stack

| Layer        | Technology                                      |
| ------------ | ----------------------------------------------- |
| Monorepo     | Turborepo, pnpm 12, TypeScript                  |
| Frontend     | Next.js 15 App Router, React 19, Tailwind CSS 3 |
| Auth         | Clerk v6                                         |
| Database     | Neon Postgres with Drizzle ORM                   |
| Forms        | react-hook-form + Zod                            |
| Notifications| Sonner                                          |

## Repository layout

```
apps/web/       Next.js application (routes, components, server actions)
packages/db/    Drizzle schema, client and org-scoped repositories
packages/lib/   Shared helpers (minimal)
packages/ui/    Shared UI primitives (minimal)
```

## Getting started

Requirements: Node 20+, pnpm 12.

```bash
pnpm install
cp .env.example .env.local
# Fill in Clerk and Neon credentials, then copy the file to:
#   apps/web/.env.local
#   packages/db/.env.local
pnpm db:push        # apply the schema to Neon
pnpm dev            # start the app on http://localhost:3000
```

The first signed-in user without a school is redirected to `/onboarding`, which
provisions the organization, admin user, current academic year and three terms.

## Environment variables

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `DATABASE_URL` (Neon Postgres)
- `NEXT_PUBLIC_APP_URL`

Never commit `.env.local` files.

## Useful commands

```bash
pnpm exec tsc --noEmit -p apps/web/tsconfig.json   # typecheck
pnpm --filter @school-erp/web build                # production build
pnpm db:push                                       # sync schema to Neon
pnpm db:studio                                     # browse the database
```

## Architecture notes

- Every domain table is scoped by `organization_id`. Server actions resolve it
  through `requireOrganization()` in `apps/web/src/lib/actions/auth.ts` before
  touching the database; repositories also filter by organization.
- Server actions live in `apps/web/src/lib/actions/` and return
  `{ success, error }` shapes for mutations.
- Roles are stored in Clerk `publicMetadata.role` and mirrored in
  `users.role`. The Clerk dashboard must expose `role` as a session-token claim
  for middleware route guards to work.
- Finance is intentionally the last business module; its tables were present in
  the initial schema and the module was built after academics and exams.

## Deployment

The app targets Vercel. Set the four environment variables above in the Vercel
project, run `pnpm install` and `pnpm build`, and use `pnpm db:push` with care
against production data.

## Roadmap

- Notifications and parent/student portals.
- Deeper report analysis and exportable report cards.
- Automated fee invoicing schedules and M-Pesa callbacks.
- Integration tests and end-to-end coverage.
