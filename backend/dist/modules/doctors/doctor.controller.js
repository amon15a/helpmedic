"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.doctorRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const doctor_service_1 = require("./doctor.service");
const auth_1 = require("../../middleware/auth");
const rbac_1 = require("../../middleware/rbac");
const auditLogger_1 = require("../../middleware/auditLogger");
const router = (0, express_1.Router)();
const searchSchema = zod_1.z.object({
    specialty: zod_1.z.string().optional(),
    city: zod_1.z.string().optional(),
    name: zod_1.z.string().optional(),
    max_rate: zod_1.z.coerce.number().positive().optional(),
    sector: zod_1.z.coerce.number().refine((v) => v === 1 || v === 2).optional(),
    teleconsult_only: zod_1.z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
    conventioned_only: zod_1.z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
});
const reviewSubmissionSchema = zod_1.z.object({
    rating: zod_1.z.number().int().min(1).max(5),
    comment: zod_1.z.string().min(5, 'Votre commentaire doit contenir au moins 5 caractères'),
    patient_name: zod_1.z.string().min(2, 'Le prénom doit comporter au moins 2 caractères'),
});
const moderationSchema = zod_1.z.object({
    status: zod_1.z.enum(['approved', 'rejected']),
});
// Recherche annuaire multi-critères
router.get('/search', auth_1.optionalAuth, (0, auditLogger_1.auditLogMiddleware)('SEARCH_DOCTORS', 'doctors'), async (req, res, next) => {
    try {
        const filters = searchSchema.parse(req.query);
        const results = await doctor_service_1.doctorService.search(filters);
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
// Fiche détaillée médecin
router.get('/:id', auth_1.optionalAuth, (0, auditLogger_1.auditLogMiddleware)('VIEW_DOCTOR', 'doctors'), async (req, res, next) => {
    try {
        const doctor = await doctor_service_1.doctorService.getById(req.params.id);
        if (!doctor) {
            return res.status(404).json({
                success: false,
                error: 'Médecin introuvable.',
            });
        }
        return res.json({
            success: true,
            data: doctor,
        });
    }
    catch (err) {
        next(err);
    }
});
// Dépôt d'un avis patient (soumis à modération)
router.post('/:id/reviews', auth_1.optionalAuth, (0, auditLogger_1.auditLogMiddleware)('SUBMIT_REVIEW', 'reviews'), async (req, res, next) => {
    try {
        const validated = reviewSubmissionSchema.parse(req.body);
        const review = await doctor_service_1.doctorService.submitReview({
            doctor_id: req.params.id,
            patient_id: req.user?.id,
            patient_name: validated.patient_name,
            rating: validated.rating,
            comment: validated.comment,
        });
        return res.status(201).json({
            success: true,
            message: 'Votre avis a été soumis avec succès et sera publié après modération.',
            data: review,
        });
    }
    catch (err) {
        next(err);
    }
});
// Modération des avis (Admin uniquement)
router.get('/admin/reviews/pending', auth_1.authenticateJWT, (0, rbac_1.requireRole)('admin'), async (_req, res, next) => {
    try {
        const pending = await doctor_service_1.doctorService.getPendingReviews();
        return res.json({
            success: true,
            count: pending.length,
            data: pending,
        });
    }
    catch (err) {
        next(err);
    }
});
router.patch('/admin/reviews/:id/moderate', auth_1.authenticateJWT, (0, rbac_1.requireRole)('admin'), (0, auditLogger_1.auditLogMiddleware)('MODERATE_REVIEW', 'reviews'), async (req, res, next) => {
    try {
        const { status } = moderationSchema.parse(req.body);
        const updated = await doctor_service_1.doctorService.moderateReview(req.params.id, status);
        return res.json({
            success: true,
            message: `Avis ${status === 'approved' ? 'approuvé et publié' : 'rejeté'}.`,
            data: updated,
        });
    }
    catch (err) {
        next(err);
    }
});
exports.doctorRouter = router;
