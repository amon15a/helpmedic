import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { pharmacyService } from './pharmacy.service';
import { authenticateJWT, optionalAuth } from '../../middleware/auth';
import { requireRole } from '../../middleware/rbac';
import { require2FA } from '../../middleware/twoFactor';
import { auditLogMiddleware } from '../../middleware/auditLogger';

const router = Router();

const searchSchema = z.object({
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  radius_km: z.coerce.number().positive().max(100).optional(),
  city: z.string().optional(),
  on_duty_only: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  open_now_only: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  service: z.string().optional(),
});

const dutyRegistrationSchema = z.object({
  pharmacy_id: z.string().min(1),
  region: z.string().min(2),
  duty_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format YYYY-MM-DD attendu'),
  start_time: z.string(),
  end_time: z.string(),
  is_night_duty: z.boolean().default(true),
  is_sunday_duty: z.boolean().default(false),
  notes: z.string().optional(),
});

// Recherche géospatiale et filtres
router.get(
  '/search',
  optionalAuth,
  auditLogMiddleware('SEARCH_PHARMACIES', 'pharmacies'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = searchSchema.parse(req.query);
      const results = await pharmacyService.search(filters);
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

// Liste des pharmacies de garde par région / date
router.get(
  '/on-duty',
  optionalAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { region, date } = req.query as { region?: string; date?: string };
      const results = await pharmacyService.getOnDutyList(region, date);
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

// Fiche détaillée d'une pharmacie
router.get(
  '/:id',
  optionalAuth,
  auditLogMiddleware('VIEW_PHARMACY', 'pharmacies'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const pharmacy = await pharmacyService.getById(req.params.id);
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
    } catch (err) {
      next(err);
    }
  }
);

// Enregistrement de créneau de garde (Pharmacien / Admin uniquement + 2FA requis)
router.post(
  '/on-duty',
  authenticateJWT,
  requireRole('pharmacist', 'admin'),
  require2FA,
  auditLogMiddleware('REGISTER_DUTY', 'pharmacy_on_duty'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = dutyRegistrationSchema.parse(req.body);
      const duty = await pharmacyService.registerDuty(validated);
      return res.status(201).json({
        success: true,
        message: 'Pharmacie de garde enregistrée avec succès.',
        data: duty,
      });
    } catch (err) {
      next(err);
    }
  }
);

export const pharmacyRouter = router;
