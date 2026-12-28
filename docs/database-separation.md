# Database Separation: Development and Production

Status: proposal, pending owner approval of the open items at the end.
Branch: `database-separation` (from `dev`). PR to `dev`.
Related: `docs/auth-strategy.md` (public deployment, personal data in the database).

## 1. Why

- Production will hold real emails, phone numbers, and password and PIN hashes once the app is public.
- Development work (seed data, schema experiments, test runs) must not be able to touch that data.
- A bug or a careless command in development should not be able to delete or overwrite production.

## 2. Target setup

- Two environments, never shared: `development` and `production`.
- Each has its own MongoDB instance. Preferred: separate cluster. Minimum acceptable: separate database on the same cluster, with separate database users.
- The app reads one connection string per environment from environment variables (`MONGODB_URI`). There is no default URI in code.

## 3. Rules

1. **Startup guard.** With `NODE_ENV=production`, the server refuses a `MONGODB_URI` that points at a development host or a development database name. With any other value, it refuses a production host. The server exits with a clear error message, not a silent fallback.
2. **Seed and test data stay in development.** `seed.ts` refuses to run when `NODE_ENV=production`.
3. **Migrations and schema changes run on development first,** then on production. A backup is taken and verified before each production run.
4. **Backups.** Production backups are scheduled. A restore is tested once before the public launch, and the restore steps are written down.
5. **Credentials.** Separate database users per environment. Production credentials are never stored on a development machine or committed to the repository. The production user has only the rights the app needs.
6. **Network.** Production access is limited to the server's address (IP allow-list or private networking).
7. **Personal data.** Development must not hold a copy of production personal data. If production data is needed for debugging, personal fields (email, phone, password and PIN hashes) are removed first, and the copy is deleted after use.
8. **Logs.** Connection strings and database credentials are never written to logs. This follows the redaction rules in `docs/logging-spec.md` (section 3.6).

## 4. Verification

- Start the server with `NODE_ENV=production` and a development URI: it must exit with an error and not serve requests.
- Start with `NODE_ENV=development` and a production URI: same result.
- Run `seed.ts` with `NODE_ENV=production`: it must refuse.
- Run one migration on development, then on production from a backup, and record the output.
- Restore a production backup into a scratch database and confirm the document counts match.

## 5. Open questions for the owner

1. **Hosting:** which MongoDB provider and region? Is a separate cluster for production acceptable in cost?
2. **Who runs production migrations and backups,** and where are backup copies kept?
3. **Naming:** database names (for example `home_tasks_dev` and `home_tasks_prod`) and the rule the startup guard checks. Confirm or give different names.
4. **Development data:** is seed data enough for development, or do you want an anonymised snapshot of production later?
