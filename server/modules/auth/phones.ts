/**
 * Phone numbers are login names, so each one belongs to a single member across all families.
 */

import { store } from '../../shared/database/store.ts';

/** `exceptMemberId` lets a member keep their own number. */
export function isPhoneTaken(phone: string, exceptMemberId?: string): boolean {
  return store.data.families.some(
    (family) =>
      (family.parents ?? []).some(
        (parent) => parent.phoneNumber === phone && parent._id !== exceptMemberId
      ) ||
      (family.children ?? []).some(
        (child) => child.phone === phone && child._id !== exceptMemberId
      )
  );
}
