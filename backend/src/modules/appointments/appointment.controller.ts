import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { appointmentService } from './appointment.service';
import { authenticateJWT, optionalAuth } from '../../middleware/auth';
import { auditLogMiddleware } from '../../middleware/auditLogger';

const router = Router();

const lockSchema = z.object({
  slot_id: z.string().min(1),
});

const bookSchema = z.object({
  slot_id: z.string().min(1, 'Identifiant du créneau manquant'),
  patient_name: z.string().min(2, 'Le nom doit comporter au moins 2 caractères'),
  patient_email: z.string().email('Format email invalide'),
  patient_phone: z.string().min(6, 'Numéro de téléphone invalide (au moins 6 chiffres)'),
  reason: z.string().min(3, 'Le motif de consultation est requis (au moins 3 caractères)'),
  // Accepte boolean ET string "true"/"false" envoyés par certains clients
  is_teleconsult: z
    .union([z.boolean(), z.string().transform((v) => v === 'true')])
    .optional(),
});

const cancelSchema = z.object({
  reason: z.string().optional(),
});

const decisionSchema = z.object({
  token: z.string().min(20),
  decision: z.enum(['approved', 'declined']),
});

// Verrouillage préliminaire d'un créneau pendant la saisie
router.post(
  '/lock-slot',
  optionalAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { slot_id } = lockSchema.parse(req.body);
      const slot = await appointmentService.lockSlot(slot_id);
      return res.json({
        success: true,
        message: 'Créneau réservé temporairement pendant 5 minutes.',
        data: slot,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Réservation ferme du rendez-vous
router.post(
  '/book',
  optionalAuth,
  auditLogMiddleware('BOOK_APPOINTMENT', 'appointments'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = bookSchema.parse(req.body);
      const result = await appointmentService.bookAppointment({
        ...validated,
        is_teleconsult: validated.is_teleconsult as boolean | undefined,
        patient_id: req.user?.id,
      });

      return res.status(201).json({
        success: true,
        message: 'Votre demande a été transmise au médecin. Le rendez-vous sera confirmé après son approbation.',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Décision du médecin via le lien signé reçu par email SendGrid.
router.post('/decision', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token, decision } = decisionSchema.parse(req.body);
    const appointment = await appointmentService.decideAppointment(token, decision);
    return res.json({
      success: true,
      message: decision === 'approved' ? 'Rendez-vous approuvé.' : 'Demande refusée.',
      data: appointment,
    });
  } catch (err) { next(err); }
});

// Annulation d'un rendez-vous
router.post(
  '/:id/cancel',
  optionalAuth,
  auditLogMiddleware('CANCEL_APPOINTMENT', 'appointments'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { reason } = cancelSchema.parse(req.body);
      const apt = await appointmentService.cancelAppointment(
        req.params.id,
        reason,
        req.user?.id
      );

      return res.json({
        success: true,
        message: 'Le rendez-vous a été annulé et le créneau libéré.',
        data: apt,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Liste des rendez-vous du patient connecté ou par email
router.get(
  '/my',
  authenticateJWT,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) return res.status(401).send();
      const appointments = await appointmentService.getPatientAppointments(req.user.id);
      return res.json({
        success: true,
        count: appointments.length,
        data: appointments,
      });
    } catch (err) {
      next(err);
    }
  }
);

export const appointmentRouter = router;
