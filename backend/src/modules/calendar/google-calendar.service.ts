import { ENV } from '../../config/env';
import { db } from '../../db/database';

type GoogleTokenResponse = { access_token?: string; refresh_token?: string; expires_in?: number; error?: string };

class GoogleCalendarService {
  get isConfigured(): boolean {
    return Boolean(ENV.GOOGLE_CLIENT_ID && ENV.GOOGLE_CLIENT_SECRET && ENV.GOOGLE_REDIRECT_URI);
  }

  createAuthorizationUrl(state: string): string {
    if (!this.isConfigured) throw new Error('Google Calendar n’est pas configuré sur le serveur.');
    const query = new URLSearchParams({
      client_id: ENV.GOOGLE_CLIENT_ID,
      redirect_uri: ENV.GOOGLE_REDIRECT_URI,
      response_type: 'code',
      scope: 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.freebusy',
      access_type: 'offline',
      prompt: 'consent',
      state,
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${query.toString()}`;
  }

  consumeOAuthState(state: string): string | undefined {
    const entry = db.googleCalendarOAuthStates.get(state);
    db.googleCalendarOAuthStates.delete(state);
    if (!entry || entry.expires_at < Date.now()) return undefined;
    return entry.user_id;
  }

  async exchangeCode(code: string, userId: string): Promise<void> {
    const body = new URLSearchParams({
      code,
      client_id: ENV.GOOGLE_CLIENT_ID,
      client_secret: ENV.GOOGLE_CLIENT_SECRET,
      redirect_uri: ENV.GOOGLE_REDIRECT_URI,
      grant_type: 'authorization_code',
    });
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body,
    });
    const result = await response.json() as GoogleTokenResponse;
    if (!response.ok || !result.refresh_token) {
      throw new Error(result.error || 'Google n’a pas fourni de jeton de renouvellement. Déconnectez puis reconnectez le calendrier.');
    }
    db.googleCalendarRefreshTokens.set(userId, result.refresh_token);
  }

  async createAppointmentEvent(userId: string, params: {
    appointmentId: string;
    doctorName: string;
    patientEmail: string;
    startTime: string;
    endTime: string;
    isTeleconsult: boolean;
  }): Promise<string | undefined> {
    if (!db.googleCalendarRefreshTokens.has(userId)) return undefined;
    const accessToken = await this.getAccessToken(userId);
    const freeBusyResponse = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        timeMin: params.startTime,
        timeMax: params.endTime,
        timeZone: 'Africa/Tunis',
        items: [{ id: 'primary' }],
      }),
    });
    const freeBusy = await freeBusyResponse.json() as {
      calendars?: Record<string, { busy?: Array<{ start: string; end: string }> }>;
      error?: { message?: string };
    };
    if (!freeBusyResponse.ok) throw new Error(freeBusy.error?.message || `Google Calendar disponibilité HTTP ${freeBusyResponse.status}.`);
    if (freeBusy.calendars?.primary?.busy?.length) throw new Error('Ce créneau est déjà occupé dans le Google Calendar du médecin. Choisissez une autre date ou une autre heure.');
    const event = {
      summary: `Demande de rendez-vous médical — ${params.doctorName}`,
      description: `Demande ${params.appointmentId}. En attente d’approbation du médecin.`,
      status: 'tentative',
      start: { dateTime: params.startTime, timeZone: 'Africa/Tunis' },
      end: { dateTime: params.endTime, timeZone: 'Africa/Tunis' },
      transparency: 'opaque',
      location: params.isTeleconsult ? 'Téléconsultation' : undefined,
    };
    const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?sendUpdates=all', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
    });
    const result = await response.json() as { id?: string; error?: { message?: string } };
    if (!response.ok || !result.id) throw new Error(result.error?.message || `Google Calendar a répondu HTTP ${response.status}.`);
    return result.id;
  }

  async setAppointmentEventStatus(userId: string, eventId: string, approved: boolean, patientEmail?: string): Promise<void> {
    if (!db.googleCalendarRefreshTokens.has(userId)) return;
    const accessToken = await this.getAccessToken(userId);
    const response = approved
      ? await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}?sendUpdates=all`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'confirmed', attendees: patientEmail ? [{ email: patientEmail }] : undefined }),
      })
      : await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}?sendUpdates=all`, {
        method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` },
      });
    if (!response.ok && response.status !== 404 && response.status !== 410) {
      throw new Error(`La mise à jour Google Calendar a échoué (HTTP ${response.status}).`);
    }
  }

  private async getAccessToken(userId: string): Promise<string> {
    const refreshToken = db.googleCalendarRefreshTokens.get(userId);
    if (!refreshToken) throw new Error('Ce médecin n’a pas connecté son calendrier Google.');
    const body = new URLSearchParams({
      client_id: ENV.GOOGLE_CLIENT_ID,
      client_secret: ENV.GOOGLE_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    });
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body,
    });
    const result = await response.json() as GoogleTokenResponse;
    if (!response.ok || !result.access_token) throw new Error(result.error || 'Impossible de renouveler l’accès Google Calendar.');
    return result.access_token;
  }
}

export const googleCalendarService = new GoogleCalendarService();
