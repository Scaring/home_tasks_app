/**
 * Pure, idempotent data migrations applied by the store on startup.
 * Kept free of MongoDB access so they can be run against a JSON copy of the data.
 */

import {
  DEFAULT_AGE_MODE,
  defaultThemeForAgeMode,
  isAgeMode,
  isChildTheme,
  type Family,
} from '../../../shared/types.ts';

/**
 * Backfills `ageMode`, `theme` and `themeLocked` on every child profile.
 * Missing `ageMode` → `junior`; missing `theme` → derived from `ageMode`;
 * missing `themeLocked` → `false`. Returns the number of children changed.
 */
export function migrateChildAppearance(families: Family[]): number {
  let changed = 0;
  for (const family of families) {
    if (!Array.isArray(family.children)) continue;
    for (const child of family.children) {
      let touched = false;
      if (!isAgeMode(child.ageMode)) {
        child.ageMode = DEFAULT_AGE_MODE;
        touched = true;
      }
      if (!isChildTheme(child.theme)) {
        child.theme = defaultThemeForAgeMode(child.ageMode);
        touched = true;
      }
      if (typeof child.themeLocked !== 'boolean') {
        child.themeLocked = false;
        touched = true;
      }
      if (touched) changed += 1;
    }
  }
  return changed;
}
