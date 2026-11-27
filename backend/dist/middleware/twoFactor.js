"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.require2FA = require2FA;
/**
 * 2FA Guard : Exige que l'utilisateur ait validé son second facteur (TOTP)
 * pour les opérations critiques et les professionnels de santé.
 */
function require2FA(req, res, next) {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            error: 'Authentification requise.',
        });
    }
    // Pour les professionnels (doctor, pharmacist) et admin, le 2FA est obligatoire
    const isProfessionalOrAdmin = ['doctor', 'pharmacist', 'admin'].includes(req.user.role);
    if (isProfessionalOrAdmin) {
        if (!req.user.two_factor_enabled) {
            return res.status(403).json({
                success: false,
                error: 'Conformité HDS : L’activation du 2FA (Double Authentification) est obligatoire pour les professionnels.',
                requires2FASetup: true,
            });
        }
        if (!req.user.two_factor_verified) {
            return res.status(403).json({
                success: false,
                error: 'Veuillez saisir votre code TOTP 2FA pour valider cette session sécurisée.',
                requires2FAVerification: true,
            });
        }
    }
    next();
}
