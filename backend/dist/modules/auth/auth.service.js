"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = exports.AuthService = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const otplib_1 = require("otplib");
const qrcode_1 = __importDefault(require("qrcode"));
const database_1 = require("../../db/database");
const env_1 = require("../../config/env");
class AuthService {
    async register(data) {
        // Vérification unicité email
        const existing = Array.from(database_1.db.users.values()).find((u) => u.email.toLowerCase() === data.email.toLowerCase());
        if (existing) {
            throw new Error('Un compte existe déjà avec cette adresse email.');
        }
        const salt = await bcryptjs_1.default.genSalt(10);
        const password_hash = await bcryptjs_1.default.hash(data.password, salt);
        const userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
        const newUser = {
            id: userId,
            email: data.email.toLowerCase().trim(),
            password_hash,
            role: data.role,
            first_name: data.first_name,
            last_name: data.last_name,
            phone: data.phone,
            two_factor_enabled: false,
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        };
        database_1.db.users.set(userId, newUser);
        const token = this.generateToken(newUser, false);
        const { password_hash: _, two_factor_secret: __, ...userProfile } = newUser;
        return { user: userProfile, token };
    }
    async login(email, password) {
        const user = Array.from(database_1.db.users.values()).find((u) => u.email.toLowerCase() === email.toLowerCase().trim());
        if (!user || !user.is_active) {
            throw new Error('Identifiants de connexion invalides.');
        }
        const isValid = await bcryptjs_1.default.compare(password, user.password_hash);
        if (!isValid) {
            throw new Error('Identifiants de connexion invalides.');
        }
        const requires2FA = user.two_factor_enabled;
        const token = this.generateToken(user, !requires2FA);
        const { password_hash: _, two_factor_secret: __, ...userProfile } = user;
        return { user: userProfile, token, requires2FA };
    }
    async generate2FASetup(userId) {
        const user = database_1.db.users.get(userId);
        if (!user)
            throw new Error('Utilisateur non trouvé');
        const secret = otplib_1.authenticator.generateSecret();
        const otpAuthUrl = otplib_1.authenticator.keyuri(user.email, 'Plateforme Medicale Proximite', secret);
        const qrCodeDataUrl = await qrcode_1.default.toDataURL(otpAuthUrl);
        // Sauvegarde temporaire du secret
        user.two_factor_secret = secret;
        database_1.db.users.set(user.id, user);
        return { secret, qrCodeDataUrl };
    }
    async verifyAndEnable2FA(userId, token) {
        const user = database_1.db.users.get(userId);
        if (!user || !user.two_factor_secret) {
            throw new Error('Configuration 2FA non initiée pour ce compte.');
        }
        const isValid = otplib_1.authenticator.verify({
            token: token.trim(),
            secret: user.two_factor_secret,
        });
        if (!isValid) {
            throw new Error('Code 2FA invalide ou expiré.');
        }
        user.two_factor_enabled = true;
        database_1.db.users.set(user.id, user);
        // Émettre un token avec 2FA validé
        const validatedToken = this.generateToken(user, true);
        return {
            token: validatedToken,
            message: 'Authentification à deux facteurs validée et activée avec succès.',
        };
    }
    generateToken(user, two_factor_verified) {
        return jsonwebtoken_1.default.sign({
            id: user.id,
            email: user.email,
            role: user.role,
            two_factor_enabled: user.two_factor_enabled,
            two_factor_verified,
        }, env_1.ENV.JWT_SECRET, { expiresIn: '24h' });
    }
}
exports.AuthService = AuthService;
exports.authService = new AuthService();
