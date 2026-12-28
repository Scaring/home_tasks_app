/**
 * Unified API facade composing all domain module API clients.
 * Preserves backward compatibility for components importing `api` or `FamilySummary`.
 */

import { authApi } from './modules/auth/auth.api';
import { familyApi } from './modules/families/family.api';
import { categoryApi } from './modules/categories/category.api';
import { taskApi } from './modules/tasks/task.api';
import { rewardApi } from './modules/rewards/reward.api';

export type { FamilySummary } from '../shared/types';

export const api = {
  ...authApi,
  ...familyApi,
  ...categoryApi,
  ...taskApi,
  ...rewardApi,
};
