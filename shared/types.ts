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
  deadline?: string; // ISO string or YYYY-MM-DDTHH:mm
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

export interface HistoryEntry {
  _id: string;
  familyId: string;
  type: 'task_completed' | 'reward_claimed';
  title: string;
  categoryName?: string;
  categoryIcon?: string;
  pointsDelta: number; // positive for task, negative for reward
  bonusPoints?: number;
  dateKey: string; // YYYY-MM-DD
  timestamp: string;
}

export interface DashboardData {
  family: Omit<Family, 'parentPin'> & { hasParentPin: boolean };
  categories: Category[];
  tasks: Task[]; // active board tasks (isSuggestion === false)
  suggestions: Task[]; // child suggestions (isSuggestion === true)
  rewards: Reward[];
  history: HistoryEntry[];
  todayDateKey: string;
}
