export type Gender = "male" | "female" | "other";
export type RelationshipType =
  | "marriage"
  | "biological_child"
  | "adopted_child";
export type UserRole = "admin" | "editor" | "member";

export const FAMILY_TREE_NAME_LIMIT = 120;
export type TreeRole = "owner" | "editor" | "viewer";

export interface FamilyTree {
  id: string;
  name: string;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TreeMembership {
  tree_id: string;
  user_id: string;
  role: TreeRole;
  created_at: string;
}

export interface AppUser {
  id: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  is_super_admin: boolean;
  id: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminUserData {
  id: string;
  email: string;
  is_super_admin: boolean;
  is_active: boolean;
  created_at: string;
}

export interface Person {
  tree_id: string;
  email?: string | null;
  linked_user_id?: string | null;
  id: string;
  full_name: string;
  gender: Gender;
  birth_year: number | null;
  birth_month: number | null;
  birth_day: number | null;
  death_year: number | null;
  death_month: number | null;
  death_day: number | null;
  avatar_url: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;

  // Private fields (optional, as they might not be returned for members)
  phone_number?: string | null;
  occupation?: string | null;
  current_residence?: string | null;

  // Lunar Date
  death_lunar_year: number | null;
  death_lunar_month: number | null;
  death_lunar_day: number | null;

  // New fields
  is_deceased: boolean | null;
  is_in_law: boolean;
  birth_order: number | null;
  generation: number | null;
  other_names: string | null;
  burial_place?: string | null;
  burial_map_url?: string | null;
}

export type PersonOption = Pick<Person, "id" | "full_name" | "birth_year" | "gender" | "avatar_url" | "generation">;

export interface Relationship {
  tree_id: string;
  id: string;
  type: RelationshipType;
  person_a: string; // UUID
  person_b: string; // UUID
  note?: string | null;
  created_at: string;
  updated_at: string;
}

// Helper types for UI
export interface PersonWithDetails extends Person {
  spouses?: Person[];
  children?: Person[];
  parents?: Person[];
}

export interface GalleryItem {
  tree_id: string;
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  event_date: string | null; // ISO string or date string
  person_id?: string | null;
  event_id?: string | null;
  created_at: string;
  created_by: string | null;
}
