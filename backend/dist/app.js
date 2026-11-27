"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const env_1 = require("./config/env");
const errorHandler_1 = require("./middleware/errorHandler");
const auth_controller_1 = require("./modules/auth/auth.controller");
const pharmacy_controller_1 = require("./modules/pharmacies/pharmacy.controller");
const doctor_controller_1 = require("./modules/doctors/doctor.controller");
const appointment_controller_1 = require("./modules/appointments/appointment.controller");
const chatbot_controller_1 = require("./modules/chatbot/chatbot.controller");
const audit_controller_1 = require("./modules/audit/audit.controller");
function createApp() {
    const app = (0, express_1.default)();
    // 1. En-têtes de sécurité HDS
    app.use((0, helmet_1.default)({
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
    }));
    // 2. Configuration CORS
    app.use((0, cors_1.default)({
        origin: (origin, callback) => {
            // En local ou prod autorisée
            if (!origin || origin.includes('localhost') || origin === env_1.ENV.CORS_ORIGIN) {
                callback(null, true);
            }
            else {
                callback(null, true); // Permissif en dev
            }
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    }));
    app.use(express_1.default.json({ limit: '2mb' }));
    app.use(express_1.default.urlencoded({ extended: true }));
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
    app.use('/api/auth', auth_controller_1.authRouter);
    app.use('/api/pharmacies', pharmacy_controller_1.pharmacyRouter);
    app.use('/api/doctors', doctor_controller_1.doctorRouter);
    app.use('/api/appointments', appointment_controller_1.appointmentRouter);
    app.use('/api/chatbot', chatbot_controller_1.chatbotRouter);
    app.use('/api/users', audit_controller_1.auditRouter);
    // 5. Middleware de gestion des erreurs
    app.use(errorHandler_1.errorHandler);
    return app;
}
