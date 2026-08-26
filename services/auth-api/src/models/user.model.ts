export type UserRole = 'admin' | 'client' | 'developer';

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  clientId?: string;
  company?: string;
  companyName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserPayload {
  id: string;
  email: string;
  role: UserRole;
  clientId?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export interface AuthResponse {
  user: Omit<User, 'passwordHash'>;
  tokens: AuthTokens;
}
