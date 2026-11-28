import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authService } from './auth.service';
import { authenticateJWT } from '../../middleware/auth';
import { auditLogMiddleware } from '../../middleware/auditLogger';
import { db } from '../../db/database';
import { requireRole } from '../../middleware/rbac';
import { require2FA } from '../../middleware/twoFactor';

const router = Router();

const registerSchema = z.object({
  email: z.string().email('Format email invalide'),
  password: z
    .string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
    .regex(/[A-Z]/, 'Au moins une lettre majuscule requise')
    .regex(/[0-9]/, 'Au moins un chiffre requis')
    .regex(/[^A-Za-z0-9]/, 'Au moins un caractère spécial requis'),
  first_name: z.string().min(2, 'Le prénom doit comporter au moins 2 caractères'),
  last_name: z.string().min(2, 'Le nom doit comporter au moins 2 caractères'),
  // Admin accounts can only be provisioned by an existing administrator.
  role: z.enum(['patient', 'doctor', 'pharmacist']).default('patient'),
  phone: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const verify2FASchema = z.object({
  token: z.string().length(6, 'Le code TOTP doit comporter 6 chiffres'),
});

// Inscription
router.post(
  '/register',
  auditLogMiddleware('REGISTER', 'users'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = registerSchema.parse(req.body);
      const result = await authService.register(validated);
      return res.status(201).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Connexion
router.post(
  '/login',
  auditLogMiddleware('LOGIN_ATTEMPT', 'users'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      const result = await authService.login(email, password);
      return res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Configuration 2FA (génération QR code)
router.post(
  '/2fa/setup',
  authenticateJWT,
  auditLogMiddleware('2FA_SETUP_INITIATED', 'users'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) return res.status(401).send();
      const setup = await authService.generate2FASetup(req.user.id);
      return res.json({
        success: true,
        data: setup,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Validation du code 2FA
router.post(
  '/2fa/verify',
  authenticateJWT,
  auditLogMiddleware('2FA_VERIFIED', 'users'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) return res.status(401).send();
      const { token } = verify2FASchema.parse(req.body);
      const result = await authService.verifyAndEnable2FA(req.user.id, token);
      return res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Profil de l'utilisateur connecté
router.get('/me', authenticateJWT, async (req: Request, res: Response) => {
  if (!req.user) return res.status(401).send();
  const user = db.users.get(req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, error: 'Utilisateur introuvable' });
  }

  const { password_hash: _, two_factor_secret: __, ...profile } = user;
  return res.json({
    success: true,
    data: profile,
  });
});

// Administration: show registered professional accounts without exposing credentials.
router.get('/admin/users', authenticateJWT, requireRole('admin'), require2FA, (_req: Request, res: Response) => {
  const users = Array.from(db.users.values())
    .filter((user) => user.role === 'doctor' || user.role === 'pharmacist')
    .map(({ password_hash: _, two_factor_secret: __, ...user }) => user);
  return res.json({
    success: true,
    data: {
      users,
      counts: {
        doctors: users.filter((user) => user.role === 'doctor').length,
        pharmacists: users.filter((user) => user.role === 'pharmacist').length,
      },
    },
  });
});

export const authRouter = router;
