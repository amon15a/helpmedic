import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticateJWT } from '../../middleware/auth';
import { requireRole } from '../../middleware/rbac';
import { require2FA } from '../../middleware/twoFactor';
import { db } from '../../db/database';
import { OpeningHour, Pharmacy, Doctor } from '../../types';

const router = Router();
const professionalGuard = [authenticateJWT, requireRole('doctor', 'pharmacist'), require2FA];
const coordinate = z.number().finite();
const sharedProfile = {
  name: z.string().trim().min(2).max(120).optional(),
  address: z.string().trim().min(3).max(180).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  postal_code: z.string().trim().min(2).max(12).optional(),
  latitude: coordinate.min(-90).max(90).optional(),
  longitude: coordinate.min(-180).max(180).optional(),
  phone: z.string().trim().min(6).max(30).optional(),
  email: z.string().email().optional(),
};
const doctorProfileSchema = z.object({
  ...sharedProfile,
  specialty: z.string().trim().min(2).max(100).optional(),
  biography: z.string().max(2000).optional(),
  photo_url: z.string().url().optional().or(z.literal('')),
  diplomas: z.array(z.string().trim().min(1).max(120)).max(15).optional(),
  languages: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  rates_consultation: z.number().min(0).max(10000).optional(),
  rates_teleconsult: z.number().min(0).max(10000).optional(),
  sector: z.union([z.literal(1), z.literal(2)]).optional(),
  is_conventioned: z.boolean().optional(),
  teleconsultation_available: z.boolean().optional(),
});
const pharmacyProfileSchema = z.object({
  ...sharedProfile,
  services: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  photo_url: z.string().url().optional().or(z.literal('')),
});
const hoursSchema = z.object({
  hours: z.array(z.object({
    day_of_week: z.number().int().min(0).max(6),
    open_morning: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional().or(z.literal('')),
    close_morning: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional().or(z.literal('')),
    open_afternoon: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional().or(z.literal('')),
    close_afternoon: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional().or(z.literal('')),
    is_closed: z.boolean(),
  })).length(7),
});

function findOwnedProfile(userId: string, email: string, role: 'doctor' | 'pharmacist') {
  const address = email.toLowerCase();
  if (role === 'doctor') {
    let profile = Array.from(db.doctors.values()).find((item) => item.user_id === userId || item.email?.toLowerCase() === address);
    if (profile && !profile.user_id) profile.user_id = userId;
    return profile;
  }
  let profile = Array.from(db.pharmacies.values()).find((item) => item.user_id === userId || item.email?.toLowerCase() === address);
  if (profile && !profile.user_id) profile.user_id = userId;
  return profile;
}

router.get('/me', ...professionalGuard, (req: Request, res: Response) => {
  const user = req.user!;
  const role = user.role as 'doctor' | 'pharmacist';
  const profile = findOwnedProfile(user.id, user.email, role);
  const entityType = role === 'doctor' ? 'doctor' : 'pharmacy';
  const hours = profile
    ? db.openingHours.filter((hour) => hour.entity_type === entityType && hour.entity_id === profile.id)
    : [];
  return res.json({ success: true, data: { role, profile: profile || null, hours } });
});

router.put('/me/profile', ...professionalGuard, (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user!;
    const role = user.role as 'doctor' | 'pharmacist';
    const existing = findOwnedProfile(user.id, user.email, role);
    const timestamp = new Date().toISOString();

    if (role === 'doctor') {
      const values = doctorProfileSchema.parse(req.body);
      const defaults: Doctor = {
        id: existing?.id || `doctor-${user.id}`,
        user_id: user.id,
        name: existing?.name || `${user.first_name} ${user.last_name}`,
        specialty: 'Médecin généraliste', address: 'Adresse à compléter', city: 'Gafsa', postal_code: '2100',
        latitude: 34.425, longitude: 8.7842, phone: user.email ? (db.users.get(user.id)?.phone || '00 000 000') : '00 000 000',
        email: user.email, diplomas: [], languages: ['Arabe', 'Français'], rates_consultation: 0,
        rates_teleconsult: 0, sector: 1, is_conventioned: false, teleconsultation_available: false,
        is_verified: false, created_at: timestamp,
      };
      const profile = Object.assign(defaults, existing || {}, values, { id: existing?.id || defaults.id, user_id: user.id });
      if (!profile.name || !profile.address || !profile.city || !profile.postal_code || !profile.phone || profile.latitude === undefined || profile.longitude === undefined) {
        return res.status(400).json({ success: false, error: 'Complétez le nom, l’adresse, la ville, le code postal, le téléphone et la position.' });
      }
      db.doctors.set(profile.id, profile);
      return res.json({ success: true, data: profile });
    }

    const values = pharmacyProfileSchema.parse(req.body);
    const defaults: Pharmacy = {
      id: existing?.id || `pharmacy-${user.id}`,
      user_id: user.id,
      name: existing?.name || `Pharmacie ${user.last_name}`,
      address: 'Adresse à compléter', city: 'Gafsa', postal_code: '2100', latitude: 34.425,
      longitude: 8.7842, phone: db.users.get(user.id)?.phone || '00 000 000', email: user.email,
      services: [], is_verified: false, created_at: timestamp,
    };
    const profile = Object.assign(defaults, existing || {}, values, { id: existing?.id || defaults.id, user_id: user.id });
    if (!profile.name || !profile.address || !profile.city || !profile.postal_code || !profile.phone || profile.latitude === undefined || profile.longitude === undefined) {
      return res.status(400).json({ success: false, error: 'Complétez le nom, l’adresse, la ville, le code postal, le téléphone et la position.' });
    }
    db.pharmacies.set(profile.id, profile);
    return res.json({ success: true, data: profile });
  } catch (error) {
    next(error);
  }
});

router.put('/me/hours', ...professionalGuard, (req: Request, res: Response, next: NextFunction) => {
  try {
    const { hours } = hoursSchema.parse(req.body);
    if (new Set(hours.map((hour) => hour.day_of_week)).size !== 7) {
      return res.status(400).json({ success: false, error: 'Fournissez une seule plage horaire pour chacun des sept jours.' });
    }
    const user = req.user!;
    const role = user.role as 'doctor' | 'pharmacist';
    const profile = findOwnedProfile(user.id, user.email, role);
    if (!profile) return res.status(409).json({ success: false, error: 'Enregistrez d’abord votre fiche professionnelle.' });
    const entity_type = role === 'doctor' ? 'doctor' : 'pharmacy';
    db.openingHours = db.openingHours.filter((item) => item.entity_type !== entity_type || item.entity_id !== profile.id);
    const saved: OpeningHour[] = hours.map((item) => ({
      id: `oh-${entity_type}-${profile.id}-${item.day_of_week}`,
      entity_type,
      entity_id: profile.id,
      ...item,
    }));
    db.openingHours.push(...saved);
    return res.json({ success: true, data: saved });
  } catch (error) {
    next(error);
  }
});

export const professionalRouter = router;
