export type AuthUser = {
  authUserId: string;
  email: string;
  displayName: string;
};

export type AuthResult = {
  user: AuthUser;
  sessionToken: string;
  refreshToken: string | null;
};
