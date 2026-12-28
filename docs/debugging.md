# Debugging QuestBoard

Design: [logging-spec.md](logging-spec.md).

## Where the logs are

- Console where the server runs.
- `logs/app-YYYY-MM-DD.log`: one JSON object per line. Kept for `LOG_RETENTION_DAYS` (7).

Settings are listed in `.env.example`. PINs, passwords, tokens and cookies are redacted; phone numbers and emails are masked.

## Playbook

1. Turn on verbose logs: set `LOG_LEVEL=debug` in `.env` and restart the server (`npm run dev`). In the browser, add `?debug=1` to the URL. It stays on until you run `localStorage.removeItem('qb_debug')`.
2. Reproduce the bug and note the time.
3. In the app, press **Debug** (bottom right) and then **Copy**, or note the request ID on the error screen.
4. Find the server lines:
   - macOS/Linux: `grep "<reqId>" logs/app-*.log`
   - PowerShell: `Select-String "<reqId>" logs\app-*.log`
5. For "why is the balance wrong?": `grep "\"childId\":\"<id>\"" logs/app-*.log` and read the `"scope":"domain"` lines in order. Group tasks log `childIds` (a list), so also search for the bare ID.
6. For a server error, the `error` line has the stack and the route.

`LOG_LEVEL=trace` also logs redacted request bodies. These include titles and descriptions, so switch it off afterwards.

## Example

"Spend Points for XP" showed *Internal server error*. The debug panel had:

```
error http.failed Internal server error. reqId=2ca64222-6932-4b62-a56c-0359ea0c4e6f
      {"method":"POST","path":"/api/families/…/children/…/level-up","status":500}
```

`grep 2ca64222 logs/app-*.log` returned (shortened):

```
{"level":"error","scope":"db","event":"db.save_failed","collection":"history","step":"insert","err":{"type":"MongoBulkWriteError","message":"Document failed validation"}}
{"level":"error","scope":"api","event":"request.failed","status":500,"err":{…}}
{"level":"error","scope":"http","event":"request","path":"/api/families/:familyId/children/:childId/level-up","status":500}
{"level":"error","scope":"client","source":"browser","event":"http.failed"}
```

The first line gives the cause: the insert into `history` was rejected. (This failure was forced on a test database.)

`step: "insert"` means the old documents were already deleted, so **that collection is now incomplete in MongoDB**. The server still holds the full data in memory, and the next successful save writes it back. Fix the cause and save again **before restarting the server**.

## Log events reference

| Event | Scope | Level | Fields |
|---|---|---|---|
| `request` | http | info / warn / error | method, path, params, status, durationMs, familyId, childId, actor |
| `request.rejected` | api | warn | status, route, input (field types only) |
| `request.invalid_body` | api | warn | status, reason |
| `request.failed` | api | error | status, errorId, route, err |
| `route.not_found` | api | warn | method, path |
| `request.body` | api | trace | body |
| `family.created` | domain | info | familyId, parentCount, childCount |
| `child.added` / `child.removed` | domain | info | familyId, childId |
| `child.updated` | domain | info | familyId, childId, changedFields |
| `child.theme_changed` | domain | info | familyId, childId, from, to, actor |
| `child.theme_locked` / `child.theme_unlocked` | domain | info | familyId, childId, actor |
| `points.awarded` | domain | info | familyId, childId, points, newBalance |
| `points.spent_xp` | domain | info | familyId, childId, points, level |
| `level.up` | domain | info | familyId, childId, level |
| `task.created` / `task.approved` | domain | info | familyId, taskId (list), childIds, recurrence |
| `task.suggested` | domain | info | familyId, taskId, childId, recurrence |
| `task.status_changed` | domain | info | familyId, taskId, from, to |
| `task.confirmed` / `task.rejected` | domain | info | familyId, taskId, childId, pointsEarned, bonus, levelBonus |
| `task.deleted` | domain | info | familyId, taskId, scope |
| `reward.created` / `reward.approved` / `reward.deleted` | domain | info | familyId, rewardId, type |
| `reward.suggested` | domain | info | familyId, rewardId, childId |
| `reward.claimed` / `reward.claim_updated` | domain | info | familyId, claimId, childId, status, costPoints |
| `<event>.detail` | domain | debug | title (tasks and rewards) |
| `auth.pin_failed` | domain | info | familyId, reason |
| `auth.pin_verified` | domain | debug | familyId |
| `db.connected` / `db.migration` / `db.seeded` | db | info | database, step, count, source, durationMs |
| `db.save` | db | debug | counts, durationMs |
| `db.save_failed` | db | error | collection, step, documents, err |
| `db.config_missing` | db | warn | setting |
| `db.json_import_failed` | db | error | reason |
| `scheduler.rollover` | scheduler | info | familyId, resetDaily, archivedOneTime |
| `scheduler.next_run` | scheduler | info | nextRun |
| `scheduler.rollover_failed` | scheduler | error | err |
| `server.started` / `server.listen_failed` / `server.start_failed` | server | info / fatal | port, err |
| `process.uncaught_exception` / `process.unhandled_rejection` | process | fatal | err |
| `http.ok` / `http.failed` | browser | debug / warn / error | method, path, status, durationMs, reqId |
| `ui.render_error` / `ui.uncaught` | browser | error | message, stack |
| `ui.navigate` | browser | debug | path |

Browser events reach the server log (`scope: "client"`) only at `warn` and `error`.
