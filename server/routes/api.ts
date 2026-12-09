import { Router } from 'express';
import {
  createDefaultCategories,
  generateId,
  getTodayDateKey,
  store,
} from '../db/store.ts';
import type {
  Category,
  DashboardData,
  Family,
  FamilyMember,
  HistoryEntry,
  Reward,
  RewardClaim,
  Task,
  TaskRecurrence,
  TaskStatus,
} from '../../shared/types.ts';

export const apiRouter = Router();

function levelForExperience(experiencePoints: number): number {
  if (experiencePoints >= 10000) return 4;
  if (experiencePoints >= 1500) return 3;
  if (experiencePoints >= 500) return 2;
  return 1;
}

function validTaskDeadline(
  deadline: string | undefined,
  recurrence: TaskRecurrence
): boolean {
  if (!deadline) return true;
  if (recurrence === 'daily') {
    return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(deadline);
  }
  return !Number.isNaN(new Date(deadline).getTime());
}

function getTaskDeadline(task: Task, completedTime: Date): Date | undefined {
  if (!task.deadline) return undefined;
  if (task.recurrence !== 'daily') {
    const deadline = new Date(task.deadline);
    return Number.isNaN(deadline.getTime()) ? undefined : deadline;
  }

  const dailyTimeMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(task.deadline);
  if (!dailyTimeMatch) {
    // Older daily tasks may still have an ISO deadline.
    const legacyDeadline = new Date(task.deadline);
    return Number.isNaN(legacyDeadline.getTime()) ? undefined : legacyDeadline;
  }

  const deadline = new Date(completedTime);
  deadline.setHours(Number(dailyTimeMatch[1]), Number(dailyTimeMatch[2]), 0, 0);
  return deadline;
}

function sanitizeFamily(family: Family) {
  const { parentPin, ...rest } = family;
  return {
    ...rest,
    hasParentPin: Boolean(parentPin && parentPin.trim().length > 0),
  };
}

// List all families
apiRouter.get('/families', (_req, res) => {
  res.json(store.data.families.map(sanitizeFamily));
});

// Create a new family group (1 or 2 parents + 1 child)
apiRouter.post('/families', (req, res) => {
  const { name, parents, child, parentPin } = req.body as {
    name?: string;
    parents?: Array<{ name: string; avatar?: string }>;
    child?: { name: string; avatar?: string };
    parentPin?: string;
  };

  if (!name?.trim()) {
    res.status(400).json({ error: 'Family name is required.' });
    return;
  }
  if (!Array.isArray(parents) || parents.length < 1 || parents.length > 2) {
    res.status(400).json({ error: 'Please add 1 or 2 parents.' });
    return;
  }
  if (!child?.name?.trim()) {
    res.status(400).json({ error: 'Child name is required.' });
    return;
  }

  const familyId = generateId();
  const parentMembers: FamilyMember[] = parents.map((p, idx) => ({
    _id: generateId(),
    name: p.name.trim(),
    role: 'parent',
    avatar: p.avatar || (idx === 0 ? '🦸‍♀️' : '🦸‍♂️'),
  }));

  const childMember: FamilyMember = {
    _id: generateId(),
    name: child.name.trim(),
    role: 'child',
    avatar: child.avatar || '🦊',
  };

  const family: Family = {
    _id: familyId,
    name: name.trim(),
    parents: parentMembers,
    child: childMember,
    parentPin: parentPin?.trim() || undefined,
    childPoints: 0,
    totalPointsEarned: 0,
    level: 1,
    experiencePoints: 0,
    createdAt: new Date().toISOString(),
  };

  const categories = createDefaultCategories(familyId);

  store.data.families.push(family);
  store.data.categories.push(...categories);
  store.save();

  res.status(201).json(sanitizeFamily(family));
});

// Verify optional Parent PIN
apiRouter.post('/families/:familyId/verify-pin', (req, res) => {
  const family = store.data.families.find((f) => f._id === req.params.familyId);
  if (!family) {
    res.status(404).json({ error: 'Family not found.' });
    return;
  }
  if (!family.parentPin) {
    res.json({ valid: true });
    return;
  }
  const { pin } = req.body as { pin?: string };
  res.json({ valid: String(pin ?? '').trim() === family.parentPin });
});

// Get full dashboard data for a family
apiRouter.get('/families/:familyId/dashboard', (req, res) => {
  const { familyId } = req.params;
  const family = store.data.families.find((f) => f._id === familyId);
  if (!family) {
    res.status(404).json({ error: 'Family not found.' });
    return;
  }

  store.syncTasksForFamily(familyId);

  const categories = store.data.categories.filter((c) => c.familyId === familyId);
  const allTasks = store.data.tasks.filter((t) => t.familyId === familyId);
  const tasks = allTasks.filter((t) => !t.isSuggestion);
  const suggestions = allTasks.filter((t) => t.isSuggestion);
  const rewards = store.data.rewards.filter((r) => r.familyId === familyId);
  const rewardClaims = store.data.rewardClaims.filter(
    (claim) => claim.familyId === familyId && claim.status === 'pending'
  );
  const history = store.data.history
    .filter((h) => h.familyId === familyId)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const payload: DashboardData = {
    family: sanitizeFamily(family),
    categories,
    tasks,
    suggestions,
    rewards,
    rewardClaims,
    history,
    todayDateKey: getTodayDateKey(),
  };

  res.json(payload);
});

// Parent creates a custom category
apiRouter.post('/families/:familyId/categories', (req, res) => {
  const { familyId } = req.params;
  const { name, icon, color } = req.body as {
    name?: string;
    icon?: string;
    color?: string;
  };

  if (!name?.trim()) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }

  const category: Category = {
    _id: generateId(),
    familyId,
    name: name.trim(),
    icon: icon?.trim() || '🏷️',
    color: color?.trim() || '#0ea5e9',
    isDefault: false,
  };

  store.data.categories.push(category);
  store.save();
  res.status(201).json(category);
});

// Parent creates a task
apiRouter.post('/families/:familyId/tasks', (req, res) => {
  const { familyId } = req.params;
  const {
    title,
    description,
    categoryId,
    points,
    bonusPoints,
    deadline,
    recurrence,
  } = req.body as {
    title?: string;
    description?: string;
    categoryId?: string;
    points?: number;
    bonusPoints?: number;
    deadline?: string;
    recurrence?: TaskRecurrence;
  };

  if (!title?.trim()) {
    res.status(400).json({ error: 'Task title is required.' });
    return;
  }

  const taskRecurrence = recurrence === 'daily' ? 'daily' : 'one-time';
  if (!validTaskDeadline(deadline, taskRecurrence)) {
    res.status(400).json({
      error: taskRecurrence === 'daily'
        ? 'Daily task deadline must use HH:mm.'
        : 'Task deadline must be a valid date and time.',
    });
    return;
  }

  const task: Task = {
    _id: generateId(),
    familyId,
    title: title.trim(),
    description: description?.trim() || '',
    categoryId: categoryId || '',
    points: Math.max(1, Number(points) || 10),
    bonusPoints: deadline ? Math.max(0, Number(bonusPoints) || 0) : 0,
    deadline: deadline || undefined,
    recurrence: taskRecurrence,
    status: 'backlog',
    verificationStatus: 'none',
    isSuggestion: false,
    createdByRole: 'parent',
    lastResetDate: recurrence === 'daily' ? getTodayDateKey() : undefined,
    createdAt: new Date().toISOString(),
  };

  store.data.tasks.push(task);
  store.save();
  res.status(201).json(task);
});

// Child suggests an extra task for parent approval
apiRouter.post('/families/:familyId/tasks/suggest', (req, res) => {
  const { familyId } = req.params;
  const family = store.data.families.find((f) => f._id === familyId);
  if (!family) {
    res.status(404).json({ error: 'Family not found.' });
    return;
  }

  const { title, description, categoryId } = req.body as {
    title?: string;
    description?: string;
    categoryId?: string;
  };

  if (!title?.trim()) {
    res.status(400).json({ error: 'Task title is required.' });
    return;
  }

  const suggestion: Task = {
    _id: generateId(),
    familyId,
    title: title.trim(),
    description: description?.trim() || '',
    categoryId: categoryId || '',
    points: 0,
    bonusPoints: 0,
    recurrence: 'one-time',
    status: 'backlog',
    verificationStatus: 'none',
    isSuggestion: true,
    suggestedBy: family.child.name,
    createdByRole: 'child',
    createdAt: new Date().toISOString(),
  };

  store.data.tasks.push(suggestion);
  store.save();
  res.status(201).json(suggestion);
});

// Parent approves and estimates a child's suggested task
apiRouter.patch('/families/:familyId/tasks/:taskId/approve-suggestion', (req, res) => {
  const { familyId, taskId } = req.params;
  const task = store.data.tasks.find(
    (t) => t._id === taskId && t.familyId === familyId && t.isSuggestion
  );
  if (!task) {
    res.status(404).json({ error: 'Suggested task not found.' });
    return;
  }

  const { points, bonusPoints, deadline, recurrence, categoryId } = req.body as {
    points?: number;
    bonusPoints?: number;
    deadline?: string;
    recurrence?: TaskRecurrence;
    categoryId?: string;
  };

  const taskRecurrence = recurrence === 'daily' ? 'daily' : 'one-time';
  if (!validTaskDeadline(deadline, taskRecurrence)) {
    res.status(400).json({
      error: taskRecurrence === 'daily'
        ? 'Daily task deadline must use HH:mm.'
        : 'Task deadline must be a valid date and time.',
    });
    return;
  }

  task.isSuggestion = false;
  task.points = Math.max(1, Number(points) || 10);
  task.bonusPoints = deadline ? Math.max(0, Number(bonusPoints) || 0) : 0;
  task.deadline = deadline || undefined;
  task.recurrence = taskRecurrence;
  if (categoryId) task.categoryId = categoryId;
  task.status = 'backlog';
  task.verificationStatus = 'none';
  if (task.recurrence === 'daily') {
    task.lastResetDate = getTodayDateKey();
  }

  store.save();
  res.json(task);
});

// Move task between backlog, in_progress, done
apiRouter.patch('/families/:familyId/tasks/:taskId/status', (req, res) => {
  const { familyId, taskId } = req.params;
  const { status } = req.body as { status?: TaskStatus };

  if (!status || !['backlog', 'in_progress', 'done'].includes(status)) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }

  const task = store.data.tasks.find(
    (t) => t._id === taskId && t.familyId === familyId && !t.isSuggestion
  );
  if (!task) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }

  // Prevent modifying already-confirmed tasks
  if (task.verificationStatus === 'confirmed') {
    res.status(400).json({ error: 'Confirmed tasks cannot be moved.' });
    return;
  }

  task.status = status;
  if (status === 'done') {
    task.completedAt = new Date().toISOString();
    task.verificationStatus = 'pending';
  } else {
    task.completedAt = undefined;
    task.verificationStatus = 'none';
  }

  store.save();
  res.json(task);
});

// Parent confirms a Done task (awards points + early-bird bonus) or sends it back
apiRouter.patch('/families/:familyId/tasks/:taskId/confirm', (req, res) => {
  const { familyId, taskId } = req.params;
  const { action } = req.body as { action?: 'confirm' | 'reject' };

  const family = store.data.families.find((f) => f._id === familyId);
  const task = store.data.tasks.find(
    (t) => t._id === taskId && t.familyId === familyId && !t.isSuggestion
  );

  if (!family || !task) {
    res.status(404).json({ error: 'Family or task not found.' });
    return;
  }

  if (action === 'reject') {
    task.status = 'in_progress';
    task.verificationStatus = 'none';
    task.completedAt = undefined;
    store.save();
    res.json({ task });
    return;
  }

  if (task.verificationStatus === 'confirmed') {
    res.status(400).json({ error: 'Task already confirmed.' });
    return;
  }

  const completedTime = task.completedAt ? new Date(task.completedAt) : new Date();
  const taskDeadline = getTaskDeadline(task, completedTime);
  const finishedBeforeDeadline =
    taskDeadline !== undefined &&
    task.bonusPoints > 0 &&
    completedTime.getTime() <= taskDeadline.getTime();

  const earnedBonus = finishedBeforeDeadline ? task.bonusPoints : 0;
  const levelBonus =
    family.level === 2 && task.points > 15
      ? 2
      : family.level === 3
        ? 1
        : 0;
  const totalEarned = task.points + earnedBonus + levelBonus;
  const earnedExperience = Math.floor(totalEarned / 10);

  task.status = 'done';
  task.verificationStatus = 'confirmed';
  task.confirmedAt = new Date().toISOString();
  task.bonusAwarded = finishedBeforeDeadline;

  family.childPoints += totalEarned;
  family.totalPointsEarned += totalEarned;
  family.experiencePoints += earnedExperience;
  family.level = Math.max(family.level, levelForExperience(family.experiencePoints));

  const category = store.data.categories.find((c) => c._id === task.categoryId);
  const historyEntry: HistoryEntry = {
    _id: generateId(),
    familyId,
    type: 'task_completed',
    title: task.title,
    categoryName: category?.name,
    categoryIcon: category?.icon,
    pointsDelta: totalEarned,
    bonusPoints: earnedBonus,
    levelBonusPoints: levelBonus,
    experienceDelta: earnedExperience,
    dateKey: getTodayDateKey(),
    timestamp: new Date().toISOString(),
  };

  store.data.history.push(historyEntry);
  store.save();

  res.json({
    task,
    earnedBonus,
    levelBonus,
    earnedExperience,
    totalEarned,
    childPoints: family.childPoints,
  });
});

// Child spends any positive amount of balance points to earn experience
apiRouter.post('/families/:familyId/level-up', (req, res) => {
  const { familyId } = req.params;
  const { points } = req.body as { points?: number };
  const family = store.data.families.find((item) => item._id === familyId);

  if (!family) {
    res.status(404).json({ error: 'Family not found.' });
    return;
  }

  if (!Number.isSafeInteger(points) || Number(points) <= 0) {
    res.status(400).json({ error: 'Points must be a positive whole number.' });
    return;
  }
  const amount = Number(points);
  if (amount > family.childPoints) {
    res.status(400).json({ error: 'Cannot spend more points than are available.' });
    return;
  }

  const previousLevel = family.level;
  family.childPoints -= amount;
  family.experiencePoints += amount;
  family.level = Math.max(family.level, levelForExperience(family.experiencePoints));

  const historyEntry: HistoryEntry = {
    _id: generateId(),
    familyId,
    type: 'experience_purchased',
    title: 'Spent points for experience',
    experienceDelta: amount,
    pointsDelta: -amount,
    dateKey: getTodayDateKey(),
    timestamp: new Date().toISOString(),
  };
  store.data.history.push(historyEntry);
  if (family.level > previousLevel) {
    store.data.history.push({
      _id: generateId(),
      familyId,
      type: 'level_up',
      level: family.level,
      title: `Level ${family.level}`,
      pointsDelta: 0,
      dateKey: getTodayDateKey(),
      timestamp: new Date().toISOString(),
    });
  }
  store.save();

  res.json({
    level: family.level,
    childPoints: family.childPoints,
    experiencePoints: family.experiencePoints,
    spentPoints: amount,
    levelsGained: family.level - previousLevel,
  });
});

// Parent adds bonus points to the child's balance
apiRouter.post('/families/:familyId/points/award', (req, res) => {
  const { familyId } = req.params;
  const { points } = req.body as { points?: number };
  const family = store.data.families.find((item) => item._id === familyId);

  if (!family) {
    res.status(404).json({ error: 'Family not found.' });
    return;
  }
  if (!Number.isSafeInteger(points) || Number(points) <= 0) {
    res.status(400).json({ error: 'Points must be a positive whole number.' });
    return;
  }

  const amount = Number(points);
  family.childPoints += amount;
  family.totalPointsEarned += amount;

  const historyEntry: HistoryEntry = {
    _id: generateId(),
    familyId,
    type: 'points_awarded',
    title: 'Points added by parent',
    pointsDelta: amount,
    dateKey: getTodayDateKey(),
    timestamp: new Date().toISOString(),
  };
  store.data.history.push(historyEntry);
  store.save();

  res.json({ childPoints: family.childPoints, totalPointsEarned: family.totalPointsEarned });
});

// Delete a task or decline a suggestion
apiRouter.delete('/families/:familyId/tasks/:taskId', (req, res) => {
  const { familyId, taskId } = req.params;
  const idx = store.data.tasks.findIndex(
    (t) => t._id === taskId && t.familyId === familyId
  );
  if (idx === -1) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }
  store.data.tasks.splice(idx, 1);
  store.save();
  res.json({ deleted: true });
});

// Parent creates a reward
apiRouter.post('/families/:familyId/rewards', (req, res) => {
  const { familyId } = req.params;
  const { title, description, costPoints, icon } = req.body as {
    title?: string;
    description?: string;
    costPoints?: number;
    icon?: string;
  };

  if (!title?.trim()) {
    res.status(400).json({ error: 'Reward title is required.' });
    return;
  }

  const reward: Reward = {
    _id: generateId(),
    familyId,
    title: title.trim(),
    description: description?.trim() || '',
    costPoints: Math.max(1, Number(costPoints) || 50),
    icon: icon?.trim() || '🎁',
    createdAt: new Date().toISOString(),
  };

  store.data.rewards.push(reward);
  store.save();
  res.status(201).json(reward);
});

// Delete a reward
apiRouter.delete('/families/:familyId/rewards/:rewardId', (req, res) => {
  const { familyId, rewardId } = req.params;
  const idx = store.data.rewards.findIndex(
    (r) => r._id === rewardId && r.familyId === familyId
  );
  if (idx === -1) {
    res.status(404).json({ error: 'Reward not found.' });
    return;
  }
  store.data.rewards.splice(idx, 1);
  store.save();
  res.json({ deleted: true });
});

// Child requests a reward
apiRouter.post('/families/:familyId/rewards/:rewardId/claim', (req, res) => {
  const { familyId, rewardId } = req.params;
  const family = store.data.families.find((f) => f._id === familyId);
  const reward = store.data.rewards.find(
    (r) => r._id === rewardId && r.familyId === familyId
  );

  if (!family || !reward) {
    res.status(404).json({ error: 'Family or reward not found.' });
    return;
  }

  if (family.childPoints < reward.costPoints) {
    res.status(400).json({ error: 'Not enough points yet!' });
    return;
  }

  const existingClaim = store.data.rewardClaims.find(
    (claim) =>
      claim.familyId === familyId &&
      claim.rewardId === rewardId &&
      claim.status === 'pending'
  );
  if (existingClaim) {
    res.status(409).json({ error: 'This reward is already awaiting approval.' });
    return;
  }

  const claim: RewardClaim = {
    _id: generateId(),
    familyId,
    rewardId,
    title: reward.title,
    icon: reward.icon,
    costPoints: reward.costPoints,
    requestedAt: new Date().toISOString(),
    status: 'pending',
  };

  store.data.rewardClaims.push(claim);
  store.save();

  res.status(201).json({ requested: true, claim });
});

// Parent approves or rejects a child's reward request
apiRouter.patch('/families/:familyId/reward-claims/:claimId', (req, res) => {
  const { familyId, claimId } = req.params;
  const { action } = req.body as { action?: 'approve' | 'reject' };
  const family = store.data.families.find((f) => f._id === familyId);
  const claim = store.data.rewardClaims.find(
    (item) =>
      item._id === claimId &&
      item.familyId === familyId &&
      item.status === 'pending'
  );

  if (!family || !claim) {
    res.status(404).json({ error: 'Family or pending reward request not found.' });
    return;
  }
  if (action !== 'approve' && action !== 'reject') {
    res.status(400).json({ error: 'Invalid reward request action.' });
    return;
  }

  if (action === 'approve') {
    if (family.childPoints < claim.costPoints) {
      res.status(400).json({ error: 'Not enough points to approve this reward.' });
      return;
    }

    family.childPoints -= claim.costPoints;
    claim.status = 'approved';

    const historyEntry: HistoryEntry = {
      _id: generateId(),
      familyId,
      type: 'reward_claimed',
      title: `${claim.icon} ${claim.title}`,
      pointsDelta: -claim.costPoints,
      dateKey: getTodayDateKey(),
      timestamp: new Date().toISOString(),
    };
    store.data.history.push(historyEntry);
    store.save();

    res.json({ claim, childPoints: family.childPoints, historyEntry });
    return;
  }

  claim.status = 'rejected';
  store.save();
  res.json({ claim });
});
