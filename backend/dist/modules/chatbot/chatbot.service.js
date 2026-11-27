"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatbotService = exports.ChatbotService = exports.LEGAL_DISCLAIMER = void 0;
const database_1 = require("../../db/database");
const emergency_rules_1 = require("./emergency.rules");
const decision_tree_1 = require("./decision.tree");
exports.LEGAL_DISCLAIMER = {
    fr: "⚠️ AVERTISSEMENT LÉGAL : Cet assistant est un outil d'orientation préliminaire. Il ne constitue JAMAIS un diagnostic médical et ne remplace pas une consultation avec un professionnel de santé. En cas d'urgence vitale, contactez immédiatement le 15 ou le 112.",
    en: "⚠️ LEGAL DISCLAIMER: This virtual assistant is for preliminary orientation only. It NEVER provides a medical diagnosis and cannot replace professional medical care. In an emergency, dial 15 or 112 immediately.",
    ar: "⚠️ تنبيه قانوني هام: هذا المساعد هو أداة توجيه استرشادية فقط. لا يقدم أي تشخيص طبي ولا يغني عن استشارة الطبيب. في حالات الطوارئ اتصل فوراً بالرقم 15 أو 112.",
};
class ChatbotService {
    async initSession(params) {
        const lang = params.language || 'fr';
        const token = `chat-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
        const sessionId = `cs-${Date.now()}`;
        const welcomeText = {
            fr: "Bonjour. Je suis votre assistant d'orientation médicale. Décrivez-moi brièvement vos symptômes ou ce que vous ressentez.",
            en: 'Hello. I am your medical orientation assistant. Please briefly describe your symptoms or what you are feeling.',
            ar: 'مرحباً. أنا مساعدك للتوجيه الطبي. صف لي باختصار الأعراض التي تشعر بها.',
        };
        const initialMsg = {
            id: `msg-${Date.now()}-1`,
            session_id: sessionId,
            sender: 'bot',
            content: welcomeText[lang],
            metadata: {
                quick_replies: lang === 'fr'
                    ? ['Fièvre ou courbatures', 'Éruption cutanée ou bouton', 'Palpitations ou tension', 'Trouble visuel']
                    : ['Fever or aches', 'Skin rash', 'Palpitations', 'Vision issues'],
            },
            created_at: new Date().toISOString(),
        };
        const session = {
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
            database_1.db.chatbotSessions.set(token, session);
        }
        return {
            session,
            disclaimer: exports.LEGAL_DISCLAIMER[lang],
            initialMessage: initialMsg,
        };
    }
    async processMessage(params) {
        const session = database_1.db.chatbotSessions.get(params.sessionToken);
        const lang = session ? session.language : 'fr';
        // 1. Contrôle prioritaire des signaux d'urgence vitale (Red Flags)
        const emergencyCheck = (0, emergency_rules_1.checkEmergencyRedFlags)(params.userMessage);
        if (emergencyCheck.isEmergency) {
            if (session) {
                session.is_emergency = true;
                session.emergency_trigger = emergencyCheck.category;
            }
            const emergencyContent = emergencyCheck.emergencyInstructions[lang];
            const botMsg = {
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
        const cluster = (0, decision_tree_1.findMatchingCluster)(params.userMessage);
        let replyText = '';
        let quickReplies = [];
        let recommendedSpecialty;
        if (cluster) {
            recommendedSpecialty = cluster.specialty;
            if (session)
                session.recommended_specialty = cluster.specialty;
            const advice = lang === 'fr' ? cluster.adviceFr : lang === 'en' ? cluster.adviceEn : cluster.adviceAr;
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
        }
        else {
            // Orientation par défaut vers le Médecin Généraliste
            recommendedSpecialty = 'Médecin généraliste';
            replyText =
                lang === 'fr'
                    ? "D'après les éléments partagés, nous vous recommandons de consulter votre **Médecin généraliste** pour un premier bilan complet.\n\nSouhaitez-vous trouver un médecin disponible près de chez vous ?"
                    : "Based on the symptoms described, we suggest consulting a **General Practitioner** for an evaluation.\n\nWould you like to find an available doctor nearby?";
            quickReplies = ['Trouver un médecin', 'Consulter une pharmacie'];
        }
        const botMsg = {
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
    async clearSession(token) {
        return database_1.db.chatbotSessions.delete(token);
    }
}
exports.ChatbotService = ChatbotService;
exports.chatbotService = new ChatbotService();
