export type UserProfile = {
  id: string;
  first_name: string; // ← was firstName
  last_name: string; // ← was lastName
  email: string;
  role: string;
  avatar: string;
  companyId: string;
  lastLogin: string | null;
  firstName: string; // ← added for convenience
  lastName: string; // ← added for convenience
};

export type UpdateProfilePayload = {
  firstName?: string; // ← added for convenience
  lastName?: string; // ← added for convenience
  avatar?: string;
  first_name?: string; // ← was firstName
  last_name?: string; // ← was lastName
};
