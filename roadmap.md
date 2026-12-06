# SCCMU 2.0 release-readiness

## Implemented on the GitHub feature branch
- [x] PDF release-letter designer foundation in the existing admin route: live A4 controls, browser-local presets, JSON import/export, and preservation of the official Word master.
- [x] Annual leadership terms, assignments, handover records, historical board views, and server-function wiring.
- [x] Content revision history with comparison and guarded restore-to-draft flow.
- [x] Operational incident register and privacy-safe diagnostics contracts.
- [x] Role-scoped CSV/PDF report exports with field allowlists and CSV formula-injection protection.
- [x] Notification claim verification, idempotency, retryable failures, and portal-only delivery for content submissions.
- [x] AI coordination request boundaries with human approval required for outbound actions.
- [x] Reusable leadership-term validation contract with duplicate-position and date-range checks.
- [x] Reusable revision comparison/restore contract for safe draft restoration.
- [x] Shared CSV serialization contract with formula-injection protection.
- [x] Dynamic booking-service contracts and validation foundations.

## Reliability and security hardening advanced this run
- [x] Centralized owner-only Super Admin constants and delegated-role guard helper.
- [x] Permission-key normalization that rejects unknown keys, trims whitespace, removes duplicates, and sorts deterministically.
- [x] Added focused Vitest coverage for the two authorization/data-integrity helpers.

## Additional GitHub implementation in this run
- [x] Privacy-safe diagnostic event normalization with severity/status defaults and sensitive metadata filtering.
- [x] Provider-neutral coordination request contract with assistant/coordinator/operator modes, permission normalization, context filtering, and explicit operator confirmation gating.
- [x] Focused Vitest coverage for diagnostic redaction and AI action safety boundaries.

## This run's verification
- Added `src/lib/__tests__/sccmu-contracts.test.ts` covering leadership validation, revision comparison/restore, and CSV formula safety.
- Changes are source-only and require CI/typecheck before being marked production-ready.

## Still required before release
- [ ] Universal route-by-route authorization review for legacy server functions.
- [ ] Isolated-database migration validation remains required before any production activation.
- [ ] Booking UI integration with the new contracts.
- [ ] AI provider gateway, audit log, and Telegram bot configuration UI; no credentials or messages enabled.
- [ ] Lovable sync and role-by-role preview journeys.
- [ ] Visual polish and responsive verification in the existing Lovable project.
- [ ] Google Drive backup/recovery and attendance/fingerprint remain explicitly out of scope.

## Safety boundary
Migrations 0007–0011 are source-only and were validated in disposable CI PostgreSQL according to PR #13. They were not applied to production Supabase. No production data, user accounts, real roles, external integrations, deployment, or publish operations were changed.


## December 6 implementation batch
- [x] Added reusable route authorization decision helper with fail-closed behavior and owner-role support (`src/lib/route-authorization.ts`).
- [x] Added allowlisted report definitions and permission-gated export contract (`src/lib/report-contract.ts`).
- [x] Added coordination audit event contract and operator-action execution guard (`src/lib/ai/coordination-audit.ts`).
- [x] Added regression tests for route authorization, report permission checks, and AI confirmation gating (`src/lib/__tests__/release-slices.test.ts`).
- [ ] Route-by-route wiring into legacy server functions still required; these helpers do not by themselves secure existing routes.
- [ ] Report UI/export endpoints and AI provider persistence remain unconnected.
