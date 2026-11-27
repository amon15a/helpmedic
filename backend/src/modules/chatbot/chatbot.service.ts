import { db } from '../../db/database';
import { ChatbotSession, ChatbotMessage } from '../../types';
import { checkEmergencyRedFlags } from './emergency.rules';
import { findMatchingCluster, SYMPTOM_CLUSTERS } from './decision.tree';

export const LEGAL_DISCLAIMER = {
  fr: "⚠️ AVERTISSEMENT LÉGAL : Cet assistant est un outil d'orientation préliminaire. Il ne constitue JAMAIS un diagnostic médical et ne remplace pas une consultation avec un professionnel de santé. En cas d'urgence vitale, contactez immédiatement le 15 ou le 112.",
  en: "⚠️ LEGAL DISCLAIMER: This virtual assistant is for preliminary orientation only. It NEVER provides a medical diagnosis and cannot replace professional medical care. In an emergency, dial 15 or 112 immediately.",
  ar: "⚠️ تنبيه قانوني هام: هذا المساعد هو أداة توجيه استرشادية فقط. لا يقدم أي تشخيص طبي ولا يغني عن استشارة الطبيب. في حالات الطوارئ اتصل فوراً بالرقم 15 أو 112.",
};

export class ChatbotService {
  async initSession(params: {
    userId?: string;
    consentGiven: boolean;
    language?: 'fr' | 'ar' | 'en';
  }): Promise<{ session: ChatbotSession; disclaimer: string; initialMessage: ChatbotMessage }> {
    const lang = params.language || 'fr';
    const token = `chat-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const sessionId = `cs-${Date.now()}`;

    const welcomeText = {
      fr: "Bonjour. Je suis votre assistant d'orientation médicale. Décrivez-moi brièvement vos symptômes ou ce que vous ressentez.",
      en: 'Hello. I am your medical orientation assistant. Please briefly describe your symptoms or what you are feeling.',
      ar: 'مرحباً. أنا مساعدك للتوجيه الطبي. صف لي باختصار الأعراض التي تشعر بها.',
    };

    const initialMsg: ChatbotMessage = {
      id: `msg-${Date.now()}-1`,
      session_id: sessionId,
      sender: 'bot',
      content: welcomeText[lang],
      metadata: {
        quick_replies:
          lang === 'fr'
            ? ['Fièvre ou courbatures', 'Éruption cutanée ou bouton', 'Palpitations ou tension', 'Trouble visuel']
            : ['Fever or aches', 'Skin rash', 'Palpitations', 'Vision issues'],
      },
      created_at: new Date().toISOString(),
    };

    const session: ChatbotSession = {
      id: sessionId,
      session_token: token,
      user_id: params.userId,
      consent_given: params.consentGiven,
      language: lang,
      is_emergency: false,
      created_at: new Date().toISOString(),
      messages: [initialMsg],
    };

    // Si consentement explicite donné, enregistrer la session
    if (params.consentGiven) {
      db.chatbotSessions.set(token, session);
    }

    return {
      session,
      disclaimer: LEGAL_DISCLAIMER[lang],
      initialMessage: initialMsg,
    };
  }

  async processMessage(params: {
    sessionToken: string;
    userMessage: string;
  }): Promise<{
    botMessage: ChatbotMessage;
    isEmergency: boolean;
    recommendedSpecialty?: string;
  }> {
    const session = db.chatbotSessions.get(params.sessionToken);
    const lang = session ? session.language : 'fr';

    // 1. Contrôle prioritaire des signaux d'urgence vitale (Red Flags)
    const emergencyCheck = checkEmergencyRedFlags(params.userMessage);

    if (emergencyCheck.isEmergency) {
      if (session) {
        session.is_emergency = true;
        session.emergency_trigger = emergencyCheck.category;
      }

      const emergencyContent = emergencyCheck.emergencyInstructions[lang];
      const botMsg: ChatbotMessage = {
        id: `msg-${Date.now()}`,
        session_id: session?.id || 'temp',
        sender: 'bot',
        content: emergencyContent,
        is_emergency_alert: true,
        metadata: {
          urgency_level: 'emergency',
          quick_replies: ['📞 Appeler le 15 (SAMU)', '📞 Appeler le 112 (Europe)'],
        },
        created_at: new Date().toISOString(),
      };

      if (session && session.consent_given) {
        session.messages.push({
          id: `msg-u-${Date.now()}`,
          session_id: session.id,
          sender: 'user',
          content: params.userMessage,
          created_at: new Date().toISOString(),
        });
        session.messages.push(botMsg);
      }

      return {
        botMessage: botMsg,
        isEmergency: true,
      };
    }

    // 2. Recherche par arbre décisionnel médical
    const cluster = findMatchingCluster(params.userMessage);

    let replyText = '';
    let quickReplies: string[] = [];
    let recommendedSpecialty: string | undefined;

    if (cluster) {
      recommendedSpecialty = cluster.specialty;
      if (session) session.recommended_specialty = cluster.specialty;

      const advice =
        lang === 'fr' ? cluster.adviceFr : lang === 'en' ? cluster.adviceEn : cluster.adviceAr;

      const followUp = cluster.followUpQuestions[0];
      const questionText = followUp
        ? lang === 'fr'
          ? followUp.questionFr
          : lang === 'en'
          ? followUp.questionEn
          : followUp.questionAr
        : '';

      replyText = `${advice}\n\n${questionText ? `💡 Question complémentaire : ${questionText}` : ''}`;
      quickReplies = followUp ? followUp.options : [`Prendre RDV avec un ${cluster.specialty}`];
    } else {
      // Orientation par défaut vers le Médecin Généraliste
      recommendedSpecialty = 'Médecin généraliste';
      replyText =
        lang === 'fr'
          ? "D'après les éléments partagés, nous vous recommandons de consulter votre **Médecin généraliste** pour un premier bilan complet.\n\nSouhaitez-vous trouver un médecin disponible près de chez vous ?"
          : "Based on the symptoms described, we suggest consulting a **General Practitioner** for an evaluation.\n\nWould you like to find an available doctor nearby?";
      quickReplies = ['Trouver un médecin', 'Consulter une pharmacie'];
    }

    const botMsg: ChatbotMessage = {
      id: `msg-${Date.now()}`,
      session_id: session?.id || 'temp',
      sender: 'bot',
      content: replyText,
      metadata: {
        recommended_specialty: recommendedSpecialty,
        quick_replies: quickReplies,
        urgency_level: 'low',
      },
      created_at: new Date().toISOString(),
    };

    if (session && session.consent_given) {
      session.messages.push({
        id: `msg-u-${Date.now()}`,
        session_id: session.id,
        sender: 'user',
        content: params.userMessage,
        created_at: new Date().toISOString(),
      });
      session.messages.push(botMsg);
    }

    return {
      botMessage: botMsg,
      isEmergency: false,
      recommendedSpecialty,
    };
  }

  async clearSession(token: string): Promise<boolean> {
    return db.chatbotSessions.delete(token);
  }
}

export const chatbotService = new ChatbotService();
