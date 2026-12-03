# SCCMU 2.0 readiness evidence

## GitHub implementation in PR #13
- Role permission policy with explicit mapping from the live portal roles (`administrator`, `tic`, `executive_board`, `section_head`, `member`); legacy `administrator` is not silently promoted to Super Admin.
- Server-side permission administration for role definitions and assignments, with permission allowlists and protected Super Admin handling.
- Release-letter PDF layout designer integrated into the existing admin route, with live A4 preview, bounded layout controls and browser-local presets/import-export.
- Atomic release-letter save through a service-role-only database function; letter and member rows are committed together. Migration `0007_release_letter_atomic_save.sql` passed disposable PostgreSQL validation and remains unapplied to production.
- Verified content-submission notifications: server-side ownership/pending-state checks, versioned idempotency claims, retryable delivery failures and recipient resolution. Migration `0008_content_submission_notification_guard.sql` passed disposable PostgreSQL validation. This new content-submission path sends portal notifications only, never email.
- Annual leadership terms, assignments and handover records connected to authenticated server functions and an admin screen.
- Content revision history with server-side listing, comparison and guarded restore-to-draft UI.
- Operational incident register connected to authenticated server functions and an admin screen.
- Role-scoped report exports with field allowlists and spreadsheet-formula neutralization, connected to an admin export screen.
- Booking timestamp/status validation and notification eligibility contracts.
- AI coordination request boundaries; outbound actions remain blocked pending human approval.
- Diagnostics redaction for sensitive metadata keys and identifier-like values.

## Reliability and validation
- Disposable PostgreSQL CI validates migrations 0007–0012, including atomic letter/member save and rollback, notification claim ownership/idempotency/retry, revision triggers, leadership records, incident records, and Telegram outbox access/state constraints.
- Latest verified PR CI run #217 passed on commit `c43695668aef619c585c16652dd038c3b8e8f130`: 60 unit tests across 13 test files, disposable PostgreSQL migration validation through migration 0012, lint step (non-blocking baseline) and production build. The Telegram network-failure safety correction is a later commit and must pass CI before merge.
- The lint command remains non-blocking because the repository-wide baseline reports thousands of existing issues; a green workflow does not mean the lint baseline is clean.
- The migration fixtures use a disposable PostgreSQL service in GitHub Actions only. No production database was used.

## Remaining limitations before production rollout
- The new authorization policy is connected to the new permission-management and feature server functions, but it is not yet a universal authorization boundary for every legacy server function. Complete a route-by-route authorization review before production rollout.
- Review role-by-role journeys in the actual portal preview after the separately authorized Lovable sync.
- Confirm operational ownership, retention policy and escalation process for incidents and content revisions before enabling these workflows for all members.
- Booking operations still need dedicated server functions and role-scoped UI wiring; current coverage screens use authenticated Supabase client queries governed by RLS. Booking status notification validation is server-side, but booking mutations have not yet been fully moved behind server functions.
- The read-only AI assistant endpoint now uses the Lovable AI gateway and server-resolved permissions. It can answer procedures and summarize upcoming events, pending content titles, or a limited coverage overview. It does not execute actions or access private contact/member fields.
- A daily operations briefing endpoint summarizes upcoming events, active bookings, open incidents, pending content and Telegram drafts awaiting approval. It is admin-only and read-only.
- AI can prepare Telegram drafts, but they remain pending until an administrator explicitly approves them.
- Telegram backend now supports draft creation, admin review, compare-and-set approval and delivery to one server-configured chat. The target chat cannot be supplied by the browser. No message is sent without an explicit approval action.
- Telegram delivery requires server-only `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` variables. Neither value is committed. Until configured, approval returns a configuration error and sends nothing.
- A message that Telegram accepts but whose final database status update fails remains in `sending` for manual reconciliation; it is deliberately not auto-retried because that could duplicate a message.
- Timeout/network failures also remain claimed in `sending` with an explicit unknown-outcome marker. They are not automatically retried, because Telegram may have accepted the message before the connection failed.

## Safety boundary
- Production Supabase remains untouched. Migrations 0007–0012 have only been tested against disposable CI PostgreSQL and have not been applied to production.
- No user accounts or real roles changed; no emails or external integrations enabled.
- No Lovable sync, merge to `main`, publish or deployment performed. The current Lovable project remains on the previous `main` commit until the verified feature branch is merged and synced.
- Attendance and Google Drive backup/recovery remain deferred.

## Security follow-up (2 December 2026)
- AI caption generation now requires the server-resolved `assistant.use` permission; browser authentication alone is insufficient.
- Member administration and the separate onboarding flow now reserve administrator account creation, editing and deletion for the single Super Admin. The Super Admin account itself is protected from deletion and role changes.
- The database `app_role` enum does not contain a `super_admin` value. The owner identity is therefore resolved from the server-only `SCCMU_SUPER_ADMIN_USER_ID` environment variable. Set this to the authorised owner's Supabase Auth user UUID in the server environment before enabling Super Admin-only actions. Do not place it in client-side variables or commit its value.
- Until that server variable is configured, Super Admin-only actions fail closed. Existing administrator accounts do not gain Super Admin status automatically.
- Booking status emails now verify that the requested notification status matches the persisted booking status.
- The owner environment variable must be configured in the server runtime and verified against the intended owner account before enabling administrator-account management.

- The AI assistant records actor, role, topic and prompt length in the activity log; it does not store prompt text.
- AI context is limited to the selected topic and an explicit field allowlist. Live data summaries are read-only.
