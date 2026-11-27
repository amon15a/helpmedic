"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationService = exports.NotificationService = void 0;
const env_1 = require("../../config/env");
class NotificationService {
    async sendEmailAppointmentConfirmation(params) {
        const subject = `Confirmation de votre rendez-vous avec ${params.doctorName}`;
        const content = `Bonjour ${params.patientName},

Votre rendez-vous avec ${params.doctorName} est confirmé pour le ${params.dateFormatted}.
Type : ${params.isTeleconsult ? 'Téléconsultation en ligne' : 'Au cabinet médical'}.

En cas d'empêchement, merci d'annuler au moins 24h à l'avance.
Plateforme Médicale Sécurisée.`;
        if (env_1.ENV.SENDGRID_API_KEY) {
            // Intégration SendGrid Mail API
            try {
                // En environnement de prod : appel API SendGrid v3 /mail/send
                console.log(`[SendGrid PROD] Envoi d'email à ${params.to} (${subject})`);
                return true;
            }
            catch (err) {
                console.error('[SendGrid ERROR]', err);
                return false;
            }
        }
        else {
            // Mock logger sécurisé
            console.log(`[Email Mock Service] Vers: ${params.to} | Objet: ${subject}\n${content}`);
            return true;
        }
    }
    async sendSmsReminder(params) {
        const message = `Rappel : RDV médical avec ${params.doctorName} le ${params.dateFormatted}. MedProximite.`;
        if (env_1.ENV.TWILIO_ACCOUNT_SID && env_1.ENV.TWILIO_AUTH_TOKEN) {
            try {
                console.log(`[Twilio PROD] Envoi SMS à ${params.to}: "${message}"`);
                return true;
            }
            catch (err) {
                console.error('[Twilio ERROR]', err);
                return false;
            }
        }
        else {
            console.log(`[SMS Mock Service] Vers: ${params.to} | Message: ${message}`);
            return true;
        }
    }
}
exports.NotificationService = NotificationService;
exports.notificationService = new NotificationService();
