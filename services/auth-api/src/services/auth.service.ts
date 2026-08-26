import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import {
  User,
  UserRole,
  NormalUserRole,
  Administrator,
  UserPayload,
  AuthTokens,
  AuthResponse,
  AdminDashboardMetrics,
} from '../models/user.model.js';
import { query, getClient } from '../../../../database/connection.js';

/**
 * Servicio de autenticación y gobernanza conectado a PostgreSQL.
 * Administrador Singleton gestionado en `auth.administrators`.
 * Usuarios normales gestionados en `auth.users`.
 */
export class AuthService {
  /**
   * Inicializa la cuenta del administrador singleton si no existe en la BD.
   */
  static async initAdminAccount(): Promise<void> {
    try {
      const existing = await query(
        'SELECT id, password_hash FROM auth.administrators LIMIT 1'
      );

      const passwordHash = await bcrypt.hash(config.adminPassword, 10);

      if (existing.rows.length === 0) {
        await query(
          `INSERT INTO auth.administrators (id, is_singleton, email, password_hash, name, created_at, updated_at)
           VALUES ('a0000000-0000-0000-0000-000000000001'::uuid, true, $1, $2, $3, NOW(), NOW())
           ON CONFLICT (id) DO UPDATE
           SET email = EXCLUDED.email,
               password_hash = EXCLUDED.password_hash,
               name = EXCLUDED.name,
               updated_at = NOW()`,
          [config.adminEmail, passwordHash, config.adminName]
        );
        console.log(`🔒 [AUTH-API] Administrador Singleton inicializado exitosamente: ${config.adminEmail}`);
      } else {
        const validPassword = await bcrypt.compare(config.adminPassword, existing.rows[0].password_hash);
        if (!validPassword) {
          await query(
            `UPDATE auth.administrators 
             SET password_hash = $1, email = $2, name = $3, updated_at = NOW() 
             WHERE id = $4`,
            [passwordHash, config.adminEmail, config.adminName, existing.rows[0].id]
          );
          console.log(`🔒 [AUTH-API] Contraseña de administrador singleton sincronizada para: ${config.adminEmail}`);
        }
      }
    } catch (err: any) {
      console.error('[AUTH-API] Error al verificar/inicializar administrador singleton:', err.message);
    }
  }

  /**
   * Obtiene el perfil del administrador singleton.
   */
  static async getAdminProfile(): Promise<Administrator | null> {
    const result = await query(
      `SELECT id, is_singleton, email, name, created_at, updated_at
       FROM auth.administrators LIMIT 1`
    );
    if (result.rows.length === 0) return null;
    const r = result.rows[0];
    return {
      id: r.id,
      isSingleton: r.is_singleton,
      email: r.email,
      name: r.name,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  }

  /**
   * Actualiza el perfil o credenciales del administrador singleton.
   */
  static async updateAdminProfile(data: {
    name?: string;
    email?: string;
    password?: string;
  }): Promise<Administrator> {
    const setClauses: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (data.name !== undefined && data.name.trim()) {
      setClauses.push(`name = $${paramIndex++}`);
      values.push(data.name.trim());
    }

    if (data.email !== undefined && data.email.trim()) {
      setClauses.push(`email = $${paramIndex++}`);
      values.push(data.email.trim().toLowerCase());
    }

    if (data.password !== undefined && data.password.length >= 6) {
      const passwordHash = await bcrypt.hash(data.password, 10);
      setClauses.push(`password_hash = $${paramIndex++}`);
      values.push(passwordHash);
    }

    if (setClauses.length === 0) {
      throw new Error('No se proporcionaron campos para actualizar.');
    }

    setClauses.push(`updated_at = NOW()`);

    const result = await query(
      `UPDATE auth.administrators SET ${setClauses.join(', ')}
       WHERE is_singleton = true
       RETURNING id, is_singleton, email, name, created_at, updated_at`,
      values
    );

    if (result.rows.length === 0) {
      throw new Error('No se encontró el registro de administrador singleton.');
    }

    const r = result.rows[0];
    return {
      id: r.id,
      isSingleton: r.is_singleton,
      email: r.email,
      name: r.name,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  }

  /**
   * Registra un nuevo usuario público o cliente.
   * PROHIBIDO registrar rol 'admin'.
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
    if (role === 'admin') {
      throw new Error('No es posible registrar cuentas con rol de administrador global.');
    }

    const effectiveRole: NormalUserRole = role === 'developer' ? 'developer' : 'client';
    const dbClient = await getClient();

    try {
      await dbClient.query('BEGIN');

      // 1. Verificar que el email no existe ni en administrators ni en users
      const adminExists = await dbClient.query(
        'SELECT id FROM auth.administrators WHERE LOWER(email) = LOWER($1)',
        [email]
      );
      if (adminExists.rows.length > 0) {
        throw new Error('El correo electrónico ya se encuentra registrado.');
      }

      const existing = await dbClient.query(
        'SELECT id FROM auth.users WHERE LOWER(email) = LOWER($1)',
        [email]
      );

      if (existing.rows.length > 0) {
        throw new Error('El correo electrónico ya se encuentra registrado.');
      }

      let resolvedClientId = clientId;

      // 2. Si es un cliente y trae nombre de empresa, crear la empresa en clients.companies
      if (effectiveRole === 'client' && company && !clientId) {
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
        [email, passwordHash, name, effectiveRole, resolvedClientId || null]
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
   * Autentica un usuario por email y contraseña.
   * Busca primero en auth.administrators; si no existe, busca en auth.users.
   */
  static async login(email: string, passwordPlain: string): Promise<AuthResponse> {
    const cleanEmail = email.trim().toLowerCase();

    // 1. Comprobar si es el Administrador Singleton
    const adminResult = await query(
      `SELECT id, email, password_hash, name, created_at, updated_at
       FROM auth.administrators
       WHERE LOWER(email) = $1`,
      [cleanEmail]
    );

    if (adminResult.rows.length > 0) {
      const adminRow = adminResult.rows[0];
      const validPassword = await bcrypt.compare(passwordPlain, adminRow.password_hash);
      if (!validPassword) {
        throw new Error('Credenciales inválidas.');
      }

      const adminUser: User = {
        id: adminRow.id,
        email: adminRow.email,
        passwordHash: adminRow.password_hash,
        name: adminRow.name,
        role: 'admin',
        createdAt: adminRow.created_at,
        updatedAt: adminRow.updated_at,
      };

      const tokens = this.generateTokens(adminUser);
      const { passwordHash: _, ...safeAdmin } = adminUser;
      return { user: safeAdmin, tokens };
    }

    // 2. Comprobar en usuarios regulares (auth.users)
    const result = await query(
      `SELECT u.id, u.email, u.password_hash, u.name, u.role, u.client_id, u.created_at, u.updated_at, c.company_name
       FROM auth.users u
       LEFT JOIN clients.companies c ON u.client_id = c.id
       WHERE LOWER(u.email) = $1`,
      [cleanEmail]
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

      if (decoded.role === 'admin') {
        const adminResult = await query(
          `SELECT id, email, password_hash, name, created_at, updated_at
           FROM auth.administrators
           WHERE id = $1`,
          [decoded.id]
        );

        if (adminResult.rows.length === 0) {
          throw new Error('Administrador no encontrado.');
        }

        const adminRow = adminResult.rows[0];
        const adminUser: User = {
          id: adminRow.id,
          email: adminRow.email,
          passwordHash: adminRow.password_hash,
          name: adminRow.name,
          role: 'admin',
          createdAt: adminRow.created_at,
          updatedAt: adminRow.updated_at,
        };

        return this.generateTokens(adminUser);
      }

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
   * Obtiene un usuario o administrador por ID (sin passwordHash).
   */
  static async getUserById(id: string): Promise<Omit<User, 'passwordHash'> | null> {
    // 1. Comprobar si es el Administrador Singleton
    const adminResult = await query(
      `SELECT id, email, name, created_at, updated_at
       FROM auth.administrators
       WHERE id = $1`,
      [id]
    );

    if (adminResult.rows.length > 0) {
      const a = adminResult.rows[0];
      return {
        id: a.id,
        email: a.email,
        name: a.name,
        role: 'admin',
        createdAt: a.created_at,
        updatedAt: a.updated_at,
      };
    }

    // 2. Comprobar en usuarios regulares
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
   * Lista todos los usuarios normales registrados en PostgreSQL.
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
   * Crea un nuevo usuario desde el Backoffice (solo role 'client' o 'developer').
   */
  static async createUser(data: {
    name: string;
    email: string;
    role: NormalUserRole;
    password?: string;
    clientId?: string;
  }): Promise<Omit<User, 'passwordHash'>> {
    if (data.role === ('admin' as any)) {
      throw new Error('No es posible crear cuentas con rol de administrador global.');
    }

    const cleanEmail = data.email.trim().toLowerCase();

    // Comprobar que no coincida con el email del admin singleton
    const adminCheck = await query('SELECT id FROM auth.administrators WHERE LOWER(email) = $1', [cleanEmail]);
    if (adminCheck.rows.length > 0) {
      throw new Error('El correo electrónico ya pertenece al administrador global.');
    }

    const userCheck = await query('SELECT id FROM auth.users WHERE LOWER(email) = $1', [cleanEmail]);
    if (userCheck.rows.length > 0) {
      throw new Error('El correo electrónico ya se encuentra registrado.');
    }

    const passwordToHash = data.password || 'TemporaryPass123!';
    const passwordHash = await bcrypt.hash(passwordToHash, 10);

    const result = await query(
      `INSERT INTO auth.users (email, password_hash, name, role, client_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, name, role, client_id, created_at, updated_at`,
      [cleanEmail, passwordHash, data.name, data.role, data.clientId || null]
    );

    const r = result.rows[0];
    return {
      id: r.id,
      email: r.email,
      name: r.name,
      role: r.role as UserRole,
      clientId: r.client_id || undefined,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  /**
   * Actualiza un usuario normal en auth.users.
   */
  static async updateUser(
    id: string,
    data: {
      name?: string;
      email?: string;
      role?: NormalUserRole;
      clientId?: string;
      password?: string;
    }
  ): Promise<Omit<User, 'passwordHash'>> {
    if (data.role === ('admin' as any)) {
      throw new Error('No se permite escalar privilegios al rol de administrador global.');
    }

    const setClauses: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (data.name !== undefined) {
      setClauses.push(`name = $${paramIndex++}`);
      values.push(data.name);
    }
    if (data.email !== undefined) {
      setClauses.push(`email = $${paramIndex++}`);
      values.push(data.email.trim().toLowerCase());
    }
    if (data.role !== undefined) {
      setClauses.push(`role = $${paramIndex++}`);
      values.push(data.role);
    }
    if (data.clientId !== undefined) {
      setClauses.push(`client_id = $${paramIndex++}`);
      values.push(data.clientId || null);
    }
    if (data.password !== undefined && data.password.length >= 6) {
      const passwordHash = await bcrypt.hash(data.password, 10);
      setClauses.push(`password_hash = $${paramIndex++}`);
      values.push(passwordHash);
    }

    if (setClauses.length === 0) {
      throw new Error('No se enviaron datos para actualizar.');
    }

    setClauses.push(`updated_at = NOW()`);
    values.push(id);

    const result = await query(
      `UPDATE auth.users SET ${setClauses.join(', ')} WHERE id = $${paramIndex}
       RETURNING id, email, name, role, client_id, created_at, updated_at`,
      values
    );

    if (result.rows.length === 0) {
      throw new Error('Usuario no encontrado.');
    }

    const r = result.rows[0];
    return {
      id: r.id,
      email: r.email,
      name: r.name,
      role: r.role as UserRole,
      clientId: r.client_id || undefined,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  /**
   * Elimina un usuario normal de auth.users.
   */
  static async deleteUser(id: string): Promise<void> {
    const result = await query('DELETE FROM auth.users WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      throw new Error('Usuario no encontrado.');
    }
  }

  /**
   * Actualiza el rol de un usuario (prohibiendo promover a 'admin').
   */
  static async updateUserRole(id: string, newRole: UserRole): Promise<Omit<User, 'passwordHash'>> {
    if (newRole === 'admin') {
      throw new Error('No se permite asignar el rol de administrador global.');
    }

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
   * Métricas analíticas ejecutivas en tiempo real desde PostgreSQL.
   */
  static async getAdminDashboardMetrics(): Promise<AdminDashboardMetrics> {
    const [usersRes, clientsRes, projectsRes, milestonesRes] = await Promise.all([
      query(`
        SELECT 
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE role = 'client')::int AS clients,
          COUNT(*) FILTER (WHERE role = 'developer')::int AS developers
        FROM auth.users
      `),
      query(`
        SELECT 
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status = 'active')::int AS active,
          COUNT(*) FILTER (WHERE status = 'lead')::int AS leads,
          COALESCE(SUM(total_spent_usd), 0)::numeric AS total_spent
        FROM clients.companies
      `),
      query(`
        SELECT 
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status = 'in_progress')::int AS active,
          COUNT(*) FILTER (WHERE status = 'review')::int AS review,
          COUNT(*) FILTER (WHERE status = 'completed')::int AS completed,
          COUNT(*) FILTER (WHERE status = 'draft')::int AS draft,
          COALESCE(SUM(budget_usd), 0)::numeric AS total_budget
        FROM projects.projects
      `),
      query(`
        SELECT 
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE completed = false)::int AS pending,
          COUNT(*) FILTER (WHERE completed = true)::int AS completed
        FROM projects.milestones
      `),
    ]);

    const u = usersRes.rows[0] || { total: 0, clients: 0, developers: 0 };
    const c = clientsRes.rows[0] || { total: 0, active: 0, leads: 0, total_spent: 0 };
    const p = projectsRes.rows[0] || { total: 0, active: 0, review: 0, completed: 0, draft: 0, total_budget: 0 };
    const m = milestonesRes.rows[0] || { total: 0, pending: 0, completed: 0 };

    return {
      users: {
        total: Number(u.total || 0),
        clients: Number(u.clients || 0),
        developers: Number(u.developers || 0),
      },
      clients: {
        total: Number(c.total || 0),
        active: Number(c.active || 0),
        leads: Number(c.leads || 0),
      },
      projects: {
        total: Number(p.total || 0),
        active: Number(p.active || 0),
        review: Number(p.review || 0),
        completed: Number(p.completed || 0),
        draft: Number(p.draft || 0),
      },
      financial: {
        totalBudgetUsd: Number(p.total_budget || 0),
        totalSpentUsd: Number(c.total_spent || 0),
      },
      milestones: {
        total: Number(m.total || 0),
        pending: Number(m.pending || 0),
        completed: Number(m.completed || 0),
      },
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
