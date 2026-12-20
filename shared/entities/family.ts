/**
 * Family entity types.
 * Represents a household group containing 1–2 parents and 1–6 children.
 */

export type MemberRole = 'parent' | 'child';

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
