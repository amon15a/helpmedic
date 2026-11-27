'use client';

import React, { useState } from 'react';
import { ShieldCheck, QrCode, Key, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

export default function AdminPage() {
  const [email, setEmail] = useState('dr.martin@medproximite.fr');
  const [password, setPassword] = useState('Password123!');
  const [token, setToken] = useState<string | null>(null);
  const [requires2FA, setRequires2FA] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [qrCodeData, setQrCodeData] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage(null);

    try {
      const res = await fetch('http://localhost:4000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Identifiants invalides');

      setToken(data.data.token);
      setRequires2FA(data.data.requires2FA);

      setStatusMessage({
        type: 'success',
        text: data.data.requires2FA
          ? 'Étape 1/2 validée : Saisissez votre code TOTP 2FA.'
          : 'Connexion réussie.',
      });
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleSetup2FA = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('http://localhost:4000/api/auth/2fa/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      setQrCodeData(data.data.qrCodeDataUrl);
      setStatusMessage({
        type: 'success',
        text: 'Scannez le QR code avec Google Authenticator ou FreeOTP, puis saisissez le code généré.',
      });
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch('http://localhost:4000/api/auth/2fa/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ token: totpCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Code invalide');

      setToken(data.data.token);
      setStatusMessage({
        type: 'success',
        text: 'Double authentification 2FA validée avec succès ! Session HDS sécurisée.',
      });
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-lg space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-medical-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Espace Professionnel & Administration</h1>
            <p className="text-xs text-slate-500">Authentification forte 2FA (TOTP) obligatoire conforme HDS</p>
          </div>
        </div>

        {statusMessage && (
          <div
            className={`p-4 rounded-xl text-xs flex items-center gap-2 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border border-rose-200 text-rose-800'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {!token ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email professionnel</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-medical-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mot de passe</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-medical-500"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Se connecter
            </button>
          </form>
        ) : (
          <div className="space-y-6 pt-2">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Key className="w-4 h-4 text-medical-600" />
                Vérification du second facteur (TOTP)
              </h2>

              <form onSubmit={handleVerify2FA} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="000000"
                  className="w-36 text-center text-lg font-mono tracking-widest px-3 py-2 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-medical-500"
                  required
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-medical-600 hover:bg-medical-700 text-white text-xs font-semibold rounded-xl transition"
                >
                  Valider le code
                </button>
              </form>
            </div>

            <div className="border-t border-slate-200 pt-4 flex items-center justify-between">
              <button
                type="button"
                onClick={handleSetup2FA}
                className="inline-flex items-center gap-1.5 text-xs text-medical-700 font-semibold hover:underline"
              >
                <QrCode className="w-4 h-4" />
                Configurer une nouvelle application d'authentification
              </button>

              <button
                type="button"
                onClick={() => setToken(null)}
                className="text-xs text-rose-600 font-semibold hover:underline"
              >
                Déconnexion
              </button>
            </div>

            {qrCodeData && (
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-2">
                <p className="text-xs font-semibold text-slate-700">QR Code de configuration TOTP :</p>
                <img src={qrCodeData} alt="QR Code 2FA" className="w-44 h-44 mx-auto rounded-xl border border-slate-200" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
