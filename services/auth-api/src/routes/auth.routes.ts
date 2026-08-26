import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { authenticateJWT } from '../middlewares/auth.js';
import { requireRole } from '../middlewares/rbac.js';

export const authRouter = Router();

// ── Rutas Públicas ──────────────────────────────────────────────────────────
authRouter.post('/register', AuthController.register);
authRouter.post('/login', AuthController.login);
authRouter.post('/refresh', AuthController.refresh);

// ── Rutas Protegidas (Cualquier usuario autenticado) ─────────────────────────
authRouter.get('/me', authenticateJWT, AuthController.me);

// ── Rutas de Administración Global (Solo rol 'admin') ───────────────────────
authRouter.get('/admin/profile', authenticateJWT, requireRole(['admin']), AuthController.getAdminProfile);
authRouter.put('/admin/profile', authenticateJWT, requireRole(['admin']), AuthController.updateAdminProfile);
authRouter.get('/admin/dashboard', authenticateJWT, requireRole(['admin']), AuthController.getAdminDashboardMetrics);

// ── Gestión de Usuarios Normales (Solo rol 'admin') ─────────────────────────
authRouter.get('/users', authenticateJWT, requireRole(['admin']), AuthController.listUsers);
authRouter.post('/users', authenticateJWT, requireRole(['admin']), AuthController.createUser);
authRouter.put('/users/:id', authenticateJWT, requireRole(['admin']), AuthController.updateUser);
authRouter.delete('/users/:id', authenticateJWT, requireRole(['admin']), AuthController.deleteUser);
authRouter.patch('/users/:id/role', authenticateJWT, requireRole(['admin']), AuthController.updateRole);
