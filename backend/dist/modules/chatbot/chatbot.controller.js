"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatbotRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const chatbot_service_1 = require("./chatbot.service");
const auth_1 = require("../../middleware/auth");
const auditLogger_1 = require("../../middleware/auditLogger");
const router = (0, express_1.Router)();
const startSessionSchema = zod_1.z.object({
    consent_given: zod_1.z.boolean(),
    language: zod_1.z.enum(['fr', 'en', 'ar']).default('fr'),
});
const messageSchema = zod_1.z.object({
    session_token: zod_1.z.string().min(1),
    message: zod_1.z.string().min(1, 'Le message ne peut être vide'),
});
// Démarrer une session de dialogue avec avertissement légal obligatoire
router.post('/start', auth_1.optionalAuth, (0, auditLogger_1.auditLogMiddleware)('START_CHATBOT_SESSION', 'chatbot_sessions'), async (req, res, next) => {
    try {
        const { consent_given, language } = startSessionSchema.parse(req.body);
        const result = await chatbot_service_1.chatbotService.initSession({
            userId: req.user?.id,
            consentGiven: consent_given,
            language,
        });
        return res.status(201).json({
            success: true,
            data: result,
        });
    }
    catch (err) {
        next(err);
    }
});
// Envoyer un message (évaluation d'urgence + orientation)
router.post('/message', auth_1.optionalAuth, (0, auditLogger_1.auditLogMiddleware)('CHATBOT_MESSAGE', 'chatbot_messages'), async (req, res, next) => {
    try {
        const { session_token, message } = messageSchema.parse(req.body);
        const response = await chatbot_service_1.chatbotService.processMessage({
            sessionToken: session_token,
            userMessage: message,
        });
        return res.json({
            success: true,
            data: response,
        });
    }
    catch (err) {
        next(err);
    }
});
// Effacer l'historique de la session (Droit à l'oubli / RGPD)
router.delete('/session/:token', auth_1.optionalAuth, async (req, res, next) => {
    try {
        await chatbot_service_1.chatbotService.clearSession(req.params.token);
        return res.json({
            success: true,
            message: 'Historique de conversation supprimé avec succès.',
        });
    }
    catch (err) {
        next(err);
    }
});
exports.chatbotRouter = router;
