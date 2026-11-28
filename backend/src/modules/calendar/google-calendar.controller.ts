import { Router, Request, Response, NextFunction } from 'express';
import { randomBytes } from 'crypto';
import { authenticateJWT } from '../../middleware/auth';
import { requireRole } from '../../middleware/rbac';
import { require2FA } from '../../middleware/twoFactor';
import { db } from '../../db/database';
import { ENV } from '../../config/env';
import { googleCalendarService } from './google-calendar.service';

const router = Router();
const doctorGuard = [authenticateJWT, requireRole('doctor'), require2FA];

router.get('/google/status', ...doctorGuard, (req: Request, res: Response) => {
  return res.json({ success: true, data: { connected: db.googleCalendarRefreshTokens.has(req.user!.id) } });
});

router.post('/google/connect', ...doctorGuard, (req: Request, res: Response, next: NextFunction) => {
  try {
    const state = randomBytes(32).toString('hex');
    db.googleCalendarOAuthStates.set(state, { user_id: req.user!.id, expires_at: Date.now() + 10 * 60 * 1000 });
    return res.json({ success: true, data: { authorizationUrl: googleCalendarService.createAuthorizationUrl(state) } });
  } catch (error) { next(error); }
});

router.get('/google/callback', async (req: Request, res: Response) => {
  const frontend = ENV.FRONTEND_URL.replace(/\/$/, '');
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  const userId = googleCalendarService.consumeOAuthState(state);
  if (!code || !userId) return res.redirect(`${frontend}/espace-professionnel?calendar=error`);
  try {
    await googleCalendarService.exchangeCode(code, userId);
    return res.redirect(`${frontend}/espace-professionnel?calendar=connected`);
  } catch (error) {
    console.error('[Google Calendar OAuth] Callback failed:', error instanceof Error ? error.message : 'UnknownError');
    return res.redirect(`${frontend}/espace-professionnel?calendar=error`);
  }
});

export const googleCalendarRouter = router;
