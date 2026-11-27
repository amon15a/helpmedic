"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pharmacyRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const pharmacy_service_1 = require("./pharmacy.service");
const auth_1 = require("../../middleware/auth");
const rbac_1 = require("../../middleware/rbac");
const twoFactor_1 = require("../../middleware/twoFactor");
const auditLogger_1 = require("../../middleware/auditLogger");
const router = (0, express_1.Router)();
const searchSchema = zod_1.z.object({
    latitude: zod_1.z.coerce.number().min(-90).max(90).optional(),
    longitude: zod_1.z.coerce.number().min(-180).max(180).optional(),
    radius_km: zod_1.z.coerce.number().positive().max(100).optional(),
    city: zod_1.z.string().optional(),
    on_duty_only: zod_1.z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
    open_now_only: zod_1.z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
    service: zod_1.z.string().optional(),
});
const dutyRegistrationSchema = zod_1.z.object({
    pharmacy_id: zod_1.z.string().min(1),
    region: zod_1.z.string().min(2),
    duty_date: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format YYYY-MM-DD attendu'),
    start_time: zod_1.z.string(),
    end_time: zod_1.z.string(),
    is_night_duty: zod_1.z.boolean().default(true),
    is_sunday_duty: zod_1.z.boolean().default(false),
    notes: zod_1.z.string().optional(),
});
// Recherche géospatiale et filtres
router.get('/search', auth_1.optionalAuth, (0, auditLogger_1.auditLogMiddleware)('SEARCH_PHARMACIES', 'pharmacies'), async (req, res, next) => {
    try {
        const filters = searchSchema.parse(req.query);
        const results = await pharmacy_service_1.pharmacyService.search(filters);
        return res.json({
            success: true,
            count: results.length,
            data: results,
        });
    }
    catch (err) {
        next(err);
    }
});
// Liste des pharmacies de garde par région / date
router.get('/on-duty', auth_1.optionalAuth, async (req, res, next) => {
    try {
        const { region, date } = req.query;
        const results = await pharmacy_service_1.pharmacyService.getOnDutyList(region, date);
        return res.json({
            success: true,
            count: results.length,
            data: results,
        });
    }
    catch (err) {
        next(err);
    }
});
// Fiche détaillée d'une pharmacie
router.get('/:id', auth_1.optionalAuth, (0, auditLogger_1.auditLogMiddleware)('VIEW_PHARMACY', 'pharmacies'), async (req, res, next) => {
    try {
        const pharmacy = await pharmacy_service_1.pharmacyService.getById(req.params.id);
        if (!pharmacy) {
            return res.status(404).json({
                success: false,
                error: 'Pharmacie introuvable.',
            });
        }
        return res.json({
            success: true,
            data: pharmacy,
        });
    }
    catch (err) {
        next(err);
    }
});
// Enregistrement de créneau de garde (Pharmacien / Admin uniquement + 2FA requis)
router.post('/on-duty', auth_1.authenticateJWT, (0, rbac_1.requireRole)('pharmacist', 'admin'), twoFactor_1.require2FA, (0, auditLogger_1.auditLogMiddleware)('REGISTER_DUTY', 'pharmacy_on_duty'), async (req, res, next) => {
    try {
        const validated = dutyRegistrationSchema.parse(req.body);
        const duty = await pharmacy_service_1.pharmacyService.registerDuty(validated);
        return res.status(201).json({
            success: true,
            message: 'Pharmacie de garde enregistrée avec succès.',
            data: duty,
        });
    }
    catch (err) {
        next(err);
    }
});
exports.pharmacyRouter = router;
