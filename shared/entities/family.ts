/**
 * Family entity types.
 * Represents a household group containing 1–2 parents and 1–6 children.
 */

export type MemberRole = 'parent' | 'child';

/** Visual theme a child sees on their own board. The parent view is always `calm`. */
export type ChildTheme = 'playful' | 'calm' | 'warm';

/** Per-child age mode: Little (3–5), Junior (6–8), Explorer (9–12). */
export type AgeMode = 'little' | 'junior' | 'explorer';

export const CHILD_THEMES: readonly ChildTheme[] = ['playful', 'warm', 'calm'];
export const AGE_MODES: readonly AgeMode[] = ['little', 'junior', 'explorer'];
export const DEFAULT_AGE_MODE: AgeMode = 'junior';

/** Recommended theme for a newly created child, based on age mode. */
export function defaultThemeForAgeMode(ageMode: AgeMode): ChildTheme {
  if (ageMode === 'little') return 'playful';
  if (ageMode === 'explorer') return 'calm';
  return 'warm';
}

export function isChildTheme(value: unknown): value is ChildTheme {
  return typeof value === 'string' && (CHILD_THEMES as readonly string[]).includes(value);
}

export function isAgeMode(value: unknown): value is AgeMode {
  return typeof value === 'string' && (AGE_MODES as readonly string[]).includes(value);
}

export interface FamilyMember {
  _id: string;
  name: string;
  role: 'parent';
  avatar: string;
}

export interface ChildProfile {
  _id: string;
  name: string;
  role: 'child';
  avatar: string;
  phone?: string;
  childPoints: number;
  totalPointsEarned: number;
  level: number;
  experiencePoints: number;
  theme: ChildTheme;
  themeLocked: boolean; // set by a parent only; blocks child-side theme changes
  ageMode: AgeMode;
  createdAt: string;
}

export interface Family {
  _id: string;
  name: string;
  parents: FamilyMember[];
  children: ChildProfile[];
  parentPin?: string; // Optional PIN required to access Parent Dashboard
  createdAt: string;
}

/**
 * Public-safe family representation sent to the client.
 * Strips the raw `parentPin` and exposes only a boolean `hasParentPin` flag.
 */
export type FamilySummary = Omit<Family, 'parentPin'> & {
  hasParentPin: boolean;
};
