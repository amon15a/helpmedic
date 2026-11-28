'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage } from '../../lib/types';
import { api } from '../../lib/api';
import {
  MessageSquareHeart,
  Send,
  AlertTriangle,
  PhoneCall,
  ShieldCheck,
  RotateCcw,
  Languages,
  CheckCircle2,
  Lock,
  Loader2,
} from 'lucide-react';

export default function ChatbotPage() {
  const [hasConsented, setHasConsented] = useState<boolean | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [language, setLanguage] = useState<'fr' | 'en' | 'ar'>('fr');
  const [emergencyAlert, setEmergencyAlert] = useState<string | null>(null);
  const [legalDisclaimer, setLegalDisclaimer] = useState<string>('');
  const [pendingClusterId, setPendingClusterId] = useState<string | undefined>();
  const [aiEnabled, setAiEnabled] = useState(false);
  const [externalAiConsent, setExternalAiConsent] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.getChatbotConfig().then((config) => setAiEnabled(config.data.ai_enabled)).catch(() => setAiEnabled(false));
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, emergencyAlert]);

  // Initialisation avec consentement
  const handleStartSession = async (consented: boolean) => {
    setHasConsented(consented);
    try {
      const res = await api.startChatbot(consented, language);
      setSessionToken(res.data.session.session_token);
      setLegalDisclaimer(res.data.disclaimer);
      setMessages([res.data.initialMessage]);
    } catch (err) {
      console.error('Erreur démarrage session:', err);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputValue;
    if (!text.trim() || !sessionToken || isSending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      content: text,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputValue('');
    setIsSending(true);

    try {
      const res = await api.sendChatMessage(sessionToken, text, pendingClusterId, externalAiConsent, language);
      setPendingClusterId(undefined);
      const botMsg = res.data.botMessage;
      if (botMsg.metadata?.cluster_id) setPendingClusterId(botMsg.metadata.cluster_id);

      if (res.data.isEmergency) {
        setEmergencyAlert(botMsg.content);
      }

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      console.error('Erreur chatbot message:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'system',
          content: 'Impossible de joindre le service d’orientation. En Tunisie, appelez le SAMU au 190 ou la Protection civile au 198 en cas d’urgence.',
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleReset = () => {
    setHasConsented(null);
    setSessionToken(null);
    setMessages([]);
    setEmergencyAlert(null);
    setPendingClusterId(undefined);
    setExternalAiConsent(false);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* 1. Modal de consentement et Avertissement Légal Obligatoire */}
      {hasConsented === null ? (
        <div className="bg-white rounded-3xl p-6 sm:p-10 border-2 border-medical-200 shadow-xl space-y-6 text-center max-w-2xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-medical-50 text-medical-600 flex items-center justify-center mx-auto">
            <MessageSquareHeart className="w-8 h-8 stroke-[2.2]" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Assistant d'Orientation Médicale
            </h1>
            <p className="text-slate-600 text-sm">
              Un accompagnement préliminaire pour identifier le bon spécialiste et évaluer le niveau d'urgence.
            </p>
          </div>

          {/* AVERTISSEMENT LÉGAL STRICT */}
          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 text-left space-y-2">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
              <span>Avertissement Réglementaire Obligatoire</span>
            </div>
            <p className="text-xs text-amber-900/90 leading-relaxed">
              Cet outil est un dispositif d'<strong>orientation préliminaire</strong> et{' '}
              <strong>ne constitue en aucun cas un acte de diagnostic médical</strong> ni une téléconsultation. Il ne remplace pas l'avis d'un professionnel de santé. En Tunisie, en cas d'urgence vitale, appelez sans délai le <strong>190 (SAMU)</strong> ou le <strong>198 (Protection civile)</strong>.
            </p>
          </div>

          {/* Choix de langue */}
          <div className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-600">
            <Languages className="w-4 h-4 text-slate-400" />
            <span>Langue :</span>
            <button
              onClick={() => setLanguage('fr')}
              className={`px-3 py-1 rounded-lg border ${language === 'fr' ? 'bg-medical-600 text-white border-medical-600' : 'bg-slate-50'}`}
            >
              Français
            </button>
            <button
              onClick={() => setLanguage('en')}
              className={`px-3 py-1 rounded-lg border ${language === 'en' ? 'bg-medical-600 text-white border-medical-600' : 'bg-slate-50'}`}
            >
              English
            </button>
            <button
              onClick={() => setLanguage('ar')}
              className={`px-3 py-1 rounded-lg border ${language === 'ar' ? 'bg-medical-600 text-white border-medical-600' : 'bg-slate-50'}`}
            >
              العربية
            </button>
          </div>

          {aiEnabled && <label className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left text-xs text-slate-600">
            <input type="checkbox" checked={externalAiConsent} onChange={(event) => setExternalAiConsent(event.target.checked)} className="mt-0.5" />
            <span>{language === 'en'
              ? 'Use optional Groq AI for more natural replies. Each message will be sent to Groq. Groq says API messages are not used for training, but may be logged for up to 30 days for reliability or abuse monitoring unless zero data retention is enabled. Avoid names and identifying details. Leave unchecked to use local rules only.'
              : language === 'ar'
              ? 'استخدم Groq AI الاختياري للحصول على ردود أكثر طبيعية. ستُرسل كل رسالة إلى Groq. تقول Groq إن رسائل API لا تُستخدم للتدريب، لكن قد تُسجّل لمدة تصل إلى 30 يوماً لمراقبة الموثوقية أو إساءة الاستخدام ما لم يُفعّل الاحتفاظ الصفري بالبيانات. تجنب الأسماء والبيانات التي تكشف الهوية. اترك الخيار دون تحديد لاستخدام القواعد المحلية فقط.'
              : 'Utiliser l’IA Groq en option pour des réponses plus naturelles. Chaque message sera envoyé à Groq. Groq indique que les messages API ne servent pas à entraîner ses modèles, mais certains peuvent être journalisés jusqu’à 30 jours pour la fiabilité ou la prévention des abus, sauf activation de la rétention zéro. Évitez les noms et données identifiantes. Laissez décoché pour garder uniquement les règles locales.'}</span>
          </label>}
          {!aiEnabled && <p className="text-xs text-slate-500">AI provider is not configured. The local orientation assistant is available.</p>}

          <div className="pt-2 space-y-3">
            <button
              onClick={() => handleStartSession(true)}
              className="w-full py-3 bg-medical-600 hover:bg-medical-700 text-white font-bold rounded-2xl transition shadow-md flex items-center justify-center gap-2 text-sm"
            >
              <CheckCircle2 className="w-4 h-4" />
              J'ai compris et j'accepte d'enregistrer la session locale
            </button>
            <button
              onClick={() => handleStartSession(false)}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-2xl transition text-xs"
            >
              Continuer en mode anonyme sans historique (RGPD)
            </button>
          </div>

          <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            Données de santé confidentielles non conservées sans consentement.
          </p>
        </div>
      ) : (
        /* 2. Interface de dialogue interactive */
        <div className="bg-white rounded-3xl border border-slate-200 shadow-md flex flex-col h-[700px] overflow-hidden">
          {/* En-tête de chat */}
          <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-medical-500 text-white flex items-center justify-center">
                <MessageSquareHeart className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-sm">Assistant d'Orientation Médicale</h2>
                <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Orientation active · Non diagnostique
                </span>
              </div>
            </div>

            <button
              onClick={handleReset}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title="Réinitialiser la conversation"
              aria-label="Réinitialiser la conversation"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Bandeau d'alerte d'urgence si déclenché */}
          {emergencyAlert && (
            <div
              role="alert"
              className="bg-urgency-600 text-white p-4 animate-bounce flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg"
            >
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
                <AlertTriangle className="w-6 h-6 text-amber-300 flex-shrink-0" />
                <span>URGENCE VITALE POTENTIELLE DÉTECTÉE</span>
              </div>
              <div className="flex gap-2">
                <a
                  href="tel:190"
                  className="px-4 py-1.5 bg-white text-urgency-700 font-extrabold rounded-full text-xs shadow flex items-center gap-1.5"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  Appeler le SAMU 190
                </a>
                <a
                  href="tel:198"
                  className="px-4 py-1.5 bg-urgency-800 text-white font-extrabold rounded-full text-xs border border-white/40"
                >
                  Protection civile 198
                </a>
              </div>
            </div>
          )}

          {/* Zone des messages */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/50">
            {/* Disclaimer rappel discret */}
            <div className="p-2.5 bg-slate-100 rounded-xl text-[11px] text-slate-500 text-center border border-slate-200">
              {legalDisclaimer || '⚠️ Rappel : Cet outil ne remplace pas une consultation médicale.'}
            </div>

            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.is_emergency_alert
                        ? 'bg-urgency-50 border-2 border-urgency-500 text-urgency-900 font-bold'
                        : isUser
                        ? 'bg-medical-600 text-white rounded-br-none shadow-sm'
                        : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none shadow-sm'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {!isUser && msg.metadata?.response_source && <span className="mt-1 px-1 text-[10px] text-slate-400">{msg.metadata.response_source === 'groq' ? 'Réponse Groq AI' : msg.metadata.ai_requested ? 'Réponse locale · Groq indisponible' : 'Réponse locale'}</span>}

                  {/* Boutons de réponses rapides (Quick Replies) */}
                  {msg.metadata?.quick_replies && (
                    <div className="flex flex-wrap gap-1.5 mt-2 max-w-[85%]">
                      {msg.metadata.quick_replies.map((reply, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSendMessage(reply)}
                          className="text-xs font-medium text-medical-700 bg-white hover:bg-medical-50 border border-medical-200 px-3 py-1.5 rounded-full transition shadow-2xs"
                        >
                          {reply}
                        </button>
                      ))}
                    </div>
                  )}

                  <span className="text-[10px] text-slate-400 mt-1 px-1">
                    {new Date(msg.created_at).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Barre de saisie */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 sm:p-4 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Décrivez vos symptômes (ex : toux depuis 3 jours, plaques rouges...)"
              className="flex-1 text-sm px-4 py-3 border border-slate-300 rounded-2xl focus:ring-2 focus:ring-medical-500 outline-none"
              disabled={isSending}
            />

            <button
              type="submit"
              disabled={isSending || !inputValue.trim()}
              className="p-3 bg-medical-600 hover:bg-medical-700 disabled:opacity-50 text-white rounded-2xl transition shadow-sm flex items-center justify-center"
              aria-label="Envoyer le message"
            >
              {isSending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
