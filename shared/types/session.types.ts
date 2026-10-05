export type BackendTokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  accessTokenExpiresAt?: number;
};

export type SessionUser = {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  role?: string;
  permissions?: string[];
  /** False until the owner finishes setup (their first store). Comes from
   *  login, 2FA and signup, and is corrected on launch from the store list
   *  (see AuthRedirect). Undefined on sessions saved before this existed. */
  onboardingCompleted?: boolean;
};

export type Session = {
  user: SessionUser;
  backendTokens: BackendTokens;
  permissions?: string[];
};
