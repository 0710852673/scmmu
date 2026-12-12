# SCCMU Website & Member Portal

Official website and authenticated operations portal for the **Sivali Central College Media Unit (SCCMU)**.

This repository contains the React/TanStack Start application, server functions, Supabase integration, SQL migrations, and automated checks. It was originally created in Lovable, but the source code is maintained in GitHub.

## Current handover snapshot

- Handover branch: `ui/sccmu-home-auth-refresh-20261207`
- Current integration PR: [#23 — SCCMU 2.0 platform and interface refresh](https://github.com/0710852673/scmmu/pull/23)
- The branch contains the latest consolidated application work and is the starting point for the receiving developer.
- The application is **not yet an independently hosted, production-ready deployment**. It still depends on the existing Supabase/Lovable backend configuration until the receiving developer completes and verifies the migration.
- No production database migration, production data write, or deployment is authorized by this repository handover.

Read **[docs/DEVELOPER_HANDOVER.md](docs/DEVELOPER_HANDOVER.md)** before changing infrastructure. The Nova AI workspace and its three modes are documented in **[docs/NOVA_V1.md](docs/NOVA_V1.md)**. It documents the architecture, local setup, environment configuration, database migration risks, security checks, and handover checklist.

## Technology

- React 19 and TypeScript
- TanStack Start / TanStack Router
- Vite 8 and Nitro
- Tailwind CSS 4 and Radix UI
- Supabase JS for the current authentication, database, and storage integration
- PostgreSQL / SQL migrations
- Vitest and GitHub Actions

## Local development

Requirements: a current Node.js runtime and Bun (the lockfile and CI use Bun).

```bash
git clone https://github.com/0710852673/scmmu.git
cd scmmu
git checkout ui/sccmu-home-auth-refresh-20261207
bun install --frozen-lockfile
bun run dev
```

The application requires valid environment configuration before authenticated/data-backed routes can work. See the handover guide. Never commit a real `.env` file or production credentials.

## Useful commands

```bash
bun run dev        # local development
bun run test       # Vitest test suite
bun run typecheck  # TypeScript validation
bun run build      # production build
bun run preview    # preview the built app
bun run lint       # ESLint (repository has a known pre-existing lint backlog)
```

## Security note

Public contact and booking forms do not send outbound email. Their submitted email addresses are unverified user input and must never be used as mail recipients. Form submissions are stored for staff review and booking notifications are delivered in the portal. Do not re-enable public-triggered email without verified recipient ownership, abuse controls/rate limits, idempotency, and a security review.

## Important boundaries

- Do not point local development or migration tooling at the live production database.
- Do not apply SQL migrations until a backup exists and the receiving developer has validated the full migration sequence on an isolated database.
- Do not assume changing the hosting provider also migrates Supabase Auth, Storage, RLS policies, triggers, functions, or existing records.
- Do not expose service-role keys, database passwords, AI provider keys, or other server secrets in browser variables (`VITE_*`) or Git.
- The current build configuration includes a Lovable-provided Vite/Nitro preset. Review and replace/configure it for the intended self-hosted Node server before deployment.

## Project documentation

- [Developer handover and migration guide](docs/DEVELOPER_HANDOVER.md)
- [Release and remaining-work tracker](roadmap.md)

