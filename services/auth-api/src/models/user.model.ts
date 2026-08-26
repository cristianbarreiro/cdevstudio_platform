export type UserRole = 'admin' | 'client' | 'developer';
export type NormalUserRole = 'client' | 'developer';

export interface Administrator {
  id: string;
  isSingleton: boolean;
  email: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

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

export interface AdminDashboardMetrics {
  users: {
    total: number;
    clients: number;
    developers: number;
  };
  clients: {
    total: number;
    active: number;
    leads: number;
  };
  projects: {
    total: number;
    active: number;
    review: number;
    completed: number;
    draft: number;
  };
  financial: {
    totalBudgetUsd: number;
    totalSpentUsd: number;
  };
  milestones: {
    total: number;
    pending: number;
    completed: number;
  };
}
