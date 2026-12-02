# SCCMU 2.0 readiness evidence

## GitHub implementation in PR #13
- Role permission policy and single-active-Super-Admin invariant helper.
- Incident record contracts and metadata sanitization.
- Release-letter template import/export validation, including printable-area bounds and package-size checks.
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
- Prevents CSV formula injection and restricts report fields to explicit per-report allowlists.
- Redacts email, phone and IP-like values from otherwise innocuous diagnostic metadata and messages.

## Still required before calling the website complete
- Wire permission checks into authenticated server functions and existing admin routes; helpers alone are not a production authorization boundary.
- Connect release-letter designer contracts to the current PDF generation and official letterhead/master-document workflow.
- Persist revision history and leadership terms through a reviewed migration and isolated-development validation.
- Connect incident records to the existing error capture/dashboard; finish report filters and booking UI.
- Connect the AI provider abstraction to the existing AI gateway with server-derived identity/context and audit records. No outbound actions.
- Run full tests, typecheck, lint and production build; perform role-by-role preview journeys after Lovable sync.

## Validation and safety
- CI now runs bun run test before lint/build. The first run exposed incorrect relative imports in the combined contract test; those paths have been corrected. A fresh run on the corrected commit is required before merge or sync.
- Production Supabase remains untouched; migrations are preparation-only.
- No user accounts or real roles changed; no integrations or messages enabled.
- No Lovable sync, publish or deployment performed.
- Attendance and Google Drive remain out of scope.
