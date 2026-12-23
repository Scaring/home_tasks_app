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
- **Second parent:** invited from the first parent's account via a one-time invite link or 8-character code, valid 48h, single use. Sets a password on first login (see decision 9).
- **Child profile:** no email. Created by a parent. Every family member, including children, has a **phone number** connected to the family (stored normalized, E.164). Child signs in with phone number + **own 6-digit PIN** (hashed). Each child has a separate PIN. Parent can reset a child's PIN from the parent account. On first login the child sets the PIN (decision 9).
- **Parent PIN:** kept for sensitive actions (approve rewards, change points, edit members). Stored hashed, not plaintext. Replaces the current `parentPin` field.

## Tokens (JWT)

Replaces the server-side session model. Stateless signed JWTs, one per signed-in member.

- **Master token:** issued to the parent who registered the family. Role `master`.
- **Secondary token:** issued to every other member (second parent, child). Role `secondary`.
- Both token types have the same lifetime: **7 days** (owner decision 5a).
- Claims: `sub` (member id), `familyId`, `role` (`master` | `secondary`), `memberType` (`parent` | `child`), `tv` (token version, see revocation), `iat`, `exp`. No PINs, emails or phone numbers in claims.
- Signing: HS256 with a secret from environment (`JWT_SECRET`, at least 256 bits). The server refuses to start in production without it. Verification pins the algorithm list (`HS256` only); `alg: none` is rejected.
- Delivery: `HttpOnly`, `SameSite=Lax`, `Secure` cookie. Not readable from JS, so no token in `localStorage`. `Secure` is required when `NODE_ENV=production`.
- Revocation: each member row stores `tokenVersion`. Every request checks the token's `tv` against the stored value (one indexed lookup per request). Logout, PIN reset, removal from family, or a suspected leak increments `tokenVersion`, which invalidates every token that member holds. A JWT cannot be revoked otherwise, so this check is required, not optional.
- Authorization is still server-side on every request: `role` decides what a secondary token may do (see Roles table). Secondary tokens cannot call master-only routes even when they hold a valid signature.

Why not stateless-only: without the `tv` check, a stolen token stays valid until `exp`. With a 30-day lifetime that is too long for a public service.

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

## Public deployment requirements

The app must be safe for users on the open internet, not only on a home LAN.

- HTTPS only in production. HTTP allowed only for `NODE_ENV=development`.
- Rate limits on all auth endpoints, per IP and per account (the lockout rule above).
- CORS restricted to the app origin. No wildcard.
- Security headers on responses (CSP, `X-Content-Type-Options`, `Referrer-Policy`, HSTS once HTTPS is confirmed).
- Passwords, PINs and tokens never logged. Use the redaction rules from `docs/logging-spec.md` (section 3.6).
- Secrets only from environment; no defaults in code.
- Token and PIN comparisons use constant-time functions.

## Decisions (confirmed by owner)

1. Children have no email. They sign in by phone number + their own PIN. Email for children is not planned.
2. Each child has a separate PIN.
3. **Changed by decision 8:** email verification is required for the registering parent. The rest of the MVP still has no password reset.
4. No password reset in the MVP. Recovery is via the second parent or a manual DB edit.

## Decisions (JWT rework, owner request)

5. **Changed:** all members get JWTs with the same lifetime. Parent who registered the family gets a `master` token; every other member (second parent, child) gets a `secondary` token. Owner's wording: "parent who registered family will get master jwt, and family members will get secondary jwt with the same life time." Lifetime value: **open**, see open questions.
6. **Spec default, owner did not object:** server-side session storage is replaced by JWT plus a per-member `tokenVersion` check (see "Tokens (JWT)").
7. **Spec default, owner did not object:** tokens are delivered in an `HttpOnly` cookie, not in JS-readable storage.

## Decisions (owner answers to open questions)

5a. **Token lifetime: 7 days** for master and secondary tokens.
5b. **Child PIN: 6 digits** (minimum and fixed length). The 5-attempt, 5-minute lockout still applies.
5c. **Phone numbers are connected to the family.** Each family member has a phone number tied to that family. Child login is phone + PIN as before, and the login must resolve the phone number within the family context (exact rule for a number used in two families is still to be specified; see open question e).
8. **Email verification for the registering parent.** Registration creates the account, sends a verification email, and the family is active only after the link is confirmed. Unverified accounts cannot sign in.
9. **First login sets the password.** Every family member except the one who registered the family sets their own password on first login. Sets the password, not a PIN, for second parents. For children the same first-login step sets the 6-digit PIN (owner wording: "set the password"; see open question f).

## Open questions (remaining)

e. Phone number used in two families: may one phone number belong to members of two families? If yes, child login needs a family code or a second identifier to choose the family. If no, the number must be unique globally.
f. Children and "password": owner wrote "set the password" on first login. Children have no email and sign in with phone + PIN, so this is read as "set the 6-digit PIN". Confirm, or should children also get a password?
