import React from 'react';
import Link from 'next/link';
import { MapPin, Stethoscope, MessageSquareHeart, ShieldCheck, Clock, Phone, ChevronRight, CheckCircle2 } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="space-y-16 pb-12">
      {/* Section Hero */}
      <section className="relative bg-gradient-to-b from-medical-50 via-white to-slate-50 pt-12 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-health-100 text-health-800 text-xs font-bold border border-health-200">
            <span className="w-2 h-2 rounded-full bg-health-500 animate-pulse" />
            Données de santé certifiées & Gardes mises à jour en direct
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight max-w-4xl mx-auto leading-tight">
            Votre santé de proximité, <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-medical-600 to-health-600">
              accessible en quelques clics.
            </span>
          </h1>

          <p className="text-slate-600 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Localisez les <strong>pharmacies de garde</strong> ouvertes, prenez rendez-vous avec un <strong>médecin de secteur</strong> ou décrivez vos symptômes pour une <strong>orientation adaptée</strong>.
          </p>

          {/* Cartes d'actions rapides (Mobile-first) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto pt-6 text-left">
            <Link
              href="/pharmacies"
              data-motion-card className="group bg-white p-6 rounded-2xl border-2 border-slate-200 hover:border-health-500 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-health-100 text-health-700 flex items-center justify-center mb-4 group-hover:scale-105 transition">
                  <MapPin className="w-6 h-6 stroke-[2.5]" />
                </div>
                <h2 className="text-lg font-bold text-slate-900 mb-1">Pharmacies de garde</h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Carte interactive, horaires temps réel (Ouvert/Fermé) et itinéraire immédiat.
                </p>
              </div>
              <div className="flex items-center gap-1 text-xs font-bold text-health-600 mt-4">
                <span>Trouver une pharmacie</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition" />
              </div>
            </Link>

            <Link
              href="/medecins"
              data-motion-card className="group bg-white p-6 rounded-2xl border-2 border-slate-200 hover:border-medical-500 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-medical-100 text-medical-700 flex items-center justify-center mb-4 group-hover:scale-105 transition">
                  <Stethoscope className="w-6 h-6 stroke-[2.5]" />
                </div>
                <h2 className="text-lg font-bold text-slate-900 mb-1">Prendre RDV Médecin</h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Généralistes et spécialistes, tarifs conventionnés, créneaux en ligne et avis modérés.
                </p>
              </div>
              <div className="flex items-center gap-1 text-xs font-bold text-medical-600 mt-4">
                <span>Consulter l'annuaire</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition" />
              </div>
            </Link>

            <Link
              href="/chatbot"
              data-motion-card className="group bg-white p-6 rounded-2xl border-2 border-medical-200 hover:border-medical-600 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-medical-600 to-medical-500 text-white flex items-center justify-center mb-4 group-hover:scale-105 transition shadow-sm">
                  <MessageSquareHeart className="w-6 h-6 stroke-[2.5]" />
                </div>
                <h2 className="text-lg font-bold text-slate-900 mb-1">Orientation Symptômes</h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Dialogue guidé préliminaire, tri des urgences vitales (SAMU) et recommandation de spécialiste.
                </p>
              </div>
              <div className="flex items-center gap-1 text-xs font-bold text-medical-700 mt-4">
                <span>Démarrer l'orientation</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition" />
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Garanties et Sécurité HDS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-900 text-white rounded-3xl p-8 sm:p-12 shadow-lg">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-slate-800 text-emerald-400 flex items-center justify-center flex-shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base mb-1">Architecture Sécurisée HDS</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Conforme aux exigences d'hébergement de données de santé et au RGPD. Chiffrement de bout en bout et traçabilité complète.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-slate-800 text-medical-400 flex items-center justify-center flex-shrink-0">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base mb-1">Indicateurs Ouvert / Fermé en direct</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Calcul en temps réel prenant en compte les pauses déjeuner, gardes de nuit et jours fériés avec notifications de fermeture proche.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-slate-800 text-amber-400 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base mb-1">Accessibilité WCAG 2.1 AA</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Pensé pour tous les publics : contrastes optimisés, navigation au clavier et lecture d'écran pour les personnes âgées et aidants.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
