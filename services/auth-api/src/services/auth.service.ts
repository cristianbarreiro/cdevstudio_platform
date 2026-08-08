import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User, UserRole, UserPayload, AuthTokens, AuthResponse } from '../models/user.model.js';

// Base de datos en memoria pre-poblada para desarrollo/demostración
const usersDatabase: User[] = [
  {
    id: 'usr_admin_01',
    email: 'admin@cdevstudio.com',
    passwordHash: bcrypt.hashSync('admin123', 10),
    name: 'Admin CDev',
    role: 'admin',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'usr_dev_01',
    email: 'dev@cdevstudio.com',
    passwordHash: bcrypt.hashSync('dev123', 10),
    name: 'Senior Developer',
    role: 'developer',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'usr_client_01',
    email: 'client@acme.com',
    passwordHash: bcrypt.hashSync('client123', 10),
    name: 'Acme Corporation',
    role: 'client',
    clientId: 'cli_acme_01',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export class AuthService {
  static async register(
    email: string,
    passwordPlain: string,
    name: string,
    role: UserRole = 'client',
    clientId?: string
  ): Promise<AuthResponse> {
    const existing = usersDatabase.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      throw new Error('El correo electrónico ya se encuentra registrado.');
    }

    const passwordHash = await bcrypt.hash(passwordPlain, 10);
    const newUser: User = {
      id: `usr_${Math.random().toString(36).substring(2, 9)}`,
      email,
      passwordHash,
      name,
      role,
      clientId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    usersDatabase.push(newUser);
    const tokens = this.generateTokens(newUser);

    const { passwordHash: _, ...safeUser } = newUser;
    return { user: safeUser, tokens };
  }

  static async login(email: string, passwordPlain: string): Promise<AuthResponse> {
    const user = usersDatabase.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      throw new Error('Credenciales inválidas.');
    }

    const validPassword = await bcrypt.compare(passwordPlain, user.passwordHash);
    if (!validPassword) {
      throw new Error('Credenciales inválidas.');
    }

    const tokens = this.generateTokens(user);
    const { passwordHash: _, ...safeUser } = user;
    return { user: safeUser, tokens };
  }

  static async refresh(refreshTokenStr: string): Promise<AuthTokens> {
    try {
      const decoded = jwt.verify(refreshTokenStr, config.refreshSecret) as UserPayload;
      const user = usersDatabase.find((u) => u.id === decoded.id);
      if (!user) {
        throw new Error('Usuario no encontrado.');
      }

      return this.generateTokens(user);
    } catch {
      throw new Error('Refresh token inválido o expirado.');
    }
  }

  static getUserById(id: string): Omit<User, 'passwordHash'> | null {
    const user = usersDatabase.find((u) => u.id === id);
    if (!user) return null;
    const { passwordHash: _, ...safeUser } = user;
    return safeUser;
  }

  static getAllUsers(): Omit<User, 'passwordHash'>[] {
    return usersDatabase.map(({ passwordHash: _, ...safeUser }) => safeUser);
  }

  static updateUserRole(id: string, newRole: UserRole): Omit<User, 'passwordHash'> {
    const user = usersDatabase.find((u) => u.id === id);
    if (!user) {
      throw new Error('Usuario no encontrado.');
    }

    user.role = newRole;
    user.updatedAt = new Date().toISOString();

    const { passwordHash: _, ...safeUser } = user;
    return safeUser;
  }

  private static generateTokens(user: User): AuthTokens {
    const payload: UserPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
      clientId: user.clientId,
    };

    const accessToken = jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn as any,
    });

    const refreshToken = jwt.sign(payload, config.refreshSecret, {
      expiresIn: config.refreshExpiresIn as any,
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: config.jwtExpiresIn,
    };
  }
}
