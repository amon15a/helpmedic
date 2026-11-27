import { db } from '../../db/database';
import { Appointment, AppointmentSlot } from '../../types';
import { notificationService } from '../notifications/notification.service';

export class AppointmentService {
  /**
   * Verrouillage anti-concurrence d'un créneau (Slot Locking)
   * Protège contre la double réservation simultanée
   */
  async lockSlot(slotId: string, durationSeconds: number = 300): Promise<AppointmentSlot> {
    const slot = db.slots.get(slotId);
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
    db.slots.set(slot.id, slot);

    return slot;
  }

  async bookAppointment(data: {
    slot_id: string;
    patient_id?: string;
    patient_name: string;
    patient_email: string;
    patient_phone: string;
    reason: string;
    is_teleconsult?: boolean;
  }): Promise<{ appointment: Appointment; slot: AppointmentSlot }> {
    const slot = db.slots.get(data.slot_id);
    if (!slot) {
      throw new Error('Créneau introuvable.');
    }

    if (slot.status === 'reserved') {
      throw new Error('Ce créneau est déjà réservé par un autre patient.');
    }

    const doctor = db.doctors.get(slot.doctor_id);
    if (!doctor) {
      throw new Error('Médecin introuvable.');
    }

    // Finaliser la réservation
    slot.status = 'reserved';
    slot.locked_until = undefined;
    db.slots.set(slot.id, slot);

    const appointmentId = `apt-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const appointment: Appointment = {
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

    db.appointments.set(appointmentId, appointment);

    // Envoi des notifications de confirmation (asynchrone)
    const dateFormatted = new Date(slot.start_time).toLocaleString('fr-FR', {
      dateStyle: 'full',
      timeStyle: 'short',
    });

    notificationService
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

  async cancelAppointment(
    appointmentId: string,
    reason?: string,
    userId?: string
  ): Promise<Appointment> {
    const apt = db.appointments.get(appointmentId);
    if (!apt) {
      throw new Error('Rendez-vous introuvable.');
    }

    // Si un utilisateur est connecté, vérifier ses droits
    if (userId && apt.patient_id && apt.patient_id !== userId) {
      const user = db.users.get(userId);
      if (user?.role !== 'admin' && user?.role !== 'doctor') {
        throw new Error('Non autorisé à annuler ce rendez-vous.');
      }
    }

    apt.status = 'cancelled';
    apt.cancellation_reason = reason || 'Annulé par le patient';
    db.appointments.set(apt.id, apt);

    // Libérer le créneau
    const slot = db.slots.get(apt.slot_id);
    if (slot) {
      slot.status = 'available';
      slot.locked_until = undefined;
      db.slots.set(slot.id, slot);
    }

    return apt;
  }

  async getPatientAppointments(patientEmailOrId: string): Promise<
    (Appointment & {
      doctor: { name: string; specialty: string; address: string; phone: string };
      slot: AppointmentSlot;
    })[]
  > {
    const list = Array.from(db.appointments.values()).filter(
      (a) =>
        a.patient_id === patientEmailOrId ||
        a.patient_email.toLowerCase() === patientEmailOrId.toLowerCase()
    );

    return list.map((apt) => {
      const doc = db.doctors.get(apt.doctor_id);
      const slot = db.slots.get(apt.slot_id);
      return {
        ...apt,
        doctor: {
          name: doc?.name || 'Dr.',
          specialty: doc?.specialty || 'Généraliste',
          address: doc ? `${doc.address}, ${doc.city}` : '',
          phone: doc?.phone || '',
        },
        slot: slot!,
      };
    });
  }
}

export const appointmentService = new AppointmentService();
