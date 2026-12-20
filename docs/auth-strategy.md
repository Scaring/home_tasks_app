# Auth & Registration Strategy (MVP)

Status: proposal, pending review.

## Current state (as found in code)

- `shared/entities/family.ts`: a family has 1–2 parents and 1 child, with an optional plaintext `parentPin`.
- `LoginPage` lists families and lets the user pick a member. There is no credential check: the only gate is an optional parent PIN, verified via `api.verifyPin`.
- `RegisterPage` exists as a UI only. Nothing persists identity.
- No sessions, tokens or cookies. Any client can call any API route with a family id.

So the app is effectively unauthenticated. This proposal adds real identity without making the family-on-a-home-LAN experience heavier.

## Model

- **Family = tenant.** Every record is scoped by `familyId`. The server checks membership on every request, not just on login.
- **Parent account:** email + password. Created on registration, which also creates the family. Password hashed with argon2id (fallback: bcrypt cost ≥ 12).
- **Second parent:** invited from the first parent's account via a one-time invite link or 8-character code, valid 48h, single use.
- **Child profile:** no email, no password. Created by a parent. The child signs in on the family device with a **4–6 digit child PIN** (hashed) or by picking their avatar and entering the PIN. Parent can reset it.
- **Parent PIN:** kept for sensitive actions (approve rewards, change points, edit members). Stored hashed, not plaintext. Replaces the current `parentPin` field.

## Sessions

- Server-issued session cookie: `HttpOnly`, `SameSite=Lax`, `Secure` when served over HTTPS. Random 256-bit token, stored hashed server-side.
- Lifetime: parents 30 days sliding; child sessions 7 days, and the child cannot change parent settings.
- Logout invalidates the server-side session.
- Works on LAN over plain HTTP for the MVP. `Secure` is enabled automatically once HTTPS is configured.

## Brute-force protection

- Login and PIN endpoints: 5 failed attempts → 5-minute lockout per account and per IP.
- Generic error messages ("invalid credentials"), no account enumeration.

## Roles and permissions

| Action | Parent | Child |
|---|---|---|
| Create/edit tasks & rewards | yes | no (may suggest tasks) |
| Approve tasks / rewards | yes (parent PIN) | no |
| Claim rewards / complete tasks | yes | yes (own only) |
| Manage members, invites, PINs | yes (parent PIN) | no |
| View family history | yes | own history only |

## API surface (new)

- `POST /api/auth/register` — parent + family
- `POST /api/auth/login` — parent email/password
- `POST /api/auth/child-login` — family + child id + child PIN
- `POST /api/auth/logout`
- `GET  /api/auth/me`
- `POST /api/families/:id/invites` — create parent invite (parent only)
- `POST /api/auth/invites/accept` — second parent joins
- `POST /api/families/:id/members/:memberId/pin` — set/reset child PIN (parent only)
- `POST /api/families/:id/parent-pin/verify` — replaces the current plaintext check

## Registration flow (UI)

1. Parent: name, email, password → family name → first child (name, avatar, PIN).
2. Optional: invite second parent (copy code/link).
3. Land on child board or parent board.

## Open questions for the owner

1. Are children allowed to have their own email later (e.g. teens)? Default in this proposal: no.
2. Keep one shared device login per family, or each child signs in separately? Default: separate child PIN per child.
3. Is email verification required for the MVP? Default: no (LAN-only app); add when deployed publicly.
4. Is a password reset needed for parents in the MVP? Default: no, reset via the second parent or manual DB edit.
