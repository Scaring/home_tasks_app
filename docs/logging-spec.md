# Logging & Debugging Strategy: Implementation Spec

Status: spec for implementation. Analysis is based on `dev` (and the implementation branch `feature/theme-selection-ipmlementation`, which changes UI files but not the logging points listed here).

## 1. Current state (analysis)

Backend (Express 5 + MongoDB, `server/`):
- Logging is `console.log` / `console.error` only: 9 calls total. Startup, Mongo connect, migration counts, midnight rollover failures, the unhandled-error handler in `server/routes/api.ts`, and the top-level start failure.
- No request logging: method, path, status, duration are not recorded.
- No request ID: a user reporting "the reward didn't save" cannot be matched to a server line.
- `HttpError` (4xx) responses are not logged at all, so validation and 404 problems are invisible.
- Domain actions (task created, suggested, approved, confirmed, rejected; reward claimed, approved; points awarded or spent; level-up; child added, removed, renamed; theme or lock changed) are not logged. The `history` collection is a user-facing audit, not an ops log, and is not a substitute.
- `store.save()` replaces whole collections on every mutation (`deleteMany` + `insertMany`). Nothing records how long saves take or whether they fail halfway. This is the most likely place for silent data problems.
- The midnight rollover and `syncTasksForFamily` run without any log of what changed.
- Secrets risk: parent PIN is stored and sent in request bodies (`verify-pin`, `level-up`, and the new PIN-gated routes). Any body logging must redact it.

Frontend (React + Vite, `src/`):
- `src/shared/api/httpClient.ts` converts network failures and non-JSON responses into user messages, but discards the status code, URL and response body. Nothing reaches the console or the server.
- No React error boundary: a render error leaves a blank screen with no record.
- No global handler for `window.onerror` or `unhandledrejection`.
- No debug switch. The only way to see what happened is the browser devtools network tab.

Tooling:
- Scripts: `dev`, `dev:server` (tsx watch), `dev:client` (vite), `build`, `start`. No test runner and no lint.
- No `logs/` directory, no `.gitignore` entry for logs.

Conclusion: a parent or child who hits a bug today leaves no trace the developer can use. The fix needs (a) structured server logs with request IDs, (b) domain event logs, (c) client-side error capture that sends a request ID to the server, and (d) a way to turn on verbose output without a code change.

## 2. Goals

1. Every API request can be traced from the browser error to the server log line using one request ID.
2. Every failed request, unhandled error and client-side error is recorded with enough context to reproduce it (route, family, child, input shape with secrets removed).
3. Domain state changes (points, claims, approvals, theme, children) leave a one-line record that can be grepped.
4. Debug output is off by default and turned on by configuration, not by editing code.
5. No secrets, PINs, phone numbers or tokens appear in any log, ever.
6. Logs are readable on Windows and easy to search (one JSON object per line, plus a readable console format in development).

Non-goals: metrics, tracing backends (OpenTelemetry), remote log shipping, user-facing audit UI. These can come later.

## 3. Backend design

### 3.1 Logger

- Use **pino** (`pino`, plus `pino-pretty` as a dev dependency). Both are MIT. Get owner approval before adding (section 9).
- Module: `server/shared/logger/logger.ts` exports `logger` (root) and `createLogger(scope)` (child logger with a `scope` field, e.g. `scope: 'tasks'`).
- Levels: `fatal`, `error`, `warn`, `info`, `debug`, `trace`. Default `info`.
- Config (env, documented in `.env.example`):
  - `LOG_LEVEL` (default `info`; `debug` shows domain details; `trace` shows request bodies after redaction).
  - `LOG_FORMAT` = `pretty` | `json` (default `pretty` when `NODE_ENV !== 'production'`, else `json`).
  - `LOG_DIR` (default `logs/`, created on start). One file per day: `logs/app-YYYY-MM-DD.log`, JSON lines always, regardless of console format.
  - `LOG_RETENTION_DAYS` (default `7`). Old files are deleted on startup.
- `logs/` is added to `.gitignore`.
- Output goes to stdout (console format) and the daily file (JSON). Use `pino.multistream` or a transport; keep it simple and Windows-safe (no `/tmp`; use the `LOG_DIR` default).

### 3.2 Request context and request ID

- Middleware `server/shared/logger/requestContext.ts`, mounted first in `server/index.ts`:
  - Reads `X-Request-Id` from the request if it looks valid (≤64 chars, `[A-Za-z0-9-]`), otherwise generates one (`crypto.randomUUID()`).
  - Stores it with the child logger in `AsyncLocalStorage` so any service can call `getLogger()` and get the request ID without passing it around.
  - Sets `X-Request-Id` on the response.
- Request log (one line per request, on `finish`):
  - fields: `reqId`, `method`, `path` (route template when available, e.g. `/api/families/:familyId/tasks/:taskId/confirm`, plus the actual ids in `params`), `status`, `durationMs`, `familyId`, `childId` (from params or query, if present), `actor` (`parent` | `child` | `anon`, when the route knows it).
  - Level: `info` for 2xx/3xx, `warn` for 4xx, `error` for 5xx.
  - Path parameters are logged; request bodies are not logged at `info`.

### 3.3 Error logging

- Update `server/routes/api.ts` error handler:
  - `HttpError` (4xx): `warn` with `status`, `message`, `route`, `reqId`. No stack.
  - Other errors (5xx): `error` with full stack, `route`, `reqId`, and a short `errorId` (same as `reqId`). Response body becomes `{ error: 'Internal server error.', requestId }`.
- Add a 404 handler for `/api/*` that logs `warn` with method and path (currently unknown routes fall through to the SPA handler silently).
- Express JSON parse errors (`express.json()`) are logged as `warn` with `reqId`, status 400, and no body.
- `process.on('unhandledRejection')` and `process.on('uncaughtException')` log `fatal` with stack before exit.

### 3.4 Domain event logs

Use `createLogger('domain')` with explicit event names so lines can be grepped: `event` field, one per action, at `info`. Include `familyId`, `childId` where relevant, and the ids of the affected records (never titles or free text at `info`; titles are allowed at `debug`).

| Event | Where | Fields |
|---|---|---|
| `family.created` | family.service createFamily | familyId, parentCount, childCount |
| `child.added` / `child.removed` / `child.updated` | family.service | familyId, childId, changedFields (names only) |
| `child.theme_changed` | family.service updateChild | familyId, childId, from, to, actor |
| `child.theme_locked` / `child.theme_unlocked` | family.service | familyId, childId, actor |
| `points.awarded` | family.service awardPoints | familyId, childId, points, newBalance |
| `points.spent_xp` | family.service spendPointsForExperience | familyId, childId, points, level |
| `level.up` | family.service and task.service | familyId, childId, level |
| `task.created` / `task.suggested` / `task.approved` | task.service | familyId, taskId, childId or childIds, recurrence |
| `task.status_changed` | task.service updateStatus | familyId, taskId, from, to |
| `task.confirmed` / `task.rejected` | task.service confirmTask | familyId, taskId, childId, pointsEarned, bonus, levelBonus |
| `task.deleted` | task.service deleteTask | familyId, taskId, scope |
| `reward.created` / `reward.deleted` | reward.service | familyId, rewardId, type |
| `reward.claimed` / `reward.claim_updated` | reward.service | familyId, claimId, childId, status, costPoints |
| `auth.pin_failed` | family.service verifyPin | familyId, reason (no pin value) |
| `auth.pin_verified` | family.service verifyPin | familyId (debug only) |

Failed business rules (e.g. spend more than balance, 7th child, locked theme) are logged by the error handler (section 3.3) with the rule name in the message, not as separate events.

### 3.5 Persistence and scheduler

- `store.initialize()`: log `db.connected` (database name, ms), `db.migration` (per migration step, counts), `db.seeded` (if seed data used).
- `store.save()`: log at `debug` each save with collection names, document counts, `durationMs`. Log `error` with stack if a save throws, and do not swallow the error.
- `syncTasksForFamily`: log `scheduler.rollover` at `info` with familyId, count of reset daily tasks, count of archived one-time tasks.
- Midnight timer: log `scheduler.next_run` with the next run time at `info` after each run.
- Warn on startup if `MONGODB_URI` is missing or the database name is missing (currently an exception; keep the exception, add the log line).

### 3.6 Redaction

- Central `redact()` used by the logger (pino `redact` option) and by any manual body logging.
- Redact paths (case-insensitive key match): `pin`, `parentPin`, `password`, `token`, `authorization`, `cookie`, `set-cookie`, `phone` (mask to last 2 digits: `***42`), `email` (mask to first char and domain).
- Request bodies are logged only at `trace`, after redaction, truncated to 2 KB.
- Never log the `MONGODB_URI` or any `.env` value.

## 4. Frontend design

### 4.1 Client logger

- `src/shared/logging/logger.ts`: `log.debug/info/warn/error(event, data)`.
- Console output always for `warn` and `error`. `info` and `debug` only when debug mode is on.
- Debug mode is on when any of these is true: `localStorage.qb_debug === '1'`, URL has `?debug=1` (sets localStorage), or `import.meta.env.DEV`.
- Errors and warnings are batched and sent to `POST /api/client-logs` (max 20 entries per request, flushed every 5 s or on page hide, using `navigator.sendBeacon` where possible). Entries include: `level`, `event`, `message`, `route` (location.pathname), `reqId` (if the failed request had one), `userAgent` (short), `timestamp`, and `data` (redacted by the server, not trusted).
- Disable sending with `VITE_CLIENT_LOG_ENDPOINT=off` for local builds if needed.

### 4.2 HTTP client

- `src/shared/api/httpClient.ts`:
  - Generates a request ID per call (`crypto.randomUUID()`), sends it as `X-Request-Id`.
  - On success at `debug`: `http.ok` with method, path, status, durationMs.
  - On failure: `warn` (4xx) or `error` (5xx and network) with method, path, status, durationMs, `reqId`, and the server's `error` message. Do not log response bodies beyond the `error` field.
  - Keep the existing user-facing messages unchanged.

### 4.3 Global capture

- React `ErrorBoundary` at the app root: logs `ui.render_error` with component stack, shows a simple fallback with the request ID (if any) and a "Reload" button.
- `window.addEventListener('error', ...)` and `'unhandledrejection'`: log `ui.uncaught` with message and stack.
- Log route changes at `debug` (`ui.navigate`).

### 4.4 Debug panel (dev and debug mode only)

- Small floating button (bottom-right, hidden unless debug mode is on) that opens a panel with the last 200 client log entries, filter by level, and a "Copy" button that copies the entries as JSON. The user can paste this to the developer.
- Must not show PINs (the logger never receives them; verify with a test).

## 5. Client log endpoint

- `POST /api/client-logs` in `server/modules/logs/` (new module, follows existing module structure).
- Validates: array of ≤20 entries; each `message` ≤500 chars; `data` ≤2 KB serialized; rejects anything else with 400.
- Rate limit: 60 requests per minute per IP (in-memory counter is enough for MVP).
- Writes to the same logger with `scope: 'client'` and `source: 'browser'`.
- Disabled (404) when `LOG_CLIENT_ENDPOINT=off`.

## 6. Debugging playbook (ship this as `docs/debugging.md`)

1. Turn on verbose logs: set `LOG_LEVEL=debug` in `.env`, restart `npm run dev`. For the browser, add `?debug=1` to the URL.
2. Reproduce the bug. Note the time.
3. From the UI: open the debug panel and copy the entries, or note the request ID shown on the error screen.
4. Find the server line: `grep "<reqId>" logs/app-YYYY-MM-DD.log` (PowerShell: `Select-String "<reqId>" logs\app-*.log`).
5. For a state change question ("why is the balance wrong?"): `grep "\"childId\":\"<id>\"" logs/app-*.log` and read the `domain` events in order.
6. For a server error: the `error` line has the stack and the route.

Add a short "Log events reference" table to the same doc (generated from section 3.4).

## 7. Config reference (`.env.example`)

```
LOG_LEVEL=info
LOG_FORMAT=pretty
LOG_DIR=logs
LOG_RETENTION_DAYS=7
LOG_CLIENT_ENDPOINT=on
```

## 8. Acceptance criteria

1. Every API response has an `X-Request-Id` header, and the same id appears in exactly one `request` line in the log file.
2. A 400 validation error logs `warn` with status and route, no stack. A 500 logs `error` with stack and returns `requestId` in the body.
3. Changing a child's theme produces a `child.theme_changed` line with the from and to values and no PIN.
4. Entering a wrong parent PIN produces `auth.pin_failed` with no PIN value. Grep for the PIN value in the log returns nothing.
5. A render error in the React tree shows the fallback screen and sends an `ui.render_error` entry to `/api/client-logs`, visible in the log file with the same route.
6. `LOG_LEVEL=debug` shows `http.ok`-equivalent and domain debug lines; `LOG_LEVEL=info` hides them.
7. Log files are created under `logs/`, are gitignored, and files older than `LOG_RETENTION_DAYS` are removed on startup.
8. A unit test (or script) checks that `redact()` masks `pin`, `parentPin`, `password`, `token`, `authorization`, `phone`, `email`.
9. `npm run build`, `npx tsc --noEmit` and server startup all pass; the migration logs its counts once and no errors on second start.
10. `docs/debugging.md` exists and the playbook steps work end to end on one reproduced bug (show the output).

## 9. Decisions needed from the owner

1. Approve new dependency `pino` (+ `pino-pretty` dev-only). Alternative without dependencies: a small custom JSON logger (about 80 lines). Recommended: pino.
2. Keep the client log endpoint enabled in production builds? Default: enabled, rate-limited.
3. Log retention: 7 days default. Confirm or change.
4. Are log lines with `titles` (task or reward names) acceptable at `debug` only? Default: yes, `debug` only.

## 10. Implementation order

1. `server/shared/logger/*` (logger, request context, redaction) + unit test for redaction.
2. Request middleware and error handler changes; 404 handler; process-level handlers.
3. Store and scheduler logs.
4. Domain event logs (family, task, reward services).
5. `server/modules/logs/` client endpoint.
6. Frontend logger, HTTP client IDs, ErrorBoundary, global handlers.
7. Debug panel.
8. `docs/debugging.md` and `.env.example`, `.gitignore`.
9. Verify against acceptance criteria; paste outputs into the PR.

## 11. Files (expected)

- New: `server/shared/logger/logger.ts`, `server/shared/logger/requestContext.ts`, `server/shared/logger/redact.ts`, `server/modules/logs/logs.routes.ts`, `server/modules/logs/logs.service.ts`, `src/shared/logging/logger.ts`, `src/shared/logging/ErrorBoundary.tsx`, `src/shared/logging/DebugPanel.tsx`, `docs/debugging.md`, `logs/.gitkeep`.
- Changed: `server/index.ts`, `server/routes/api.ts`, `server/shared/database/store.ts`, `server/modules/families/*.ts`, `server/modules/tasks/task.service.ts`, `server/modules/rewards/reward.service.ts`, `src/shared/api/httpClient.ts`, `src/main.tsx` (or app root), `.env.example`, `.gitignore`, `package.json` (pino deps).
