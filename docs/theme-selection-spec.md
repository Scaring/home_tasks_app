# Child Visual Themes + Noto Emoji: Implementation Spec

Status: spec for implementation (to be built by a stronger coding agent). Builds on `docs/ui-redesign-proposals.md` and `docs/ui-ux-research.md`.

## 1. Decisions (owner-confirmed)

1. The three palettes are used as **child-selectable visual themes**: **Playful** (was A), **Calm** (was B), **Warm** (was C).
2. The theme is chosen by the child in the child's settings menu. A parent can also set it from the parent settings for each child.
3. Emoji: **Noto Emoji** (Google) for all icon-like emoji in the UI. Icons used as UI controls come from Noto Emoji too, so the icon set is one family.
4. Age mode (Little / Junior / Explorer, per child) stays as decided. Theme and age mode are independent settings.

## 2. Themes

### 2.1 Palette tokens

| Token | Playful | Calm | Warm |
|---|---|---|---|
| `--color-primary` | `#6C4DF6` | `#3D8BFD` | `#F26B5B` |
| `--color-accent` | `#FFB020` | `#22A06B` | `#F6C85F` |
| `--color-secondary` | `#2EC4B6` | `#E5A100` | `#8BC6A0` |
| `--color-danger` | `#FF6B6B` | `#D64545` | `#C0392B` |
| `--color-surface` | `#FFF8EC` | `#F7F9FC` | `#FDF6EC` |
| `--color-text` | `#2A2440` | `#1F3A5F` | `#2F4858` |
| `--color-card-tint` | `#EEE9FF` | `#F1F6FF` | `#FFF1EC` |

Warm `--color-danger` is an addition (the proposal had none). Calm `--color-danger` is an addition too. Both need a contrast check (≥4.5:1 on their surface) before merging.

Shared tokens (same for all themes): spacing scale, radii (Playful 20px, Calm 12px, Warm 18px), shadow levels, status colours with icon + text (never colour only).

### 2.2 Typography per theme

- **Playful:** Nunito (body and headings). Child 18–22px, parent 15–16px.
- **Calm:** Inter. Child 16–18px, parent 14–16px.
- **Warm:** Quicksand (headings), Inter (body). Child 18–20px, parent 15–16px.

Fonts are self-hosted (no runtime call to Google Fonts). Verify each font's licence (all three are OFL).

### 2.3 Age mode vs theme

| | Little | Junior | Explorer |
|---|---|---|---|
| Playful | recommended | recommended | allowed |
| Warm | allowed | recommended | allowed |
| Calm | allowed | allowed | recommended |

"Recommended" only sets the default when a child is created, based on the age mode. The child (or parent) can choose any theme.

Defaults on child creation: Little → Playful, Junior → Warm, Explorer → Calm.

### 2.4 Parent view theme

The parent dashboard always uses **Calm** tokens and type, regardless of the child's theme, so the parent surface stays consistent for a multi-child family. Child-specific cards inside the parent view use the child's theme colour only as an accent (e.g. a small avatar ring).

Open question for owner (section 7): should the parent view follow the active child's theme instead?

## 3. Data changes

`ChildProfile` (shared/entities/family.ts) adds:

```ts
theme: 'playful' | 'calm' | 'warm';   // default from ageMode on creation
ageMode: 'little' | 'junior' | 'explorer';  // default 'junior'
```

Migration: missing `theme` → derived from `ageMode` (if present) else `warm`. Missing `ageMode` → `junior`. Idempotent.

Schema: add both fields with enums to `server/schemas/family.json` (children items).

## 4. Endpoints

- `PATCH /families/:familyId/children/:childId` — accepts `theme` and `ageMode` (validated enums). Parent PIN required for changes made from the parent side. Child can change own `theme` without PIN (see section 5).
- `GET /families/:familyId/dashboard?childId=` — response includes the child's `theme` and `ageMode`.

Errors: 400 `Invalid theme.` / `Invalid age mode.`

## 5. Who can change what

| Setting | Child (own profile) | Parent |
|---|---|---|
| Theme | yes (no PIN) | yes |
| Age mode | no | yes (PIN) |
| Name, avatar | no | yes (PIN) |

Rationale: the theme is cosmetic and a child should feel ownership of it. Age mode affects what the child sees and must stay with the parent.

## 6. Frontend changes

1. **Theme provider**: `src/theme/ThemeProvider.tsx` sets CSS variables on the root element from the active theme. Tokens live in `src/theme/tokens.ts` (single source), exported as CSS variables.
2. **CSS**: replace hard-coded colours in `src/styles.css` with variables. Split into `src/styles/base.css` and per-theme files only for font and radius overrides if needed.
3. **Child settings menu**: new "Look" section with three cards (Playful / Calm / Warm), each with a small preview. Changing the card applies immediately (optimistic), then persists via PATCH; on failure, revert and show a message.
4. **Parent settings**: per-child row with theme and age mode selectors (behind PIN).
5. **Parent view**: fixed Calm tokens (section 2.4).
6. **Auth/Register**: child creation step sets default theme from age mode (section 2.3).
7. **i18n**: labels "Look", "Playful", "Warm", "Calm", age mode names, EN and UA.

## 7. Emoji and icons: Noto Emoji

### 7.1 Usage rules

- Use Noto Emoji everywhere an emoji is shown as an icon or avatar placeholder.
- Store emoji in one map, `src/icons/iconMap.ts`, keyed by semantic name (e.g. `task.broom`, `status.done`, `nav.settings`). No raw emoji in components.
- Use the Noto Emoji **SVG** (not the font) so size, colour and reduced-motion are controllable. Ship the needed SVGs under `src/icons/noto/` (only the ones used, to keep the bundle small).
- Each icon has an accessible label (`aria-label` or visually hidden text). Status is always icon + text.

### 7.2 Icon map (initial)

| Key | Use | Noto Emoji (filename hint) |
|---|---|---|
| task.broom | tidy room | 1f9f9 (broom) |
| task.pet | walk pet | 1f436 (dog face) |
| task.book | homework | 1f4da (books) |
| task.dishes | dishes | 1f37d (fork and knife with plate) |
| task.plant | water plants | 1fab4 / 1f331 (potted plant / seedling) |
| task.bed | make bed | 1f6cf (bed) |
| action.done | done | 2705 (check mark button) |
| action.add | add | 2795 (plus) |
| action.suggest | suggest | 1f4a1 (light bulb) |
| action.gift | reward | 1f381 (gift) |
| action.trophy | level | 1f3c6 (trophy) |
| status.pending | pending | 23f3 (hourglass) |
| status.confirmed | confirmed | 2705 |
| status.declined | declined | 274c (cross mark) |
| status.lock | parent-only | 1f512 (lock) |
| nav.settings | settings | 2699 (gear) |
| nav.history | history | 1f4dc (scroll) |
| nav.switch | switch child | 1f504 (arrows) |
| avatar.default-child | default child avatar | 1f98a (fox) |

Codepoints are a starting point. Confirm each filename in the Noto Emoji repo before adding it.

### 7.3 Licence check

Noto Emoji is published by Google. Before shipping, verify the licence of the exact files used (the Noto Emoji project lists its licence in the repository) and add a credits line in the app footer or `NOTICE` file.

## 8. Acceptance criteria

1. A child can switch between Playful, Calm and Warm in their settings; the change applies immediately and persists after reload.
2. Parent can change theme and age mode per child (PIN required for age mode).
3. The parent dashboard always renders with Calm, regardless of the active child's theme.
4. New child defaults match section 2.3.
5. Contrast check passes for all three themes (text on surface, text on card tint, status colours).
6. All emoji in the UI come from `iconMap.ts` and Noto Emoji SVGs; `grep` finds no raw emoji in `src/modules` or `src/features`.
7. Child targets ≥64px (Little ≥72px), parent ≥48px.
8. Reduced-motion disables confetti and transitions.
9. `npm run build` and `npx tsc --noEmit` pass; migration is idempotent.

## 9. Files (expected)

- New: `src/theme/tokens.ts`, `src/theme/ThemeProvider.tsx`, `src/icons/iconMap.ts`, `src/icons/noto/*.svg`, `src/modules/settings/ChildLookSettings.tsx`, `src/modules/settings/ParentChildSettings.tsx`
- Changed: `shared/entities/family.ts`, `server/schemas/family.json`, `server/modules/families/family.service.ts`, `server/modules/families/family.routes.ts`, `server/shared/database/store.ts` (migration), `server/shared/database/seed.ts`, `src/styles.css`, `src/app/*`, `src/features/auth/RegisterPage.tsx`, `src/modules/families/components/*`, `src/modules/board/*`, `src/modules/tasks/components/*`, `src/modules/rewards/components/*`, `src/i18n.tsx`, and the 14 files that currently contain emoji.

## 10. Open questions for the owner

1. Parent view: always Calm (current spec), or follow the active child's theme?
2. Should a parent be able to lock the child's theme (so the child cannot change it)?
3. Confirm the default theme per age mode (section 2.3).
4. Warm and Calm danger colours are new; approve or pick your own.

## 11. Suggested implementation order

1. Shared types, schema and migration (theme, ageMode).
2. Tokens and ThemeProvider; convert `styles.css` to variables; verify no visual regression in Calm (closest to today).
3. Child "Look" settings and PATCH endpoint.
4. Parent per-child settings (PIN-gated).
5. Noto Emoji icon map; replace emoji usages file by file.
6. Typography per theme and self-hosted fonts.
7. Reduced-motion and target-size pass.
8. Build, typecheck, acceptance criteria, then the visual audit with screenshots.
