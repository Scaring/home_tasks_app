# Multi-child Support: Implementation Spec

Status: spec for implementation. Owner decisions (confirmed):
- **Per-child balance**: each child has their own points, XP, level, totals, tasks and rewards.
- **1 to 6 children per family**, no other cap.
- Parents stay family-level (1 to 2 parents). Parent PIN stays family-level.

Target branch: `feature/multi-child` (from `dev`). PR to `dev`.

## 1. Current state (to replace)

- `Family.child: FamilyMember` (single). Used in ~15 places.
- `Family.childPoints`, `totalPointsEarned`, `level`, `experiencePoints`: family-level economy.
- `Task` and `RewardClaim` have no child identifier.
- `HistoryEntry` has no child identifier.
- Seed (`server/shared/database/seed.ts`) and `server/schemas/family.json` assume one child.
- `Task.suggestedBy` stores a child's name string.

## 2. Target data shapes

### 2.1 `shared/entities/family.ts`

```ts
export type MemberRole = 'parent' | 'child';

export interface FamilyMember {          // parent (unchanged)
  _id: string;
  name: string;
  role: 'parent';
  avatar: string;
}

export interface ChildProfile {
  _id: string;                  // 24-char hex
  name: string;
  role: 'child';
  avatar: string;
  phone?: string;               // E.164, optional (for future phone login; not used yet)
  childPoints: number;          // spendable balance
  totalPointsEarned: number;    // lifetime
  level: number;                // 1–4
  experiencePoints: number;
  createdAt: string;            // ISO
}

export interface Family {
  _id: string;
  name: string;
  parents: FamilyMember[];      // 1–2
  children: ChildProfile[];     // 1–6
  parentPin?: string;           // (auth branch will hash this; out of scope here)
  createdAt: string;
}

export type FamilySummary = Omit<Family, 'parentPin'> & { hasParentPin: boolean };
```

Removed from `Family`: `child`, `childPoints`, `totalPointsEarned`, `level`, `experiencePoints`.

Rules:
- `children.length` between 1 and 6. `children` names unique within a family (case-insensitive).
- `childPoints >= 0`. `level` in 1–4. `level` = `levelForExperience(experiencePoints)` or higher (never decreases).

### 2.2 `shared/entities/task.ts`

Add:
```ts
assignedChildIds: string[];     // non-empty for active tasks; ids of ChildProfile
completedByChildId?: string;    // set when a child marks it done
```
Rules:
- Parent creates a task with `assignedChildIds` (≥1). Default if omitted: all children of the family.
- Each assigned child has their own completion state. Simplest model: one Task per child (see 2.2a). **Chosen model: one Task document per (task, child)**, so status, verification and bonuses stay independent. Group by `groupId`.

2.2a Add:
```ts
groupId: string;                // shared by all per-child copies created together
childId: string;                // the child this copy belongs to
```
Remove `assignedChildIds` and `completedByChildId` from the design above; the per-child copy model replaces them. Keep only `groupId` + `childId`.

- `suggestedBy` becomes `suggestedByChildId?: string` (name lookup happens on read). Keep `suggestedBy` as a display name snapshot for history.
- Suggestions (`isSuggestion: true`) are created with `childId` of the suggesting child.

### 2.3 `shared/entities/reward.ts` / `RewardClaim`

Add `childId: string` to `RewardClaim`. Rewards (catalogue) stay family-level: any child can claim any reward if they can afford it.

### 2.4 `shared/entities/history.ts`

Add `childId?: string` to `HistoryEntry`. Required for `task_completed`, `reward_claimed`, `points_awarded`, `level_up`, `experience_purchased`. Parent-only events without child may leave it undefined (none in MVP).

### 2.5 `shared/entities/dashboard.ts`

`DashboardData` gains:
```ts
children: ChildProfile[];            // for the selector
activeChildId?: string;              // present when the caller is a child view
```
`family` continues to be the public family summary (including `children`).

## 3. Migration (existing data)

Run once on startup, inside `store.load()` after reading the collections, before `save()`. Idempotent (check for `children` array presence).

1. Family with legacy `child` object and no `children`:
   - `children = [{ _id: child._id, name, role: 'child', avatar, childPoints, totalPointsEarned, level, experiencePoints, createdAt: family.createdAt }]`.
   - Delete `child`, `childPoints`, `totalPointsEarned`, `level`, `experiencePoints` from the family.
2. Tasks without `childId`:
   - For each family task (non-suggestion), set `groupId = task._id`, `childId = children[0]._id`. If the family has several children at migration time (not possible yet), copy per child.
   - Suggestions: `childId = children[0]._id`, `suggestedByChildId = children[0]._id`.
3. Reward claims without `childId`: set `childId = children[0]._id`.
4. History entries without `childId`: set `childId = children[0]._id` only for types `task_completed`, `reward_claimed`, `points_awarded`, `level_up`, `experience_purchased` (all are single-child in legacy data).
5. Save. Log the count of migrated documents.

The migration must not change `tasks` that already carry `childId`.

Seed: `buildSeedData()` produces a family with 2 children (e.g. "Leo" and "Mia") so the multi-child path is exercised. Points: Leo 65 (as today), Mia 0.

## 4. Endpoints

Keep existing URL shapes. Changes marked **[changed]**, additions **[new]**.

### 4.1 Families (`server/modules/families/family.routes.ts`)

- `GET  /families` — unchanged. Returns `FamilySummary[]` (now includes `children`).
- `POST /families` **[changed]** — body: `{ name, parents: [{name, avatar?}], children: [{name, avatar?}], parentPin? }`. `children` 1–6. Old `child` field returns 400 with a message "use children[]".
- `POST /families/:familyId/children` **[new]** — body `{ name, avatar? }`. Returns `ChildProfile`. Fails if already 6 children (400). Creates empty balance.
- `DELETE /families/:familyId/children/:childId` **[new]** — parent only. Refuses (409) if the child has pending reward claims or unconfirmed tasks. Removes the child's task copies and claims; keeps history (history rows stay with `childId`).
- `PATCH /families/:familyId/children/:childId` **[new]** — body `{ name?, avatar?, phone? }`.
- `POST /families/:familyId/verify-pin` — unchanged.
- `GET  /families/:familyId/dashboard?childId=` **[changed]** — `childId` selects the child view. Without it, returns the parent view (all children, all tasks). Response includes `children` and `activeChildId`.
- `POST /families/:familyId/children/:childId/level-up` **[changed]** — replaces `/families/:familyId/level-up`. Body `{ points }`. Spends that child's points.
- `POST /families/:familyId/children/:childId/points/award` **[changed]** — replaces `/families/:familyId/points/award`. Body `{ points }`.

Old family-level `level-up` and `points/award` routes are removed in this PR (no backwards compatibility needed; the frontend is updated in the same branch).

### 4.2 Tasks (`server/modules/tasks/task.routes.ts`)

- `POST /families/:familyId/tasks` **[changed]** — body adds `childIds: string[]` (1+). Creates one Task per child, sharing `groupId`. Returns `Task[]`.
- `POST /families/:familyId/tasks/suggest` **[changed]** — body adds `childId` (required). Returns one suggestion.
- `PATCH /families/:familyId/tasks/:taskId/approve-suggestion` **[changed]** — body adds `childIds?: string[]`. If it differs from the suggestion's child, creates copies (same groupId). Returns `Task[]`.
- `PATCH /families/:familyId/tasks/:taskId/status` — unchanged; `taskId` is the per-child copy.
- `PATCH /families/:familyId/tasks/:taskId/confirm` — unchanged URL; the earned points go to `task.childId`'s profile. Response adds `childId`, `childPoints` (that child's balance).
- `DELETE /families/:familyId/tasks/:taskId` **[changed]** — body/query `scope=group|child` (default `child`). `group` deletes all copies with the same `groupId`.

### 4.3 Rewards (`server/modules/rewards/reward.routes.ts`)

- `POST /families/:familyId/rewards` — unchanged (catalogue).
- `DELETE /families/:familyId/rewards/:rewardId` — unchanged.
- `POST /families/:familyId/rewards/:rewardId/claim` **[changed]** — body `{ childId }`. Checks that child's balance. Response includes that child's `childPoints`.
- `PATCH /families/:familyId/reward-claims/:claimId` — unchanged. Approve/reject acts on the claim's child.

### 4.4 Validation errors (new/changed)

- 400 `childId is required` when a child endpoint is called without it.
- 404 `Child not found in this family.` when `childId` is not in `family.children`.
- 400 `A family can have at most 6 children.`
- 409 `Child has open tasks or claims.` on child delete.

## 5. Service changes (server)

- `server/modules/families/family.service.ts`
  - `createFamily`: build `children[]`. Validate 1–6.
  - `getDashboard(familyId, childId?)`: filter tasks, claims and history by `childId` when provided. Parent view returns all.
  - `spendPointsForExperience(familyId, childId, points)`, `awardPoints(familyId, childId, points)`: operate on the child profile.
  - New: `addChild`, `updateChild`, `removeChild`.
  - `levelForExperience` unchanged.
- `server/modules/tasks/task.service.ts`
  - `createTask`/`approveSuggestion`: create copies per child.
  - `suggestTask`: `suggestedByChildId`, `suggestedBy` = child's name snapshot.
  - `confirmTask`: operate on the child profile found via `task.childId`. The level perk bonus (`family.level`) becomes `child.level`.
  - `deleteTask`: scope handling.
  - `syncTasksForFamily`: unchanged logic (per copy).
- `server/modules/rewards/reward.service.ts`
  - Claims check and debit the claim's child (`claim.childId`). Claim creation takes `childId`.
- `server/shared/database/store.ts`: migration step (section 3), inside `load()`.
- `server/shared/database/seed.ts`: two-child seed.

## 6. Schemas (`server/schemas/`)

- `family.json`: replace `child` with `children` (array, minItems 1, maxItems 6, items = ChildProfile schema). Remove the family-level balance fields. Add ChildProfile to `familyMember.json` or a new `childProfile.json`.
- `task.json`: add `groupId` (string), `childId` (string), `suggestedByChildId` (string, optional).
- `reward_claim` schema (if present in `collections.json`): add `childId`.
- `historyEntry.json`: add optional `childId`.

Update `server/schemas/collections.json` if it lists required fields.

## 7. Frontend changes

Files (all under `src/`):

1. `shared/...` consumers via `api.ts` — update types re-exported from shared.
2. `features/auth/LoginPage.tsx` — the member dropdown lists parents plus each child. Selecting a child goes to `/:familyId/child-board?childId=...` (or a child route with the id). Parent PIN logic unchanged.
3. `features/auth/RegisterPage.tsx` — child step becomes a repeatable list (1–6 children). Submit `children[]`.
4. `app/AppRouter.tsx` — keep routes. Child board reads `childId` from the query string or route param. Choose: `/:familyId/child-board/:childId` (preferred; deep links per child).
5. `modules/families/components/FamilyModal.tsx` — add/remove children (calls `POST/DELETE .../children`).
6. `modules/families/components/StatsBanner.tsx` — shows the active child's stats (name, avatar, level, points). Parent view: child switcher.
7. `modules/families/components/AddPointsModal.tsx`, `SpendExperienceModal.tsx` — target the selected child's id.
8. `modules/families/family.api.ts` — new child endpoints; `levelUp`/`awardPoints` take `childId`.
9. `modules/board/components/BoardHeader.tsx` — role switch plus child selector (parent view).
10. `modules/board/useBoardController.ts` — holds `activeChildId`; reads it from the route; passes `childId` to dashboard and API calls.
11. `modules/board/BoardTemplate.tsx` — `dashboard.family.childPoints` → active child's `childPoints`; `disabled` checks use the same.
12. `modules/board/components/ParentReviewQueues.tsx` — claims show the child's name; `canAfford` uses that child's points.
13. `modules/rewards/components/RewardColumn.tsx` — progress bar and affordability use the active child's points. Claim sends `childId`.
14. `modules/rewards/reward.api.ts` — claim takes `childId`.
15. `modules/tasks/components/TaskCard.tsx` — shows child name badge in parent view.
16. `modules/tasks/components/CreateTaskModal.tsx` — multi-select of children (default: all). Sends `childIds`.
17. `modules/tasks/components/SuggestTaskModal.tsx` — sends `childId` of the active child.
18. `modules/tasks/components/ApproveSuggestionModal.tsx` — child multi-select (optional).
19. `modules/tasks/task.api.ts` — payloads updated (`childIds`, `childId`, `scope`).
20. `modules/history/components/HistoryPanel.tsx` — filter by child in parent view; show child name per entry.
21. `i18n.tsx` — new strings: "Add child", "Remove child", "Assign to", "Max 6 children", etc. (EN and UA).
22. `styles.css` — child selector chips and the child-remove control.

Child-facing rule: a child session sees only tasks, claims, history and balance for their own `childId`. Enforced on the server (dashboard with `childId` returns only that child's rows), not only in UI.

## 8. Acceptance criteria

1. Register a family with 3 children; each child has independent points and level.
2. Create a task assigned to 2 of 3 children; only those 2 see it; completing and confirming for one does not change the other's balance.
3. Claim a reward as child A; child B's balance is unchanged.
4. Parent can add a 4th child and remove it when it has no open items; removal with open items returns 409.
5. Attempting a 7th child returns 400.
6. Migration: a database with the legacy single-child shape loads, gets `children[0]`, all tasks/claims/history carry `childId`, and a second startup changes nothing.
7. `npm run build` passes; `npm start` runs; manual pass on parent view and child view.
8. Existing parent PIN flow still works.

## 9. Out of scope (later branches)

- Phone-based child login (the `phone` field is stored but not used).
- Auth hashing and sessions (auth branch).
- Recurring task changes, undo, reject-with-note (other research items).
- Leaderboards and streaks.

## 10. Suggested implementation order

1. Shared types + schemas.
2. Migration + seed (verify with a copy of `server/data/db.json`).
3. Family service and routes (children CRUD, per-child balance).
4. Task service and routes (per-child copies, confirm on child).
5. Reward service and routes.
6. Dashboard with `childId` filter.
7. Frontend API clients and types.
8. Frontend UI (sections 7.1–7.22), child route first, then parent view.
9. Build, start, and manual check against acceptance criteria.

## 11. Implementation highlights:

1. Per-child points, XP, levels, tasks, claims, and history.
2. Idempotent legacy MongoDB migration; second startup confirmed clean.
3. Child CRUD endpoints, 1–6 validation, task grouping/assignment, reward isolation.
4. Multi-child registration, child routes/selectors, task assignment, history filtering, and child badges.
5. Updated schemas, seed data, APIs, and UI styles.

## 12. Additional chenges:

### Implemented settings functionality:
1. Added settings icon after family members in BoardHeader.tsx.
2. Moved language selection into settings for both children and parents.
3. Parents can add, rename, and remove children in FamilyModal.tsx.
4. Child rename is persisted through the existing API.
5. Added English/Ukrainian translations and responsive styling.

### Implemented reward logic:
1. Added common, personalized, and group reward types.
2. Common rewards are reserved by the first requesting child.
3. Personalized rewards target one selected child.
4. Group rewards require equal contributions from every child.
5. Added child reward suggestions and parent approval/decline flow.
6. Added reward type labels, contribution progress, validation, and translations.
7. Added persistence schema and legacy data migration support.