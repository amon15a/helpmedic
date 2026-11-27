"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.appointmentService = exports.AppointmentService = void 0;
const database_1 = require("../../db/database");
const notification_service_1 = require("../notifications/notification.service");
class AppointmentService {
    /**
     * Verrouillage anti-concurrence d'un créneau (Slot Locking)
     * Protège contre la double réservation simultanée
     */
    async lockSlot(slotId, durationSeconds = 300) {
        const slot = database_1.db.slots.get(slotId);
        if (!slot) {
            throw new Error('Créneau de consultation introuvable.');
        }
        const now = new Date();
        if (slot.status === 'reserved') {
            throw new Error('Ce créneau est déjà réservé par un autre patient.');
        }
        if (slot.status === 'locked' && slot.locked_until) {
            const lockExpires = new Date(slot.locked_until);
            if (lockExpires > now) {
                throw new Error('Ce créneau est temporairement réservé en cours de validation.');
            }
        }
        // Poser le verrou
        const lockExpiry = new Date(now.getTime() + durationSeconds * 1000);
        slot.status = 'locked';
        slot.locked_until = lockExpiry.toISOString();
        database_1.db.slots.set(slot.id, slot);
        return slot;
    }
    async bookAppointment(data) {
        const slot = database_1.db.slots.get(data.slot_id);
        if (!slot) {
            throw new Error('Créneau introuvable.');
        }
        if (slot.status === 'reserved') {
            throw new Error('Ce créneau est déjà réservé par un autre patient.');
        }
        const doctor = database_1.db.doctors.get(slot.doctor_id);
        if (!doctor) {
            throw new Error('Médecin introuvable.');
        }
        // Finaliser la réservation
        slot.status = 'reserved';
        slot.locked_until = undefined;
        database_1.db.slots.set(slot.id, slot);
        const appointmentId = `apt-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
        const appointment = {
            id: appointmentId,
            slot_id: slot.id,
            doctor_id: doctor.id,
            patient_id: data.patient_id,
            patient_name: data.patient_name,
            patient_email: data.patient_email,
            patient_phone: data.patient_phone,
            reason: data.reason,
            is_teleconsult: data.is_teleconsult ?? slot.is_teleconsult,
            status: 'confirmed',
            created_at: new Date().toISOString(),
        };
        database_1.db.appointments.set(appointmentId, appointment);
        // Envoi des notifications de confirmation (asynchrone)
        const dateFormatted = new Date(slot.start_time).toLocaleString('fr-FR', {
            dateStyle: 'full',
            timeStyle: 'short',
        });
        notification_service_1.notificationService
            .sendEmailAppointmentConfirmation({
            to: data.patient_email,
            patientName: data.patient_name,
            doctorName: doctor.name,
            dateFormatted,
            isTeleconsult: appointment.is_teleconsult,
        })
            .catch((err) => console.error('Erreur envoi email:', err));
        return { appointment, slot };
    }
    async cancelAppointment(appointmentId, reason, userId) {
        const apt = database_1.db.appointments.get(appointmentId);
        if (!apt) {
            throw new Error('Rendez-vous introuvable.');
        }
        // Si un utilisateur est connecté, vérifier ses droits
        if (userId && apt.patient_id && apt.patient_id !== userId) {
            const user = database_1.db.users.get(userId);
            if (user?.role !== 'admin' && user?.role !== 'doctor') {
                throw new Error('Non autorisé à annuler ce rendez-vous.');
            }
        }
        apt.status = 'cancelled';
        apt.cancellation_reason = reason || 'Annulé par le patient';
        database_1.db.appointments.set(apt.id, apt);
        // Libérer le créneau
        const slot = database_1.db.slots.get(apt.slot_id);
        if (slot) {
            slot.status = 'available';
            slot.locked_until = undefined;
            database_1.db.slots.set(slot.id, slot);
        }
        return apt;
    }
    async getPatientAppointments(patientEmailOrId) {
        const list = Array.from(database_1.db.appointments.values()).filter((a) => a.patient_id === patientEmailOrId ||
            a.patient_email.toLowerCase() === patientEmailOrId.toLowerCase());
        return list.map((apt) => {
            const doc = database_1.db.doctors.get(apt.doctor_id);
            const slot = database_1.db.slots.get(apt.slot_id);
            return {
                ...apt,
                doctor: {
                    name: doc?.name || 'Dr.',
                    specialty: doc?.specialty || 'Généraliste',
                    address: doc ? `${doc.address}, ${doc.city}` : '',
                    phone: doc?.phone || '',
                },
                slot: slot,
            };
        });
    }
}
exports.AppointmentService = AppointmentService;
exports.appointmentService = new AppointmentService();
