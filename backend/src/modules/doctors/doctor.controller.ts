import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { doctorService } from './doctor.service';
import { authenticateJWT, optionalAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/rbac';
import { auditLogMiddleware } from '../../middleware/auditLogger';

const router = Router();

const searchSchema = z.object({
  specialty: z.string().optional(),
  city: z.string().optional(),
  name: z.string().optional(),
  max_rate: z.coerce.number().positive().optional(),
  sector: z.coerce.number().refine((v) => v === 1 || v === 2).optional(),
  teleconsult_only: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  conventioned_only: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
});

const reviewSubmissionSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(5, 'Votre commentaire doit contenir au moins 5 caractères'),
  patient_name: z.string().min(2, 'Le prénom doit comporter au moins 2 caractères'),
});

const moderationSchema = z.object({
  status: z.enum(['approved', 'rejected']),
});

// Recherche annuaire multi-critères
router.get(
  '/search',
  optionalAuth,
  auditLogMiddleware('SEARCH_DOCTORS', 'doctors'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = searchSchema.parse(req.query);
      const results = await doctorService.search(filters as any);
      return res.json({
        success: true,
        count: results.length,
        data: results,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Fiche détaillée médecin
router.get(
  '/:id',
  optionalAuth,
  auditLogMiddleware('VIEW_DOCTOR', 'doctors'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const doctor = await doctorService.getById(req.params.id);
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
    } catch (err) {
      next(err);
    }
  }
);

// Dépôt d'un avis patient (soumis à modération)
router.post(
  '/:id/reviews',
  optionalAuth,
  auditLogMiddleware('SUBMIT_REVIEW', 'reviews'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = reviewSubmissionSchema.parse(req.body);
      const review = await doctorService.submitReview({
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
    } catch (err) {
      next(err);
    }
  }
);

// Modération des avis (Admin uniquement)
router.get(
  '/admin/reviews/pending',
  authenticateJWT,
  requireRole('admin'),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const pending = await doctorService.getPendingReviews();
      return res.json({
        success: true,
        count: pending.length,
        data: pending,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/admin/reviews/:id/moderate',
  authenticateJWT,
  requireRole('admin'),
  auditLogMiddleware('MODERATE_REVIEW', 'reviews'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { status } = moderationSchema.parse(req.body);
      const updated = await doctorService.moderateReview(req.params.id, status);
      return res.json({
        success: true,
        message: `Avis ${status === 'approved' ? 'approuvé et publié' : 'rejeté'}.`,
        data: updated,
      });
    } catch (err) {
      next(err);
    }
  }
);

export const doctorRouter = router;
