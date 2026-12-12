# Nova v1.0 — SCCMU AI workspace

Nova is the SCCMU portal's AI assistant. It is designed to work with the existing portal and does not require a separate knowledge database.

## Three modes

- **Assistant:** answers SCCMU procedure and portal questions using built-in operating principles and permission-filtered portal context.
- **Coordinator:** reviews verified, permission-scoped portal information, identifies priorities and gaps, and prepares practical next steps. Administrators can generate the daily operations briefing.
- **Operator:** prepares plans and drafts, and exposes a small set of real portal actions in a separate operator console. Current actions are booking status updates, incident creation and incident status updates, and contribution review decisions (approve, reject or reopen).

## Operator execution boundary

Operator actions are not executed by interpreting free-form AI text. The user selects a specific action and record in the UI, reviews the values, and confirms through a browser confirmation step. The server then validates the action schema and record identifiers, derives the acting user from the authenticated session, rechecks the required permission, performs only the specific allowlisted mutation, and writes an audit event identifying the action and approving account.

Current action permissions:
- Booking status update: `coverage.manage`.
- Create or update an incident: `incidents.write`.
- Review a contribution: `content.review`; the member receives an in-portal notification and the action is audited.

The Operator does not currently send external messages, assign members, alter permissions, approve content, delete records, or perform arbitrary database operations. Those workflows must be added individually with the same validation, permission, confirmation and audit requirements.

## Assistant access and data

All portal roles (Super Admin, Admin, Head, TIC and Member) can use Nova. Access to operational topics and actions remains separately permission-scoped. Sensitive topics are checked again on the server; hiding a UI control is not treated as authorization.

The model receives only the selected topic's verified, bounded context. It must not invent live operational facts, reveal credentials, or claim to have performed a portal action. User-provided text is untrusted input.

## AI provider

The current server implementation uses the Lovable AI Gateway and expects the server-side `LOVABLE_API_KEY` environment variable. This value must never be exposed to the browser. The server runtime must provide this secret securely. If the standalone runtime is configured later, preserve the server-only secret boundary and update the provider adapter as part of that deployment.

## Interface

- Three mode tabs: Assistant, Coordinator and Operator.
- Enter sends; Shift+Enter inserts a new line.
- Voice input is intentionally excluded from v1.0.
- Responsive workspace follows the shared SCCMU portal design tokens.

## Verification checklist

1. Configure `LOVABLE_API_KEY` in the actual server runtime.
2. Run unit tests, TypeScript validation and production build.
3. Test all three modes with Super Admin, Admin, Head, TIC and Member accounts.
4. Verify restricted topics and operator actions are rejected by direct server calls.
5. Test invalid IDs, rejection reasons, empty incident titles, repeated submissions, provider errors and rate limits.
6. Confirm audit events are recorded for every successful operator action.
7. Complete browser, mobile and accessibility checks against the Lovable preview and the actual deployment runtime.

Nova v1.0 does not require a new database, WhatsApp, Telegram, Google Drive, equipment inventory or voice processing. It uses existing portal tables and services.
