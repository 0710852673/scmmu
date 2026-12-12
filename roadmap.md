# SCCMU 2.0 — Handover status

## Selected security fixes — 12 December 2026

- [x] Verify sign-in privacy, member patch validation, rankings privacy, and booking/notification authorization fixes (101 tests passed; automatic preview build OK).
- [ ] Apply selected access-policy fixes only after explicit production migration authorization (projects, bookings, participation, contributions, profile activation, role helpers).
- [ ] Obtain confirmation before introducing independent approval for staff achievements and administrator contributions.
- [ ] Attendance finding remains blocked by the standing instruction not to modify attendance.

Details and the exact remaining selected issues: `docs/SELECTED_SECURITY_FIXES.md`.

Last updated: 11 December 2026

This tracker distinguishes code present in the repository from work that still requires real infrastructure, staging data, credentials, or human verification. A checked item means the implementation exists in the current handover branch; it does not mean production acceptance is complete.

## Implemented in the current handover branch

- [x] Public website and authenticated member/admin portal.
- [x] Editorial public-site and portal visual refresh, responsive layout refinements, and shared navigation/components.
- [x] Release-letter designer foundation, preview/generation, and browser-local layout presets.
- [x] Leadership terms, assignments, handover records, and historical board views.
- [x] Content revision history with guarded restore-to-draft flow.
- [x] Operational incident register and diagnostics foundations.
- [x] Role-scoped report exports with field allowlists and CSV formula-injection protection.
- [x] Content-submission notification verification, idempotency, retryable claims, and portal notifications.
- [x] Nova AI workspace with Assistant, Coordinator and Operator modes, role-scoped portal context, mode-specific personality and keyboard send.
- [x] Nova Operator console for explicitly confirmed booking-status, incident and contribution-review actions with server-side permission checks and audit events.
- [x] Nova access for Super Admin, Admin, Head, TIC and Member; operational topics and actions remain permission-scoped.
- [x] Booking status/delete server mutations with validation, authorization checks, and audit events.
- [x] Custom permission-role administration restricted to the configured Super Admin.
- [x] Member performance/contribution mutations with server-side permission checks and audit events.
- [x] GitHub Actions checks for dependency installation, unit tests, TypeScript, disposable PostgreSQL migration validation, and production build.
- [x] Tracked environment file removed from the handover branch; environment files ignored by Git.
- [x] Developer handover guide and repository README updated.
- [x] Public-site footer has no individual developer credit.

- [x] Disable public-form-triggered outbound email to unverified, user-supplied addresses; public contact/booking flows are portal-only pending a verified-email design.

## Receiving developer must complete

- [ ] Review current handover branch and consolidate only after inspecting all open/overlapping PRs.
- [ ] Replace/configure Lovable-specific Vite/Nitro preset for the selected standalone server runtime.
- [ ] Decide whether to retain managed Supabase or fully replace Supabase database/auth/storage dependencies.
- [ ] Obtain authorized full database and storage backup; verify restore in staging.
- [ ] Audit all migrations, live schema, auth users, storage, RLS, grants, triggers, functions, extensions, and scheduled jobs.
- [ ] Complete route-by-route server-function authorization review and direct-call escalation tests.
- [ ] Verify configured Super Admin owner ID securely.
- [ ] Run end-to-end feature tests against isolated staging with role-specific accounts.
- [ ] Configure production secrets, email/auth redirects, HTTPS, reverse proxy, logs, health checks, backups, and rollback.
- [ ] Complete browser/device/accessibility verification.
- [ ] Connect and test the new domain, then coordinate the production cutover.

## Deferred integrations

- [ ] WhatsApp provider integration and approved delivery workflow.
- [ ] Telegram bot integration/configuration (optional).
- [ ] Google Drive backup and recovery.
- [ ] Attendance/fingerprint hardware integration.

## Safety boundary

The CI migration workflow uses disposable PostgreSQL only. No production migration, production data write, real account/role change, external notification, integration activation, deployment, or publication is authorized by this code handover. Production operations require a separate backup, staging validation, and approval from the authorized project owner.

See [docs/DEVELOPER_HANDOVER.md](docs/DEVELOPER_HANDOVER.md) for the detailed architecture and migration instructions.
