/**
 * Dashboard aggregate read model.
 * Combines all family-scoped entities needed to render the Child/Parent
 * Quest Board and History view in a single API round-trip.
 */

import type { Category } from './category';
import type { ChildProfile, FamilySummary } from './family';
import type { HistoryEntry } from './history';
import type { Reward, RewardClaim } from './reward';
import type { Task } from './task';

export interface DashboardData {
  family: FamilySummary;
  children: ChildProfile[];
  activeChildId?: string;
  categories: Category[];
  tasks: Task[]; // Active board tasks (isSuggestion === false)
  suggestions: Task[]; // Child suggestions awaiting approval (isSuggestion === true)
  rewards: Reward[];
  rewardSuggestions: Reward[];
  rewardClaims: RewardClaim[]; // Pending reward redemption requests
  history: HistoryEntry[];
  todayDateKey: string;
}
