"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.scheduleService = exports.ScheduleService = void 0;
class ScheduleService {
    /**
     * Calcule le statut en temps réel (Ouvert / Fermé / Ferme bientôt / De garde)
     * pour un praticien ou une pharmacie à une date/heure donnée.
     */
    calculateStatus(openingHours, referenceDate = new Date(), activeDuty) {
        // Si la pharmacie est actuellement en garde active
        if (activeDuty) {
            const dutyDateStr = activeDuty.duty_date;
            const refDateStr = referenceDate.toISOString().split('T')[0];
            if (dutyDateStr === refDateStr) {
                return {
                    isOpen: true,
                    statusText: 'De garde actuellement (Urgences)',
                    badgeVariant: 'duty',
                    isDutyActive: true,
                };
            }
        }
        if (!openingHours || openingHours.length === 0) {
            return {
                isOpen: false,
                statusText: 'Horaires non renseignés',
                badgeVariant: 'closed',
            };
        }
        const dayOfWeek = referenceDate.getDay(); // 0 = Dimanche, 1 = Lundi, ...
        const currentMinutes = referenceDate.getHours() * 60 + referenceDate.getMinutes();
        // Recherche de l'horaire pour aujourd'hui
        const todaySchedule = openingHours.find((h) => h.day_of_week === dayOfWeek);
        if (!todaySchedule || todaySchedule.is_closed) {
            const nextOpen = this.findNextOpening(openingHours, dayOfWeek);
            return {
                isOpen: false,
                statusText: `Fermé aujourd'hui${nextOpen ? ` · Ouvre ${nextOpen}` : ''}`,
                badgeVariant: 'closed',
                nextOpening: nextOpen,
            };
        }
        // Convertit "HH:MM" en minutes depuis minuit
        const toMinutes = (timeStr) => {
            if (!timeStr)
                return null;
            const [h, m] = timeStr.split(':').map(Number);
            return h * 60 + m;
        };
        const mOpen = toMinutes(todaySchedule.open_morning);
        const mClose = toMinutes(todaySchedule.close_morning);
        const aOpen = toMinutes(todaySchedule.open_afternoon);
        const aClose = toMinutes(todaySchedule.close_afternoon);
        // Cas 1 : Créneau du matin
        if (mOpen !== null && mClose !== null && currentMinutes >= mOpen && currentMinutes < mClose) {
            const remainingMinutes = mClose - currentMinutes;
            if (remainingMinutes <= 30) {
                return {
                    isOpen: true,
                    statusText: `Ferme bientôt (à ${todaySchedule.close_morning})`,
                    badgeVariant: 'closing_soon',
                };
            }
            return {
                isOpen: true,
                statusText: `Ouvert jusqu'à ${todaySchedule.close_morning}`,
                badgeVariant: 'open',
            };
        }
        // Cas 2 : Pause déjeuner (entre matin et après-midi)
        if (mClose !== null &&
            aOpen !== null &&
            currentMinutes >= mClose &&
            currentMinutes < aOpen) {
            return {
                isOpen: false,
                statusText: `Fermé · Réouverture à ${todaySchedule.open_afternoon}`,
                badgeVariant: 'closed',
                nextOpening: `à ${todaySchedule.open_afternoon}`,
            };
        }
        // Cas 3 : Créneau de l'après-midi
        if (aOpen !== null && aClose !== null && currentMinutes >= aOpen && currentMinutes < aClose) {
            const remainingMinutes = aClose - currentMinutes;
            if (remainingMinutes <= 30) {
                return {
                    isOpen: true,
                    statusText: `Ferme bientôt (à ${todaySchedule.close_afternoon})`,
                    badgeVariant: 'closing_soon',
                };
            }
            return {
                isOpen: true,
                statusText: `Ouvert jusqu'à ${todaySchedule.close_afternoon}`,
                badgeVariant: 'open',
            };
        }
        // Cas 4 : Avant l'ouverture du matin
        if (mOpen !== null && currentMinutes < mOpen) {
            return {
                isOpen: false,
                statusText: `Fermé · Ouvre à ${todaySchedule.open_morning}`,
                badgeVariant: 'closed',
                nextOpening: `aujourd'hui à ${todaySchedule.open_morning}`,
            };
        }
        // Cas 5 : Après la fermeture de la journée
        const nextOpen = this.findNextOpening(openingHours, dayOfWeek);
        return {
            isOpen: false,
            statusText: `Fermé pour la journée${nextOpen ? ` · Ouvre ${nextOpen}` : ''}`,
            badgeVariant: 'closed',
            nextOpening: nextOpen,
        };
    }
    findNextOpening(openingHours, currentDay) {
        const dayNames = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
        for (let offset = 1; offset <= 7; offset++) {
            const nextDay = (currentDay + offset) % 7;
            const sched = openingHours.find((h) => h.day_of_week === nextDay && !h.is_closed);
            if (sched && (sched.open_morning || sched.open_afternoon)) {
                const time = sched.open_morning || sched.open_afternoon;
                if (offset === 1)
                    return `demain à ${time}`;
                return `${dayNames[nextDay]} à ${time}`;
            }
        }
        return undefined;
    }
}
exports.ScheduleService = ScheduleService;
exports.scheduleService = new ScheduleService();
