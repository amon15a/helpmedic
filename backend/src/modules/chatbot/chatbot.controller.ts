import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { chatbotService } from './chatbot.service';
import { optionalAuth } from '../../middleware/auth';
import { auditLogMiddleware } from '../../middleware/auditLogger';

const router = Router();

const startSessionSchema = z.object({
  consent_given: z.boolean(),
  language: z.enum(['fr', 'en', 'ar']).default('fr'),
});

const messageSchema = z.object({
  session_token: z.string().min(1),
  message: z.string().min(1, 'Le message ne peut être vide'),
});

// Démarrer une session de dialogue avec avertissement légal obligatoire
router.post(
  '/start',
  optionalAuth,
  auditLogMiddleware('START_CHATBOT_SESSION', 'chatbot_sessions'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { consent_given, language } = startSessionSchema.parse(req.body);

      const result = await chatbotService.initSession({
        userId: req.user?.id,
        consentGiven: consent_given,
        language,
      });

      return res.status(201).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Envoyer un message (évaluation d'urgence + orientation)
router.post(
  '/message',
  optionalAuth,
  auditLogMiddleware('CHATBOT_MESSAGE', 'chatbot_messages'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { session_token, message } = messageSchema.parse(req.body);

      const response = await chatbotService.processMessage({
        sessionToken: session_token,
        userMessage: message,
      });

      return res.json({
        success: true,
        data: response,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Effacer l'historique de la session (Droit à l'oubli / RGPD)
router.delete(
  '/session/:token',
  optionalAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await chatbotService.clearSession(req.params.token);
      return res.json({
        success: true,
        message: 'Historique de conversation supprimé avec succès.',
      });
    } catch (err) {
      next(err);
    }
  }
);

export const chatbotRouter = router;
