# SCCMU Developer Handover

Last updated: 11 December 2026

## 1. Purpose and handover boundary

This document is for the developer receiving the SCCMU website and member portal source.

The goal is to take the current application, migrate it away from its Lovable-managed runtime/backend dependencies as required, host it on infrastructure controlled by the receiving party, and connect an independently managed domain.

**This is a source-code handover, not a claim that the system is already migrated or production-ready.** The existing Lovable/Supabase project remains the current data/authentication dependency until a separately planned migration is completed.

The handover does not authorize:
- Changes to the live database or real member accounts without an approved backup and migration plan.
- Applying pending migrations directly to production.
- Changing Super Admin ownership or role assignments without the college's explicit approval.
- Sending real WhatsApp, Telegram, or email notifications during testing.
- Publishing or switching DNS before the new deployment is tested and accepted.

## 2. Repository and starting point

- Repository: https://github.com/0710852673/scmmu
- Handover branch: `ui/sccmu-home-auth-refresh-20261207`
- Integration PR: https://github.com/0710852673/scmmu/pull/23
- Default branch: `main`

Start from the handover branch/PR, not an older feature branch. The PR is intentionally still open/draft because security and infrastructure verification remain. Review its current head before implementation; do not blindly merge old overlapping draft PRs.

The public-site footer currently contains only the SCCMU copyright line. It does not include an individual developer/creator credit.

## 3. Application architecture

### Frontend and server runtime

- React 19 + TypeScript.
- TanStack Start and TanStack Router provide the application and server-rendering structure.
- Vite 8 is the build tool.
- Nitro is used for the server build/runtime adapter.
- Tailwind CSS 4, Radix UI, and the existing shared component system provide the UI.

Important: inspect `vite.config.ts` and `package.json`. The current Vite configuration imports `@lovable.dev/vite-tanstack-config`. Its own comments state that it supplies the TanStack/Vite/Tailwind plugins and a Nitro build preset with Cloudflare as the default target. This is not a ready-made generic Node-server deployment configuration. The receiving developer must replace or properly configure this preset for the selected Node/server target, preserve the TanStack Start server entry (`src/server.ts`), then validate SSR, server functions, assets, and deep links on the actual host.

### Current backend dependency

The application currently uses the Supabase JavaScript client in `src/integrations/supabase/client.ts`. It expects:
- Supabase project URL.
- Supabase publishable/anon key.
- Supabase authentication/session behavior.
- Supabase database tables, views, SQL functions/RPCs, and Row Level Security policies.
- Supabase Storage buckets and policies where media is used.

A standalone PostgreSQL server is **not** a drop-in replacement for the Supabase client. Moving only the database does not automatically replace authentication, storage, RLS, RPC calls, realtime, or edge/server functions. Choose and document one of these paths:

1. Keep Supabase as a separately managed backend while moving the web app to the new server first; or
2. Perform a full backend migration and replace every Supabase-dependent client/server integration with the new backend/auth/storage implementation.

Do not describe the app as fully independent until the selected path is implemented and tested.

## 4. Local setup

Use Bun because the repository includes `bun.lock` and CI installs with Bun.

```bash
git clone https://github.com/0710852673/scmmu.git
cd scmmu
git checkout ui/sccmu-home-auth-refresh-20261207
bun install --frozen-lockfile
bun run dev
```

Commands:

```bash
bun run test
bun run typecheck
bun run build
bun run preview
bun run lint
```

The lint command has a known repository-wide pre-existing backlog and is non-blocking in CI. Do not interpret a lint warning as proof that the build or tests failed; record the actual output of each check separately.

## 5. Environment configuration

The tracked `.env` file was removed from the handover branch and environment files are ignored by Git. Create local/deployment environment values through the host's secret manager. Never commit real values.

Variables confirmed by the current source:
- `SUPABASE_URL`: server-side Supabase project URL.
- `SUPABASE_PUBLISHABLE_KEY`: server-side name for the Supabase publishable/anon key.
- `VITE_SUPABASE_URL`: build-time/browser Supabase URL.
- `VITE_SUPABASE_PUBLISHABLE_KEY`: build-time/browser publishable/anon key.
- `LOVABLE_DB_MIGRATION_URL`: used by `drizzle.config.ts` as the Drizzle migration connection URL. Set only in a controlled migration environment, never in browser variables.
- `LOVABLE_API_KEY`: server-only key used by the Nova AI gateway. Never prefix it with `VITE_` or expose it to the browser.

The CI build uses placeholder Supabase values only to compile. That does not validate real authentication or database connectivity.

Before creating the production environment file, search the whole codebase for all environment access and list any provider-specific variables used by AI, email, scheduled jobs, or other server integrations. The list above is the minimum confirmed set, not a guarantee that no other integration needs configuration.

Never put a Supabase service-role key, raw database URL/password, JWT signing secret, AI provider secret, or mail-provider secret into any `VITE_*` variable. Browser-exposed values must be public/publishable keys only.

## 6. Database and migration work

Migration-related files include:
- `drizzle.config.ts`
- `drizzle/schema.ts`
- `drizzle/migrations/`
- `supabase/migrations/`
- `tests/sql/`

The GitHub Actions workflow currently validates these Drizzle SQL migrations against a disposable PostgreSQL 16 service:
- `0007_release_letter_atomic_save.sql`
- `0008_content_submission_notification_guard.sql`
- `0009_content_revision_history.sql`
- `0010_leadership_history.sql`
- `0011_operational_incidents.sql`
- `0012_telegram_message_approvals.sql`

This is CI fixture validation only. It is not a backup, production migration, or proof that the current hosted database has the same schema. Audit all earlier migrations and the actual live schema before planning a full restore.

### Required migration sequence

1. Obtain authorized access to the existing backend project and database.
2. Take and verify a full database backup before any schema/data operation.
3. Inventory tables, views, sequences, extensions, enums, triggers, functions/RPCs, RLS policies, grants, storage buckets/objects, auth users, OAuth providers/redirect URLs, scheduled jobs, and secrets.
4. Confirm whether the source is standard Supabase or Lovable-managed Supabase and which export/backup capabilities are available to the project owner.
5. Restore a copy into an isolated staging environment and compare row counts, constraints, indexes, and application behavior.
6. Decide how to migrate user identities and password/session handling. Do not assume password hashes or active sessions can be transferred unchanged.
7. Migrate storage objects separately and preserve object paths/metadata/permissions.
8. Apply schema migrations in the correct order on staging, then run application tests and role-based authorization tests.
9. Plan a controlled cutover, DNS switch, rollback path, and post-cutover verification with the project owner.
10. Retain a recoverable source backup until the new deployment is accepted.

Do not run `drizzle-kit push`, `drizzle-kit migrate`, raw SQL, or Supabase CLI commands against production until the migration plan is approved and staging validation passes.

## 7. Security and permissions review

The system has role-based portal access, custom permissions, and a designated Super Admin concept. The current work includes server-side authorization helpers and permission-gated mutations, but a complete route-by-route audit remains outstanding.

Before public production launch:
- Review every server function and API handler for authentication and authorization.
- Derive the acting user from the verified server session; never trust a client-supplied user ID or role.
- Audit database RLS policies, grants, SECURITY DEFINER functions, and Storage policies.
- Test direct requests for every privileged operation, not just the UI visibility of buttons.
- Confirm exactly one approved Super Admin owner ID through a secure deployment setting and verify it server-side.
- Test member, section-head, TIC, admin, and Super Admin boundaries with separate staging accounts.
- Check that no server-only secret is imported into browser bundles.
- Review logs and error responses for accidental personal data or secret exposure.

Do not weaken existing permissions to make migration or demo setup easier.

## 8. Email security restriction

Public contact and booking workflows must not send email to addresses supplied in form submissions. Those addresses are unverified and can be attacker-controlled. The current handover branch disables outbound email from public contact/booking submission and booking-status notification functions; these flows are portal-only. Contact messages and bookings remain available for staff review in the portal. Do not restore automated requester emails unless recipient ownership is verified and the system includes abuse rate limits, idempotency, monitoring, and a reviewed authorization design. Any future mail sending must use a strict recipient policy and server-side provider credentials.

## 9. Features represented in the current code

The current work includes public pages and portal workflows for:
- Public website, projects, gallery, divisions, leadership, events, contact, and coverage booking.
- Authenticated member portal and administrator areas.
- Member profiles, assignments, performance/contributions, and rankings.
- Coverage bookings and administrative booking management.
- Release-letter generation and PDF layout controls.
- Leadership terms, assignments, and handover history.
- Content revision history and guarded restore-to-draft.
- Operational incident register and diagnostics foundations.
- Role-scoped reports/exports.
- Notifications and submission workflows.
- AI Coordinator workspace and human-controlled action boundaries.
- Custom permission roles and audit-oriented server mutations.

These are code-level implementation areas, not a claim that every workflow has passed end-to-end production verification. Verify each feature against staging data and representative role accounts.

## 10. Deferred or externally dependent features

Not included in this handover as completed integrations:
- WhatsApp provider integration and approved sending workflow.
- Telegram bot integration/configuration.
- Google Drive backup and recovery.
- Attendance/fingerprint hardware integration.
- Full browser/device/accessibility verification.
- Complete end-to-end feature verification against an isolated non-production backend.

Attendance/fingerprint and Google Drive were intentionally deferred. Telegram is optional/deferred. Do not fabricate these as implemented.

## 11. Hosting and domain checklist

For the chosen self-hosted server:
- Configure the correct Node-compatible Nitro preset and production start command.
- Configure all runtime and build-time variables in the server's secret manager.
- Set up HTTPS, reverse proxy, process supervision, logs, health checks, backups, and restart policy.
- Confirm SSR pages, API/server-function routes, static assets, uploads, and deep links work behind the proxy.
- Configure allowed origins, auth redirect URLs, email links, and cookie/security settings for the final domain.
- Configure DNS only after the staging deployment has passed.
- Test mobile and desktop layouts and the full login/logout/password-reset journey.
- Keep a documented rollback to the previous host until acceptance.

The exact deployment commands depend on the server OS, Node version, process manager, reverse proxy, and domain/DNS provider chosen by the receiving developer. Do not assume Cloudflare Pages/Workers settings are interchangeable with a traditional Node server.

## 12. Acceptance checklist

The receiving developer should mark each item complete only after evidence exists:

- [ ] Repository cloned from the handover branch and clean install succeeds.
- [ ] Lovable-specific Vite/Nitro preset replaced/configured for the selected server.
- [ ] Build, unit tests, and TypeScript checks pass.
- [ ] Backend migration approach agreed with the project owner.
- [ ] Full source backup obtained and restore tested.
- [ ] Database, auth, storage, and secrets migrated or intentionally retained on managed Supabase.
- [ ] All SQL migrations reviewed and applied to staging in order.
- [ ] Full server-function, RLS, grants, and storage authorization audit completed.
- [ ] Super Admin owner ID verified securely.
- [ ] Role-by-role journeys and direct-call privilege tests pass.
- [ ] Email/auth redirects and final-domain cookie settings work.
- [ ] Desktop/mobile, accessibility, and error-state checks completed.
- [ ] Production cutover, rollback, backup schedule, and maintenance ownership documented.
- [ ] Project owner has tested and accepted the new deployment.

## 13. Ownership and communication

The receiving developer is responsible for infrastructure migration, deployment, domain setup, and ongoing technical maintenance after accepting the handover. Any change to live member data, roles, or production access must be coordinated with the college's authorized project owner.

Do not request or share passwords in chat or commit them to Git. Use an approved secret-sharing mechanism and rotate credentials after handover where appropriate.
