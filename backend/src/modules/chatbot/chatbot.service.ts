import { db } from '../../db/database';
import { ChatbotSession, ChatbotMessage } from '../../types';
import { checkEmergencyRedFlags } from './emergency.rules';
import { findMatchingCluster, SYMPTOM_CLUSTERS } from './decision.tree';
import { ENV } from '../../config/env';

export const LEGAL_DISCLAIMER = {
  fr: "⚠️ AVERTISSEMENT LÉGAL : Cet assistant est un outil d'orientation préliminaire. Il ne constitue JAMAIS un diagnostic médical et ne remplace pas une consultation avec un professionnel de santé. En Tunisie, appelez le 190 (SAMU) ou le 198 (Protection civile) en cas d'urgence vitale.",
  en: "⚠️ LEGAL DISCLAIMER: This virtual assistant is for preliminary orientation only. It NEVER provides a medical diagnosis and cannot replace professional medical care. In Tunisia, call 190 (SAMU) or 198 (Civil Protection) in an emergency.",
  ar: "⚠️ تنبيه قانوني هام: هذا المساعد أداة توجيه أولية فقط ولا يقدم تشخيصاً طبياً. في تونس، اتصل فوراً بسامو 190 أو الحماية المدنية 198 في حالات الطوارئ.",
};

export class ChatbotService {
  get isAiEnabled(): boolean {
    return Boolean(ENV.GROQ_API_KEY);
  }

  private async generateAiReply(params: {
    userMessage: string;
    language: 'fr' | 'en' | 'ar';
    specialty: string;
    followUpQuestion?: string;
  }): Promise<string | undefined> {
    if (!ENV.GROQ_API_KEY) return undefined;

    const languageName = { fr: 'French', en: 'English', ar: 'Arabic' }[params.language];
    const systemPrompt = [
      `You are a concise, empathetic medical-orientation assistant. Reply only in ${languageName}.`,
      `The local decision rules selected this specialist: ${params.specialty}. Keep that recommendation and do not name another specialty.`,
      'Never diagnose, rule out an illness, prescribe, or suggest medication doses. Do not claim to assess urgency or guarantee safety.',
      'Give general orientation only, encourage contacting a qualified clinician, and advise calling 190 (SAMU) or 198 (Civil Protection) in Tunisia for severe or sudden symptoms.',
      params.followUpQuestion ? `End with this exact follow-up question: ${params.followUpQuestion}` : 'Do not ask another follow-up question; acknowledge the detail and give one practical next step.',
      'Keep the answer under 90 words. Do not repeat generic disclaimers verbatim.',
    ].join(' ');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: { Authorization: `Bearer ${ENV.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'openai/gpt-oss-20b',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: params.userMessage },
          ],
          temperature: 0.4,
          reasoning_effort: 'low',
          include_reasoning: false,
          max_completion_tokens: 512,
        }),
      });
      if (!response.ok) {
        console.warn(`[Groq chatbot] API returned HTTP ${response.status}`);
        return undefined;
      }
      const result = await response.json() as {
        choices?: Array<{
          message?: {
            content?: string | Array<{ text?: string }> | null;
          };
        }>;
      };
      const rawContent = result.choices?.[0]?.message?.content;
      const content = typeof rawContent === 'string'
        ? rawContent.trim()
        : Array.isArray(rawContent)
        ? rawContent.map((part) => part.text || '').join('').trim()
        : '';
      if (!content) console.warn('[Groq chatbot] API returned an empty reply');
      return content && content.length <= 1200 ? content : undefined;
    } catch (error) {
      const reason = error instanceof Error ? error.name : 'UnknownError';
      console.warn(`[Groq chatbot] Request failed: ${reason}`);
      return undefined;
    } finally {
      clearTimeout(timeout);
    }
  }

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
    contextClusterId?: string;
    externalAiConsent?: boolean;
    language?: 'fr' | 'en' | 'ar';
  }): Promise<{
    botMessage: ChatbotMessage;
    isEmergency: boolean;
    recommendedSpecialty?: string;
    aiUsed: boolean;
  }> {
    const session = db.chatbotSessions.get(params.sessionToken);
    const lang = session ? session.language : params.language || 'fr';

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
          quick_replies: ['📞 Appeler le SAMU 190', '📞 Appeler la Protection civile 198'],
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
      aiUsed: false,
      };
    }

    const followUpCluster = params.contextClusterId
      ? SYMPTOM_CLUSTERS.find((item) => item.id === params.contextClusterId)
      : undefined;
    if (followUpCluster) {
      const specialty = followUpCluster.specialty;
      let reply = lang === 'en'
        ? `Thanks for that detail. This assistant cannot assess severity, but for these symptoms you can arrange an appointment with a ${specialty}. Seek urgent help if symptoms become severe or suddenly worsen.`
        : lang === 'ar'
        ? `شكراً على هذه المعلومات. لا يستطيع هذا المساعد تقييم الخطورة، ويمكنك حجز موعد مع ${specialty}. اطلب المساعدة العاجلة إذا اشتدت الأعراض أو ساءت فجأة.`
        : `Merci pour cette précision. Cet assistant ne peut pas évaluer la gravité, mais vous pouvez prendre rendez-vous avec un ${specialty}. Demandez une aide urgente si les symptômes deviennent sévères ou s’aggravent soudainement.`;
      const botMsg: ChatbotMessage = {
        id: `msg-${Date.now()}`,
        session_id: session?.id || 'temp',
        sender: 'bot',
        content: reply,
        metadata: { recommended_specialty: specialty, urgency_level: 'low' },
        created_at: new Date().toISOString(),
      };
      let aiUsed = false;
      if (params.externalAiConsent) {
        const aiReply = await this.generateAiReply({ userMessage: params.userMessage, language: lang, specialty });
        if (aiReply) {
          botMsg.content = aiReply;
          aiUsed = true;
        }
      }
      botMsg.metadata!.response_source = aiUsed ? 'groq' : 'local';
      botMsg.metadata!.ai_requested = Boolean(params.externalAiConsent && this.isAiEnabled);
      if (session?.consent_given) {
        session.messages.push({ id: `msg-u-${Date.now()}`, session_id: session.id, sender: 'user', content: params.userMessage, created_at: new Date().toISOString() });
        session.messages.push(botMsg);
      }
      return { botMessage: botMsg, isEmergency: false, recommendedSpecialty: specialty, aiUsed };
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
        ...(cluster ? { cluster_id: cluster.id } : {}),
      },
      created_at: new Date().toISOString(),
    };

    let aiUsed = false;
    if (params.externalAiConsent && recommendedSpecialty) {
      const followUp = cluster?.followUpQuestions[0];
      const followUpQuestion = followUp
        ? lang === 'fr' ? followUp.questionFr : lang === 'en' ? followUp.questionEn : followUp.questionAr
        : undefined;
      const aiReply = await this.generateAiReply({
        userMessage: params.userMessage,
        language: lang,
        specialty: recommendedSpecialty,
        followUpQuestion,
      });
      if (aiReply) {
        botMsg.content = aiReply;
        aiUsed = true;
      }
    }
    botMsg.metadata!.response_source = aiUsed ? 'groq' : 'local';
    botMsg.metadata!.ai_requested = Boolean(params.externalAiConsent && this.isAiEnabled);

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
      aiUsed,
    };
  }

  async clearSession(token: string): Promise<boolean> {
    return db.chatbotSessions.delete(token);
  }
}

export const chatbotService = new ChatbotService();
