"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = void 0;
exports.calculateHaversineDistance = calculateHaversineDistance;
/**
 * Calcul de distance géodésique (Formule de Haversine)
 * Équivalent exact de ST_Distance_Sphere(geom1, geom2) / 1000 en PostGIS
 */
function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Rayon moyen de la Terre en km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 100) / 100; // arrondi à 2 décimales
}
class InMemoryDatabase {
    users = new Map();
    pharmacies = new Map();
    pharmacyDuties = new Map();
    doctors = new Map();
    openingHours = [];
    slots = new Map();
    appointments = new Map();
    reviews = new Map();
    auditLogs = [];
    consents = [];
    chatbotSessions = new Map();
    constructor() {
        this.seedDefaultData();
    }
    seedDefaultData() {
        // 1. Utilisateurs démo
        // Mot de passe hashé pour 'Password123!'
        const sampleHash = '$2a$10$N.ZpP5Yx5d7hI3Qy9aF9eeV2G47Zt7VfBqGeqr1pB010qB8b0xXhW';
        this.users.set('admin-1', {
            id: 'admin-1',
            email: 'admin@medproximite.fr',
            password_hash: sampleHash,
            role: 'admin',
            first_name: 'Alexandre',
            last_name: 'Admin',
            phone: '+33140000001',
            two_factor_secret: 'JBSWY3DPEHPK3PXP',
            two_factor_enabled: true,
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        });
        this.users.set('doc-user-1', {
            id: 'doc-user-1',
            email: 'dr.martin@medproximite.fr',
            password_hash: sampleHash,
            role: 'doctor',
            first_name: 'Sophie',
            last_name: 'Martin',
            phone: '+33140000002',
            two_factor_secret: 'JBSWY3DPEHPK3PXP',
            two_factor_enabled: true,
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        });
        this.users.set('pharma-user-1', {
            id: 'pharma-user-1',
            email: 'pharma.centrale@medproximite.fr',
            password_hash: sampleHash,
            role: 'pharmacist',
            first_name: 'Pierre',
            last_name: 'Lemoine',
            phone: '+33140000003',
            two_factor_secret: 'JBSWY3DPEHPK3PXP',
            two_factor_enabled: true,
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        });
        this.users.set('patient-user-1', {
            id: 'patient-user-1',
            email: 'patient@medproximite.fr',
            password_hash: sampleHash,
            role: 'patient',
            first_name: 'Claire',
            last_name: 'Dubois',
            phone: '+33612345678',
            two_factor_enabled: false,
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        });
        // 2. Pharmacies
        const p1 = {
            id: 'pharma-1',
            name: "Pharmacie Centrale de l'Opéra",
            address: '14 Boulevard des Capucines',
            city: 'Paris',
            postal_code: '75009',
            latitude: 48.8708,
            longitude: 2.3322,
            phone: '01 42 65 24 59',
            email: 'contact@pharma-opera.fr',
            photo_url: 'https://images.unsplash.com/photo-1586015555751-63bb77f4322a?w=600&auto=format&fit=crop&q=80',
            services: ['Vaccination', 'Tests antigéniques', 'Orthopédie', 'Téléconsultation assistée', 'Borne Vitale'],
            is_verified: true,
            created_at: new Date().toISOString(),
        };
        const p2 = {
            id: 'pharma-2',
            name: 'Pharmacie Saint-Germain 24h/24',
            address: '45 Rue de Rennes',
            city: 'Paris',
            postal_code: '75006',
            latitude: 48.8525,
            longitude: 2.3308,
            phone: '01 45 48 53 44',
            email: 'urgences@pharmasaintgermain.fr',
            photo_url: 'https://images.unsplash.com/photo-1576602976047-174e57a47881?w=600&auto=format&fit=crop&q=80',
            services: ['Garde de nuit permanente', 'Vaccination', 'Matériel médical', 'Livraison à domicile'],
            is_verified: true,
            created_at: new Date().toISOString(),
        };
        const p3 = {
            id: 'pharma-3',
            name: 'Pharmacie des Cordeliers',
            address: '12 Place des Cordeliers',
            city: 'Lyon',
            postal_code: '69002',
            latitude: 45.7634,
            longitude: 4.8360,
            phone: '04 78 42 12 34',
            email: 'cordeliers@pharmalyon.fr',
            photo_url: 'https://images.unsplash.com/photo-1631549916768-4119b2e5f926?w=600&auto=format&fit=crop&q=80',
            services: ['Vaccination', 'Herboristerie', 'Orthopédie'],
            is_verified: true,
            created_at: new Date().toISOString(),
        };
        const p4 = {
            id: 'pharma-4',
            name: 'Pharmacie du Vieux-Port',
            address: '8 Quai du Port',
            city: 'Marseille',
            postal_code: '13002',
            latitude: 43.2965,
            longitude: 5.3698,
            phone: '04 91 90 20 20',
            email: 'vieuxport@pharmamarseille.fr',
            photo_url: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=600&auto=format&fit=crop&q=80',
            services: ['Vaccination', 'Téléconsultation assistée', 'Premiers secours'],
            is_verified: true,
            created_at: new Date().toISOString(),
        };
        this.pharmacies.set(p1.id, p1);
        this.pharmacies.set(p2.id, p2);
        this.pharmacies.set(p3.id, p3);
        this.pharmacies.set(p4.id, p4);
        // 3. Gardes de pharmacie (Aujourd'hui)
        const todayStr = new Date().toISOString().split('T')[0];
        this.pharmacyDuties.set('duty-1', {
            id: 'duty-1',
            pharmacy_id: 'pharma-1',
            region: 'Île-de-France',
            duty_date: todayStr,
            start_time: '20:00:00',
            end_time: '08:00:00',
            is_night_duty: true,
            is_sunday_duty: false,
            notes: "Sonnette de nuit avec ordonnance d'urgence",
        });
        this.pharmacyDuties.set('duty-2', {
            id: 'duty-2',
            pharmacy_id: 'pharma-2',
            region: 'Île-de-France',
            duty_date: todayStr,
            start_time: '00:00:00',
            end_time: '23:59:59',
            is_night_duty: true,
            is_sunday_duty: true,
            notes: 'Garde continue 24h/24',
        });
        // 4. Médecins
        const d1 = {
            id: 'doc-1',
            user_id: 'doc-user-1',
            name: 'Dr. Sophie Martin',
            specialty: 'Médecin généraliste',
            address: '28 Rue Tronchet',
            city: 'Paris',
            postal_code: '75008',
            latitude: 48.8732,
            longitude: 2.3255,
            phone: '01 42 68 55 10',
            email: 'dr.martin@medproximite.fr',
            rpps_number: '10003487291',
            diplomas: ["Diplôme d'État de docteur en médecine (Paris)", 'DU Santé de l’enfant'],
            languages: ['Français', 'Anglais'],
            rates_consultation: 26.5,
            rates_teleconsult: 25.0,
            sector: 1,
            is_conventioned: true,
            teleconsultation_available: true,
            photo_url: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=600&auto=format&fit=crop&q=80',
            biography: 'Prise en charge globale des adultes et des enfants. Suivi des pathologies chroniques et bilans.',
            is_verified: true,
            created_at: new Date().toISOString(),
        };
        const d2 = {
            id: 'doc-2',
            name: 'Dr. Karim Benali',
            specialty: 'Cardiologue',
            address: '10 Rue de la Paix',
            city: 'Paris',
            postal_code: '75002',
            latitude: 48.8698,
            longitude: 2.3301,
            phone: '01 40 20 89 77',
            email: 'dr.benali@medproximite.fr',
            rpps_number: '10008472910',
            diplomas: ['Ancien Interne des Hôpitaux de Paris', 'DIU Échocardiographie Doppler'],
            languages: ['Français', 'Arabe', 'Anglais'],
            rates_consultation: 75.0,
            rates_teleconsult: 60.0,
            sector: 2,
            is_conventioned: true,
            teleconsultation_available: true,
            photo_url: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=600&auto=format&fit=crop&q=80',
            biography: 'Cardiologie clinique, hypertension artérielle, épreuve d’effort et échographie cardiaque.',
            is_verified: true,
            created_at: new Date().toISOString(),
        };
        const d3 = {
            id: 'doc-3',
            name: 'Dr. Hélène Roussel',
            specialty: 'Dermatologue',
            address: '18 Rue Victor Hugo',
            city: 'Lyon',
            postal_code: '69002',
            latitude: 45.7538,
            longitude: 4.8315,
            phone: '04 72 32 11 00',
            email: 'dr.roussel@cabinetlyon.fr',
            rpps_number: '10009182374',
            diplomas: ['DES Dermatologie et Vénérologie', 'DU Dermoscopie'],
            languages: ['Français'],
            rates_consultation: 60.0,
            rates_teleconsult: 50.0,
            sector: 2,
            is_conventioned: true,
            teleconsultation_available: false,
            photo_url: 'https://images.unsplash.com/photo-1594824813583-04ef975d9333?w=600&auto=format&fit=crop&q=80',
            biography: 'Dépistage des tumeurs cutanées, dermatologie générale, acné, eczéma et psoriasis.',
            is_verified: true,
            created_at: new Date().toISOString(),
        };
        const d4 = {
            id: 'doc-4',
            name: 'Dr. Marc Legrand',
            specialty: 'Pédiatre',
            address: '5 Rue Paradis',
            city: 'Marseille',
            postal_code: '13001',
            latitude: 43.2933,
            longitude: 5.3768,
            phone: '04 91 33 44 55',
            email: 'dr.legrand@pediatrie-marseille.fr',
            rpps_number: '10001928374',
            diplomas: ['DES Pédiatrie', 'DIU Néonatologie'],
            languages: ['Français', 'Anglais'],
            rates_consultation: 38.0,
            rates_teleconsult: 35.0,
            sector: 1,
            is_conventioned: true,
            teleconsultation_available: true,
            photo_url: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=600&auto=format&fit=crop&q=80',
            biography: 'Suivi régulier du nourrisson, vaccinations, pédiatrie générale et urgences pédiatriques.',
            is_verified: true,
            created_at: new Date().toISOString(),
        };
        this.doctors.set(d1.id, d1);
        this.doctors.set(d2.id, d2);
        this.doctors.set(d3.id, d3);
        this.doctors.set(d4.id, d4);
        // 5. Horaires d'ouverture
        for (let day = 1; day <= 6; day++) {
            this.openingHours.push({
                id: `oh-p1-${day}`,
                entity_type: 'pharmacy',
                entity_id: 'pharma-1',
                day_of_week: day,
                open_morning: '08:30',
                close_morning: '12:30',
                open_afternoon: '14:00',
                close_afternoon: '19:30',
                is_closed: false,
            });
        }
        this.openingHours.push({
            id: 'oh-p1-0',
            entity_type: 'pharmacy',
            entity_id: 'pharma-1',
            day_of_week: 0,
            is_closed: true,
        });
        // Pharma 2 ouverte 7j/7 24h/24
        for (let day = 0; day <= 6; day++) {
            this.openingHours.push({
                id: `oh-p2-${day}`,
                entity_type: 'pharmacy',
                entity_id: 'pharma-2',
                day_of_week: day,
                open_morning: '00:00',
                close_morning: '12:00',
                open_afternoon: '12:00',
                close_afternoon: '23:59',
                is_closed: false,
            });
        }
        // Dr Sophie Martin
        for (let day = 1; day <= 5; day++) {
            this.openingHours.push({
                id: `oh-d1-${day}`,
                entity_type: 'doctor',
                entity_id: 'doc-1',
                day_of_week: day,
                open_morning: '09:00',
                close_morning: '12:30',
                open_afternoon: '14:00',
                close_afternoon: '18:30',
                is_closed: false,
            });
        }
        this.openingHours.push({
            id: 'oh-d1-6',
            entity_type: 'doctor',
            entity_id: 'doc-1',
            day_of_week: 6,
            open_morning: '09:00',
            close_morning: '12:00',
            is_closed: false,
        });
        this.openingHours.push({
            id: 'oh-d1-0',
            entity_type: 'doctor',
            entity_id: 'doc-1',
            day_of_week: 0,
            is_closed: true,
        });
        // 6. Créneaux de RDV (pour demain et après-demain)
        const now = new Date();
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const slotTimes = ['09:00', '09:30', '10:00', '10:30', '14:00', '14:30', '15:00', '16:00'];
        slotTimes.forEach((timeStr, idx) => {
            const [h, m] = timeStr.split(':').map(Number);
            const slotStart = new Date(tomorrow);
            slotStart.setHours(h, m, 0, 0);
            const slotEnd = new Date(slotStart);
            slotEnd.setMinutes(slotEnd.getMinutes() + 30);
            const slotId = `slot-d1-${idx + 1}`;
            this.slots.set(slotId, {
                id: slotId,
                doctor_id: 'doc-1',
                start_time: slotStart.toISOString(),
                end_time: slotEnd.toISOString(),
                is_teleconsult: idx % 2 === 1,
                status: 'available',
            });
        });
        // Créneaux pour Dr Benali
        slotTimes.slice(0, 4).forEach((timeStr, idx) => {
            const [h, m] = timeStr.split(':').map(Number);
            const slotStart = new Date(tomorrow);
            slotStart.setDate(slotStart.getDate() + 1);
            slotStart.setHours(h, m, 0, 0);
            const slotEnd = new Date(slotStart);
            slotEnd.setMinutes(slotEnd.getMinutes() + 45);
            const slotId = `slot-d2-${idx + 1}`;
            this.slots.set(slotId, {
                id: slotId,
                doctor_id: 'doc-2',
                start_time: slotStart.toISOString(),
                end_time: slotEnd.toISOString(),
                is_teleconsult: false,
                status: 'available',
            });
        });
        // 7. Avis
        this.reviews.set('rev-1', {
            id: 'rev-1',
            doctor_id: 'doc-1',
            patient_name: 'Julien M.',
            rating: 5,
            comment: "Médecin très à l'écoute, prend le temps d'expliquer les bilans. Ponctuelle et rassurante.",
            status: 'approved',
            created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
        });
        this.reviews.set('rev-2', {
            id: 'rev-2',
            doctor_id: 'doc-1',
            patient_name: 'Nathalie B.',
            rating: 5,
            comment: 'Cabinet propre, moderne et très bon contact avec les enfants. Recommandée à 100%.',
            status: 'approved',
            created_at: new Date(Date.now() - 86400000 * 7).toISOString(),
        });
        this.reviews.set('rev-3', {
            id: 'rev-3',
            doctor_id: 'doc-2',
            patient_name: 'Ahmed K.',
            rating: 5,
            comment: 'Explications limpides sur le traitement cardiaque. Équipement moderne sur place.',
            status: 'approved',
            created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
        });
    }
}
exports.db = new InMemoryDatabase();
