import React from 'react';
import { PhoneCall, AlertTriangle } from 'lucide-react';

export function EmergencyBanner() {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="bg-urgency-600 text-white px-4 py-2.5 text-sm font-medium shadow-sm"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 animate-pulse text-amber-300" aria-hidden="true" />
          <span>
            <strong>Urgence médicale vitale ?</strong> Douleur à la poitrine, paralysie soudaine ou étouffement :
          </span>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="tel:190"
            className="inline-flex items-center gap-1.5 bg-white text-urgency-700 px-3 py-1 rounded-full text-xs font-bold hover:bg-urgency-50 transition shadow focus:ring-2 focus:ring-white"
            aria-label="Appeler le SAMU en Tunisie au 190"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            SAMU 190
          </a>
          <a
            href="tel:198"
            className="inline-flex items-center gap-1.5 bg-urgency-700 text-white px-3 py-1 rounded-full text-xs font-bold hover:bg-urgency-800 transition border border-urgency-400 focus:ring-2 focus:ring-white"
            aria-label="Appeler la Protection civile tunisienne au 198"
          >
            Protection civile 198
          </a>
        </div>
      </div>
    </div>
  );
}
