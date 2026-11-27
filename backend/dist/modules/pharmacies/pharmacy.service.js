"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pharmacyService = exports.PharmacyService = void 0;
const database_1 = require("../../db/database");
const schedule_service_1 = require("../schedules/schedule.service");
class PharmacyService {
    async search(params) {
        let list = Array.from(database_1.db.pharmacies.values());
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];
        // Récupération des gardes actives aujourd'hui
        const activeDuties = Array.from(database_1.db.pharmacyDuties.values()).filter((d) => d.duty_date === todayStr);
        const activeDutyMap = new Map(activeDuties.map((d) => [d.pharmacy_id, d]));
        // Filtre par ville
        if (params.city) {
            const qCity = params.city.toLowerCase().trim();
            list = list.filter((p) => p.city.toLowerCase().includes(qCity) ||
                p.postal_code.includes(qCity) ||
                p.address.toLowerCase().includes(qCity));
        }
        // Filtre par service proposé
        if (params.service) {
            const qService = params.service.toLowerCase().trim();
            list = list.filter((p) => p.services.some((s) => s.toLowerCase().includes(qService)));
        }
        // Filtre par garde
        if (params.on_duty_only) {
            list = list.filter((p) => activeDutyMap.has(p.id));
        }
        // Calcul de distance spatiale et enrichissement du statut d'ouverture
        const results = list.map((pharmacy) => {
            let distance_km;
            if (params.latitude !== undefined && params.longitude !== undefined) {
                distance_km = (0, database_1.calculateHaversineDistance)(params.latitude, params.longitude, pharmacy.latitude, pharmacy.longitude);
            }
            const hours = database_1.db.openingHours.filter((oh) => oh.entity_type === 'pharmacy' && oh.entity_id === pharmacy.id);
            const activeDuty = activeDutyMap.get(pharmacy.id);
            const realtime_status = schedule_service_1.scheduleService.calculateStatus(hours, now, activeDuty);
            return {
                ...pharmacy,
                distance_km,
                realtime_status,
                active_duty: activeDuty,
            };
        });
        // Filtre par rayon géographique (si coordonnées fournies)
        let filtered = results;
        if (params.latitude !== undefined && params.longitude !== undefined) {
            const maxRadius = params.radius_km || 25; // 25 km par défaut
            filtered = filtered.filter((p) => p.distance_km !== undefined && p.distance_km <= maxRadius);
            // Tri par distance croissante (plus proche d'abord)
            filtered.sort((a, b) => (a.distance_km || 0) - (b.distance_km || 0));
        }
        // Filtre "Ouvert maintenant"
        if (params.open_now_only) {
            filtered = filtered.filter((p) => p.realtime_status.isOpen);
        }
        return filtered;
    }
    async getById(id) {
        const pharmacy = database_1.db.pharmacies.get(id);
        if (!pharmacy)
            return null;
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];
        const hours = database_1.db.openingHours.filter((oh) => oh.entity_type === 'pharmacy' && oh.entity_id === pharmacy.id);
        const upcomingDuties = Array.from(database_1.db.pharmacyDuties.values()).filter((d) => d.pharmacy_id === pharmacy.id && d.duty_date >= todayStr);
        const activeDuty = upcomingDuties.find((d) => d.duty_date === todayStr);
        const realtime_status = schedule_service_1.scheduleService.calculateStatus(hours, now, activeDuty);
        return {
            ...pharmacy,
            realtime_status,
            active_duty: activeDuty,
            opening_hours: hours,
            upcoming_duties: upcomingDuties,
        };
    }
    async getOnDutyList(region, date) {
        const targetDate = date || new Date().toISOString().split('T')[0];
        let duties = Array.from(database_1.db.pharmacyDuties.values()).filter((d) => d.duty_date === targetDate);
        if (region) {
            const qRegion = region.toLowerCase();
            duties = duties.filter((d) => d.region.toLowerCase().includes(qRegion));
        }
        return duties
            .map((duty) => {
            const pharmacy = database_1.db.pharmacies.get(duty.pharmacy_id);
            if (!pharmacy)
                return null;
            const hours = database_1.db.openingHours.filter((oh) => oh.entity_type === 'pharmacy' && oh.entity_id === pharmacy.id);
            return {
                ...pharmacy,
                realtime_status: {
                    isOpen: true,
                    statusText: 'Pharmacie de garde active',
                    badgeVariant: 'duty',
                    isDutyActive: true,
                },
                active_duty: duty,
            };
        })
            .filter(Boolean);
    }
    async registerDuty(data) {
        const id = `duty-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
        const duty = { id, ...data };
        database_1.db.pharmacyDuties.set(id, duty);
        return duty;
    }
}
exports.PharmacyService = PharmacyService;
exports.pharmacyService = new PharmacyService();
