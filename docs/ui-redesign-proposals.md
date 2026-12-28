# UI Redesign: 3 Proposals + Per-child Age Mode

Status: proposals for owner choice. Preview: `docs/ui-redesign-proposals.html` (open in a browser). Emoji in the preview are stand-ins for the icon sets below.

## 1. Decisions confirmed by owner

1. **Age range: mixed.** The app serves several ages in one family. Each child gets their own **age mode**, set by a parent in the settings menu (per child, not per family).
2. **Same app.** Child and parent use one codebase; child mode is a surface, not a separate app or URL-only site.
3. **Redesign needed.** Three proposals below; owner picks one (or a mix) before implementation.
4. **Visual audit after the redesign** is implemented (screenshots of login, child board, parent board, family modal).

## 2. Age modes (per child)

Set in Settings > [child] > Age mode. Parent can change it at any time. Default for a new child: **Junior (6–8)**.

| Mode | Suggested ages | Child UI |
|---|---|---|
| **Little** | 3–5 (pre-readers) | Icon-first, short labels, big targets (72px+), audio prompts on tap, no typed suggestions (parent suggests), reduced motion default |
| **Junior** | 6–8 | Icon + short text, large targets (64px+), simple feedback, suggestions allowed with preset categories |
| **Explorer** | 9–12 | Text-first, compact cards (56px+), points history visible, suggestions with free text, goal/progress detail |

Rules:
- Age mode changes only the child's surface. Data, balances and permissions are the same.
- Parent view always shows full detail regardless of the child's mode.
- Age mode is stored per child profile (`ChildProfile.ageMode: 'little' | 'junior' | 'explorer'`). Migration: missing value → `junior`.
- Suggested data-shape change belongs to the implementation spec, not this doc.

## 3. Three visual proposals

### A. Playful Adventure
- Feel: bright game world, progress as a path, character avatars.
- Palette: Primary `#6C4DF6`, Gold `#FFB020`, Teal `#2EC4B6`, Coral `#FF6B6B`, Paper `#FFF8EC`.
- Type: rounded sans (e.g. Nunito or Baloo 2). Child 18–22px, parent 15–16px.
- Best for: Little and Junior modes. Explorer mode gets a calmer variant of the same palette.
- Risk: can feel too childish for 9–12 year-olds and for parents.

### B. Calm Workspace
- Feel: clean dashboard, neutral surfaces, data-forward.
- Palette: Ink `#1F3A5F`, Blue `#3D8BFD`, Green `#22A06B`, Amber `#E5A100`, Mist `#F7F9FC`.
- Type: Inter or system sans. Child 16–18px, parent 14–16px.
- Best for: Explorer mode and the parent dashboard. Junior mode works with bigger type and icons.
- Risk: less fun for young children without extra illustration.

### C. Warm Storybook
- Feel: soft, illustrated, family-room warmth.
- Palette: Slate `#2F4858`, Tomato `#F26B5B`, Sun `#F6C85F`, Sage `#8BC6A0`, Cream `#FDF6EC`.
- Type: soft sans or rounded serif (e.g. Quicksand headings + Inter body). Child 18–20px, parent 15–16px.
- Best for: Junior mode and family-wide views (shared progress).
- Risk: needs custom illustrations to keep the storybook feel; more design work.

### Shared rules (apply to all three)
- Child targets 64px minimum (72px in Little), parent 48px, absolute floor 44px.
- Contrast 4.5:1 body text, 3:1 large text.
- Status always icon + text + colour.
- Reduced-motion respected; quiet mode toggle in child settings.
- Parent gate (PIN) before settings, purchases, deletion.

## 4. Icon set proposals

Each proposal pairs with one icon approach. Final choice is one set, used everywhere, not mixed.

**Set A: Rounded filled icons (for Playful Adventure)**
- Library: Phosphor Icons, "Fill" weight. MIT-licensed.
- Style: filled, rounded corners, bold 2px-equivalent shapes.
- Why: reads clearly at 72px for young children; pairs with characters.

**Set B: Outline icons (for Calm Workspace)**
- Library: Lucide. ISC-licensed.
- Style: 2px stroke, rounded caps, minimal.
- Why: consistent with data dashboards, lightweight, many icons available for stats and settings.

**Set C: Hand-drawn style (for Warm Storybook)**
- Library: Custom set, or Streamline "hand-drawn" family (verify licence before use).
- Style: soft irregular lines, warm tones, one illustration style.
- Why: matches the storybook feel. Needs a designer or a licence check.

Icon map (needed in every set):
- Tasks: broom (tidy), dog (pet), book (homework), dish (dishes), plant, bed
- Actions: check (done), plus (add), send (suggest), gift (reward), trophy (level), gear (settings)
- Status: clock (pending), check-circle (confirmed), x-circle (declined), lock (parent-only)
- Navigation: home, list, history, switch-child

## 5. Recommendation (for owner decision)

- **Mixed-age family:** Option A for Little and Junior modes, Option B for Explorer and the parent dashboard, both using the same token set. This keeps one app and one design system with age-appropriate surfaces.
- If one look is preferred: **Option B** is the safest for a mixed family (parents and older kids accept it; young kids get larger type and icons in Little/Junior modes).
- Option C is the best family-room look, but it needs the most design work.

## 6. Questions for the owner

1. Pick one: A, B, C, or "A for young kids + B for older kids" (mixed-age split in one design system).
2. Confirm the age mode names (Little / Junior / Explorer) and the age bands.
3. Icon set: approve the library for your choice (Phosphor / Lucide / custom).
4. Font choice: approve the font for your choice.

## 7. Next steps

1. Owner picks the direction and answers section 6.
2. Write the implementation spec: design tokens, age-mode behaviour, component changes, and per-child age mode in settings (data change to `ChildProfile`).
3. Implement on a feature branch via a stronger coding agent, then the visual audit with screenshots.
