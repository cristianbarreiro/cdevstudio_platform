import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth.js';
import { UserRole } from '../models/user.model.js';

export const requireRole = (allowedRoles: UserRole[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        type: 'https://api.cdevstudio.com/errors/unauthorized',
        title: 'No autenticado',
        status: 401,
        detail: 'Debe iniciar sesión para realizar esta acción.',
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        type: 'https://api.cdevstudio.com/errors/forbidden',
        title: 'Acceso denegado',
        status: 403,
        detail: `El rol '${req.user.role}' no tiene los permisos suficientes. Requiere: ${allowedRoles.join(', ')}.`,
      });
      return;
    }

    next();
  };
};
