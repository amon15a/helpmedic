"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.doctorService = exports.DoctorService = void 0;
const database_1 = require("../../db/database");
const schedule_service_1 = require("../schedules/schedule.service");
class DoctorService {
    async search(params) {
        let list = Array.from(database_1.db.doctors.values());
        const now = new Date();
        if (params.specialty) {
            const qSpec = params.specialty.toLowerCase().trim();
            list = list.filter((d) => d.specialty.toLowerCase().includes(qSpec));
        }
        if (params.city) {
            const qCity = params.city.toLowerCase().trim();
            list = list.filter((d) => d.city.toLowerCase().includes(qCity) ||
                d.postal_code.includes(qCity) ||
                d.address.toLowerCase().includes(qCity));
        }
        if (params.name) {
            const qName = params.name.toLowerCase().trim();
            list = list.filter((d) => d.name.toLowerCase().includes(qName));
        }
        if (params.max_rate !== undefined) {
            list = list.filter((d) => d.rates_consultation <= params.max_rate);
        }
        if (params.sector !== undefined) {
            list = list.filter((d) => d.sector === params.sector);
        }
        if (params.teleconsult_only) {
            list = list.filter((d) => d.teleconsultation_available);
        }
        if (params.conventioned_only) {
            list = list.filter((d) => d.is_conventioned);
        }
        // Enrichissement des fiches
        return list.map((doctor) => {
            // Calcul avis
            const docReviews = Array.from(database_1.db.reviews.values()).filter((r) => r.doctor_id === doctor.id && r.status === 'approved');
            const avgRating = docReviews.length > 0
                ? Math.round((docReviews.reduce((sum, r) => sum + r.rating, 0) / docReviews.length) * 10) / 10
                : 0;
            // Prochain créneau disponible
            const availableSlots = Array.from(database_1.db.slots.values())
                .filter((s) => s.doctor_id === doctor.id &&
                s.status === 'available' &&
                new Date(s.start_time) > now)
                .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
            const hours = database_1.db.openingHours.filter((oh) => oh.entity_type === 'doctor' && oh.entity_id === doctor.id);
            const realtime_status = schedule_service_1.scheduleService.calculateStatus(hours, now);
            return {
                ...doctor,
                average_rating: avgRating,
                reviews_count: docReviews.length,
                next_available_slot: availableSlots[0],
                realtime_status,
            };
        });
    }
    async getById(id) {
        const doctor = database_1.db.doctors.get(id);
        if (!doctor)
            return null;
        const now = new Date();
        const docReviews = Array.from(database_1.db.reviews.values()).filter((r) => r.doctor_id === doctor.id && r.status === 'approved');
        const avgRating = docReviews.length > 0
            ? Math.round((docReviews.reduce((sum, r) => sum + r.rating, 0) / docReviews.length) * 10) / 10
            : 0;
        const hours = database_1.db.openingHours.filter((oh) => oh.entity_type === 'doctor' && oh.entity_id === doctor.id);
        const availableSlots = Array.from(database_1.db.slots.values())
            .filter((s) => s.doctor_id === doctor.id &&
            s.status === 'available' &&
            new Date(s.start_time) > now)
            .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
        const realtime_status = schedule_service_1.scheduleService.calculateStatus(hours, now);
        return {
            ...doctor,
            average_rating: avgRating,
            reviews_count: docReviews.length,
            next_available_slot: availableSlots[0],
            realtime_status,
            reviews: docReviews,
            opening_hours: hours,
            available_slots: availableSlots,
        };
    }
    async submitReview(data) {
        const id = `rev-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
        const review = {
            id,
            doctor_id: data.doctor_id,
            patient_id: data.patient_id,
            patient_name: data.patient_name,
            rating: data.rating,
            comment: data.comment,
            status: 'pending', // Soumis à la modération obligatoire
            created_at: new Date().toISOString(),
        };
        database_1.db.reviews.set(id, review);
        return review;
    }
    async getPendingReviews() {
        return Array.from(database_1.db.reviews.values()).filter((r) => r.status === 'pending');
    }
    async moderateReview(reviewId, status) {
        const review = database_1.db.reviews.get(reviewId);
        if (!review)
            throw new Error('Avis non trouvé');
        review.status = status;
        database_1.db.reviews.set(review.id, review);
        return review;
    }
}
exports.DoctorService = DoctorService;
exports.doctorService = new DoctorService();
