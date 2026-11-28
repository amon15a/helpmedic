import React from 'react';
import Link from 'next/link';
import { Pharmacy } from '../lib/types';
import { OpenBadge } from './OpenBadge';
import { MapPin, Phone, Navigation, ShieldCheck, Check } from 'lucide-react';

export function PharmacyCard({ pharmacy }: { pharmacy: Pharmacy }) {
  const googleMapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`;

  return (
    <div data-motion-card className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div>
            <h3 className="font-bold text-slate-900 text-lg leading-snug">
              {pharmacy.name}
            </h3>
            <p className="text-slate-600 text-sm flex items-center gap-1.5 mt-1">
              <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0" />
              <span>{pharmacy.address}, {pharmacy.postal_code} {pharmacy.city}</span>
            </p>
          </div>
          <OpenBadge status={pharmacy.realtime_status} />
        </div>

        {pharmacy.distance_km !== undefined && (
          <div className="inline-flex items-center gap-1 text-xs font-semibold text-medical-700 bg-medical-50 px-2 py-0.5 rounded-md mb-3">
            À {pharmacy.distance_km} km de votre position
          </div>
        )}

        {/* Services proposés */}
        <div className="flex flex-wrap gap-1.5 my-3">
          {pharmacy.services.slice(0, 3).map((service, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1 text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full"
            >
              <Check className="w-3 h-3 text-health-600" />
              {service}
            </span>
          ))}
          {pharmacy.services.length > 3 && (
            <span className="text-[11px] text-slate-400 self-center">
              +{pharmacy.services.length - 3} autres
            </span>
          )}
        </div>
      </div>

      <div className="border-t border-slate-100 pt-3 mt-2 flex items-center justify-between gap-2">
        <a
          href={`tel:${pharmacy.phone.replace(/\s+/g, '')}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-medical-600 bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-xl transition"
        >
          <Phone className="w-3.5 h-3.5" />
          {pharmacy.phone}
        </a>

        <a
          href={googleMapsDirectionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-health-600 hover:bg-health-700 px-3 py-2 rounded-xl transition shadow-sm"
        >
          <Navigation className="w-3.5 h-3.5" />
          Itinéraire
        </a>
      </div>
    </div>
  );
}
