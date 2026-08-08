import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export interface UserPayload {
  id: string;
  email: string;
  role: 'admin' | 'client' | 'developer';
  clientId?: string;
}

export interface AuthenticatedRequest extends Request {
  user?: UserPayload;
}

export const authenticateJWT = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      type: 'https://api.cdevstudio.com/errors/unauthorized',
      title: 'No autorizado',
      status: 401,
    });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as UserPayload;
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({
      type: 'https://api.cdevstudio.com/errors/invalid-token',
      title: 'Token inválido o expirado',
      status: 401,
    });
  }
};

export const requireAdminOrDev = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'developer')) {
    res.status(403).json({
      type: 'https://api.cdevstudio.com/errors/forbidden',
      title: 'Acceso denegado',
      status: 403,
      detail: 'Se requieren permisos administrativos.',
    });
    return;
  }
  next();
};
