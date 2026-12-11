/**
 * Family entity types.
 * Represents a household group containing 1–2 parents, 1 child,
 * progression stats (points, XP, level), and optional parent PIN protection.
 */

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
  parentPin?: string; // Optional PIN required to access Parent Dashboard
  childPoints: number; // Current spendable point balance
  totalPointsEarned: number; // Lifetime points earned
  level: number; // Current game level (1–4)
  experiencePoints: number; // Cumulative XP used for level progression
  createdAt: string;
}

/**
 * Public-safe family representation sent to the client.
 * Strips the raw `parentPin` and exposes only a boolean `hasParentPin` flag.
 */
export type FamilySummary = Omit<Family, 'parentPin'> & {
  hasParentPin: boolean;
};
