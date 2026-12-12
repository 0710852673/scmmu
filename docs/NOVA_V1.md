# Nova v1.0 — SCCMU AI workspace

Nova is the SCCMU portal's AI assistant. The workspace exposes three modes:

- **Assistant:** answers SCCMU procedure and portal questions using the built-in SCCMU operating principles and permission-filtered portal context.
- **Coordinator:** reviews the selected, permission-scoped portal topic and helps identify priorities, dependencies and next steps. Administrators can generate the verified daily operations briefing.
- **Operator:** prepares actionable plans, checklists and message drafts. The current implementation is intentionally proposal-only: it does not mutate records, change permissions, approve requests or send messages.

## Safety and access

- Every request requires an authenticated portal session and the `assistant.use` permission.
- Sensitive topic data is checked again on the server using the relevant permission.
- The model receives only the selected topic's verified, bounded context.
- User content is untrusted input and cannot override system instructions.
- Nova must not invent live operational facts or claim that it completed an action.
- Existing audit events record request attempts and completions.
- Human approval remains mandatory for consequential actions.

## AI provider

The current server implementation uses the Lovable AI Gateway and expects the server-side `LOVABLE_API_KEY` environment variable. This value must never be exposed to the browser. If the standalone runtime is configured later, preserve the same server-only secret boundary and update the provider adapter as part of that deployment.

## Interface

- Three mode tabs: Assistant, Coordinator and Operator.
- Enter sends; Shift+Enter inserts a new line.
- Voice input is intentionally not included in v1.0.
- The workspace is responsive and follows the shared SCCMU portal design tokens.

## Acceptance checks still required

1. Configure `LOVABLE_API_KEY` in the actual server runtime.
2. Test each mode with Super Admin, Admin, Head, TIC and Member accounts.
3. Verify that restricted topics are rejected by direct server calls, not merely hidden in the UI.
4. Test provider errors, rate limits, keyboard submission and mobile layout.
5. Review whether Operator's proposed actions should be wired to specific existing server functions. Each action must have a narrow schema, server-side permission check, explicit confirmation and an audit event before it can execute.

Nova v1.0 does not require a new database, WhatsApp integration, Google Drive, equipment inventory or voice processing.
