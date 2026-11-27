import React from 'react';
import Link from 'next/link';
import { Shield, Lock, FileText, HeartHandshake } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-400 text-sm mt-20 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <span className="text-white text-lg font-bold flex items-center gap-1.5">
              Med<span className="text-medical-400">Proximité</span>
            </span>
            <p className="text-xs leading-relaxed text-slate-400">
              Plateforme publique d'accès aux soins de proximité. Géolocalisation des pharmacies de garde,
              annuaire des praticiens conventionnés et orientation symptomatique préliminaire.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium">
              <Shield className="w-4 h-4" />
              <span>Conforme HDS & RGPD</span>
            </div>
          </div>

          <div>
            <h3 className="text-white font-semibold text-xs uppercase tracking-wider mb-3">Accès Direct</h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/pharmacies" className="hover:text-white transition">Pharmacies de garde aujourd'hui</Link>
              </li>
              <li>
                <Link href="/medecins?specialty=Médecin+généraliste" className="hover:text-white transition">Médecins généralistes</Link>
              </li>
              <li>
                <Link href="/medecins?teleconsult_only=true" className="hover:text-white transition">Téléconsultations rapides</Link>
              </li>
              <li>
                <Link href="/chatbot" className="hover:text-white transition">Assistant d'orientation santé</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold text-xs uppercase tracking-wider mb-3">Numéros d'Urgence</h3>
            <ul className="space-y-2 text-xs">
              <li>
                <a href="tel:15" className="text-rose-400 font-bold hover:underline">15 : SAMU (Urgence vitale)</a>
              </li>
              <li>
                <a href="tel:112" className="text-rose-400 font-bold hover:underline">112 : Urgences Europe</a>
              </li>
              <li>
                <a href="tel:114" className="hover:text-white transition">114 : Urgences personnes sourdes/malentendantes</a>
              </li>
              <li>
                <a href="tel:3624" className="hover:text-white transition">3624 : SOS Médecins</a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold text-xs uppercase tracking-wider mb-3">Confidentialité & Droits</h3>
            <p className="text-[11px] leading-relaxed mb-3">
              Aucune donnée de santé n'est revendue. Hébergement certifié HDS (Hébergeur de Données de Santé).
            </p>
            <div className="flex flex-col gap-1.5 text-xs">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Lock className="w-3.5 h-3.5 text-medical-400" />
                Chiffrement TLS 1.3 / AES-256
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <FileText className="w-3.5 h-3.5 text-health-400" />
                Droit à l'oubli & Export RGPD
              </span>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-8 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© 2025 MedProximité - Tous droits réservés. Outil d'orientation non substituable à un diagnostic médical.</p>
          <div className="flex gap-4">
            <span className="hover:text-slate-400 cursor-pointer">Mentions Légales</span>
            <span className="hover:text-slate-400 cursor-pointer">Gestion des Cookies</span>
            <span className="hover:text-slate-400 cursor-pointer">Accessibilité : Conforme WCAG 2.1 AA</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
