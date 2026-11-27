"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const auth_service_1 = require("./auth.service");
const auth_1 = require("../../middleware/auth");
const auditLogger_1 = require("../../middleware/auditLogger");
const database_1 = require("../../db/database");
const router = (0, express_1.Router)();
const registerSchema = zod_1.z.object({
    email: zod_1.z.string().email('Format email invalide'),
    password: zod_1.z
        .string()
        .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
        .regex(/[A-Z]/, 'Au moins une lettre majuscule requise')
        .regex(/[0-9]/, 'Au moins un chiffre requis')
        .regex(/[^A-Za-z0-9]/, 'Au moins un caractère spécial requis'),
    first_name: zod_1.z.string().min(2, 'Le prénom doit comporter au moins 2 caractères'),
    last_name: zod_1.z.string().min(2, 'Le nom doit comporter au moins 2 caractères'),
    role: zod_1.z.enum(['patient', 'doctor', 'pharmacist', 'admin']),
    phone: zod_1.z.string().optional(),
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(1),
});
const verify2FASchema = zod_1.z.object({
    token: zod_1.z.string().length(6, 'Le code TOTP doit comporter 6 chiffres'),
});
// Inscription
router.post('/register', (0, auditLogger_1.auditLogMiddleware)('REGISTER', 'users'), async (req, res, next) => {
    try {
        const validated = registerSchema.parse(req.body);
        const result = await auth_service_1.authService.register(validated);
        return res.status(201).json({
            success: true,
            data: result,
        });
    }
    catch (err) {
        next(err);
    }
});
// Connexion
router.post('/login', (0, auditLogger_1.auditLogMiddleware)('LOGIN_ATTEMPT', 'users'), async (req, res, next) => {
    try {
        const { email, password } = loginSchema.parse(req.body);
        const result = await auth_service_1.authService.login(email, password);
        return res.json({
            success: true,
            data: result,
        });
    }
    catch (err) {
        next(err);
    }
});
// Configuration 2FA (génération QR code)
router.post('/2fa/setup', auth_1.authenticateJWT, (0, auditLogger_1.auditLogMiddleware)('2FA_SETUP_INITIATED', 'users'), async (req, res, next) => {
    try {
        if (!req.user)
            return res.status(401).send();
        const setup = await auth_service_1.authService.generate2FASetup(req.user.id);
        return res.json({
            success: true,
            data: setup,
        });
    }
    catch (err) {
        next(err);
    }
});
// Validation du code 2FA
router.post('/2fa/verify', auth_1.authenticateJWT, (0, auditLogger_1.auditLogMiddleware)('2FA_VERIFIED', 'users'), async (req, res, next) => {
    try {
        if (!req.user)
            return res.status(401).send();
        const { token } = verify2FASchema.parse(req.body);
        const result = await auth_service_1.authService.verifyAndEnable2FA(req.user.id, token);
        return res.json({
            success: true,
            data: result,
        });
    }
    catch (err) {
        next(err);
    }
});
// Profil de l'utilisateur connecté
router.get('/me', auth_1.authenticateJWT, async (req, res) => {
    if (!req.user)
        return res.status(401).send();
    const user = database_1.db.users.get(req.user.id);
    if (!user) {
        return res.status(404).json({ success: false, error: 'Utilisateur introuvable' });
    }
    const { password_hash: _, two_factor_secret: __, ...profile } = user;
    return res.json({
        success: true,
        data: profile,
    });
});
exports.authRouter = router;
