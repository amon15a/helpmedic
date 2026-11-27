import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { db } from '../../db/database';
import { authenticateJWT } from '../../middleware/auth';
import { requireRole } from '../../middleware/rbac';
import { auditLogMiddleware } from '../../middleware/auditLogger';

const router = Router();

const consentSchema = z.object({
  consent_type: z.string().min(2),
  granted: z.boolean(),
});

// Enregistrement explicite du consentement
router.post(
  '/me/consents',
  authenticateJWT,
  auditLogMiddleware('REGISTER_CONSENT', 'consent_records'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) return res.status(401).send();
      const { consent_type, granted } = consentSchema.parse(req.body);

      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const record = {
        id: `consent-${Date.now()}`,
        user_id: req.user.id,
        consent_type,
        granted,
        ip_address: ip.split(',')[0].trim(),
        user_agent: req.headers['user-agent'],
        created_at: new Date().toISOString(),
      };

      db.consents.push(record);
      return res.status(201).json({ success: true, data: record });
    } catch (err) {
      next(err);
    }
  }
);

// Droit à la portabilité (Export de données RGPD - Art 20)
router.get(
  '/me/export',
  authenticateJWT,
  auditLogMiddleware('EXPORT_PERSONAL_DATA', 'users'),
  async (req: Request, res: Response) => {
    if (!req.user) return res.status(401).send();
    const user = db.users.get(req.user.id);
    if (!user) return res.status(404).json({ success: false, error: 'Utilisateur introuvable' });

    const appointments = Array.from(db.appointments.values()).filter(
      (a) => a.patient_id === user.id || a.patient_email === user.email
    );
    const reviews = Array.from(db.reviews.values()).filter((r) => r.patient_id === user.id);
    const consents = db.consents.filter((c) => c.user_id === user.id);

    const { password_hash: _, two_factor_secret: __, ...safeUser } = user;

    return res.json({
      success: true,
      export_date: new Date().toISOString(),
      profile: safeUser,
      appointments,
      reviews,
      consents,
    });
  }
);

// Droit à l'oubli / Suppression de compte (RGPD - Art 17)
router.delete(
  '/me/delete',
  authenticateJWT,
  auditLogMiddleware('DELETE_ACCOUNT_GDPR', 'users'),
  async (req: Request, res: Response) => {
    if (!req.user) return res.status(401).send();
    const user = db.users.get(req.user.id);
    if (!user) return res.status(404).json({ success: false, error: 'Utilisateur introuvable' });

    // Anonymisation des rendez-vous et avis
    Array.from(db.appointments.values())
      .filter((a) => a.patient_id === user.id)
      .forEach((a) => {
        a.patient_name = 'Utilisateur Anonymisé';
        a.patient_email = 'anonymized@gdpr.local';
        a.patient_phone = '0000000000';
      });

    Array.from(db.reviews.values())
      .filter((r) => r.patient_id === user.id)
      .forEach((r) => {
        r.patient_name = 'Patient Anonyme';
      });

    // Suppression de l'utilisateur
    db.users.delete(user.id);

    return res.json({
      success: true,
      message: 'Votre compte et vos données identifiantes ont été supprimés et anonymisés conformément au RGPD.',
    });
  }
);

// Consultation des logs d'audit (Admin uniquement)
router.get(
  '/admin/audit-logs',
  authenticateJWT,
  requireRole('admin'),
  async (req: Request, res: Response) => {
    const limit = parseInt(req.query.limit as string, 10) || 50;
    const logs = [...db.auditLogs].reverse().slice(0, limit);
    return res.json({
      success: true,
      count: logs.length,
      data: logs,
    });
  }
);

export const auditRouter = router;
