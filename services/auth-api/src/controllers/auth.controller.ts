import { Request, Response } from 'express';
import { z } from 'zod';
import { AuthService } from '../services/auth.service.js';
import { AuthenticatedRequest } from '../middlewares/auth.js';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(2),
  role: z.enum(['client', 'developer']).optional().default('client'),
  clientId: z.string().optional(),
  company: z.string().optional(),
  contactRole: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

const refreshSchema = z.object({
  refreshToken: z.string(),
});

const updateAdminProfileSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
});

const createUserSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  role: z.enum(['client', 'developer']).optional().default('client'),
  password: z.string().min(6).optional(),
  clientId: z.string().optional(),
});

const updateUserSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  role: z.enum(['client', 'developer']).optional(),
  clientId: z.string().optional(),
  password: z.string().min(6).optional(),
});

export class AuthController {
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const parsed = registerSchema.parse(req.body);
      const result = await AuthService.register(
        parsed.email,
        parsed.password,
        parsed.name,
        parsed.role,
        parsed.clientId,
        parsed.company,
        parsed.contactRole
      );
      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({
        type: 'https://api.cdevstudio.com/errors/bad-request',
        title: 'Error de validación o registro',
        status: 400,
        detail: error.message || 'Datos de registro inválidos.',
      });
    }
  }

  static async login(req: Request, res: Response): Promise<void> {
    try {
      const parsed = loginSchema.parse(req.body);
      const result = await AuthService.login(parsed.email, parsed.password);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(401).json({
        type: 'https://api.cdevstudio.com/errors/invalid-credentials',
        title: 'Autenticación fallida',
        status: 401,
        detail: error.message || 'Credenciales inválidas.',
      });
    }
  }

  static async refresh(req: Request, res: Response): Promise<void> {
    try {
      const parsed = refreshSchema.parse(req.body);
      const tokens = await AuthService.refresh(parsed.refreshToken);
      res.status(200).json(tokens);
    } catch (error: any) {
      res.status(401).json({
        type: 'https://api.cdevstudio.com/errors/invalid-token',
        title: 'Token inválido',
        status: 401,
        detail: error.message,
      });
    }
  }

  static async me(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    const user = await AuthService.getUserById(req.user.id);
    if (!user) {
      res.status(404).json({ title: 'Usuario no encontrado', status: 404 });
      return;
    }

    res.status(200).json({ user });
  }

  static async getAdminProfile(_req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const admin = await AuthService.getAdminProfile();
      if (!admin) {
        res.status(404).json({ title: 'Administrador no encontrado', status: 404 });
        return;
      }
      res.status(200).json({ admin });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al obtener perfil', detail: error.message });
    }
  }

  static async updateAdminProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const parsed = updateAdminProfileSchema.parse(req.body);
      const admin = await AuthService.updateAdminProfile(parsed);
      res.status(200).json({ admin, message: 'Perfil administrativo actualizado correctamente.' });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al actualizar perfil', detail: error.message });
    }
  }

  static async getAdminDashboardMetrics(_req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const metrics = await AuthService.getAdminDashboardMetrics();
      res.status(200).json(metrics);
    } catch (error: any) {
      res.status(500).json({ title: 'Error al calcular métricas de dashboard', detail: error.message });
    }
  }

  static async listUsers(_req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const users = await AuthService.getAllUsers();
      res.status(200).json({ users });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al listar usuarios', detail: error.message });
    }
  }

  static async createUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const parsed = createUserSchema.parse(req.body);
      const user = await AuthService.createUser(parsed);
      res.status(201).json({ user });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al crear usuario', detail: error.message });
    }
  }

  static async updateUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const parsed = updateUserSchema.parse(req.body);
      const user = await AuthService.updateUser(id, parsed);
      res.status(200).json({ user });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al actualizar usuario', detail: error.message });
    }
  }

  static async deleteUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      await AuthService.deleteUser(id);
      res.status(200).json({ message: 'Usuario eliminado exitosamente.' });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al eliminar usuario', detail: error.message });
    }
  }

  static async updateRole(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { role } = req.body;
      const updated = await AuthService.updateUserRole(id, role);
      res.status(200).json({ user: updated });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al actualizar rol', detail: error.message });
    }
  }
}
