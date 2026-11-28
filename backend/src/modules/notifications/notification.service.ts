import { ENV } from '../../config/env';

export interface INotificationService {
  sendEmailAppointmentConfirmation(params: { to: string; patientName: string; doctorName: string; dateFormatted: string; isTeleconsult: boolean }): Promise<boolean>;
  sendEmailAppointmentApprovalRequest(params: { to: string; doctorName: string; patientName: string; patientPhone: string; dateFormatted: string; isTeleconsult: boolean; approveUrl: string; declineUrl: string }): Promise<boolean>;
  sendEmailAppointmentDeclined(params: { to: string; patientName: string; doctorName: string; dateFormatted: string }): Promise<boolean>;
  sendSmsReminder(params: { to: string; patientName: string; doctorName: string; dateFormatted: string }): Promise<boolean>;
}

export class NotificationService implements INotificationService {
  private async sendEmail(to: string, subject: string, content: string): Promise<boolean> {
    if (!ENV.SENDGRID_API_KEY || !ENV.SENDGRID_FROM_EMAIL) {
      if (ENV.NODE_ENV === 'production') {
        console.error('[SendGrid] SENDGRID_API_KEY and SENDGRID_FROM_EMAIL are required in production.');
        return false;
      }
      console.log(`[Email Mock Service] To: ${to} | Subject: ${subject}\n${content}`);
      return true;
    }

    try {
      const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: { Authorization: `Bearer ${ENV.SENDGRID_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: to }] }],
          from: { email: ENV.SENDGRID_FROM_EMAIL },
          subject,
          content: [{ type: 'text/plain', value: content }],
        }),
      });
      if (!response.ok) {
        console.error(`[SendGrid] Email request returned HTTP ${response.status}.`);
        return false;
      }
      return true;
    } catch (error) {
      console.error('[SendGrid] Email request failed:', error instanceof Error ? error.name : 'UnknownError');
      return false;
    }
  }

  async sendEmailAppointmentConfirmation(params: { to: string; patientName: string; doctorName: string; dateFormatted: string; isTeleconsult: boolean }): Promise<boolean> {
    const subject = `Rendez-vous approuvé avec ${params.doctorName}`;
    const content = `Bonjour ${params.patientName},\n\nVotre rendez-vous avec ${params.doctorName} est approuvé pour le ${params.dateFormatted}.\nType : ${params.isTeleconsult ? 'Téléconsultation en ligne' : 'Au cabinet médical'}.\n\nEn cas d’empêchement, merci d’annuler au moins 24h à l’avance.`;
    return this.sendEmail(params.to, subject, content);
  }

  async sendEmailAppointmentApprovalRequest(params: { to: string; doctorName: string; patientName: string; patientPhone: string; dateFormatted: string; isTeleconsult: boolean; approveUrl: string; declineUrl: string }): Promise<boolean> {
    const subject = `Approbation requise : rendez-vous du ${params.dateFormatted}`;
    const content = `Bonjour ${params.doctorName},\n\n${params.patientName} demande un rendez-vous le ${params.dateFormatted}.\nType : ${params.isTeleconsult ? 'Téléconsultation' : 'Au cabinet'}.\nTéléphone du patient : ${params.patientPhone}\n\nPour approuver le rendez-vous : ${params.approveUrl}\nPour refuser le rendez-vous : ${params.declineUrl}\n\nLe créneau reste en attente jusqu’à votre décision.`;
    return this.sendEmail(params.to, subject, content);
  }

  async sendEmailAppointmentDeclined(params: { to: string; patientName: string; doctorName: string; dateFormatted: string }): Promise<boolean> {
    const subject = `Mise à jour de votre demande avec ${params.doctorName}`;
    const content = `Bonjour ${params.patientName},\n\nLe médecin n’a pas pu accepter votre demande de rendez-vous du ${params.dateFormatted}. Choisissez un autre créneau depuis MedProximite.`;
    return this.sendEmail(params.to, subject, content);
  }

  async sendSmsReminder(params: { to: string; patientName: string; doctorName: string; dateFormatted: string }): Promise<boolean> {
    const message = `Rappel : RDV médical avec ${params.doctorName} le ${params.dateFormatted}. MedProximite.`;
    if (ENV.TWILIO_ACCOUNT_SID && ENV.TWILIO_AUTH_TOKEN && ENV.TWILIO_FROM_PHONE) {
      try {
        const body = new URLSearchParams({ To: params.to, From: ENV.TWILIO_FROM_PHONE, Body: message });
        const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${ENV.TWILIO_ACCOUNT_SID}/Messages.json`, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${Buffer.from(`${ENV.TWILIO_ACCOUNT_SID}:${ENV.TWILIO_AUTH_TOKEN}`).toString('base64')}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: body.toString(),
        });
        if (!response.ok) {
          console.error(`[Twilio ERROR] SMS request returned HTTP ${response.status}`);
          return false;
        }
        console.log(`[Twilio] SMS reminder sent to ${params.to}.`);
        return true;
      } catch (error) {
        console.error('[Twilio ERROR] SMS request failed:', error instanceof Error ? error.name : 'UnknownError');
        return false;
      }
    }
    if (ENV.NODE_ENV === 'production') {
      console.error('[Twilio] TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_PHONE are required in production.');
      return false;
    }
    console.log(`[SMS Mock Service] To: ${params.to} | Message: ${message}`);
    return true;
  }
}

export const notificationService = new NotificationService();
