import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User, UserRole, UserPayload, AuthTokens, AuthResponse } from '../models/user.model.js';
import { query, getClient } from '../../../../database/connection.js';

/**
 * Servicio de autenticación conectado a PostgreSQL.
 * Opera sobre los esquemas `auth` y `clients` de la BD `cdevstudio`.
 */
export class AuthService {
  /**
   * Inicializa la cuenta de usuario administrador si no existe en la BD.
   * Utiliza las credenciales configuradas en las variables de entorno.
   */
  static async initAdminAccount(): Promise<void> {
    try {
      const existing = await query(
        'SELECT id, password_hash FROM auth.users WHERE LOWER(email) = LOWER($1)',
        [config.adminEmail]
      );

      const passwordHash = await bcrypt.hash(config.adminPassword, 10);

      if (existing.rows.length === 0) {
        await query(
          `INSERT INTO auth.users (email, password_hash, name, role)
           VALUES ($1, $2, $3, 'admin')
           ON CONFLICT (email) DO NOTHING`,
          [config.adminEmail, passwordHash, config.adminName]
        );
        console.log(`🔒 [AUTH-API] Cuenta admin inicializada exitosamente: ${config.adminEmail}`);
      } else {
        const validPassword = await bcrypt.compare(config.adminPassword, existing.rows[0].password_hash);
        if (!validPassword) {
          await query(
            `UPDATE auth.users SET password_hash = $1, role = 'admin', updated_at = NOW() WHERE id = $2`,
            [passwordHash, existing.rows[0].id]
          );
          console.log(`🔒 [AUTH-API] Contraseña de admin sincronizada correctamente para: ${config.adminEmail}`);
        }
      }
    } catch (err: any) {
      console.error('[AUTH-API] Error al verificar/inicializar cuenta admin:', err.message);
    }
  }
  /**
   * Registra un nuevo usuario (y opcionalmente crea la empresa asociada).
   * Usa una transacción atómica para insertar en ambos esquemas.
   */
  static async register(
    email: string,
    passwordPlain: string,
    name: string,
    role: UserRole = 'client',
    clientId?: string,
    company?: string,
    contactRole?: string
  ): Promise<AuthResponse> {
    const dbClient = await getClient();

    try {
      await dbClient.query('BEGIN');

      // 1. Verificar que el email no existe
      const existing = await dbClient.query(
        'SELECT id FROM auth.users WHERE LOWER(email) = LOWER($1)',
        [email]
      );

      if (existing.rows.length > 0) {
        throw new Error('El correo electrónico ya se encuentra registrado.');
      }

      let resolvedClientId = clientId;

      // 2. Si es un cliente y trae nombre de empresa, crear la empresa en clients.companies
      if (role === 'client' && company && !clientId) {
        const companyResult = await dbClient.query(
          `INSERT INTO clients.companies (company_name, industry, tax_id, contact_person, status)
           VALUES ($1, $2, $3, $4, 'lead')
           RETURNING id`,
          [
            company,
            'Pending Classification',
            `AUTO-${Date.now()}`,
            JSON.stringify({
              name,
              email,
              phone: '',
              role: contactRole || 'Client Admin',
            }),
          ]
        );
        resolvedClientId = companyResult.rows[0].id;
      }

      // 3. Insertar el usuario en auth.users
      const passwordHash = await bcrypt.hash(passwordPlain, 10);

      const userResult = await dbClient.query(
        `INSERT INTO auth.users (email, password_hash, name, role, client_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, email, name, role, client_id, created_at, updated_at`,
        [email, passwordHash, name, role, resolvedClientId || null]
      );

      await dbClient.query('COMMIT');

      const newUser = userResult.rows[0];
      const safeUser = {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        role: newUser.role as UserRole,
        clientId: newUser.client_id || undefined,
        createdAt: newUser.created_at,
        updatedAt: newUser.updated_at,
      };

      const tokens = this.generateTokens({
        id: safeUser.id,
        email: safeUser.email,
        passwordHash,
        name: safeUser.name,
        role: safeUser.role,
        clientId: safeUser.clientId,
        createdAt: safeUser.createdAt,
        updatedAt: safeUser.updatedAt,
      });

      return { user: safeUser, tokens };
    } catch (error) {
      await dbClient.query('ROLLBACK');
      throw error;
    } finally {
      dbClient.release();
    }
  }

  /**
   * Autentica un usuario por email y contraseña contra la BD.
   */
  static async login(email: string, passwordPlain: string): Promise<AuthResponse> {
    const result = await query(
      `SELECT u.id, u.email, u.password_hash, u.name, u.role, u.client_id, u.created_at, u.updated_at, c.company_name
       FROM auth.users u
       LEFT JOIN clients.companies c ON u.client_id = c.id
       WHERE LOWER(u.email) = LOWER($1)`,
      [email]
    );

    if (result.rows.length === 0) {
      throw new Error('Credenciales inválidas.');
    }

    const row = result.rows[0];
    const validPassword = await bcrypt.compare(passwordPlain, row.password_hash);
    if (!validPassword) {
      throw new Error('Credenciales inválidas.');
    }

    const user: User = {
      id: row.id,
      email: row.email,
      passwordHash: row.password_hash,
      name: row.name,
      role: row.role as UserRole,
      clientId: row.client_id || undefined,
      company: row.company_name || undefined,
      companyName: row.company_name || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };

    const tokens = this.generateTokens(user);
    const { passwordHash: _, ...safeUser } = user;
    return { user: safeUser, tokens };
  }

  /**
   * Renueva tokens usando un refresh token válido.
   */
  static async refresh(refreshTokenStr: string): Promise<AuthTokens> {
    try {
      const decoded = jwt.verify(refreshTokenStr, config.refreshSecret) as UserPayload;
      const result = await query(
        `SELECT u.id, u.email, u.password_hash, u.name, u.role, u.client_id, u.created_at, u.updated_at, c.company_name
         FROM auth.users u
         LEFT JOIN clients.companies c ON u.client_id = c.id
         WHERE u.id = $1`,
        [decoded.id]
      );

      if (result.rows.length === 0) {
        throw new Error('Usuario no encontrado.');
      }

      const row = result.rows[0];
      const user: User = {
        id: row.id,
        email: row.email,
        passwordHash: row.password_hash,
        name: row.name,
        role: row.role as UserRole,
        clientId: row.client_id || undefined,
        company: row.company_name || undefined,
        companyName: row.company_name || undefined,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };

      return this.generateTokens(user);
    } catch {
      throw new Error('Refresh token inválido o expirado.');
    }
  }

  /**
   * Obtiene un usuario por ID (sin passwordHash).
   */
  static async getUserById(id: string): Promise<Omit<User, 'passwordHash'> | null> {
    const result = await query(
      `SELECT u.id, u.email, u.name, u.role, u.client_id, u.created_at, u.updated_at, c.company_name
       FROM auth.users u
       LEFT JOIN clients.companies c ON u.client_id = c.id
       WHERE u.id = $1`,
      [id]
    );

    if (result.rows.length === 0) return null;

    const row = result.rows[0];
    return {
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role as UserRole,
      clientId: row.client_id || undefined,
      company: row.company_name || undefined,
      companyName: row.company_name || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  /**
   * Lista todos los usuarios (sin passwordHash). Solo para admins.
   */
  static async getAllUsers(): Promise<Omit<User, 'passwordHash'>[]> {
    const result = await query(
      `SELECT u.id, u.email, u.name, u.role, u.client_id, u.created_at, u.updated_at, c.company_name
       FROM auth.users u
       LEFT JOIN clients.companies c ON u.client_id = c.id
       ORDER BY u.created_at DESC`
    );

    return result.rows.map((row) => ({
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role as UserRole,
      clientId: row.client_id || undefined,
      company: row.company_name || undefined,
      companyName: row.company_name || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  /**
   * Actualiza el rol de un usuario.
   */
  static async updateUserRole(id: string, newRole: UserRole): Promise<Omit<User, 'passwordHash'>> {
    const result = await query(
      `UPDATE auth.users SET role = $1, updated_at = NOW() WHERE id = $2
       RETURNING id, email, name, role, client_id, created_at, updated_at`,
      [newRole, id]
    );

    if (result.rows.length === 0) {
      throw new Error('Usuario no encontrado.');
    }

    const row = result.rows[0];
    return {
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role as UserRole,
      clientId: row.client_id || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  /**
   * Genera par de tokens JWT (access + refresh).
   */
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
