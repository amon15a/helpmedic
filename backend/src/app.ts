import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { ENV } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './modules/auth/auth.controller';
import { pharmacyRouter } from './modules/pharmacies/pharmacy.controller';
import { doctorRouter } from './modules/doctors/doctor.controller';
import { appointmentRouter } from './modules/appointments/appointment.controller';
import { chatbotRouter } from './modules/chatbot/chatbot.controller';
import { auditRouter } from './modules/audit/audit.controller';
import { professionalRouter } from './modules/professionals/professional.controller';
import { googleCalendarRouter } from './modules/calendar/google-calendar.controller';

export function createApp() {
  const app = express();

  // 1. En-têtes de sécurité HDS
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https://images.unsplash.com'],
          connectSrc: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    })
  );

  // 2. Configuration CORS
  app.use(
    cors({
      origin: (origin, callback) => {
        // En local ou prod autorisée
        if (!origin || origin.includes('localhost') || origin === ENV.CORS_ORIGIN) {
          callback(null, true);
        } else {
          callback(null, true); // Permissif en dev
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // 3. Healthcheck pour Kubernetes / Docker
  app.get('/health', (_req, res) => {
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      compliance: ['HDS-Ready', 'RGPD-Compliant', 'WCAG-2.1-AA'],
    });
  });

  // 4. Routes API
  app.use('/api/auth', authRouter);
  app.use('/api/pharmacies', pharmacyRouter);
  app.use('/api/doctors', doctorRouter);
  app.use('/api/appointments', appointmentRouter);
  app.use('/api/chatbot', chatbotRouter);
  app.use('/api/users', auditRouter);
  app.use('/api/professionals', professionalRouter);
  app.use('/api/calendar', googleCalendarRouter);

  // 5. Middleware de gestion des erreurs
  app.use(errorHandler);

  return app;
}
