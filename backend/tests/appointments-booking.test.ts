import { appointmentService } from '../src/modules/appointments/appointment.service';
import { db } from '../src/db/database';

describe('Module 2 & 3 - Prise de Rendez-vous & Anti-Concurrence', () => {
  const testSlotId = 'slot-test-unique-1';

  beforeEach(() => {
    // Création d'un créneau de test frais
    db.slots.set(testSlotId, {
      id: testSlotId,
      doctor_id: 'doc-1',
      start_time: new Date(Date.now() + 86400000).toISOString(),
      end_time: new Date(Date.now() + 86400000 + 1800000).toISOString(),
      is_teleconsult: false,
      status: 'available',
    });
  });

  it('permet de poser un verrou temporaire (Slot Lock) sur un créneau libre', async () => {
    const lockedSlot = await appointmentService.lockSlot(testSlotId, 60);
    expect(lockedSlot.status).toBe('locked');
    expect(lockedSlot.locked_until).toBeDefined();
  });

  it('empêche un second utilisateur de réserver un créneau déjà verrouillé ou réservé', async () => {
    // Premier utilisateur réserve le créneau
    await appointmentService.bookAppointment({
      slot_id: testSlotId,
      patient_name: 'Jean Dupont',
      patient_email: 'jean@dupont.fr',
      patient_phone: '0612345678',
      reason: 'Consultation annuelle',
    });

    // Deuxième tentative concurrente sur le même créneau -> doit échouer
    await expect(
      appointmentService.bookAppointment({
        slot_id: testSlotId,
        patient_name: 'Alice Martin',
        patient_email: 'alice@martin.fr',
        patient_phone: '0698765432',
        reason: 'Renouvellement ordonnance',
      })
    ).rejects.toThrow('déjà réservé');
  });

  it('permet d\'annuler un rendez-vous et libère automatiquement le créneau', async () => {
    const booking = await appointmentService.bookAppointment({
      slot_id: testSlotId,
      patient_name: 'Paul Durand',
      patient_email: 'paul@durand.fr',
      patient_phone: '0611223344',
      reason: 'Bilan de santé',
    });

    expect(booking.appointment.status).toBe('confirmed');

    // Annulation
    const cancelled = await appointmentService.cancelAppointment(
      booking.appointment.id,
      'Imprévu professionnel'
    );
    expect(cancelled.status).toBe('cancelled');

    // Vérifier que le créneau est redevenu disponible
    const freedSlot = db.slots.get(testSlotId);
    expect(freedSlot?.status).toBe('available');
  });
});
