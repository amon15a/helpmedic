'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock3, Loader2, Save, ShieldCheck, UserRound } from 'lucide-react';

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/$/, '');
const API_BASE_URL = configuredApiUrl || (process.env.NODE_ENV === 'development' ? 'http://localhost:4000/api' : '');
const WEEKDAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
type ProfessionalRole = 'doctor' | 'pharmacist';
type DayHours = { day_of_week: number; open_morning: string; close_morning: string; open_afternoon: string; close_afternoon: string; is_closed: boolean };
type Profile = Record<string, string | number | boolean | string[] | undefined>;

function defaultHours(): DayHours[] {
  return WEEKDAYS.map((_, day) => ({
    day_of_week: day,
    open_morning: '09:00', close_morning: '13:00',
    open_afternoon: '14:00', close_afternoon: '18:00', is_closed: day === 0,
  }));
}

function defaultProfile(role: ProfessionalRole, user?: { first_name?: string; last_name?: string; email?: string; phone?: string }): Profile {
  const suggestedName = `${user?.first_name || ''} ${user?.last_name || ''}`.trim();
  return {
    name: role === 'doctor' ? suggestedName : `Pharmacie ${user?.last_name || ''}`,
    specialty: 'Médecin généraliste', address: '', city: 'Gafsa', postal_code: '2100',
    latitude: 34.425, longitude: 8.7842, phone: user?.phone || '', email: user?.email || '',
    biography: '', diplomas: [], languages: ['Arabe', 'Français'],
    rates_consultation: 0, rates_teleconsult: 0, sector: 1, is_conventioned: false,
    teleconsultation_available: false, services: [],
  };
}

async function request(path: string, token: string, method = 'GET', body?: unknown) {
  if (!API_BASE_URL) {
    throw new Error('API non configurée. Ajoutez NEXT_PUBLIC_API_URL (URL du backend avec /api) dans les variables AWS Amplify, puis redéployez le frontend.');
  }
  if (typeof window !== 'undefined' && process.env.NODE_ENV === 'production' && /localhost|127\.0\.0\.1/i.test(API_BASE_URL)) {
    throw new Error('Le frontend déployé pointe vers localhost. Configurez NEXT_PUBLIC_API_URL avec l’URL publique de votre backend, puis redéployez Amplify.');
  }
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error(`Impossible de joindre le serveur (${API_BASE_URL}). Vérifiez que le backend fonctionne et que son URL est accessible depuis le navigateur.`);
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.error || 'La requête a échoué.') as Error & { requires2FASetup?: boolean; requires2FAVerification?: boolean };
    error.requires2FASetup = result.requires2FASetup;
    error.requires2FAVerification = result.requires2FAVerification;
    throw error;
  }
  return result.data;
}

export default function ProfessionalWorkspacePage() {
  const [token, setToken] = useState('');
  const [role, setRole] = useState<ProfessionalRole | null>(null);
  const [profile, setProfile] = useState<Profile>({});
  const [hours, setHours] = useState<DayHours[]>(defaultHours);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingHours, setSavingHours] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [totp, setTotp] = useState('');
  const [needsTwoFactor, setNeedsTwoFactor] = useState(false);
  const [requiresReauthentication, setRequiresReauthentication] = useState(false);
  const [calendarConnected, setCalendarConnected] = useState(false);
  const [connectingCalendar, setConnectingCalendar] = useState(false);

  const loadProfile = useCallback(async (accessToken: string, professionalRole: ProfessionalRole, user?: { first_name?: string; last_name?: string; email?: string; phone?: string }) => {
    setLoading(true);
    setError('');
    setProfile(defaultProfile(professionalRole, user));
    setHours(defaultHours());
    try {
      const result = await request('/professionals/me', accessToken);
      setProfile({ ...defaultProfile(professionalRole, user), ...(result.profile || {}) });
      if (result.hours?.length) {
        const saved = new Map<number, DayHours>(result.hours.map((item: DayHours) => [item.day_of_week, item]));
        setHours(defaultHours().map((item) => ({ ...item, ...(saved.get(item.day_of_week) || {}) })));
      }
      if (professionalRole === 'doctor') {
        try {
          const calendarStatus = await request('/calendar/google/status', accessToken);
          setCalendarConnected(Boolean(calendarStatus.connected));
        } catch { setCalendarConnected(false); }
      }
      setNeedsTwoFactor(false);
      setRequiresReauthentication(false);
    } catch (cause) {
      const authError = cause as Error & { requires2FASetup?: boolean; requires2FAVerification?: boolean };
      if (authError.requires2FASetup) {
        setNeedsTwoFactor(true);
        try {
          const setup = await request('/auth/2fa/setup', accessToken, 'POST');
          setQrCode(setup.qrCodeDataUrl);
        } catch (setupError) {
          setError(setupError instanceof Error ? setupError.message : 'Configuration 2FA impossible.');
        }
      } else if (authError.requires2FAVerification) {
        setRequiresReauthentication(true);
      } else {
        setError(authError.message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const calendarResult = new URLSearchParams(window.location.search).get('calendar');
    if (calendarResult === 'connected') setMessage('Google Calendar a été connecté.');
    if (calendarResult === 'error') setError('La connexion Google Calendar a échoué. Réessayez.');
    const accessToken = localStorage.getItem('medproximite_token') || '';
    const rawUser = localStorage.getItem('medproximite_user');
    const user = rawUser ? JSON.parse(rawUser) : undefined;
    const currentRole = user?.role as ProfessionalRole | undefined;
    setToken(accessToken);
    if (currentRole === 'doctor' || currentRole === 'pharmacist') {
      setRole(currentRole);
      void loadProfile(accessToken, currentRole, user);
    } else {
      setLoading(false);
    }
  }, [loadProfile]);

  async function verifyTwoFactor(event: React.FormEvent) {
    event.preventDefault(); setError(''); setLoading(true);
    try {
      const result = await request('/auth/2fa/verify', token, 'POST', { token: totp });
      localStorage.setItem('medproximite_token', result.token);
      setToken(result.token);
      const user = JSON.parse(localStorage.getItem('medproximite_user') || '{}');
      await loadProfile(result.token, role!, user);
      setMessage('Double authentification activée. Votre espace est prêt.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Code 2FA invalide.'); }
    finally { setLoading(false); }
  }

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault(); if (!role) return;
    setSavingProfile(true); setError(''); setMessage('');
    const values = { ...profile };
    for (const key of ['latitude', 'longitude', 'rates_consultation', 'rates_teleconsult', 'sector']) {
      if (values[key] !== undefined) values[key] = Number(values[key]);
    }
    for (const key of ['diplomas', 'languages', 'services']) {
      if (typeof values[key] === 'string') values[key] = (values[key] as string).split(',').map((item) => item.trim()).filter(Boolean);
    }
    try {
      const saved = await request('/professionals/me/profile', token, 'PUT', values);
      setProfile(saved); setMessage('Votre fiche professionnelle a été enregistrée.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.'); }
    finally { setSavingProfile(false); }
  }

  async function saveHours(event: React.FormEvent) {
    event.preventDefault(); setSavingHours(true); setError(''); setMessage('');
    try {
      await request('/professionals/me/hours', token, 'PUT', { hours });
      setMessage('Vos horaires ont été enregistrés.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.'); }
    finally { setSavingHours(false); }
  }

  function setField(key: string, value: string | number | boolean | string[]) {
    setProfile((current) => ({ ...current, [key]: value }));
  }

  async function connectGoogleCalendar() {
    setConnectingCalendar(true); setError('');
    try {
      const result = await request('/calendar/google/connect', token, 'POST');
      window.location.assign(result.authorizationUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Connexion Google Calendar impossible.');
      setConnectingCalendar(false);
    }
  }

  if (loading) return <div className="mx-auto flex max-w-3xl items-center justify-center px-4 py-24"><Loader2 className="h-7 w-7 animate-spin text-medical-600" /></div>;

  if (!token || !role) return <div className="mx-auto max-w-xl px-4 py-16 text-center"><h1 className="text-2xl font-bold">Espace professionnel</h1><p className="mt-3 text-sm text-slate-600">Connectez-vous avec un compte médecin ou pharmacien pour gérer votre fiche et vos horaires.</p><Link href="/admin" className="mt-6 inline-flex rounded-xl bg-medical-600 px-5 py-3 text-sm font-semibold text-white">Connexion professionnelle</Link></div>;

  if (requiresReauthentication) return <div className="mx-auto max-w-xl px-4 py-16 text-center"><h1 className="text-2xl font-bold">Session 2FA requise</h1><p className="mt-3 text-sm text-slate-600">Reconnectez-vous et validez votre code à deux facteurs avant de modifier vos données.</p><Link href="/admin" className="mt-6 inline-flex rounded-xl bg-medical-600 px-5 py-3 text-sm font-semibold text-white">Se reconnecter</Link></div>;

  if (needsTwoFactor) return <div className="mx-auto max-w-xl px-4 py-12"><section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-7 shadow-lg"><ShieldCheck className="h-9 w-9 text-medical-600" /><h1 className="text-2xl font-bold">Sécurisez votre espace professionnel</h1><p className="text-sm text-slate-600">La vérification 2FA est requise pour modifier une fiche médicale. Scannez ce QR code avec une application d’authentification.</p>{qrCode && <img src={qrCode} alt="QR code de configuration 2FA" className="mx-auto w-48 rounded-xl border p-2" />}<form onSubmit={verifyTwoFactor} className="space-y-3"><label className="block text-sm font-medium">Code à six chiffres<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={totp} onChange={(event) => setTotp(event.target.value.replace(/\D/g, ''))} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3 text-center text-xl tracking-[.3em]" /></label><button disabled={loading || totp.length !== 6} className="w-full rounded-xl bg-medical-600 py-3 font-semibold text-white disabled:opacity-50">{loading ? 'Vérification…' : 'Activer la 2FA et continuer'}</button></form>{error && <p role="alert" className="text-sm text-rose-700">{error}</p>}</section></div>;

  const fields = role === 'doctor'
    ? [
      ['name', 'Nom affiché'], ['specialty', 'Spécialité'], ['address', 'Adresse du cabinet'], ['city', 'Ville'],
      ['postal_code', 'Code postal'], ['phone', 'Téléphone'], ['email', 'Email public'], ['latitude', 'Latitude'], ['longitude', 'Longitude'],
      ['rates_consultation', 'Tarif consultation'], ['rates_teleconsult', 'Tarif téléconsultation'], ['sector', 'Secteur (1 ou 2)'],
      ['diplomas', 'Diplômes (séparés par des virgules)'], ['languages', 'Langues (séparées par des virgules)'], ['photo_url', 'URL de la photo'],
      ['biography', 'Présentation'],
    ] as const
    : [
      ['name', 'Nom de la pharmacie'], ['address', 'Adresse'], ['city', 'Ville'], ['postal_code', 'Code postal'],
      ['phone', 'Téléphone'], ['email', 'Email public'], ['latitude', 'Latitude'], ['longitude', 'Longitude'],
      ['services', 'Services (séparés par des virgules)'], ['photo_url', 'URL de la photo'],
    ] as const;

  return <div className="mx-auto max-w-5xl space-y-7 px-4 py-10 sm:px-6">
    <header className="flex items-center gap-3"><div className="rounded-2xl bg-medical-100 p-3 text-medical-700"><UserRound className="h-6 w-6" /></div><div><h1 className="text-2xl font-extrabold text-slate-900">Mon espace {role === 'doctor' ? 'médecin' : 'pharmacien'}</h1><p className="text-sm text-slate-600">Gérez votre fiche publique et vos horaires d’ouverture.</p></div></header>
    {message && <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 className="h-4 w-4" />{message}</p>}
    {error && <div role="alert" className="flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"><span>{error}</span><button type="button" onClick={() => window.location.reload()} className="shrink-0 font-semibold underline underline-offset-2">Réessayer</button></div>}
    {role === 'doctor' && <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-bold">Google Calendar</h2><p className="text-sm text-slate-600">{calendarConnected ? 'Calendrier connecté : les demandes apparaîtront comme événements en attente.' : 'Connectez votre calendrier pour y recevoir les demandes de rendez-vous.'}</p></div><button type="button" onClick={() => void connectGoogleCalendar()} disabled={connectingCalendar} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-medical-700 ring-1 ring-medical-200 hover:bg-medical-50 disabled:opacity-50">{connectingCalendar && <Loader2 className="h-4 w-4 animate-spin" />}{calendarConnected ? 'Reconnecter Google Calendar' : 'Connecter Google Calendar'}</button></section>}
    <form onSubmit={saveProfile} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-lg font-bold">Ma fiche professionnelle</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(([key, label]) => <label key={key} className={`block text-sm font-medium text-slate-700 ${key === 'biography' ? 'sm:col-span-2' : ''}`}>{label}
          {key === 'biography' ? <textarea rows={4} value={String(profile[key] ?? '')} onChange={(event) => setField(key, event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5" /> : <input type={['latitude', 'longitude', 'rates_consultation', 'rates_teleconsult', 'sector'].includes(key) ? 'number' : 'text'} step={key === 'latitude' || key === 'longitude' || key.startsWith('rates_') ? 'any' : undefined} min={key === 'sector' ? 1 : undefined} max={key === 'sector' ? 2 : undefined} value={Array.isArray(profile[key]) ? profile[key]!.toString() : String(profile[key] ?? '')} onChange={(event) => setField(key, event.target.value)} required={['name', 'address', 'city', 'postal_code', 'phone', 'latitude', 'longitude'].includes(key)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5" />}
        </label>)}
      </div>
      {role === 'doctor' && <div className="flex flex-wrap gap-5 text-sm"><label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(profile.is_conventioned)} onChange={(event) => setField('is_conventioned', event.target.checked)} />Conventionné</label><label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(profile.teleconsultation_available)} onChange={(event) => setField('teleconsultation_available', event.target.checked)} />Téléconsultation disponible</label></div>}
      <button disabled={savingProfile} className="inline-flex items-center gap-2 rounded-xl bg-medical-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"><Save className="h-4 w-4" />{savingProfile ? 'Enregistrement…' : 'Enregistrer ma fiche'}</button>
    </form>
    <form onSubmit={saveHours} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-2"><Clock3 className="h-5 w-5 text-medical-600" /><h2 className="text-lg font-bold">Mes horaires</h2></div>
      <div className="space-y-3">{hours.map((day) => <div key={day.day_of_week} className="grid items-center gap-3 rounded-xl bg-slate-50 p-3 md:grid-cols-[100px_1fr_1fr_90px]">
        <strong className="text-sm">{WEEKDAYS[day.day_of_week]}</strong>
        {(['morning', 'afternoon'] as const).map((period) => <div key={period} className="flex items-center gap-2"><span className="w-12 text-xs text-slate-500">{period === 'morning' ? 'Matin' : 'Après-midi'}</span><input aria-label={`${WEEKDAYS[day.day_of_week]} ${period} ouverture`} type="time" disabled={day.is_closed} value={day[`open_${period}`]} onChange={(event) => setHours((current) => current.map((item) => item.day_of_week === day.day_of_week ? { ...item, [`open_${period}`]: event.target.value } : item))} className="min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm disabled:opacity-50" /><span>–</span><input aria-label={`${WEEKDAYS[day.day_of_week]} ${period} fermeture`} type="time" disabled={day.is_closed} value={day[`close_${period}`]} onChange={(event) => setHours((current) => current.map((item) => item.day_of_week === day.day_of_week ? { ...item, [`close_${period}`]: event.target.value } : item))} className="min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm disabled:opacity-50" /></div>)}
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={day.is_closed} onChange={(event) => setHours((current) => current.map((item) => item.day_of_week === day.day_of_week ? { ...item, is_closed: event.target.checked } : item))} />Fermé</label>
      </div>)}</div>
      <button disabled={savingHours} className="inline-flex items-center gap-2 rounded-xl bg-medical-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"><Save className="h-4 w-4" />{savingHours ? 'Enregistrement…' : 'Enregistrer mes horaires'}</button>
    </form>
  </div>;
}
