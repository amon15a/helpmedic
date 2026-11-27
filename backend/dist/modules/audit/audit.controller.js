"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const database_1 = require("../../db/database");
const auth_1 = require("../../middleware/auth");
const rbac_1 = require("../../middleware/rbac");
const auditLogger_1 = require("../../middleware/auditLogger");
const router = (0, express_1.Router)();
const consentSchema = zod_1.z.object({
    consent_type: zod_1.z.string().min(2),
    granted: zod_1.z.boolean(),
});
// Enregistrement explicite du consentement
router.post('/me/consents', auth_1.authenticateJWT, (0, auditLogger_1.auditLogMiddleware)('REGISTER_CONSENT', 'consent_records'), async (req, res, next) => {
    try {
        if (!req.user)
            return res.status(401).send();
        const { consent_type, granted } = consentSchema.parse(req.body);
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const record = {
            id: `consent-${Date.now()}`,
            user_id: req.user.id,
            consent_type,
            granted,
            ip_address: ip.split(',')[0].trim(),
            user_agent: req.headers['user-agent'],
            created_at: new Date().toISOString(),
        };
        database_1.db.consents.push(record);
        return res.status(201).json({ success: true, data: record });
    }
    catch (err) {
        next(err);
    }
});
// Droit à la portabilité (Export de données RGPD - Art 20)
router.get('/me/export', auth_1.authenticateJWT, (0, auditLogger_1.auditLogMiddleware)('EXPORT_PERSONAL_DATA', 'users'), async (req, res) => {
    if (!req.user)
        return res.status(401).send();
    const user = database_1.db.users.get(req.user.id);
    if (!user)
        return res.status(404).json({ success: false, error: 'Utilisateur introuvable' });
    const appointments = Array.from(database_1.db.appointments.values()).filter((a) => a.patient_id === user.id || a.patient_email === user.email);
    const reviews = Array.from(database_1.db.reviews.values()).filter((r) => r.patient_id === user.id);
    const consents = database_1.db.consents.filter((c) => c.user_id === user.id);
    const { password_hash: _, two_factor_secret: __, ...safeUser } = user;
    return res.json({
        success: true,
        export_date: new Date().toISOString(),
        profile: safeUser,
        appointments,
        reviews,
        consents,
    });
});
// Droit à l'oubli / Suppression de compte (RGPD - Art 17)
router.delete('/me/delete', auth_1.authenticateJWT, (0, auditLogger_1.auditLogMiddleware)('DELETE_ACCOUNT_GDPR', 'users'), async (req, res) => {
    if (!req.user)
        return res.status(401).send();
    const user = database_1.db.users.get(req.user.id);
    if (!user)
        return res.status(404).json({ success: false, error: 'Utilisateur introuvable' });
    // Anonymisation des rendez-vous et avis
    Array.from(database_1.db.appointments.values())
        .filter((a) => a.patient_id === user.id)
        .forEach((a) => {
        a.patient_name = 'Utilisateur Anonymisé';
        a.patient_email = 'anonymized@gdpr.local';
        a.patient_phone = '0000000000';
    });
    Array.from(database_1.db.reviews.values())
        .filter((r) => r.patient_id === user.id)
        .forEach((r) => {
        r.patient_name = 'Patient Anonyme';
    });
    // Suppression de l'utilisateur
    database_1.db.users.delete(user.id);
    return res.json({
        success: true,
        message: 'Votre compte et vos données identifiantes ont été supprimés et anonymisés conformément au RGPD.',
    });
});
// Consultation des logs d'audit (Admin uniquement)
router.get('/admin/audit-logs', auth_1.authenticateJWT, (0, rbac_1.requireRole)('admin'), async (req, res) => {
    const limit = parseInt(req.query.limit, 10) || 50;
    const logs = [...database_1.db.auditLogs].reverse().slice(0, limit);
    return res.json({
        success: true,
        count: logs.length,
        data: logs,
    });
});
exports.auditRouter = router;
