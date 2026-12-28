# UI/UX Research: Child and Parent Surfaces (MVP)

Status: draft for review. Audit is code-based (component and style structure). No visual or device testing has been done yet.

## 1. Sources

- Smashing Magazine, "A Practical Guide To Designing For Children" (2024): large targets, feedback on every action, avoid bottom buttons, intrinsic over extrinsic rewards.
- Google "Building for Kids": structured navigation, consistent icons, text plus visuals for feedback.
- Ages 3–6 guidelines (Medium): 44px minimum targets, one instruction at a time, undo instead of punishment, quiet/reduced-motion mode.
- Common family-UX standards (Tessl skill registry): separate parent and child surfaces, parent gate before settings, 48px parent / 64px child targets, WCAG 4.5:1 contrast, status never colour-only, no streak guilt or red badges for non-urgent items.
- Parent-control UX studies (Chinto thesis, Cyber Dive case study): request/approve as a conversation, rejection with a reason, one-glance parent dashboard grouped by category, alerts only for decisions that need action.

Note: these are guidance and case studies, not measured results for this product.

## 2. Audit of the current UI (code review)

What exists:
- Login: family dropdown, member dropdown (parents + child), PIN modal for parents.
- Board: one `BoardTemplate` for both roles, role switch in `BoardHeader`, `StatsBanner` with points/level, task columns, reward column, review queues, history panel.
- Child view shows suggestion and reward-request actions inline with the board.
- Multi-child (merged): child selector, per-child stats, child badges on tasks, settings panel.
- Bilingual (EN/UA) via `i18n.tsx`.
- Styles: one `styles.css` (about 1200 lines), no design tokens file.

Issues against the guidance above (to verify visually next):
1. **Parent and child share one layout.** Child-facing actions (done, suggest, request reward) sit next to parent controls (approve, add points, edit). Guidance says separate surfaces, with a parent gate before settings.
2. **Density.** The board shows tasks, rewards, queues, history and stats on one screen. Parents must scan a lot; children get the same density.
3. **Settings reachable without a gate.** The settings icon in `BoardHeader` opens family and child management. Confirm it sits behind the parent PIN.
4. **Target sizes unknown.** Task "done" and reward buttons are not measured. Child targets should be at least 64px.
5. **Text-heavy child UI.** Child board relies on labels and words. Ages 6–8 need icons plus short text; under-6s need icons and audio.
6. **Feedback is minimal.** Completion and level-up need an immediate, visible celebration (sound optional).
7. **Colour and status.** Pending, confirmed, declined and reserved states should not rely on colour alone.
8. **Multi-child switching.** The child selector in the parent view needs a clear "viewing: Mia" indicator so a parent never approves for the wrong child.
9. **Reward types add complexity.** Common, personalized and group rewards are on one screen; group rewards need a progress explanation, not only a bar.
10. **No empty states or onboarding.** New families see empty columns with no guidance.

## 3. Proposed direction

Principles:
- Two surfaces, one codebase: **Child Mode** (big, few actions, icons + text) and **Parent Mode** (dense, scannable, behind a PIN gate).
- Child Mode shows only: my tasks for today, my points and level, my reward goal, one "I did it" action, one "suggest a task" action.
- Parent Mode shows: items needing a decision first (approvals, claims, suggestions), then the board, then settings.
- Every action gives feedback: visible change, short message, and optional sound.
- Rejection always includes a reason field or preset reasons (from the Cyber Dive pattern), and the child sees the reason.

Target sizes: child 64px minimum, parent 48px minimum, 44px absolute floor.
Contrast: 4.5:1 body, 3:1 large text. Status uses icon + text + colour.
Motion: respect `prefers-reduced-motion`; add a quiet mode toggle in child settings.
Language: one language per screen, switchable in settings (already in place).

## 4. Proposed UI work (for later branches)

1. Split board into `ChildHome` and `ParentDashboard` layouts (routing already has `child-board` and `parent-board`).
2. Parent "needs attention" card at the top of the dashboard.
3. Child home: today's tasks as large cards, points/level header, reward goal card.
4. Icon set for categories and statuses (no text-only buttons in child mode).
5. Celebration component for task confirm and level-up.
6. Empty states and a three-step first-run guide for new families.
7. Design tokens in one file (colours, spacing, type scale, target sizes).
8. Reduced-motion and quiet-mode support.

## 5. Open questions for the owner

1. Target age range for children: under 6, 6–8, 9–12, or mixed? This decides icon-first vs text-first.
2. Should child mode be a separate URL with no parent controls at all, or the same app with a locked parent area? Current default: same app, parent area behind PIN.
3. Is sound wanted for celebrations and feedback?
4. Brand direction: keep the current look, or redesign? Option: pick one colour palette and icon set first.
5. Should I do a visual screenshot audit next (needs the app running locally)?

## 6. Next steps

1. Owner answers the questions above.
2. Run the app and capture screenshots of login, child board, parent board, and the family modal for a visual audit.
3. Write the UI implementation spec (same format as the multi-child spec) on a `feature/ui-ux-spec` branch, then implement in a stronger coding agent.
