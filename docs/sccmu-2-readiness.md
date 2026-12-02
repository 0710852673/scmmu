# SCCMU 2.0 readiness evidence

## GitHub implementation in PR #13
- Role permission policy with explicit mapping from the live portal roles (`administrator`, `tic`, `executive_board`, `section_head`, `member`); legacy `administrator` is not silently promoted to Super Admin.
- Incident record contracts and metadata sanitization.
- Release-letter template import/export validation, including printable-area bounds and package-size checks.
- Atomic release-letter save through a service-role-only database function; letter and member rows are committed together. Migration `0007_release_letter_atomic_save.sql` is prepared, not applied.
- Verified content-submission notifications: server-side ownership/pending-state checks, versioned idempotency claims, retryable delivery failures and recipient resolution. Migration `0008_content_submission_notification_guard.sql` is prepared, not applied. This new content-submission path sends portal notifications only, never email.
- Annual leadership terms, assignment and handover validation.
- Content revision numbering, comparison and active-staff restore guard.
- Booking timestamp/status validation and notification eligibility.
- Role-scoped report export with field allowlists and spreadsheet-formula neutralization.
- AI coordination request boundaries; outbound actions remain blocked pending human approval.
- Diagnostics redaction for sensitive metadata keys and identifier-like values.

## Reliability fixes in this batch
- Rejects invalid calendar dates, duplicate/invalid leadership identifiers and invalid term boundaries.
- Rejects malformed booking timestamps and invalid booking/notification states.
- Rejects mismatched revision entity chains and inactive restore actors.
- Rejects malformed release-letter templates and fields outside printable bounds.
- Release-letter save validates date, event/body lengths, student count, duplicate students and member fields before invoking the atomic database function.
- Prevents CSV formula injection and restricts report fields to explicit per-report allowlists.
- Redacts email, phone and IP-like values from otherwise innocuous diagnostic metadata and messages.

## Still required before calling the website complete
- Wire the new fine-grained policy into all authenticated server functions and existing admin routes; current legacy staff guards remain in place and the new helper is not yet a global production authorization boundary.
- Run the atomic-save migration and full release-letter workflow tests against an isolated disposable PostgreSQL/Supabase database before deployment; production remains untouched.
- Persist revision history and leadership terms through reviewed migrations and authenticated server functions.
- Connect incident records to the existing error capture/dashboard; finish report filters and booking UI.
- Connect the AI provider abstraction to the existing AI gateway with server-derived identity/context and audit records. No outbound actions.
- Finish diagnostics/incidents, revision history, leadership history, report filtering and booking UI server wiring.
- Complete a full typecheck and role-by-role preview journeys after the eventual authorized Lovable sync.

## Validation and safety
- CI now runs bun run test before lint/build. The first run exposed incorrect relative imports in the combined contract test; those paths have been corrected. CI run #133 on the integrated branch passed all 60 unit tests across 13 test files and the production build. The lint command remains non-blocking and reports the repository-wide baseline (4,274 lint problems); it is not represented as passing.
- Production Supabase remains untouched; migrations are preparation-only.
- No user accounts or real roles changed; no integrations or messages enabled.
- No Lovable sync, publish or deployment performed.
- Attendance and Google Drive remain out of scope.
