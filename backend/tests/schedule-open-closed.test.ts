import { scheduleService } from '../src/modules/schedules/schedule.service';
import { OpeningHour } from '../src/types';

describe('Module 3 - Calcul Temps Réel Ouvert / Fermé', () => {
  const standardSchedule: OpeningHour[] = [
    {
      id: '1',
      entity_type: 'pharmacy',
      entity_id: 'pharma-test',
      day_of_week: 1, // Lundi
      open_morning: '08:30',
      close_morning: '12:30',
      open_afternoon: '14:00',
      close_afternoon: '19:30',
      is_closed: false,
    },
    {
      id: '2',
      entity_type: 'pharmacy',
      entity_id: 'pharma-test',
      day_of_week: 0, // Dimanche
      is_closed: true,
    },
  ];

  it('indique "Ouvert" pendant le créneau du matin (Lundi 10h00)', () => {
    // Créer une date un lundi à 10h00 (2025-03-03 est un lundi)
    const mondayMorning = new Date('2025-03-03T10:00:00');
    const status = scheduleService.calculateStatus(standardSchedule, mondayMorning);

    expect(status.isOpen).toBe(true);
    expect(status.badgeVariant).toBe('open');
    expect(status.statusText).toContain("Ouvert jusqu'à 12:30");
  });

  it('indique "Ferme bientôt" 15 minutes avant la fermeture du matin (Lundi 12h15)', () => {
    const mondayNearClose = new Date('2025-03-03T12:15:00');
    const status = scheduleService.calculateStatus(standardSchedule, mondayNearClose);

    expect(status.isOpen).toBe(true);
    expect(status.badgeVariant).toBe('closing_soon');
    expect(status.statusText).toContain('Ferme bientôt');
  });

  it('indique "Fermé · Réouverture à 14h00" pendant la pause déjeuner (Lundi 13h15)', () => {
    const mondayLunch = new Date('2025-03-03T13:15:00');
    const status = scheduleService.calculateStatus(standardSchedule, mondayLunch);

    expect(status.isOpen).toBe(false);
    expect(status.badgeVariant).toBe('closed');
    expect(status.statusText).toContain('Réouverture à 14:00');
  });

  it('indique "Fermé aujourd\'hui" le dimanche avec calcul de prochaine ouverture', () => {
    const sunday = new Date('2025-03-02T15:00:00'); // Dimanche
    const status = scheduleService.calculateStatus(standardSchedule, sunday);

    expect(status.isOpen).toBe(false);
    expect(status.badgeVariant).toBe('closed');
    expect(status.statusText).toContain("Fermé aujourd'hui");
  });

  it('applique le statut prioritaire "De garde" si une garde active est assignée', () => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    const status = scheduleService.calculateStatus(standardSchedule, now, {
      id: 'duty-test',
      pharmacy_id: 'pharma-test',
      region: 'Île-de-France',
      duty_date: todayStr,
      start_time: '20:00:00',
      end_time: '08:00:00',
      is_night_duty: true,
      is_sunday_duty: false,
    });

    expect(status.isOpen).toBe(true);
    expect(status.badgeVariant).toBe('duty');
    expect(status.statusText).toContain('De garde');
  });
});
