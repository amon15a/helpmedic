'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { UserPlus } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '', password: '', role: 'patient' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || result.details?.[0]?.message || "L'inscription a échoué.");
      localStorage.setItem('medproximite_token', result.data.token);
      localStorage.setItem('medproximite_user', JSON.stringify(result.data.user));
      localStorage.setItem('medproximite_role', result.data.user.role);
      window.dispatchEvent(new Event('medproximite-auth-changed'));
      router.push(result.data.user.role === 'doctor' || result.data.user.role === 'pharmacist' ? '/espace-professionnel' : '/');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  }

  return <div className="max-w-xl mx-auto px-4 py-12">
    <form onSubmit={submit} className="bg-white rounded-3xl p-8 border border-slate-200 shadow-lg space-y-5">
      <div className="flex items-center gap-3"><UserPlus className="w-8 h-8 text-medical-600" /><div><h1 className="text-2xl font-bold">Créer un compte</h1><p className="text-sm text-slate-500">Inscription patient ou professionnel de santé</p></div></div>
      {error && <p role="alert" className="p-3 rounded-xl bg-rose-50 text-rose-700 text-sm">{error}</p>}
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="text-sm font-medium">Prénom<input required minLength={2} value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} className="mt-1 w-full px-3 py-2.5 border rounded-xl" /></label>
        <label className="text-sm font-medium">Nom<input required minLength={2} value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} className="mt-1 w-full px-3 py-2.5 border rounded-xl" /></label>
      </div>
      <label className="block text-sm font-medium">Email<input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="mt-1 w-full px-3 py-2.5 border rounded-xl" /></label>
      <label className="block text-sm font-medium">Téléphone (facultatif)<input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full px-3 py-2.5 border rounded-xl" /></label>
      <label className="block text-sm font-medium">Type de compte<select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className="mt-1 w-full px-3 py-2.5 border rounded-xl"><option value="patient">Patient</option><option value="doctor">Médecin</option><option value="pharmacist">Pharmacien</option></select></label>
      <label className="block text-sm font-medium">Mot de passe<input required type="password" minLength={8} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className="mt-1 w-full px-3 py-2.5 border rounded-xl" /><span className="block mt-1 text-xs text-slate-500">8 caractères minimum, avec majuscule, chiffre et caractère spécial.</span></label>
      <button disabled={loading} className="w-full py-3 rounded-xl bg-medical-600 hover:bg-medical-700 text-white font-semibold disabled:opacity-60">{loading ? 'Création…' : 'Créer mon compte'}</button>
      <p className="text-sm text-center text-slate-600">Déjà inscrit ? <Link href="/admin" className="text-medical-700 font-semibold hover:underline">Se connecter</Link></p>
      <p className="text-xs text-slate-500 text-center">Les comptes administrateur ne peuvent pas être créés depuis l’inscription publique.</p>
    </form>
  </div>;
}
