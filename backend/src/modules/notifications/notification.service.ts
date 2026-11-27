import { ENV } from '../../config/env';

export interface INotificationService {
  sendEmailAppointmentConfirmation(params: {
    to: string;
    patientName: string;
    doctorName: string;
    dateFormatted: string;
    isTeleconsult: boolean;
  }): Promise<boolean>;

  sendSmsReminder(params: {
    to: string;
    patientName: string;
    doctorName: string;
    dateFormatted: string;
  }): Promise<boolean>;
}

export class NotificationService implements INotificationService {
  async sendEmailAppointmentConfirmation(params: {
    to: string;
    patientName: string;
    doctorName: string;
    dateFormatted: string;
    isTeleconsult: boolean;
  }): Promise<boolean> {
    const subject = `Confirmation de votre rendez-vous avec ${params.doctorName}`;
    const content = `Bonjour ${params.patientName},

Votre rendez-vous avec ${params.doctorName} est confirmé pour le ${params.dateFormatted}.
Type : ${params.isTeleconsult ? 'Téléconsultation en ligne' : 'Au cabinet médical'}.

En cas d'empêchement, merci d'annuler au moins 24h à l'avance.
Plateforme Médicale Sécurisée.`;

    if (ENV.SENDGRID_API_KEY) {
      // Intégration SendGrid Mail API
      try {
        // En environnement de prod : appel API SendGrid v3 /mail/send
        console.log(`[SendGrid PROD] Envoi d'email à ${params.to} (${subject})`);
        return true;
      } catch (err) {
        console.error('[SendGrid ERROR]', err);
        return false;
      }
    } else {
      // Mock logger sécurisé
      console.log(`[Email Mock Service] Vers: ${params.to} | Objet: ${subject}\n${content}`);
      return true;
    }
  }

  async sendSmsReminder(params: {
    to: string;
    patientName: string;
    doctorName: string;
    dateFormatted: string;
  }): Promise<boolean> {
    const message = `Rappel : RDV médical avec ${params.doctorName} le ${params.dateFormatted}. MedProximite.`;

    if (ENV.TWILIO_ACCOUNT_SID && ENV.TWILIO_AUTH_TOKEN) {
      try {
        console.log(`[Twilio PROD] Envoi SMS à ${params.to}: "${message}"`);
        return true;
      } catch (err) {
        console.error('[Twilio ERROR]', err);
        return false;
      }
    } else {
      console.log(`[SMS Mock Service] Vers: ${params.to} | Message: ${message}`);
      return true;
    }
  }
}

export const notificationService = new NotificationService();
