'use client';

import React, { useState, useEffect } from 'react';
import { Pharmacy } from '../../lib/types';
import { api } from '../../lib/api';
import { PharmacyCard } from '../../components/PharmacyCard';
import { LeafletMap } from '../../components/LeafletMap';
import { SchemaOrg } from '../../components/SchemaOrg';
import { Search, MapPin, Locate, ShieldAlert, Clock, Filter, Loader2 } from 'lucide-react';

export default function PharmaciesPage() {
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [loading, setLoading] = useState(true);
  const [cityQuery, setCityQuery] = useState('Gafsa');
  const [searchedCity, setSearchedCity] = useState('Gafsa');
  const [onDutyOnly, setOnDutyOnly] = useState(false);
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [selectedService, setSelectedService] = useState('');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [viewMode, setViewMode] = useState<'both' | 'list' | 'map'>('both');

  const fetchPharmacies = async () => {
    setLoading(true);
    try {
      const res = await api.getPharmacies({
        latitude: userLocation?.lat,
        longitude: userLocation?.lng,
        city: searchedCity || undefined,
        on_duty_only: onDutyOnly || undefined,
        open_now_only: openNowOnly || undefined,
        service: selectedService || undefined,
      });
      setPharmacies(res.data);
    } catch (err) {
      console.error('Erreur chargement pharmacies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPharmacies();
  }, [onDutyOnly, openNowOnly, selectedService, userLocation, searchedCity]);

  const handleGeolocate = () => {
    setCityQuery('');
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        (err) => {
          alert('Impossible d’accéder à votre position. Veuillez saisir votre ville manuellement.');
        }
      );
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUserLocation(null); // Ne pas contraindre par le GPS d'une autre ville
    setSearchedCity(cityQuery.trim());
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* En-tête */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Pharmacies de proximité & Gardes
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            Trouvez les officines ouvertes en temps réel, dimanches et nuits comprises.
          </p>
        </div>

        {/* Boutons d'affichage (Mobile) */}
        <div className="flex md:hidden items-center bg-slate-100 p-1 rounded-xl self-start text-xs font-semibold">
          <button
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 rounded-lg transition ${viewMode === 'list' ? 'bg-white shadow text-slate-900' : 'text-slate-600'}`}
          >
            Liste
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`px-3 py-1.5 rounded-lg transition ${viewMode === 'map' ? 'bg-white shadow text-slate-900' : 'text-slate-600'}`}
          >
            Carte
          </button>
        </div>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="Ville, code postal ou adresse (ex : Gafsa, Tunis, Sfax)..."
              className="w-full text-sm pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-medical-500 outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleGeolocate}
            className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-4 py-2.5 rounded-xl transition"
          >
            <Locate className="w-4 h-4 text-medical-600" />
            Me géolocaliser
          </button>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-medical-600 hover:bg-medical-700 px-6 py-2.5 rounded-xl transition shadow-sm"
          >
            Rechercher
          </button>
        </form>

        {/* Filtres rapides */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          <button
            type="button"
            onClick={() => setOnDutyOnly(!onDutyOnly)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold border transition ${
              onDutyOnly
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            De garde uniquement
          </button>

          <button
            type="button"
            onClick={() => setOpenNowOnly(!openNowOnly)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold border transition ${
              openNowOnly
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Ouvertes maintenant
          </button>

          <select
            value={selectedService}
            onChange={(e) => setSelectedService(e.target.value)}
            className="px-3 py-1.5 rounded-full border border-slate-300 bg-white text-slate-700 font-medium outline-none"
          >
            <option value="">Tous les services</option>
            <option value="Vaccination">Vaccination</option>
            <option value="Tests">Tests antigéniques</option>
            <option value="Orthopédie">Orthopédie & Matériel</option>
            <option value="Téléconsultation">Téléconsultation assistée</option>
          </select>
        </div>
      </div>

      {/* Contenu principal (Grid Liste + Carte) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Liste des pharmacies */}
        <div
          className={`space-y-4 lg:col-span-6 xl:col-span-5 ${
            viewMode === 'map' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>{pharmacies.length} établissement(s) trouvé(s)</span>
            {userLocation && <span className="text-medical-600 font-semibold">Trier par proximité</span>}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 text-medical-600 animate-spin" />
            </div>
          ) : pharmacies.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-2">
              <p className="font-bold text-slate-700 text-sm">Aucune pharmacie ne correspond à vos filtres.</p>
              <p className="text-xs text-slate-500">Essayez d’élargir votre recherche ou de désactiver certains filtres.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pharmacies.map((pharmacy) => (
                <div key={pharmacy.id}>
                  <PharmacyCard pharmacy={pharmacy} />
                  <SchemaOrg
                    type="Pharmacy"
                    data={{
                      name: pharmacy.name,
                      address: pharmacy.address,
                      city: pharmacy.city,
                      postalCode: pharmacy.postal_code,
                      phone: pharmacy.phone,
                      latitude: pharmacy.latitude,
                      longitude: pharmacy.longitude,
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Carte Leaflet interactive */}
        <div
          className={`lg:col-span-6 xl:col-span-7 sticky top-20 h-[620px] ${
            viewMode === 'list' ? 'hidden lg:block' : 'block'
          }`}
        >
          <LeafletMap
            pharmacies={pharmacies}
            userLat={userLocation?.lat ?? pharmacies[0]?.latitude ?? 34.425}
            userLng={userLocation?.lng ?? pharmacies[0]?.longitude ?? 8.7842}
          />
        </div>
      </div>
    </div>
  );
}
