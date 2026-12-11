/**
 * Category entity type.
 * Classifies tasks into areas like School, Sports, Home Duties, Other,
 * or custom categories created by parents.
 */

export interface Category {
  _id: string;
  familyId: string;
  name: string;
  icon: string;
  color: string;
  isDefault: boolean;
}
