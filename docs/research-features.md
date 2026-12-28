# Feature Research: Child & Parent Experience (MVP)

Status: draft for review. Sources are mostly vendor pages and app-store listings, so treat claims as marketing-level signals, not verified usage data.

## 1. What the market offers

Apps compared: ChartMe, PointJar, Kikaroo, MyTurn, Kyrio, OurHome (points-based); BusyKid, Greenlight, Homey (money-based); Joon, Stimul8, Famli, TaskTroll (quest/approval-based); FamilyRhythm (household-credit ledger).

Two camps:
- **Points/chore-first** (ChartMe, Kikaroo, OurHome, MyTurn, Joon): motivation and routines. Usually free or low-cost. This is QuestBoard's camp.
- **Money-first** (BusyKid, Greenlight): real debit cards, paid allowance. Paid subscriptions, heavier compliance. Out of scope for the MVP.

## 2. Features that recur across the points-based apps

Child side:
- Simple daily list with one clear "done" action
- Points balance that visibly grows after each completion
- Parent-set reward shop; child saves toward a goal
- Streaks and weekly leaderboard (ChartMe, Kyrio, MyTurn)
- Celebrations on completion, goal reached, or new level
- Child can take back a request tapped by mistake (PointJar)
- Age-appropriate view: visual world for young kids, plain to-do list for older kids (MyTurn)
- Child can suggest a task or reward request

Parent side:
- Approve / send back with a note (Joon, MyTurn, ChartMe)
- Recurring chores: daily, weekly, per meal, with deadlines
- Rotating shared chores (ChartMe)
- Bonus or one-off tasks anyone can take
- Undo a mistaken point change within a window (PointJar: 24h)
- Full point history, visible to both parents
- Parent PIN or gate on shared devices (ChartMe, PinModal already exists here)
- Second parent with equal rights; grandparents can view (PointJar)
- Optional photo proof on completion (TaskTroll, MyTurn)
- Weekly summary / "what needs me today" dashboard

## 3. Patterns that matter most (cross-app agreement)

1. **Approval loop with a note on rejection.** Stops "tapped done without doing it". Joon recommends keeping it on by default.
2. **Child-owned goal.** A reward the child picks keeps working longer than generic points.
3. **Separate child profiles, one family record.** Every app with siblings does this.
4. **Undo for mistakes, both directions.** Users complain when a wrong deduction can't be reversed (Kikaroo reviews).
5. **Recurring chores that repeat automatically.** Complaints about re-entering daily tasks (MyTurn reviews).
6. **Fairness across siblings is an explicit concern** (Stimul8, Kidkarma).

## 4. Mapping to the current MVP

Already present in the code:
- Families with 1–2 parents and 1 child, points, XP, levels 1–4
- Tasks, categories, rewards, claims
- Parent PIN modal, spend-experience and add-points modals
- Suggest-task and approve-suggestion flow
- History panel
- Parent review queues

Gaps relative to the research (candidates for the next branches):
- Multiple children per family (schema currently allows 1 child)
- Undo window for point changes
- Rejection with a note and "retry" state on tasks
- Recurring task scheduling (daily/weekly)
- Streaks / weekly summary for the child
- Celebration feedback after completion
- Child-side age-appropriate view (current child board is one view for all ages)
- Photo proof (optional, probably post-MVP)

Out of scope for MVP: debit cards, real-money payouts, investing, location/safety features.

## 5. Proposed MVP priorities

Must have (MVP):
1. Multi-child families (this unblocks the sibling use case)
2. Approve / reject-with-note / retry on tasks
3. Recurring tasks (daily, weekly)
4. Undo for point adjustments (time-boxed)
5. Child board: clear "done" action, points balance, reward goal progress

Should have:
6. Streaks and a simple weekly summary
7. Celebration feedback on completion and level-up
8. Age-based child view

Could have (later):
9. Photo proof, rotating chores, leaderboards, award races, notifications

## 6. Open questions for the owner

1. Should the MVP allow more than one child per family now (the current model allows exactly one)?
2. Keep the points/XP/levels model as-is, or simplify to points only?
3. Is the child allowed to request a reward, or only redeem what the parent has already approved?
4. Priority order of the "Must have" list above — agree, or reorder?
5. Should undo apply to task approvals as well as manual point adjustments?
