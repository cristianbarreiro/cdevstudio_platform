import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { UserPayload } from '../models/user.model.js';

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
      detail: 'Se requiere un token Bearer válido para acceder a este recurso.',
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
      detail: 'El token proporcionado no pudo ser verificado.',
    });
  }
};
