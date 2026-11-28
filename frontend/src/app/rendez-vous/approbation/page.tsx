'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
type Decision = 'approved' | 'declined';

export default function AppointmentApprovalPage() {
  const [token, setToken] = useState('');
  const [requestedDecision, setRequestedDecision] = useState<Decision | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ decision: Decision; message: string } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const approvalToken = params.get('token') || '';
    const requestedDecision = params.get('decision');
    setToken(approvalToken);
    if (!approvalToken) setError('Le lien d’approbation est incomplet.');
    else if (requestedDecision === 'approved' || requestedDecision === 'declined') setRequestedDecision(requestedDecision);
    // Email links include the signed token and requested action.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function decide(decision: Decision, approvalToken = token) {
    if (!approvalToken || loading || result) return;
    setLoading(true); setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/appointments/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: approvalToken, decision }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Impossible de traiter cette demande.');
      setResult({ decision, message: data.message || 'Votre décision a été enregistrée.' });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Impossible de traiter cette demande.');
    } finally { setLoading(false); }
  }

  return <main className="mx-auto max-w-xl px-4 py-16">
    <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg">
      {loading ? <Loader2 className="mx-auto h-12 w-12 animate-spin text-medical-600" />
        : result?.decision === 'approved' ? <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        : result ? <XCircle className="mx-auto h-12 w-12 text-slate-500" />
        : <CheckCircle2 className="mx-auto h-12 w-12 text-medical-600" />}
      <h1 className="text-2xl font-extrabold text-slate-900">Approbation du rendez-vous</h1>
      {result ? <p role="status" className="text-sm text-slate-600">{result.message} {result.decision === 'approved' ? 'Le patient recevra un email de confirmation.' : 'Le créneau est libéré et le patient sera prévenu.'}</p>
        : requestedDecision
          ? <p className="text-sm font-semibold text-slate-700">Confirmez votre choix : {requestedDecision === 'approved' ? 'approuver' : 'refuser'} ce rendez-vous.</p>
          : <p className="text-sm text-slate-600">Choisissez d’accepter ou de refuser la demande. Le lien est valable 48 heures et ne peut être utilisé qu’une seule fois.</p>}
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {!result && !loading && token && <div className="flex flex-col justify-center gap-3 sm:flex-row">{(!requestedDecision || requestedDecision === 'approved') && <button onClick={() => void decide('approved')} className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700">Approuver le rendez-vous</button>}{(!requestedDecision || requestedDecision === 'declined') && <button onClick={() => void decide('declined')} className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Refuser</button>}</div>}
      <Link href="/" className="inline-flex text-sm font-semibold text-medical-700 hover:underline">Retour au site</Link>
    </section>
  </main>;
}
