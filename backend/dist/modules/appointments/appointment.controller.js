"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.appointmentRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const appointment_service_1 = require("./appointment.service");
const auth_1 = require("../../middleware/auth");
const auditLogger_1 = require("../../middleware/auditLogger");
const router = (0, express_1.Router)();
const lockSchema = zod_1.z.object({
    slot_id: zod_1.z.string().min(1),
});
const bookSchema = zod_1.z.object({
    slot_id: zod_1.z.string().min(1),
    patient_name: zod_1.z.string().min(2, 'Le nom doit comporter au moins 2 caractères'),
    patient_email: zod_1.z.string().email('Format email invalide'),
    patient_phone: zod_1.z.string().min(10, 'Numéro de téléphone invalide'),
    reason: zod_1.z.string().min(3, 'Le motif de consultation est requis'),
    is_teleconsult: zod_1.z.boolean().optional(),
});
const cancelSchema = zod_1.z.object({
    reason: zod_1.z.string().optional(),
});
// Verrouillage préliminaire d'un créneau pendant la saisie
router.post('/lock-slot', auth_1.optionalAuth, async (req, res, next) => {
    try {
        const { slot_id } = lockSchema.parse(req.body);
        const slot = await appointment_service_1.appointmentService.lockSlot(slot_id);
        return res.json({
            success: true,
            message: 'Créneau réservé temporairement pendant 5 minutes.',
            data: slot,
        });
    }
    catch (err) {
        next(err);
    }
});
// Réservation ferme du rendez-vous
router.post('/book', auth_1.optionalAuth, (0, auditLogger_1.auditLogMiddleware)('BOOK_APPOINTMENT', 'appointments'), async (req, res, next) => {
    try {
        const validated = bookSchema.parse(req.body);
        const result = await appointment_service_1.appointmentService.bookAppointment({
            ...validated,
            patient_id: req.user?.id,
        });
        return res.status(201).json({
            success: true,
            message: 'Votre rendez-vous a été confirmé avec succès. Un email récapitulatif vous a été envoyé.',
            data: result,
        });
    }
    catch (err) {
        next(err);
    }
});
// Annulation d'un rendez-vous
router.post('/:id/cancel', auth_1.optionalAuth, (0, auditLogger_1.auditLogMiddleware)('CANCEL_APPOINTMENT', 'appointments'), async (req, res, next) => {
    try {
        const { reason } = cancelSchema.parse(req.body);
        const apt = await appointment_service_1.appointmentService.cancelAppointment(req.params.id, reason, req.user?.id);
        return res.json({
            success: true,
            message: 'Le rendez-vous a été annulé et le créneau libéré.',
            data: apt,
        });
    }
    catch (err) {
        next(err);
    }
});
// Liste des rendez-vous du patient connecté ou par email
router.get('/my', auth_1.authenticateJWT, async (req, res, next) => {
    try {
        if (!req.user)
            return res.status(401).send();
        const appointments = await appointment_service_1.appointmentService.getPatientAppointments(req.user.id);
        return res.json({
            success: true,
            count: appointments.length,
            data: appointments,
        });
    }
    catch (err) {
        next(err);
    }
});
exports.appointmentRouter = router;
