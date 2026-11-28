import { db } from '../../db/database';
import { Appointment, AppointmentSlot } from '../../types';
import { notificationService } from '../notifications/notification.service';
import { googleCalendarService } from '../calendar/google-calendar.service';
import jwt from 'jsonwebtoken';
import { ENV } from '../../config/env';

export class AppointmentService {
  private readonly smsReminderTimers = new Map<string, NodeJS.Timeout>();
  private readonly maxTimerDelay = 2_147_000_000;
  private readonly bookingSlotIds = new Set<string>();

  private scheduleSmsReminder(appointmentId: string, reminderTime: number): void {
    const delay = Math.max(0, Math.min(reminderTime - Date.now(), this.maxTimerDelay));
    const timer = setTimeout(() => {
      const appointment = db.appointments.get(appointmentId);
      if (!appointment || appointment.status !== 'confirmed') {
        this.smsReminderTimers.delete(appointmentId);
        return;
      }

      if (reminderTime > Date.now()) {
        this.scheduleSmsReminder(appointmentId, reminderTime);
        return;
      }

      this.smsReminderTimers.delete(appointmentId);
      const slot = db.slots.get(appointment.slot_id);
      const doctor = db.doctors.get(appointment.doctor_id);
      if (!slot || !doctor) return;

      const dateFormatted = new Date(slot.start_time).toLocaleString('fr-FR', {
        dateStyle: 'full',
        timeStyle: 'short',
      });
      notificationService.sendSmsReminder({
        to: appointment.patient_phone,
        patientName: appointment.patient_name,
        doctorName: doctor.name,
        dateFormatted,
      }).catch((err) => console.error('Erreur envoi SMS rappel:', err));
    }, delay);

    this.smsReminderTimers.set(appointmentId, timer);
  }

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

    // Si le créneau était verrouillé et que le verrou a expiré, on le libère avant de réserver
    if (slot.status === 'locked' && slot.locked_until) {
      const lockExpires = new Date(slot.locked_until);
      if (lockExpires < new Date()) {
        // Verrou expiré → on peut quand même réserver (l'utilisateur a mis trop de temps)
        slot.status = 'available';
      }
      // Si le verrou est encore valide → c'est normal, c'est l'utilisateur qui vient de verrouiller,
      // on laisse passer (le verrou "appartient" au client qui l'a posé)
    }

    if (slot.status === 'locked' && slot.locked_until) {
      const lockExpires = new Date(slot.locked_until);
      if (lockExpires > now) {
        throw new Error('Ce créneau est temporairement réservé en cours de validation.');
      }
      // Verrou expiré → on remet à disponible pour pouvoir reverrouiller
      slot.status = 'available';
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
    if (this.bookingSlotIds.has(data.slot_id)) throw new Error('Ce créneau est en cours de confirmation par un autre patient.');
    this.bookingSlotIds.add(data.slot_id);
    try {
      return await this.bookAppointmentWithSlotLock(data);
    } finally {
      this.bookingSlotIds.delete(data.slot_id);
    }
  }

  private async bookAppointmentWithSlotLock(data: {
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

    // Si le créneau était verrouillé et que le verrou a expiré, on le libère avant de réserver
    if (slot.status === 'locked' && slot.locked_until) {
      const lockExpires = new Date(slot.locked_until);
      if (lockExpires < new Date()) {
        // Verrou expiré → on peut quand même réserver (l'utilisateur a mis trop de temps)
        slot.status = 'available';
      }
      // Si le verrou est encore valide → c'est normal, c'est l'utilisateur qui vient de verrouiller,
      // on laisse passer (le verrou "appartient" au client qui l'a posé)
    }

    const doctor = db.doctors.get(slot.doctor_id);
    if (!doctor) {
      throw new Error('Médecin introuvable.');
    }
    if (!doctor.email) throw new Error('Le médecin doit ajouter un email de contact avant de recevoir des demandes de rendez-vous.');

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
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    try {
      if (doctor.user_id) {
        appointment.google_calendar_event_id = await googleCalendarService.createAppointmentEvent(doctor.user_id, {
          appointmentId,
          doctorName: doctor.name,
          patientEmail: data.patient_email,
          startTime: slot.start_time,
          endTime: slot.end_time,
          isTeleconsult: appointment.is_teleconsult,
        });
      }
    } catch (error) {
      slot.status = 'available';
      slot.locked_until = undefined;
      db.slots.set(slot.id, slot);
      throw new Error(`Impossible d’ajouter ce créneau au Google Calendar du médecin : ${error instanceof Error ? error.message : 'erreur inconnue'}`);
    }

    slot.status = 'reserved';
    slot.locked_until = undefined;
    db.slots.set(slot.id, slot);
    db.appointments.set(appointmentId, appointment);

    const approvalToken = jwt.sign(
      { purpose: 'appointment-approval', appointmentId, doctorId: doctor.id },
      ENV.JWT_SECRET,
      { expiresIn: '48h' }
    );
    const approvalUrl = `${ENV.FRONTEND_URL}/rendez-vous/approbation?token=${encodeURIComponent(approvalToken)}`;
    const dateFormatted = new Date(slot.start_time).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Tunis' });
    const emailSent = await notificationService.sendEmailAppointmentApprovalRequest({
      to: doctor.email,
      doctorName: doctor.name,
      patientName: data.patient_name,
      patientPhone: data.patient_phone,
      dateFormatted,
      isTeleconsult: appointment.is_teleconsult,
      approveUrl: `${approvalUrl}&decision=approved`,
      declineUrl: `${approvalUrl}&decision=declined`,
    });
    if (!emailSent) {
      db.appointments.delete(appointmentId);
      slot.status = 'available';
      db.slots.set(slot.id, slot);
      if (appointment.google_calendar_event_id && doctor.user_id) {
        await googleCalendarService.setAppointmentEventStatus(doctor.user_id, appointment.google_calendar_event_id, false).catch(() => undefined);
      }
      throw new Error('La demande n’a pas été envoyée au médecin. Vérifiez la configuration SendGrid et son adresse email.');
    }

    return { appointment, slot };
  }

  async decideAppointment(token: string, decision: 'approved' | 'declined'): Promise<Appointment> {
    const claims = jwt.verify(token, ENV.JWT_SECRET) as { purpose?: string; appointmentId?: string; doctorId?: string };
    if (claims.purpose !== 'appointment-approval' || !claims.appointmentId || !claims.doctorId) {
      throw new Error('Lien d’approbation invalide.');
    }
    const appointment = db.appointments.get(claims.appointmentId);
    if (!appointment || appointment.doctor_id !== claims.doctorId) throw new Error('Demande de rendez-vous introuvable.');
    if (appointment.status !== 'pending') throw new Error('Cette demande a déjà reçu une réponse.');
    const doctor = db.doctors.get(appointment.doctor_id);
    const slot = db.slots.get(appointment.slot_id);
    if (!doctor || !slot) throw new Error('Fiche médecin ou créneau introuvable.');

    const dateFormatted = new Date(slot.start_time).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Tunis' });
    if (decision === 'approved') {
      if (appointment.google_calendar_event_id && doctor.user_id) {
        await googleCalendarService.setAppointmentEventStatus(doctor.user_id, appointment.google_calendar_event_id, true, appointment.patient_email);
      }
      appointment.status = 'confirmed';
      db.appointments.set(appointment.id, appointment);
      this.scheduleSmsReminder(appointment.id, new Date(slot.start_time).getTime());
      await notificationService.sendEmailAppointmentConfirmation({
        to: appointment.patient_email,
        patientName: appointment.patient_name,
        doctorName: doctor.name,
        dateFormatted,
        isTeleconsult: appointment.is_teleconsult,
      });
    } else {
      if (appointment.google_calendar_event_id && doctor.user_id) {
        await googleCalendarService.setAppointmentEventStatus(doctor.user_id, appointment.google_calendar_event_id, false);
      }
      appointment.status = 'cancelled';
      appointment.cancellation_reason = 'Demande refusée par le médecin';
      slot.status = 'available';
      slot.locked_until = undefined;
      db.slots.set(slot.id, slot);
      db.appointments.set(appointment.id, appointment);
      await notificationService.sendEmailAppointmentDeclined({
        to: appointment.patient_email,
        patientName: appointment.patient_name,
        doctorName: doctor.name,
        dateFormatted,
      });
    }
    return appointment;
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

    const doctor = db.doctors.get(apt.doctor_id);
    if (apt.google_calendar_event_id && doctor?.user_id) {
      await googleCalendarService.setAppointmentEventStatus(doctor.user_id, apt.google_calendar_event_id, false);
    }

    apt.status = 'cancelled';
    apt.cancellation_reason = reason || 'Annulé par le patient';
    db.appointments.set(apt.id, apt);
    const reminderTimer = this.smsReminderTimers.get(apt.id);
    if (reminderTimer) {
      clearTimeout(reminderTimer);
      this.smsReminderTimers.delete(apt.id);
    }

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
