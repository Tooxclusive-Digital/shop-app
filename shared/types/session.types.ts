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
};

export type Session = {
  user: SessionUser;
  backendTokens: BackendTokens;
  permissions?: string[];
};
