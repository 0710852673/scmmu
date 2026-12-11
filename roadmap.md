# SCCMU 2.0 release readiness

## Implemented in the current GitHub work
- [x] PDF release-letter designer foundation: live A4 controls, browser-local layout presets, JSON import/export, preview/generation, and preservation of the official Word master.
- [x] Annual leadership terms, assignments, handover records, historical board views, and server-function wiring.
- [x] Content revision history with guarded restore-to-draft flow.
- [x] Operational incident register and privacy-safe diagnostics contracts.
- [x] Role-scoped report exports with field allowlists and CSV formula-injection protection.
- [x] Notification submission verification, idempotency, retryable claims, and portal-only content-submission delivery.
- [x] AI Coordinator server functions and portal workspace, role-scoped summaries for events, pending content, incidents, leadership/handover, and coverage; section heads see only their own assignments.
- [x] Administrator daily briefing includes leadership continuity indicators, returns only the generated summary and aggregate counts, and is not coupled to Telegram.
- [x] AI usage attempts are audited with minimal metadata and bounded per-user request limits; response timestamps identify the verified context time.
- [x] AI caption image input restricted to the configured HTTPS Supabase Storage origin.
- [x] Booking status/delete server mutations with input validation, role checks, audit logging, UI integration, and persisted-status notification verification.
- [x] Custom permission-role administration restricted to the server-configured Super Admin; creation, assignment, deletion, and removal are audited.
- [x] Performance/achievement mutations use fine-grained member-write permissions; contribution review uses content-review permissions with server-side input validation and audit events.
- [x] Responsive homepage hero and sign-in layout refresh; homepage uses approved SCCMU gallery photography where available and honours the configured hero title.
- [x] Unit tests and disposable PostgreSQL migration validation in CI; latest successful validation is recorded in the PR checks.

## Final focused polish pass
- [x] Confirm GitHub branch latest commit matches the clean Lovable checkout.
- [ ] Finish scoped editorial UI, compact featured shelf, and homepage settings feedback.
- [ ] Verify public routes and reachable non-attendance portal states at phone/tablet/desktop sizes.
- [ ] Run tests, inspect automatic preview validation, and commit UI-only work.
- [ ] Report production-write-free verification limits and exact commit.

## Current visual polish and preview verification
- [x] Verify the requested GitHub branch and exact synced commit.
- [x] Audit public routes in both themes at phone, tablet and desktop widths.
- [x] Audit every non-attendance portal route in both themes without production writes.
- [ ] Fix confirmed homepage, sign-in, navigation, responsive-control and accessibility issues.
- [ ] Re-run route, theme, keyboard, dialog and overflow checks after the fixes.
- [ ] Run available tests and automatic build validation; commit the verified UI-only changes.

## Release work still required
- [ ] Complete exhaustive route-by-route authorization review, including legacy API handlers, database RLS/grants, storage policies, and direct-call escalation tests.
- [ ] Verify the Super Admin owner ID is configured correctly in the deployment environment; do not infer or expose it in client code.
- [ ] Verify all existing feature slices end-to-end against a non-production Supabase environment: letters, leadership, revisions, incidents, reports, bookings, notifications, and permissions.
- [ ] Lovable sync, preview repair, and role-by-role journeys after the GitHub branch is reviewed.
- [ ] Replace/approve the final high-resolution homepage/sign-in hero artwork; current implementation prioritizes approved gallery photography with a fallback asset.
- [ ] Full desktop/tablet/mobile checks across every public and portal route.
- [ ] Full dark/light theme verification; light theme requires a complete visual system, not a colour swap.
- [ ] Accessibility pass for keyboard focus, contrast, labels, error states, and touch targets.
- [ ] Confirm scheduled operational workflows and any app-side automation in the non-production preview.
- [ ] Review public-page content for accuracy and remove any placeholder or unverified claims.

## Explicitly deferred
- [ ] Telegram bot integration and configuration UI.
- [ ] Google Drive backup and recovery.
- [ ] Attendance/fingerprint integration.
- [ ] WhatsApp integration.

## Safety boundary
All CI database validation runs against disposable PostgreSQL. No production Supabase migration, data write, real account/role change, external notification, integration activation, deployment, or publication is authorized by this work. Keep the pull request unmerged until reviewed and explicitly approved.
