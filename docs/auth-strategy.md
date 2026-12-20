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
- **Child profile:** no email, no password. Created by a parent. Optional **phone number** as the child's access identifier (stored normalized, E.164). The child signs in with phone number + **own 4–6 digit PIN** (hashed). Each child has a separate PIN. Parent can reset a child's PIN from the parent account.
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
- `POST /api/auth/child-login` — child phone number + child PIN (PIN is per child)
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

## Decisions (confirmed by owner)

1. Children have no email. They sign in by phone number + their own PIN. Email for children is not planned.
2. Each child has a separate PIN.
3. No email verification in the MVP. Add later.
4. No password reset in the MVP. Recovery is via the second parent or a manual DB edit.
