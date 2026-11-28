'use client';

import React, { useState, useEffect } from 'react';
import { Doctor, AppointmentSlot } from '../../lib/types';
import { api } from '../../lib/api';
import { DoctorCard } from '../../components/DoctorCard';
import { SlotPicker } from '../../components/SlotPicker';
import { SchemaOrg } from '../../components/SchemaOrg';
import { Search, Stethoscope, Video, Filter, Loader2, Calendar } from 'lucide-react';

export default function MedecinsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtres
  const [queryName, setQueryName] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [selectedCity, setSelectedCity] = useState('Gafsa');
  const [teleconsultOnly, setTeleconsultOnly] = useState(false);
  const [sectorFilter, setSectorFilter] = useState<1 | 2 | undefined>(undefined);
  const [maxRate, setMaxRate] = useState<number | undefined>(undefined);

  // État réservation de créneau
  const [selectedDoctorForBooking, setSelectedDoctorForBooking] = useState<Doctor | null>(null);
  const [doctorSlots, setDoctorSlots] = useState<AppointmentSlot[]>([]);

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const res = await api.getDoctors({
        name: queryName || undefined,
        specialty: selectedSpecialty || undefined,
        city: selectedCity || undefined,
        teleconsult_only: teleconsultOnly || undefined,
        sector: sectorFilter,
        max_rate: maxRate,
      });
      setDoctors(res.data);
    } catch (err) {
      console.error('Erreur chargement médecins:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, [selectedSpecialty, teleconsultOnly, sectorFilter, maxRate]);

  const handleOpenBooking = async (doctor: Doctor) => {
    setSelectedDoctorForBooking(doctor);
    try {
      const docDetails = await api.getDoctorById(doctor.id);
      setDoctorSlots(docDetails.data.available_slots || []);
    } catch (err) {
      setDoctorSlots([]);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Annuaire des Professionnels de Santé & RDV
        </h1>
        <p className="text-slate-600 text-sm mt-1">
          Prenez rendez-vous en ligne avec des médecins conventionnés au cabinet ou en téléconsultation.
        </p>
      </div>

      {/* Barre de recherche multi-critères */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchDoctors();
          }}
          className="grid grid-cols-1 md:grid-cols-3 gap-3"
        >
          <div className="relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={queryName}
              onChange={(e) => setQueryName(e.target.value)}
              placeholder="Nom du médecin (ex : Dr. Martin)..."
              className="w-full text-sm pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-medical-500 outline-none"
            />
          </div>

          <div>
            <select
              value={selectedSpecialty}
              onChange={(e) => setSelectedSpecialty(e.target.value)}
              className="w-full text-sm px-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-medical-500 outline-none bg-white text-slate-700"
            >
              <option value="">Toutes les spécialités</option>
              <option value="Médecin généraliste">Médecin généraliste</option>
              <option value="Cardiologue">Cardiologue</option>
              <option value="Dermatologue">Dermatologue</option>
              <option value="Pédiatre">Pédiatre</option>
              <option value="Ophtalmologue">Ophtalmologue</option>
              <option value="Gynécologue">Gynécologue</option>
            </select>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              placeholder="Ville (Gafsa, Tunis, Sfax...)"
              className="w-full text-sm px-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-medical-500 outline-none"
            />
            <button
              type="submit"
              className="px-6 py-2.5 bg-medical-600 hover:bg-medical-700 text-white text-xs font-semibold rounded-xl transition shadow-sm"
            >
              Filtrer
            </button>
          </div>
        </form>

        {/* Filtres secondaires */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 text-xs">
          <button
            type="button"
            onClick={() => setTeleconsultOnly(!teleconsultOnly)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold border transition ${
              teleconsultOnly
                ? 'bg-medical-600 text-white border-medical-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            Téléconsultation possible
          </button>

          <button
            type="button"
            onClick={() => setSectorFilter(sectorFilter === 1 ? undefined : 1)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold border transition ${
              sectorFilter === 1
                ? 'bg-medical-600 text-white border-medical-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Secteur 1 (Sans dépassement)
          </button>

          <button
            type="button"
            onClick={() => setSectorFilter(sectorFilter === 2 ? undefined : 2)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold border transition ${
              sectorFilter === 2
                ? 'bg-medical-600 text-white border-medical-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Secteur 2 (Honoraires libres)
          </button>
        </div>
      </div>

      {/* Liste des résultats */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
          <span>{doctors.length} praticien(s) disponible(s)</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-medical-600 animate-spin" />
          </div>
        ) : doctors.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-2">
            <p className="font-bold text-slate-800 text-base">Aucun médecin ne correspond à votre recherche.</p>
            <p className="text-xs text-slate-500">Essayez de retirer certains critères de filtre.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {doctors.map((doctor) => (
              <div key={doctor.id}>
                <DoctorCard doctor={doctor} onSelectSlot={handleOpenBooking} />
                <SchemaOrg
                  type="Physician"
                  data={{
                    name: doctor.name,
                    specialty: doctor.specialty,
                    address: doctor.address,
                    city: doctor.city,
                    postalCode: doctor.postal_code,
                    phone: doctor.phone,
                    latitude: doctor.latitude,
                    longitude: doctor.longitude,
                    priceRange: `Dès ${doctor.rates_consultation} €`,
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Drawer / Modal de réservation de créneau */}
      {selectedDoctorForBooking && (
        <SlotPicker
          doctor={selectedDoctorForBooking}
          slots={doctorSlots}
          onClose={() => setSelectedDoctorForBooking(null)}
          onBookingSuccess={() => {
            fetchDoctors();
          }}
        />
      )}
    </div>
  );
}
