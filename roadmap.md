# SCCMU 2.0 release-readiness

## Implemented on the GitHub feature branch
- [x] PDF release-letter designer foundation in the existing admin route: live A4 controls, browser-local presets, JSON import/export, and preservation of the official Word master.
- [x] Annual leadership terms, assignments, handover records, historical board views, and server-function wiring.
- [x] Content revision history with comparison and guarded restore-to-draft flow.
- [x] Operational incident register and privacy-safe diagnostics contracts.
- [x] Role-scoped CSV/PDF report exports with field allowlists and CSV formula-injection protection.
- [x] Notification claim verification, idempotency, retryable failures, and portal-only delivery for content submissions.
- [x] AI coordination request boundaries with human approval required for outbound actions.
- [x] Dynamic booking-service contracts and validation foundations.

## Reliability and security hardening advanced this run
- [x] Centralized owner-only Super Admin constants and delegated-role guard helper.
- [x] Permission-key normalization that rejects unknown keys, trims whitespace, removes duplicates, and sorts deterministically.
- [x] Added focused Vitest coverage for the two authorization/data-integrity helpers.

## December 6 security contract additions
- [x] Added allowlisted route/report/AI audit contracts and privacy-safe diagnostics helpers with regression tests.
- [x] Aligned all report kinds to the canonical `reports.export` permission and added it to the custom permission catalog.
- [ ] Route-by-route authorization, report endpoint wiring, and AI provider persistence remain unimplemented.

## Still required before release
- [ ] Universal route-by-route authorization review for legacy server functions. The route helper requires a server-derived actor; client-provided roles and permissions are never trusted.
- [ ] Isolated-database migration validation remains required before any production activation.
- [ ] Booking UI integration with the new contracts.
- [x] Added provider-neutral AI gateway and role-scoped operations briefing contracts with bounded input/output, fail-closed configuration, privacy redaction, and regression tests. Provider persistence/UI and external integrations remain disabled.
- [ ] Lovable sync and role-by-role preview journeys.
- [ ] UI integration pass: role-matched module navigation, responsive release-letter designer, consistent module states and feedback.
- [ ] Visual polish and responsive verification in the existing Lovable project.
- [ ] Google Drive backup/recovery and attendance/fingerprint remain explicitly out of scope.

## Safety boundary
Migrations 0007–0011 are source-only and were validated in disposable CI PostgreSQL according to PR #13. They were not applied to production Supabase. No production data, user accounts, real roles, external integrations, deployment, or publish operations were changed.

## Current visual polish pass
- [ ] Review all non-attendance public and portal routes.
- [ ] Refine shared surfaces, navigation, typography, controls, and media presentation.
- [ ] Verify public desktop/mobile and authenticated portal; report access blockers.
- [ ] Run available tests and inspect automatic build/type validation.
