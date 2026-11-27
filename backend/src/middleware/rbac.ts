import { Request, Response, NextFunction } from 'express';
import { UserRole } from '../types';

/**
 * Contrôle d'accès basé sur les rôles (RBAC)
 * Vérifie que l'utilisateur connecté possède l'un des rôles requis.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentification requise pour cette ressource.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `Accès interdit : rôle '${req.user.role}' insuffisant. Requis : [${allowedRoles.join(', ')}].`,
      });
    }

    next();
  };
}
