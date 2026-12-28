# Handoff: Implement Child Themes + Noto Emoji

For: a coding agent (Sonnet-class or stronger). Read this file first, then `docs/theme-selection-spec.md` (the full spec, decisions already confirmed by the owner). This file is the execution order and the rules. If the two files disagree, the spec wins on behaviour and this file wins on process.

## 0. Ground rules

- Repo: `D:/pet_projects/home_tasks_app` (Windows, bash shell via git-bash, use forward slashes in native tool paths).
- GitHub: `origin` = `https://github.com/Scaring/home_tasks_app.git`. Credentials are already stored in git credential helper. Do not print or write tokens into any file or commit.
- Base branch: `dev`. Never push to `main`. Never merge a PR yourself; the owner reviews and merges.
- Branch: `feature/child-themes` created from the latest `dev` (after PR #10 is merged; if it is not yet merged, branch from `feature/theme-selection-spec` and say so in the PR body).
- One PR for the whole feature is acceptable, but commit in the order of section 3 so each commit builds.
- PR: open against `dev`, title `feat: child visual themes (Playful/Warm/Calm), per-child theme lock, Noto Emoji icons`. Body lists what changed, how it was verified, and what was not verified.
- Do not change the `ageMode` behaviour that already exists in the spec, and do not change parent-PIN logic beyond what section 4 requires.
- Do not add new runtime dependencies without listing them in the PR body. Self-host fonts; do not call Google Fonts at runtime.
- Do not add emoji directly in components. All icons go through `src/icons/iconMap.ts`.

## 1. Confirmed decisions (do not re-open)

- Themes: **Playful**, **Warm**, **Calm**. Parent dashboard is always **Calm**.
- Child can change own theme in child settings, unless the parent locked it.
- Parent can change theme, age mode, and theme lock per child, behind the parent PIN (age mode and lock require PIN; theme from parent side requires PIN).
- Defaults on child creation: Little → Playful, Junior → Warm, Explorer → Calm. Default `ageMode` = `junior`. Default `themeLocked` = `false`.
- Colours in spec section 2.1 are approved, including the two new danger colours.
- Icons: Noto Emoji SVG only, filenames as listed in spec section 7.2 (verify each exists in the Noto Emoji repo before using it).

## 2. Work breakdown

Each step is a commit. Keep the build green after each.

### Step 1: shared types, schema, migration
- `shared/entities/family.ts`: add to `ChildProfile`: `theme: 'playful' | 'calm' | 'warm'`, `themeLocked: boolean`, `ageMode: 'little' | 'junior' | 'explorer'`.
- `server/schemas/family.json`: add the three fields with enums; `themeLocked` boolean.
- `server/shared/database/store.ts` (inside `load()`, after collections are read, before `save()`): migration as in spec section 3, idempotent. Missing `ageMode` → `junior`; missing `theme` → derived from `ageMode` (Little→playful, Junior→warm, Explorer→calm); missing `themeLocked` → `false`.
- `server/shared/database/seed.ts`: seed children get explicit values (Leo: junior/warm; Mia: little/playful).
- Verify: run the server once on a copy of legacy data, confirm children got the fields, run again and confirm no changes.

### Step 2: service and routes
- `server/modules/families/family.service.ts`: `updateChild(familyId, childId, patch, actor)` where actor is `'parent' | 'child'`.
  - Child actor: may set `theme` only when `themeLocked === false`. Otherwise throw 403 `Theme is locked by a parent.`
  - Child actor: may not set `ageMode` or `themeLocked` (403).
  - Validate enums: 400 `Invalid theme.` / `Invalid age mode.`
- `server/modules/families/family.routes.ts`: `PATCH /families/:familyId/children/:childId`. Determine actor from the existing auth/PIN mechanism in this repo (check how the parent PIN is currently verified; the auth branch may not be merged yet, so use the same mechanism the current `verify-pin` flow uses and document it in the PR).
- `GET /families/:familyId/dashboard?childId=` returns the child's `theme`, `ageMode`, `themeLocked`.
- Verify with curl: child theme change ok when unlocked; 403 when locked; parent lock toggles; invalid enum → 400.

### Step 3: theme tokens and provider
- `src/theme/tokens.ts`: single source of token values from spec section 2.1 and 2.2 (colours, fonts, radii) for `playful`, `warm`, `calm`.
- `src/theme/ThemeProvider.tsx`: sets CSS variables on `document.documentElement`. Parent views force `calm`. Child views use the child's `theme`.
- `src/styles.css`: replace hard-coded colours with variables. Step goal: Calm must look almost identical to today. Take a before/after screenshot of the board in Calm to prove it.
- Self-host fonts under `src/assets/fonts/` (Nunito, Inter, Quicksand). Include OFL licence files.
- Contrast check: write a small script `scripts/check-contrast.ts` that computes WCAG ratios for every text/surface and status pair in each theme. Fail the script if any text pair is below 4.5:1 (large text 3:1). Run it and paste the output in the PR body.

### Step 4: child "Look" settings
- New `src/modules/settings/ChildLookSettings.tsx`: three cards (Playful / Warm / Calm), each with a small preview. Selected card has a visible check (icon + text, not colour only).
- Changing the card applies immediately (optimistic), then PATCHes. On failure revert and show a message.
- If `themeLocked`: show the cards disabled with "Locked by parent".
- Add to the child settings menu (the settings panel added earlier in `BoardHeader`).

### Step 5: parent per-child settings
- New `src/modules/settings/ParentChildSettings.tsx`: per child row with theme select, age mode select, lock toggle. All behind the existing parent PIN gate.
- Parent view itself uses Calm tokens (no change to parent layout beyond tokens).

### Step 6: Noto Emoji icon map
- Download only the SVGs needed (list in spec 7.2) from the Noto Emoji repository into `src/icons/noto/`. Record the source URL and licence in `src/icons/NOTICE.md`.
- `src/icons/iconMap.ts`: keys → imports. Export a `<Icon name="task.broom" label="Tidy room" />` component with `role="img"` and `aria-label`.
- Replace raw emoji file by file. The 14 files with emoji are listed in spec section 9. Verify with: `grep -rnP "[\x{1F300}-\x{1FAFF}\x{2600}-\x{27BF}]" src/modules src/features` must return nothing (except inside `src/icons/`).

### Step 7: i18n, motion, targets
- `src/i18n.tsx`: add EN and UA strings: "Look", "Playful", "Warm", "Calm", "Locked by parent", age mode names, PIN prompts. UA translations must be provided (do not leave English in UA).
- Reduced motion: `@media (prefers-reduced-motion: reduce)` disables confetti and transitions; also honour a child quiet-mode flag if present.
- Target sizes: child ≥64px (Little ≥72px), parent ≥48px, floor 44px. Add a short check in the PR body listing the components you changed.

## 3. Verification (must be done before opening the PR)

1. `npx tsc --noEmit` passes (exit 0).
2. `npm run build` passes.
3. `node scripts/check-contrast.ts` (or the chosen runner) passes; output pasted in PR body.
4. Migration run twice on a legacy copy of `server/data/db.json`; second run changes nothing (diff the JSON).
5. API checks (step 2) with curl, outputs pasted in PR body.
6. Start the app (`npm start` or project script) and check in a browser:
   - child switches theme, persists after reload;
   - parent locks theme, child sees locked state, child change is rejected;
   - parent view looks Calm for a child whose theme is Playful;
   - no emoji remains in UI code (grep above).
7. Screenshots (Calm before/after, one Playful child board, one Warm child board, the child Look settings, parent settings row) attached to the PR as files under `docs/screenshots/theme/` or as links.

If any check cannot be run (e.g. the app does not start), say so in the PR body. Do not mark a check as passed without output.

## 4. Known risks

- Auth branch (`feature/auth-registration`) is docs-only; there is no real session yet. Child/parent actor detection will be a stub based on the existing PIN check. Say so in the PR body and do not invent a session system.
- `styles.css` is about 1,200 lines and has hard-coded colours; converting it is the riskiest step. Do it in one commit, compare screenshots.
- Noto Emoji SVG licence: verify the exact licence of files used (Apache 2.0 for the Noto Emoji repo is expected; confirm in the repository's LICENSE) and record it in `src/icons/NOTICE.md`.
- Mongo migration runs on startup; test on a copy, not on the real database.

## 5. Reporting back

When the PR is open, post the PR URL and a short summary (what was done, what was verified with output, what was not verified, and any deviation from the spec with reason). Do not merge. Do not close PR #10.

## 6. Out of scope

- Real authentication, sessions, phone login (auth branch, later).
- Undo, reject-with-reason, recurring task changes (research items, later).
- Changes to age mode behaviour beyond storing the value (age-mode UI rules come in a later spec).
- Visual redesign beyond the three palettes and the icon set.
