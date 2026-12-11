/**
 * Category module frontend API client.
 */

import { request } from '../../shared/api/httpClient';
import type { Category } from '../../../shared/types';

export const categoryApi = {
  createCategory: (
    familyId: string,
    payload: { name: string; icon: string; color: string }
  ) =>
    request<Category>(`/api/families/${familyId}/categories`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
