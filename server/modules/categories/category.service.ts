/**
 * Category domain service.
 * Handles creation of parent-defined custom task categories.
 */

import { generateId, store } from '../../shared/database/store.ts';
import { HttpError } from '../../shared/errors.ts';
import type { Category } from '../../../shared/types.ts';

export const categoryService = {
  /** Creates a custom category scoped to a family. */
  async createCategory(
    familyId: string,
    input: { name?: string; icon?: string; color?: string }
  ): Promise<Category> {
    if (!input.name?.trim()) {
      throw new HttpError(400, 'Category name is required.');
    }

    const category: Category = {
      _id: generateId(),
      familyId,
      name: input.name.trim(),
      icon: input.icon?.trim() || '🏷️',
      color: input.color?.trim() || '#0ea5e9',
      isDefault: false,
    };

    store.data.categories.push(category);
    await store.save();
    return category;
  },
};
