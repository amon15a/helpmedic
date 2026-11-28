import React from 'react';
import Link from 'next/link';
import { Doctor } from '../lib/types';
import { OpenBadge } from './OpenBadge';
import { Star, Video, Calendar, ShieldCheck, MapPin } from 'lucide-react';

export function DoctorCard({
  doctor,
  onSelectSlot,
}: {
  doctor: Doctor;
  onSelectSlot?: (doctor: Doctor) => void;
}) {
  return (
    <div data-motion-card className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start gap-4 mb-3">
          <img
            src={doctor.photo_url || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150'}
            alt={doctor.name}
            className="w-16 h-16 rounded-2xl object-cover border border-slate-200 flex-shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <h3 className="font-bold text-slate-900 text-lg truncate">
                {doctor.name}
              </h3>
              <OpenBadge status={doctor.realtime_status} />
            </div>

            <p className="text-medical-700 font-semibold text-sm">
              {doctor.specialty}
            </p>

            <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
              <div className="flex items-center gap-0.5 text-amber-500 font-bold">
                <Star className="w-3.5 h-3.5 fill-amber-400 stroke-amber-400" />
                <span>{doctor.average_rating > 0 ? doctor.average_rating : 'Nouveau'}</span>
              </div>
              <span>•</span>
              <span>{doctor.reviews_count} avis modérés</span>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-600 flex items-center gap-1.5 mb-3">
          <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          <span className="truncate">{doctor.address}, {doctor.city}</span>
        </p>

        {/* Badges Convention / Téléconsultation / Tarif */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
            Secteur {doctor.sector} {doctor.is_conventioned ? 'Conventionné' : 'Non conv.'}
          </span>
          {doctor.teleconsultation_available && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-medical-50 text-medical-700 border border-medical-200">
              <Video className="w-3 h-3 text-medical-600" />
              Téléconsultation possible
            </span>
          )}
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
            Dès {doctor.rates_consultation} €
          </span>
        </div>
      </div>

      <div className="border-t border-slate-100 pt-3 flex items-center justify-between gap-2">
        <Link
          href={`/medecins/${doctor.id}`}
          className="text-xs font-semibold text-slate-700 hover:text-medical-600 px-3 py-2 rounded-xl hover:bg-slate-50 transition"
        >
          Voir profil complet
        </Link>

        {doctor.next_available_slot ? (
          <button
            type="button"
            onClick={() => onSelectSlot && onSelectSlot(doctor)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-medical-600 hover:bg-medical-700 px-3.5 py-2 rounded-xl transition shadow-sm"
          >
            <Calendar className="w-3.5 h-3.5" />
            Prendre RDV
          </button>
        ) : (
          <span className="text-xs text-slate-400 italic">Aucun créneau libre</span>
        )}
      </div>
    </div>
  );
}
