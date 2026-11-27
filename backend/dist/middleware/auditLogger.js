"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditLogMiddleware = auditLogMiddleware;
const database_1 = require("../db/database");
/**
 * Middleware d'Audit RGPD / HDS
 * Enregistre chaque accès aux ressources médicales et modifications de données sensibles
 */
function auditLogMiddleware(action, resource) {
    return (req, res, next) => {
        const originalSend = res.send;
        res.send = function (body) {
            try {
                const ip = req.headers['x-forwarded-for'] ||
                    req.socket.remoteAddress ||
                    '127.0.0.1';
                const userAgent = req.headers['user-agent'] || 'Unknown Client';
                const resourceId = req.params.id || (req.body && req.body.id) || undefined;
                database_1.db.auditLogs.push({
                    id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
                    user_id: req.user?.id,
                    action,
                    resource,
                    resource_id: resourceId,
                    ip_address: ip.split(',')[0].trim(),
                    user_agent: userAgent,
                    details: {
                        method: req.method,
                        path: req.originalUrl,
                        statusCode: res.statusCode,
                    },
                    created_at: new Date().toISOString(),
                });
            }
            catch (err) {
                console.error('Erreur audit log:', err);
            }
            return originalSend.call(this, body);
        };
        next();
    };
}
