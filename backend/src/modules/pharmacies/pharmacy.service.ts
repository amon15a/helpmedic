import { db, calculateHaversineDistance } from '../../db/database';
import { Pharmacy, PharmacyOnDuty, RealtimeScheduleStatus, OpeningHour } from '../../types';
import { scheduleService } from '../schedules/schedule.service';

export interface PharmacySearchResult extends Pharmacy {
  distance_km?: number;
  realtime_status: RealtimeScheduleStatus;
  active_duty?: PharmacyOnDuty;
}

export class PharmacyService {
  async search(params: {
    latitude?: number;
    longitude?: number;
    radius_km?: number;
    city?: string;
    on_duty_only?: boolean;
    open_now_only?: boolean;
    service?: string;
  }): Promise<PharmacySearchResult[]> {
    let list = Array.from(db.pharmacies.values());

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const yesterday = new Date(now.getTime() - 86400000);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    // Récupération des gardes actives (aujourd'hui ou garde de nuit débutée la veille)
    const activeDuties = Array.from(db.pharmacyDuties.values()).filter(
      (d) => d.duty_date === todayStr || (d.duty_date === yesterdayStr && d.is_night_duty)
    );
    const activeDutyMap = new Map(activeDuties.map((d) => [d.pharmacy_id, d]));

    // Filtre par ville
    if (params.city) {
      const qCity = params.city.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.city.toLowerCase().includes(qCity) ||
          p.postal_code.includes(qCity) ||
          p.address.toLowerCase().includes(qCity)
      );
    }

    // Filtre par service proposé
    if (params.service) {
      const qService = params.service.toLowerCase().trim();
      list = list.filter((p) =>
        p.services.some((s) => s.toLowerCase().includes(qService))
      );
    }

    // Filtre par garde
    if (params.on_duty_only) {
      list = list.filter((p) => activeDutyMap.has(p.id));
    }

    // Calcul de distance spatiale et enrichissement du statut d'ouverture
    const results: PharmacySearchResult[] = list.map((pharmacy) => {
      let distance_km: number | undefined;
      if (params.latitude !== undefined && params.longitude !== undefined) {
        distance_km = calculateHaversineDistance(
          params.latitude,
          params.longitude,
          pharmacy.latitude,
          pharmacy.longitude
        );
      }

      const hours = db.openingHours.filter(
        (oh) => oh.entity_type === 'pharmacy' && oh.entity_id === pharmacy.id
      );

      const activeDuty = activeDutyMap.get(pharmacy.id);
      const realtime_status = scheduleService.calculateStatus(hours, now, activeDuty);

      return {
        ...pharmacy,
        distance_km,
        realtime_status,
        active_duty: activeDuty,
      };
    });

    // Filtre par rayon géographique (uniquement si aucune ville textuelle n'est spécifiée)
    let filtered = results;
    if (params.latitude !== undefined && params.longitude !== undefined && !params.city) {
      const maxRadius = params.radius_km || 25; // 25 km par défaut
      filtered = filtered.filter(
        (p) => p.distance_km !== undefined && p.distance_km <= maxRadius
      );
      // Tri par distance croissante (plus proche d'abord)
      filtered.sort((a, b) => (a.distance_km || 0) - (b.distance_km || 0));
    } else if (params.latitude !== undefined && params.longitude !== undefined) {
      // Si une ville est spécifiée et les coordonnées fournies, trier par distance sans filtrer par rayon
      filtered.sort((a, b) => (a.distance_km || 0) - (b.distance_km || 0));
    }

    // Filtre "Ouvert maintenant"
    if (params.open_now_only) {
      filtered = filtered.filter((p) => p.realtime_status.isOpen);
    }

    return filtered;
  }

  async getById(id: string): Promise<
    | (PharmacySearchResult & {
        opening_hours: OpeningHour[];
        upcoming_duties: PharmacyOnDuty[];
      })
    | null
  > {
    const pharmacy = db.pharmacies.get(id);
    if (!pharmacy) return null;

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    const hours = db.openingHours.filter(
      (oh) => oh.entity_type === 'pharmacy' && oh.entity_id === pharmacy.id
    );

    const upcomingDuties = Array.from(db.pharmacyDuties.values()).filter(
      (d) => d.pharmacy_id === pharmacy.id && d.duty_date >= todayStr
    );

    const activeDuty = upcomingDuties.find((d) => d.duty_date === todayStr);
    const realtime_status = scheduleService.calculateStatus(hours, now, activeDuty);

    return {
      ...pharmacy,
      realtime_status,
      active_duty: activeDuty,
      opening_hours: hours,
      upcoming_duties: upcomingDuties,
    };
  }

  async getOnDutyList(region?: string, date?: string): Promise<PharmacySearchResult[]> {
    const targetDate = date || new Date().toISOString().split('T')[0];

    let duties = Array.from(db.pharmacyDuties.values()).filter(
      (d) => d.duty_date === targetDate
    );

    if (region) {
      const qRegion = region.toLowerCase();
      duties = duties.filter((d) => d.region.toLowerCase().includes(qRegion));
    }

    return duties
      .map((duty) => {
        const pharmacy = db.pharmacies.get(duty.pharmacy_id);
        if (!pharmacy) return null;

        const hours = db.openingHours.filter(
          (oh) => oh.entity_type === 'pharmacy' && oh.entity_id === pharmacy.id
        );

        return {
          ...pharmacy,
          realtime_status: {
            isOpen: true,
            statusText: 'Pharmacie de garde active',
            badgeVariant: 'duty' as const,
            isDutyActive: true,
          },
          active_duty: duty,
        };
      })
      .filter(Boolean) as PharmacySearchResult[];
  }

  async registerDuty(data: Omit<PharmacyOnDuty, 'id'>): Promise<PharmacyOnDuty> {
    const id = `duty-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const duty: PharmacyOnDuty = { id, ...data };
    db.pharmacyDuties.set(id, duty);
    return duty;
  }
}

export const pharmacyService = new PharmacyService();
