# Selected security fixes — 12 December 2026

Scope: only the seventeen requested scanner findings. No production mutations, migrations, notifications, deployment, publication, or attendance changes were performed.

## Seven findings resolved in source

- Sign-in account enumeration: invalid credentials now return the same message for missing, inactive, unconfirmed, and wrong-password accounts. Existing lockout behavior remains.
- Contact-message address disclosure and public email relay (two findings): verified the existing portal-only implementation, which reads no email field and sends no email. These did not require additional code changes.
- General notification email: authenticated staff retain portal delivery; administrator or configured Super Admin authorization is required for outbound email.
- Anonymous booking assignment: authorization now precedes booking reads and writes. Only verified staff can route assignments; submitting the public booking itself is unchanged. Public submission no longer automatically assigns division heads.
- Member rankings privacy: queries use the authenticated caller's database client, preserving existing row policies rather than bypassing them with privileged reads. Ordinary members no longer receive the full leaderboard.
- Privileged member patch injection: strict validation rejects properties outside the existing member editor contract, including identity, activation, organizational identifiers, and roles.

The legacy optional booking-status `reason` input remains accepted for compatibility, without changing the portal-only status notification behavior; this also resolves the preview's two existing type errors.

## Ten selected findings still active

Production changes are not authorized by the standing project safeguard. No pending finding has been marked fixed or ignored.

| Selected finding | Required next action |
| --- | --- |
| Staff can self-record attendance | Attendance remains explicitly excluded; needs separate authorization. |
| Arbitrary member role lookup | Authorize a database-function change that preserves self checks and authorized staff lookup without creating recursive role policies. |
| Arbitrary member staff-status lookup | Same database authorization and recursion-safe testing as role lookup. |
| Project editors can bypass publication review | Authorize tightening live insert/update policies so editor-only access cannot set approved/public states; preserve authorized publishing. |
| Public bookings can set confirmed status | Authorize constraining public insert values to the initial unreviewed state and unassigned fields. |
| Event signup can set approved status | Authorize requiring pending status and empty reviewer fields on member inserts. |
| Members can approve contributions on insert | Authorize requiring pending status and empty reviewer fields on own inserts. |
| Members can reactivate their own profiles | Authorize protecting account-control columns without breaking approved member edits or administrator management. |
| Staff can award themselves achievements | Confirm that independent approval is required, then authorize the corresponding live write restriction. |
| Administrators can raise rules and approve their own contributions | Confirm independent-review policy before altering legitimate administrator powers; enforce through live write/approval rules after authorization. |

## Verification

- All 101 existing and new unit/contract tests passed with capped workers.
- New behavioral tests cover uniform sign-in errors, anonymous and ordinary-member assignment denial before reads, safe contact responses, authenticated-client ranking reads, staff email denial, administrator email preservation, and member patch rejection/acceptance.
- `git diff --check` passed.
- Automatic preview type/build validation reported `build OK` after the changes; no manual build or typecheck was run.
- Tests mock services and credentials: no production login, database write, email dispatch, or authenticated browser workflow was exercised. Live access policies were inspected read-only.
- The seven resolved findings were submitted to the security finding-management tool. Unselected findings remain untouched. A fresh security rescan is still needed; unit tests are not penetration testing.