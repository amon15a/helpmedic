'use client';

import React, { useState } from 'react';
import { Doctor, AppointmentSlot } from '../lib/types';
import { api } from '../lib/api';
import { Calendar, Clock, Video, CheckCircle, AlertCircle, X, Loader2, CreditCard } from 'lucide-react';

interface SlotPickerProps {
  doctor: Doctor;
  slots: AppointmentSlot[];
  onClose: () => void;
  onBookingSuccess?: () => void;
}

export function SlotPicker({ doctor, slots, onClose, onBookingSuccess }: SlotPickerProps) {
  const [selectedSlot, setSelectedSlot] = useState<AppointmentSlot | null>(null);
  const [isLocking, setIsLocking] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successData, setSuccessData] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [paymentStep, setPaymentStep] = useState(false);
  const [demoPaymentId, setDemoPaymentId] = useState<string | null>(null);

  // Champs formulaire
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');

  const handleSelectSlot = async (slot: AppointmentSlot) => {
    setErrorMessage(null);
    setIsLocking(true);
    try {
      await api.lockSlot(slot.id);
      setPaymentStep(false);
      setSelectedSlot(slot);
    } catch (err: any) {
      setErrorMessage(err.message || 'Ce créneau est momentanément indisponible.');
    } finally {
      setIsLocking(false);
    }
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) return;
    if (!paymentStep) {
      setPaymentStep(true);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await api.bookAppointment({
        slot_id: selectedSlot.id,
        patient_name: name,
        patient_email: email,
        patient_phone: phone,
        reason,
        is_teleconsult: selectedSlot.is_teleconsult,
      });

      setSuccessData(res.data);
      setDemoPaymentId(`DEMO-${Date.now().toString(36).toUpperCase()}`);
      if (onBookingSuccess) onBookingSuccess();
    } catch (err: any) {
      setErrorMessage(err.message || 'Impossible de finaliser la réservation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl overflow-hidden border border-slate-200">
        <div className="bg-medical-600 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Prendre rendez-vous</h2>
            <p className="text-xs text-medical-100">{doctor.name} · {doctor.specialty}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-medical-100 hover:text-white hover:bg-medical-700 transition"
            aria-label="Fermer la fenêtre de réservation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {successData ? (
            <div className="text-center py-6 space-y-4">
              <CheckCircle className="w-16 h-16 text-health-500 mx-auto animate-bounce" />
              <h3 className="text-xl font-bold text-slate-900">Demande envoyée au médecin</h3>
              {demoPaymentId && <p className="text-xs font-semibold text-amber-700">Simulation uniquement · aucun paiement encaissé · Référence {demoPaymentId}</p>}
              <p className="text-sm text-slate-600 leading-relaxed">
                Votre rendez-vous n’est confirmé qu’après l’approbation du médecin. Le résultat sera envoyé à <strong>{email}</strong>. Un SMS Twilio est prévu à l’heure du rendez-vous après approbation.
              </p>
              <button
                onClick={onClose}
                className="w-full py-2.5 bg-medical-600 text-white font-semibold rounded-xl hover:bg-medical-700 transition text-sm"
              >
                Fermer
              </button>
            </div>
          ) : !selectedSlot ? (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-medical-600" />
                Sélectionnez un créneau horaire disponible :
              </h3>

              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {slots.length === 0 ? (
                <p className="text-center text-sm text-slate-500 py-6">
                  Aucun créneau ouvert pour le moment.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
                  {slots.map((slot) => {
                    const dateObj = new Date(slot.start_time);
                    const timeStr = dateObj.toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    });
                    const dateStr = dateObj.toLocaleDateString('fr-FR', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                    });

                    return (
                      <button
                        key={slot.id}
                        disabled={isLocking}
                        onClick={() => handleSelectSlot(slot)}
                        className="flex flex-col items-start p-3 border border-slate-200 rounded-xl hover:border-medical-500 hover:bg-medical-50 transition text-left focus:ring-2 focus:ring-medical-500"
                      >
                        <span className="text-xs font-semibold text-slate-900 capitalize">{dateStr}</span>
                        <span className="text-sm font-bold text-medical-700 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3.5 h-3.5" />
                          {timeStr}
                        </span>
                        {slot.is_teleconsult && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 font-medium bg-emerald-50 px-1.5 py-0.5 rounded mt-1">
                            <Video className="w-2.5 h-2.5" />
                            Téléconsultation
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleConfirmBooking} className="space-y-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
                <div>
                  <span className="text-slate-500">Créneau réservé : </span>
                  <strong className="text-slate-900">
                    {new Date(selectedSlot.start_time).toLocaleString('fr-FR', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => { setSelectedSlot(null); setPaymentStep(false); }}
                  className="text-medical-600 font-semibold hover:underline"
                >
                  Changer
                </button>
              </div>

              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {!paymentStep && <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nom et prénom du patient *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex : Claire Dubois"
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-medical-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="claire@exemple.fr"
                    className="w-full text-sm px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-medical-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Téléphone mobile *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+216 22 607 028 ou +33 6 12 34 56 78"
                    className="w-full text-sm px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-medical-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Motif de la consultation *
                </label>
                <input
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Ex : Consultation générale, bilan de contrôle..."
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-medical-500 outline-none"
                />
              </div>

              <p className="text-[11px] text-slate-500 leading-tight">
                🔒 Données médicales sécurisées (HDS). En validant, vous acceptez de recevoir des notifications de rappel par email et SMS.
              </p>

              <button
                type="submit"
                className="w-full py-2.5 bg-medical-600 text-white font-semibold rounded-xl hover:bg-medical-700 transition text-sm shadow-sm"
              >
                Continuer vers le paiement simulé
              </button>
              </>}

              {paymentStep && <div className="space-y-4 rounded-2xl border border-amber-300 bg-amber-50 p-4">
                <div className="flex items-center gap-2 font-semibold text-slate-900"><CreditCard className="h-5 w-5 text-medical-600" />Paiement simulé</div>
                <p className="text-xs text-amber-900">Mode démonstration : aucun paiement réel ne sera effectué. Le médecin doit approuver la demande. Ne saisissez pas de numéro de carte.</p>
                <div className="flex justify-between rounded-xl bg-white p-3 text-sm"><span>Consultation {selectedSlot.is_teleconsult ? '(téléconsultation)' : '(cabinet)'}</span><strong>{(selectedSlot.is_teleconsult ? doctor.rates_teleconsult : doctor.rates_consultation).toFixed(2)} €</strong></div>
                <div className="flex gap-2"><button type="button" onClick={() => setPaymentStep(false)} className="w-1/3 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold">Retour</button><button type="submit" disabled={isSubmitting} className="flex-1 rounded-xl bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">{isSubmitting ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : 'Confirmer la demande (sans débit)'}</button></div>
              </div>}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
