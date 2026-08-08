import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { authenticateJWT } from '../middlewares/auth.js';
import { requireRole } from '../middlewares/rbac.js';

export const authRouter = Router();

// Rutas Públicas
authRouter.post('/register', AuthController.register);
authRouter.post('/login', AuthController.login);
authRouter.post('/refresh', AuthController.refresh);

// Rutas Protegidas (Cualquier rol autenticado)
authRouter.get('/me', authenticateJWT, AuthController.me);

// Rutas Administrativas (Solo rol 'admin')
authRouter.get('/users', authenticateJWT, requireRole(['admin']), AuthController.listUsers);
authRouter.patch('/users/:id/role', authenticateJWT, requireRole(['admin']), AuthController.updateRole);
