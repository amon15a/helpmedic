'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cross, Stethoscope, MessageSquareHeart, Menu, X, ShieldCheck, MapPin, UserPlus } from 'lucide-react';

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ first_name?: string; last_name?: string; email?: string; role?: string } | null>(null);

  useEffect(() => {
    const syncAuth = () => {
      const token = localStorage.getItem('medproximite_token');
      const storedUser = localStorage.getItem('medproximite_user');
      setIsLoggedIn(Boolean(token));
      if (!token || !storedUser) {
        setCurrentUser(null);
        return;
      }
      try {
        setCurrentUser(JSON.parse(storedUser));
      } catch {
        setCurrentUser(null);
      }
    };

    syncAuth();
    window.addEventListener('storage', syncAuth);
    window.addEventListener('medproximite-auth-changed', syncAuth);
    return () => {
      window.removeEventListener('storage', syncAuth);
      window.removeEventListener('medproximite-auth-changed', syncAuth);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('medproximite_token');
    localStorage.removeItem('medproximite_user');
    localStorage.removeItem('medproximite_role');
    window.dispatchEvent(new Event('medproximite-auth-changed'));
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between" aria-label="Navigation principale">
        <Link href="/" className="flex items-center gap-2.5 focus:ring-2 focus:ring-medical-600 rounded-lg p-1">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-medical-600 to-health-500 flex items-center justify-center text-white shadow-sm">
            <Cross className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <span className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-1">
              Med<span className="text-medical-600">Proximité</span>
            </span>
            <span className="block text-[10px] text-slate-500 font-medium uppercase tracking-wider">
              Soins de Proximité
            </span>
          </div>
        </Link>

        {/* Navigation Bureau */}
        <div className="hidden md:flex items-center gap-1">
          {!isLoggedIn && <Link href="/signup" className="flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-medical-700 hover:bg-medical-50 rounded-lg transition">
            <UserPlus className="w-4 h-4" /> Inscription
          </Link>}
          <Link
            href="/pharmacies"
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 hover:text-medical-600 hover:bg-slate-50 rounded-lg transition"
          >
            <MapPin className="w-4 h-4 text-health-600" />
            Pharmacies de garde
          </Link>

          <Link
            href="/medecins"
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 hover:text-medical-600 hover:bg-slate-50 rounded-lg transition"
          >
            <Stethoscope className="w-4 h-4 text-medical-600" />
            Annuaire Médecins
          </Link>

          <Link
            href="/chatbot"
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-medical-700 bg-medical-50 hover:bg-medical-100 rounded-lg transition font-semibold"
          >
            <MessageSquareHeart className="w-4 h-4 text-medical-600" />
            Orientation Symptômes
          </Link>

          {isLoggedIn && (currentUser?.role === 'doctor' || currentUser?.role === 'pharmacist') && <Link href="/espace-professionnel" className="px-3 py-2 text-sm font-semibold text-medical-700 hover:bg-medical-50 rounded-lg transition">Mon espace pro</Link>}
          {!isLoggedIn && <Link
            href="/admin"
            className="flex items-center gap-1.5 ml-3 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 transition"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
            Espace Pro & 2FA
          </Link>}
          {isLoggedIn && <div className="ml-3 flex items-center gap-2 border-l border-slate-200 pl-3">
            <span className="text-xs font-semibold text-slate-700">Bonjour, {currentUser?.first_name || currentUser?.email || 'Mon compte'}</span>
            <button type="button" onClick={handleLogout} className="text-xs font-semibold text-rose-600 hover:underline">Déconnexion</button>
          </div>}
        </div>

        {/* Bouton Menu Mobile */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 focus:ring-2 focus:ring-medical-600"
          aria-expanded={mobileMenuOpen}
          aria-label="Ouvrir le menu de navigation"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </nav>

      {/* Menu Déroulant Mobile */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 bg-white px-4 pt-2 pb-4 space-y-2">
          {!isLoggedIn && <Link href="/signup" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-3 py-2.5 text-base font-semibold text-medical-700 hover:bg-medical-50 rounded-lg"><UserPlus className="w-5 h-5" /> Inscription</Link>}
          <Link
            href="/pharmacies"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 text-base font-medium text-slate-800 hover:bg-slate-50 rounded-lg"
          >
            <MapPin className="w-5 h-5 text-health-600" />
            Pharmacies de garde
          </Link>
          <Link
            href="/medecins"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 text-base font-medium text-slate-800 hover:bg-slate-50 rounded-lg"
          >
            <Stethoscope className="w-5 h-5 text-medical-600" />
            Annuaire Médecins & RDV
          </Link>
          <Link
            href="/chatbot"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 text-base font-medium text-medical-700 bg-medical-50 rounded-lg"
          >
            <MessageSquareHeart className="w-5 h-5 text-medical-600" />
            Orientation Symptômes (Chatbot)
          </Link>
          {isLoggedIn && (currentUser?.role === 'doctor' || currentUser?.role === 'pharmacist') && <Link href="/espace-professionnel" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-3 py-2.5 text-base font-semibold text-medical-700 hover:bg-medical-50 rounded-lg">Gérer ma fiche et mes horaires</Link>}
          {!isLoggedIn && <Link
            href="/admin"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 text-base font-medium text-slate-700 border-t border-slate-100 pt-3"
          >
            <ShieldCheck className="w-5 h-5 text-slate-500" />
            Espace Professionnel & 2FA
          </Link>}
          {isLoggedIn && <div className="flex items-center justify-between border-t border-slate-100 px-3 pt-3">
            <span className="text-sm font-semibold text-slate-700">Bonjour, {currentUser?.first_name || currentUser?.email || 'Mon compte'}</span>
            <button type="button" onClick={handleLogout} className="text-sm font-semibold text-rose-600">Déconnexion</button>
          </div>}
        </div>
      )}
    </header>
  );
}
