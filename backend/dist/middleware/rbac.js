"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = requireRole;
/**
 * Contrôle d'accès basé sur les rôles (RBAC)
 * Vérifie que l'utilisateur connecté possède l'un des rôles requis.
 */
function requireRole(...allowedRoles) {
    return (req, res, next) => {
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
