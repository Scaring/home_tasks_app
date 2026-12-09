export type MemberRole = 'parent' | 'child';

export interface FamilyMember {
  _id: string;
  name: string;
  role: MemberRole;
  avatar: string;
}

export interface Family {
  _id: string;
  name: string;
  parents: FamilyMember[]; // 1 or 2 parents
  child: FamilyMember; // 1 child
  parentPin?: string; // optional PIN to switch to parent dashboard
  childPoints: number;
  totalPointsEarned: number;
  level: number;
  experiencePoints: number;
  createdAt: string;
}

export interface Category {
  _id: string;
  familyId: string;
  name: string;
  icon: string;
  color: string;
  isDefault: boolean;
}

export type TaskStatus = 'backlog' | 'in_progress' | 'done';
export type TaskRecurrence = 'one-time' | 'daily';
export type VerificationStatus = 'none' | 'pending' | 'confirmed';

export interface Task {
  _id: string;
  familyId: string;
  title: string;
  description: string;
  categoryId: string;
  points: number;
  bonusPoints: number;
  deadline?: string; // ISO datetime for one-time tasks, HH:mm for daily tasks
  recurrence: TaskRecurrence;
  status: TaskStatus;
  verificationStatus: VerificationStatus;
  isSuggestion: boolean; // true if suggested by child and awaiting parent approval
  suggestedBy?: string;
  createdByRole: MemberRole;
  completedAt?: string;
  confirmedAt?: string;
  bonusAwarded?: boolean;
  lastResetDate?: string; // YYYY-MM-DD for daily recurring tasks
  createdAt: string;
}

export interface Reward {
  _id: string;
  familyId: string;
  title: string;
  description: string;
  costPoints: number;
  icon: string;
  createdAt: string;
}

export interface RewardClaim {
  _id: string;
  familyId: string;
  rewardId: string;
  title: string;
  icon: string;
  costPoints: number;
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface HistoryEntry {
  _id: string;
  familyId: string;
  type:
    | 'task_completed'
    | 'reward_claimed'
    | 'points_awarded'
    | 'level_up'
    | 'experience_purchased';
  title: string;
  level?: number;
  experienceDelta?: number;
  categoryName?: string;
  categoryIcon?: string;
  pointsDelta: number; // positive for task, negative for reward
  bonusPoints?: number;
  levelBonusPoints?: number;
  dateKey: string; // YYYY-MM-DD
  timestamp: string;
}

export interface DashboardData {
  family: Omit<Family, 'parentPin'> & { hasParentPin: boolean };
  categories: Category[];
  tasks: Task[]; // active board tasks (isSuggestion === false)
  suggestions: Task[]; // child suggestions (isSuggestion === true)
  rewards: Reward[];
  rewardClaims: RewardClaim[]; // reward claims awaiting parent approval
  history: HistoryEntry[];
  todayDateKey: string;
}
